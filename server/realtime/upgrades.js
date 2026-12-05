/*
 * Several WebSocket relays share one HTTP server, each on its own path. A WebSocketServer given the
 * HTTP server directly refuses every upgrade on a path that is not its own, so the relays run with
 * `noServer` and this one listener hands each upgrade to the relay for its path.
 */

const routes = new WeakMap(); // http server -> Map(path -> WebSocketServer)

/**
 * @param {import("node:http").Server} server
 * @param {string} path
 * @param {import("ws").WebSocketServer} wss - created with { noServer: true }
 */
export function routeUpgrades(server, path, wss) {
  let table = routes.get(server);
  if (!table) {
    table = new Map();
    routes.set(server, table);
    server.on("upgrade", (req, socket, head) => {
      const url = req.url || "";
      const q = url.indexOf("?");
      const target = table.get(q === -1 ? url : url.slice(0, q));
      if (!target) {
        socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
        return;
      }
      target.handleUpgrade(req, socket, head, (ws) => target.emit("connection", ws, req));
    });
  }
  table.set(path, wss);
}
