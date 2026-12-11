import crypto from "node:crypto";
import { WebSocketServer } from "ws";
import { routeUpgrades } from "./upgrades.js";

/*
 * Heatsink online duels: a small WebSocket relay at /heat.
 *
 * One player hosts and gets a 4-letter room code; a second player joins with it.
 * After that the server simply passes each player's messages to the other one.
 * It keeps no game state and stores nothing.
 *
 *   client -> server   { t: "host" }                  server -> client   { t: "room", code }
 *                      { t: "join", code }                               { t: "start", you: 0|1, seed }
 *                      { t: "m", d: <anything> }                         { t: "m", d }   (from the other player)
 *                      { t: "ping" }                                     { t: "pong" }
 *                                                                        { t: "left" }   (the other player went)
 *                                                                        { t: "err", msg }
 */

const PATH = "/heat";
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ"; // no I, L or O, so codes are easy to read out
const MAX_ROOMS = 500;
const MAX_MESSAGE = 2048; // bytes
const RATE = 90; // messages per second per player, with a burst of the same size
const WAIT_LIMIT = 10 * 60 * 1000; // a host waits at most 10 minutes for a rival
const HEARTBEAT = 30 * 1000;

/**
 * Attaches the relay to an existing HTTP server.
 * @param {import("node:http").Server} server
 * @param {{ origins?: string[] }} options - browser origins allowed to connect. Clients that send no
 *   Origin header (the desktop build) are always allowed.
 * @returns {WebSocketServer}
 */
export function attachHeatRelay(server, { origins = [] } = {}) {
  const allowed = new Set(origins.map((o) => o.trim()).filter(Boolean));
  const rooms = new Map(); // code -> { players: [ws, ws?], created }

  const wss = new WebSocketServer({
    noServer: true,
    path: PATH,
    maxPayload: MAX_MESSAGE,
    verifyClient: ({ origin }) => !origin || allowed.has(origin),
  });
  routeUpgrades(server, PATH, wss);

  const send = (ws, msg) => {
    if (ws && ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  };

  const newCode = () => {
    for (let i = 0; i < 50; i++) {
      let code = "";
      for (let k = 0; k < 4; k++) code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
      if (!rooms.has(code)) return code;
    }
    return null;
  };

  const leave = (ws) => {
    const code = ws.room;
    if (!code) return;
    ws.room = null;
    const room = rooms.get(code);
    if (!room) return;
    const other = room.players.find((p) => p !== ws);
    rooms.delete(code);
    if (other) {
      other.room = null;
      send(other, { t: "left" });
    }
  };

  wss.on("connection", (ws) => {
    ws.alive = true;
    ws.room = null;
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
        case "host": {
          leave(ws);
          if (rooms.size >= MAX_ROOMS) return send(ws, { t: "err", msg: "The server is full. Try again soon." });
          const code = newCode();
          if (!code) return send(ws, { t: "err", msg: "Could not make a room. Try again." });
          rooms.set(code, { players: [ws], created: now });
          ws.room = code;
          return send(ws, { t: "room", code });
        }
        case "join": {
          const code = String(msg.code || "").toUpperCase().slice(0, 4);
          const room = rooms.get(code);
          if (!room) return send(ws, { t: "err", msg: "No room with that code." });
          if (room.players.length >= 2) return send(ws, { t: "err", msg: "That room is full." });
          if (room.players[0] === ws) return send(ws, { t: "err", msg: "That is your own room." });
          leave(ws);
          room.players.push(ws);
          ws.room = code;
          const seed = crypto.randomInt(1, 1_000_000);
          send(room.players[0], { t: "start", you: 0, seed });
          return send(ws, { t: "start", you: 1, seed });
        }
        case "leave":
          return leave(ws);
        case "m": {
          const room = ws.room && rooms.get(ws.room);
          if (!room || room.players.length < 2) return;
          const other = room.players.find((p) => p !== ws);
          return send(other, { t: "m", d: msg.d });
        }
        default:
          return undefined;
      }
    });

    ws.on("close", () => leave(ws));
    ws.on("error", () => leave(ws));
  });

  // Drop connections that stopped answering, and hosts that waited too long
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
      if (room.players.length < 2 && now - room.created > WAIT_LIMIT) {
        rooms.delete(code);
        room.players[0].room = null;
        send(room.players[0], { t: "err", msg: "Nobody joined in time." });
      }
    }
  }, HEARTBEAT);
  timer.unref();
  wss.on("close", () => clearInterval(timer));

  return wss;
}
