import crypto from "node:crypto";
import { WebSocketServer } from "ws";
import { routeUpgrades } from "./upgrades.js";

/*
 * Ironyard online matches: a WebSocket relay at /yard for rooms of up to eight players.
 *
 * One player hosts and gets a 4-letter room code; up to seven friends join with it, before or during
 * a match. The server passes each player's messages to everyone else in the room, tagged with the
 * sender's slot. The host's game runs the bots and keeps the score; the server keeps no game state
 * and stores nothing.
 *
 *   client -> server   { t: "host", name }                server -> client   { t: "room", code, you: 0 }
 *                      { t: "join", code, name }                             { t: "joined", code, you }
 *                      { t: "m", d: <anything> }                             { t: "roster", players: [{ slot, name }] }
 *                      { t: "leave" }                                        { t: "m", from, d }
 *                      { t: "ping" }                                         { t: "pong" }
 *                      { t: "status" }                                       { t: "status", rooms, maxRooms, playing, maxPlaying }
 *                                                                            { t: "closed", msg }   (the host left)
 *                                                                            { t: "err", msg, full? }
 *
 * Capacity: the free Render instance has little CPU, so the relay takes at most maxRooms rooms and
 * maxPlayers players at once (measured: one full room of eight relays about 900 messages a second).
 * Anyone connected can send { t: "status" } to see how many rooms are free before hosting; when the
 * server is full, host and join are refused with full: true and the same counts.
 */

const PATH = "/yard";
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ"; // no I, L or O, so codes are easy to read out
const ROOM_SIZE = 8;
const MAX_ROOMS = 10;
const MAX_PLAYERS = 40;
const MAX_MESSAGE = 4096; // bytes
const RATE = 140; // messages per second per player, with a burst of the same size
const IDLE_LIMIT = 30 * 60 * 1000; // a host alone in a room for 30 minutes is let go
const HEARTBEAT = 30 * 1000;

const cleanName = (name) =>
  String(name ?? "")
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .trim()
    .slice(0, 14) || "Player";

/**
 * Attaches the relay to an existing HTTP server.
 * @param {import("node:http").Server} server
 * @param {{ origins?: string[], maxRooms?: number, maxPlayers?: number }} options - browser origins
 *   allowed to connect (clients that send no Origin header, the desktop build, are always allowed),
 *   and the capacity.
 * @returns {WebSocketServer}
 */
