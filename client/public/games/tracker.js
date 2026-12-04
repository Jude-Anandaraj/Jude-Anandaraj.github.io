/*
 * Play tracker for the browser games. Counts a play when the game has loaded, then checks in
 * every 30 seconds while the tab is visible, so the admin Games tab can show who is playing now.
 * Usage in a game page:
 *   <script src="../config.js"></script>
 *   <script src="../tracker.js" data-game="hush"></script>
 *   ... once the game has loaded: window.JGRTracker.start();
 * No personal data: a visitor is a random id kept in this browser. Signed-in members are linked to their account.
 */
(function () {
  var game = document.currentScript && document.currentScript.dataset.game;
  var api = String(window.JGR_API_URL || "").replace(/\/$/, "");
  var EVERY_MS = 30 * 1000;
  var RESTART_AFTER_MS = 5 * 60 * 1000; // hidden for longer than this -> a new play

  function storage(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) {
      return null;
    }
    return value;
  }

  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
  }

  var visitorId = storage("jgr_visitor") || storage("jgr_visitor", newId());
  var playId = null;
  var timer = null;
  var hiddenAt = 0;
  var starting = false;

  function post(path, body, withToken) {
    var headers = { "Content-Type": "text/plain" };
    var token = withToken && storage("jgr_token");
    if (token) headers.Authorization = "Bearer " + token;
    return fetch(api + path, { method: "POST", headers: headers, body: JSON.stringify(body), keepalive: true });
  }

  function start() {
    if (!game || starting) return;
    starting = true;
    post("/api/plays", { game: game, visitorId: visitorId }, true)
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (json) {
        playId = json && json.data ? json.data.id : null;
        if (playId && !timer) timer = setInterval(tick, EVERY_MS);
      })
      .catch(function () {})
      .then(function () {
        starting = false;
      });
  }

  function ping() {
    if (!playId) return;
    post("/api/plays/" + playId + "/ping", { visitorId: visitorId })
      .then(function (r) {
        // The server ended this session (quiet too long): count a new play
        if (r.status === 404 || r.status === 410) {
          playId = null;
          start();
        }
      })
      .catch(function () {});
  }

  function tick() {
    if (!document.hidden) ping();
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      hiddenAt = Date.now();
      ping();
    } else if (playId || hiddenAt) {
      if (Date.now() - hiddenAt > RESTART_AFTER_MS) {
        playId = null;
        start();
      } else ping();
    }
  });
  window.addEventListener("pagehide", ping);

  window.JGRTracker = { start: start };
})();
