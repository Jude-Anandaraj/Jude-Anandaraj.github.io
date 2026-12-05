/*
 * Tests for the Heatsink duel relay (no database needed):   npm test
 */
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import WebSocket from "ws";
import { attachHeatRelay } from "../realtime/heatRelay.js";

const ORIGIN = "https://example.test";
let server;
let url;

before(async () => {
  server = http.createServer();
  attachHeatRelay(server, { origins: [ORIGIN] });
  await new Promise((resolve) => server.listen(0, resolve));
  url = `ws://127.0.0.1:${server.address().port}/heat`;
});

after(() => new Promise((resolve) => server.close(resolve)));

/** Opens a client and collects its messages, so a test can wait for the next one. */
function client(headers = {}) {
  const ws = new WebSocket(url, { headers });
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
  };
}

describe("Heatsink relay", () => {
  test("a host gets a code, a rival joins, and messages pass between them", async () => {
    const host = client();
    const rival = client({ Origin: ORIGIN });
    await Promise.all([host.open(), rival.open()]);

    host.send({ t: "host" });
    const room = await host.next();
    assert.equal(room.t, "room");
    assert.match(room.code, /^[A-Z]{4}$/);

    rival.send({ t: "join", code: room.code.toLowerCase() });
    const [a, b] = await Promise.all([host.next(), rival.next()]);
    assert.deepEqual([a.t, a.you, b.t, b.you], ["start", 0, "start", 1]);
    assert.equal(a.seed, b.seed);

    host.send({ t: "m", d: { k: "s", x: 1.5 } });
    assert.deepEqual(await rival.next(), { t: "m", d: { k: "s", x: 1.5 } });
    rival.send({ t: "m", d: { k: "hit", dmg: 1 } });
    assert.deepEqual(await host.next(), { t: "m", d: { k: "hit", dmg: 1 } });

    rival.ws.close();
    assert.equal((await host.next()).t, "left");
    host.ws.close();
  });

  test("joining a missing or full room is refused", async () => {
    const a = client(), b = client(), c = client();
    await Promise.all([a.open(), b.open(), c.open()]);
    c.send({ t: "join", code: "ZZZZ" });
    assert.equal((await c.next()).t, "err");

    a.send({ t: "host" });
    const { code } = await a.next();
    b.send({ t: "join", code });
    await Promise.all([a.next(), b.next()]);
    c.send({ t: "join", code });
    const full = await c.next();
    assert.equal(full.t, "err");
    assert.match(full.msg, /full/);
    for (const x of [a, b, c]) x.ws.close();
  });

  test("a browser on an unknown site cannot connect", async () => {
    const stranger = new WebSocket(url, { headers: { Origin: "https://elsewhere.test" } });
    const outcome = await new Promise((resolve) => {
      stranger.once("open", () => resolve("open"));
      stranger.once("error", () => resolve("refused"));
    });
    assert.equal(outcome, "refused");
  });
});