export function attachYardRelay(server, { origins = [], maxRooms = MAX_ROOMS, maxPlayers = MAX_PLAYERS } = {}) {
  const allowed = new Set(origins.map((o) => o.trim()).filter(Boolean));
  const rooms = new Map(); // code -> { players: [ws...] in join order, alone: time the host was last alone }

  const wss = new WebSocketServer({
    noServer: true,
    path: PATH,
    maxPayload: MAX_MESSAGE,
    verifyClient: ({ origin }) => !origin || allowed.has(origin),
  });
  routeUpgrades(server, PATH, wss);

  const send = (ws, msg) => {
    if (ws && ws.readyState === ws.OPEN) ws.send(typeof msg === "string" ? msg : JSON.stringify(msg));
  };

  const newCode = () => {
    for (let i = 0; i < 50; i++) {
      let code = "";
      for (let k = 0; k < 4; k++) code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
      if (!rooms.has(code)) return code;
    }
    return null;
  };

  const playerCount = () => {
    let n = 0;
    for (const room of rooms.values()) n += room.players.length;
    return n;
  };
  // Rooms in use counts as all of them once the player limit is reached, so nobody is told a room is free
  const status = () => {
    const playing = playerCount();
    return { t: "status", rooms: playing >= maxPlayers ? maxRooms : Math.min(rooms.size, maxRooms), maxRooms, playing, maxPlaying: maxPlayers };
  };
  const full = (msg) => ({ ...status(), t: "err", full: true, msg });

  const roster = (room) => {
    const msg = JSON.stringify({ t: "roster", players: room.players.map((p) => ({ slot: p.slot, name: p.name })) });
    for (const p of room.players) send(p, msg);
  };

  const leave = (ws) => {
    const code = ws.room;
    if (!code) return;
    ws.room = null;
    const room = rooms.get(code);
    if (!room) return;
    room.players = room.players.filter((p) => p !== ws);
    if (ws.slot === 0 || room.players.length === 0) {
      // The host runs the match: without them the room ends
      rooms.delete(code);
      for (const p of room.players) {
        p.room = null;
        send(p, { t: "closed", msg: "The host left the match." });
      }
      return;
    }
    if (room.players.length === 1) room.alone = Date.now();
    roster(room);
  };

  wss.on("connection", (ws) => {
    ws.alive = true;
    ws.room = null;
    ws.slot = -1;
    ws.name = "Player";
    ws.tokens = RATE;
    ws.last = Date.now();
    ws.on("pong", () => (ws.alive = true));

    ws.on("message", (raw, isBinary) => {
      // Token bucket: refill by elapsed time, then spend one per message
      const now = Date.now();
      ws.tokens = Math.min(RATE, ws.tokens + ((now - ws.last) / 1000) * RATE);
      ws.last = now;
      // A short burst over the limit only skips messages; far over it (a flood) ends the connection
      if (--ws.tokens < 0) {
        if (ws.tokens < -RATE) return ws.close(1008, "Too many messages");
        return;
      }
      if (isBinary) return;

      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return send(ws, { t: "err", msg: "Bad message" });
      }
      if (!msg || typeof msg.t !== "string") return;

      switch (msg.t) {
        case "ping":
          return send(ws, { t: "pong" });
        case "status":
          return send(ws, status());
        case "host": {
          leave(ws);
          if (rooms.size >= maxRooms || playerCount() >= maxPlayers) return send(ws, full("Every room is in use right now."));
          const code = newCode();
          if (!code) return send(ws, { t: "err", msg: "Could not make a room. Try again." });
          ws.slot = 0;
          ws.name = cleanName(msg.name);
          ws.room = code;
          const room = { players: [ws], alone: now };
          rooms.set(code, room);
          send(ws, { t: "room", code, you: 0 });
          return roster(room);
        }
        case "join": {
          const code = String(msg.code || "").toUpperCase().slice(0, 4);
          const room = rooms.get(code);
          if (!room) return send(ws, { t: "err", msg: "No room with that code." });
          if (room.players.includes(ws)) return send(ws, { t: "err", msg: "You are already in that room." });
          if (room.players.length >= ROOM_SIZE) return send(ws, { t: "err", msg: "That room is full." });
          if (playerCount() >= maxPlayers) return send(ws, full("The server is full right now."));
          leave(ws);
          // The lowest free slot; 0 always belongs to the host
          const used = new Set(room.players.map((p) => p.slot));
          let slot = 1;
          while (used.has(slot)) slot++;
          ws.slot = slot;
          ws.name = cleanName(msg.name);
          ws.room = code;
          room.players.push(ws);
          send(ws, { t: "joined", code, you: slot });
          return roster(room);
        }
        case "leave":
          return leave(ws);
        case "m": {
          const room = ws.room && rooms.get(ws.room);
          if (!room || room.players.length < 2) return;
          const out = JSON.stringify({ t: "m", from: ws.slot, d: msg.d });
          for (const p of room.players) if (p !== ws) send(p, out);
          return;
        }
        default:
          return undefined;
      }
    });

    ws.on("close", () => leave(ws));
    ws.on("error", () => leave(ws));
  });

  // Drop connections that stopped answering, and hosts left alone too long
  const timer = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) {
        ws.terminate();
        continue;
      }
      ws.alive = false;
      ws.ping();
    }
    const now = Date.now();
    for (const [code, room] of rooms) {
      if (room.players.length === 1 && now - room.alone > IDLE_LIMIT) {
        rooms.delete(code);
        room.players[0].room = null;
        send(room.players[0], { t: "closed", msg: "Nobody joined in time." });
      }
    }
  }, HEARTBEAT);
  timer.unref();
  wss.on("close", () => clearInterval(timer));

  return wss;
}
