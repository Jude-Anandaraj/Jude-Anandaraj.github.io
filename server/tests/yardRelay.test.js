/*
 * Tests for the Ironyard room relay, and for running it beside the Heatsink relay (no database needed):   npm test
 */
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import WebSocket from "ws";
import { attachHeatRelay } from "../realtime/heatRelay.js";
import { attachYardRelay } from "../realtime/yardRelay.js";

const ORIGIN = "https://example.test";
let server;
let base;

before(async () => {
  server = http.createServer();
  attachHeatRelay(server, { origins: [ORIGIN] });
  attachYardRelay(server, { origins: [ORIGIN] });
  await new Promise((resolve) => server.listen(0, resolve));
  base = `ws://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

function client(path = "/yard", headers = {}) {
  const ws = new WebSocket(base + path, { headers });
  const inbox = [];
  const waiting = [];
  ws.on("message", (raw) => {
    const msg = JSON.parse(raw.toString());
    const w = waiting.shift();
    if (w) w(msg);
    else inbox.push(msg);
  });
  return {
    ws,
    open: () => new Promise((resolve, reject) => { ws.once("open", resolve); ws.once("error", reject); }),
    send: (msg) => ws.send(JSON.stringify(msg)),
    next: () => (inbox.length ? Promise.resolve(inbox.shift()) : new Promise((resolve) => waiting.push(resolve))),
    /** The next message of type t, skipping others. */
    async until(t) { for (;;) { const m = await this.next(); if (m.t === t) return m; } },
  };
}

describe("Ironyard relay", () => {
  test("a short burst over the rate limit is skipped, but a flood ends the connection", async () => {
    const burst = client(), flood = client();
    await Promise.all([burst.open(), flood.open()]);
    // 140 a second is allowed: 200 at once goes over, so some are skipped, and the player stays connected
    for (let i = 0; i < 200; i++) burst.send({ t: "status" });
    await new Promise((r) => setTimeout(r, 700)); // the allowance refills over time
    burst.send({ t: "host", name: "Still here" });
    assert.equal((await burst.until("room")).t, "room");
    assert.equal(burst.ws.readyState, WebSocket.OPEN);
    // Far more than twice the limit at once is a flood
    const closed = new Promise((resolve) => flood.ws.once("close", (code) => resolve(code)));
    for (let i = 0; i < 400; i++) flood.send({ t: "status" });
    assert.equal(await closed, 1008);
    burst.ws.close();
  });

  test("a host and two friends share a room, see the roster and every message", async () => {
    const host = client(), a = client("/yard", { Origin: ORIGIN }), b = client();
    await Promise.all([host.open(), a.open(), b.open()]);

    host.send({ t: "host", name: "Hosty<>" });
    const room = await host.next();
    assert.equal(room.t, "room");
    assert.equal(room.you, 0);
    assert.match(room.code, /^[A-Z]{4}$/);
    assert.deepEqual((await host.until("roster")).players, [{ slot: 0, name: "Hosty" }]);

    a.send({ t: "join", code: room.code.toLowerCase(), name: "Ana" });
    assert.deepEqual(await a.next(), { t: "joined", code: room.code, you: 1 });
    b.send({ t: "join", code: room.code, name: "Ben" });
    assert.equal((await b.next()).you, 2);
    const full = await b.until("roster");
    assert.deepEqual(full.players.map((p) => p.slot), [0, 1, 2]);

    a.send({ t: "m", d: { k: "st", a: 3, f: [1, 2] } });
    assert.deepEqual(await host.until("m"), { t: "m", from: 1, d: { k: "st", a: 3, f: [1, 2] } });
    assert.deepEqual(await b.until("m"), { t: "m", from: 1, d: { k: "st", a: 3, f: [1, 2] } });

    // A friend leaves: the others get a new roster; their slot is reused by the next to join
    a.ws.close();
    assert.deepEqual((await host.until("roster")).players.map((p) => p.slot), [0, 2]);
    const c = client();
    await c.open();
    c.send({ t: "join", code: room.code, name: "Cy" });
    assert.equal((await c.next()).you, 1);

    // The host leaves: the room closes for everyone
    host.ws.close();
    assert.equal((await b.until("closed")).t, "closed");
    assert.equal((await c.until("closed")).t, "closed");
    b.ws.close(); c.ws.close();
  });

  test("a room holds eight players at most, and missing rooms are refused", async () => {
    const host = client();
    await host.open();
    host.send({ t: "host", name: "H" });
    const { code } = await host.next();
    const others = [];
    for (let i = 0; i < 7; i++) {
      const p = client();
      await p.open();
      p.send({ t: "join", code, name: "P" + i });
      assert.equal((await p.next()).t, "joined");
      others.push(p);
    }
    const late = client();
    await late.open();
    late.send({ t: "join", code, name: "Late" });
    const err = await late.next();
    assert.equal(err.t, "err");
    assert.match(err.msg, /full/);
    late.send({ t: "join", code: "ZZZZ" });
    assert.equal((await late.next()).t, "err");
    for (const x of [host, late, ...others]) x.ws.close();
  });

  test("the Heatsink relay still works beside it, and unknown paths are refused", async () => {
    const h = client("/heat");
    await h.open();
    h.send({ t: "host" });
    assert.equal((await h.next()).t, "room");
    h.ws.close();
    const outcome = await new Promise((resolve) => {
      const s = new WebSocket(base + "/nowhere");
      s.once("open", () => resolve("open"));
      s.once("error", () => resolve("refused"));
    });
    assert.equal(outcome, "refused");
  });

  test("status counts free rooms, and a full server refuses new rooms and players until one ends", async () => {
    // A small server of its own: two rooms, three players
    const small = http.createServer();
    attachYardRelay(small, { maxRooms: 2, maxPlayers: 3 });
    await new Promise((resolve) => small.listen(0, resolve));
    const url = `ws://127.0.0.1:${small.address().port}/yard`;
    const at = () => {
      const ws = new WebSocket(url);
      const inbox = [], waiting = [];
      ws.on("message", (raw) => { const m = JSON.parse(raw.toString()); const w = waiting.shift(); if (w) w(m); else inbox.push(m); });
      return {
        ws,
        open: () => new Promise((resolve, reject) => { ws.once("open", resolve); ws.once("error", reject); }),
        send: (msg) => ws.send(JSON.stringify(msg)),
        next: () => (inbox.length ? Promise.resolve(inbox.shift()) : new Promise((resolve) => waiting.push(resolve))),
        async until(t) { for (;;) { const m = await this.next(); if (m.t === t || m.t === "err") return m; } },
      };
    };
    const look = at(), h1 = at(), h2 = at(), j = at(), late = at();
    await Promise.all([look, h1, h2, j, late].map((c) => c.open()));

    look.send({ t: "status" });
    assert.deepEqual(await look.next(), { t: "status", rooms: 0, maxRooms: 2, playing: 0, maxPlaying: 3 });

    h1.send({ t: "host", name: "A" });
    const { code } = await h1.until("room");
    h2.send({ t: "host", name: "B" });
    await h2.until("room");
    look.send({ t: "status" });
    assert.deepEqual(await look.until("status"), { t: "status", rooms: 2, maxRooms: 2, playing: 2, maxPlaying: 3 });

    // Every room taken: a third host is refused with the counts
    late.send({ t: "host", name: "C" });
    const refused = await late.until("err");
    assert.equal(refused.full, true);
    assert.equal(refused.rooms, 2);

    // One more player fills the server; after that even a room with space refuses a joiner
    j.send({ t: "join", code, name: "J" });
    assert.equal((await j.until("joined")).t, "joined");
    late.send({ t: "join", code, name: "C" });
    const noSpace = await late.until("err");
    assert.equal(noSpace.full, true);
    assert.equal(noSpace.playing, 3);

    // A room ends: one is free again
    h2.ws.close();
    await new Promise((resolve) => setTimeout(resolve, 100));
    look.send({ t: "status" });
    assert.deepEqual(await look.until("status"), { t: "status", rooms: 1, maxRooms: 2, playing: 2, maxPlaying: 3 });

    for (const c of [look, h1, j, late]) c.ws.close();
    await new Promise((resolve) => small.close(resolve));
  });

  test("a browser on an unknown site cannot connect", async () => {
    const outcome = await new Promise((resolve) => {
      const s = new WebSocket(base + "/yard", { headers: { Origin: "https://elsewhere.test" } });
      s.once("open", () => resolve("open"));
      s.once("error", () => resolve("refused"));
    });
    assert.equal(outcome, "refused");
  });
});
