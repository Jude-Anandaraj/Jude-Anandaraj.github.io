/*
 * Leaderboards for the browser games.
 * Usage in a game page (after config.js):
 *   <script src="../scores.js" data-game="hush"></script>
 * The game calls window.JGRScores.submit(board, value, detail) when a run ends (from its .jslib plugin).
 *
 * Anyone can play. To save a score, the player signs in (or creates an account) in a panel over the game,
 * without leaving it. A score finished while signed out waits in this browser and is saved as soon as
 * they sign in. Signing in here signs them in across the whole site (same "jgr_token" as the React app).
 * The page adds a "Leaderboard" button to its top bar, styled with the page's own colours (--glass etc).
 */
(function () {
  "use strict";
  var me = document.currentScript;
  var GAME = me && me.dataset.game;
  if (!GAME) return;
  var API = String(window.JGR_API_URL || "").replace(/\/$/, "");
  var TOKEN = "jgr_token";
  var PENDING = "jgr_pending_scores";
  var PENDING_DAYS = 7;
  var GAP_MS = 2100; // the server takes one result per board every 2 seconds

  // Boards per game, in display order. "asc" = lower is better (times); "total" = results add up.
  var BOARDS = {
    hush: [{ id: "hush", label: "Best dive", unit: "points" }],
    heatsink: [{ id: "heatsink", label: "Best run", unit: "points" }],
    twinlight: [
      { id: "twinlight-endless", label: "Endless", unit: "stages" },
      { id: "twinlight-meadow", label: "Meadow", unit: "time", asc: true },
      { id: "twinlight-glowcaves", label: "Glowcaves", unit: "time", asc: true },
      { id: "twinlight-sky-ruins", label: "Sky Ruins", unit: "time", asc: true },
      { id: "twinlight-starfall", label: "Starfall", unit: "time", asc: true },
    ],
    ironyard: [
      { id: "ironyard-kills", label: "Career kills", unit: "kills", total: true },
      { id: "ironyard-wins", label: "Match wins", unit: "wins", total: true },
    ],
  };
  var boards = BOARDS[GAME] || [];
  var byId = {};
  boards.forEach(function (b) { byId[b.id] = b; });

  // ---------- storage ----------
  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (e) { return null; }
    return value;
  }
  var token = function () { return store(TOKEN); };
  function readPending() {
    try {
      var list = JSON.parse(store(PENDING) || "[]");
      var cutoff = Date.now() - PENDING_DAYS * 864e5;
      return Array.isArray(list) ? list.filter(function (p) { return p && p.at > cutoff; }) : [];
    } catch (e) { return []; }
  }
  function writePending(list) { store(PENDING, list.length ? JSON.stringify(list) : null); }

  // A best-only board keeps just the best waiting result; total boards keep each match (up to 20)
  function addPending(item) {
    var list = readPending();
    var b = byId[item.board] || {};
    if (!b.total) {
      var old = list.filter(function (p) { return p.board === item.board; })[0];
      if (old && (b.asc ? old.value <= item.value : old.value >= item.value)) return;
      list = list.filter(function (p) { return p.board !== item.board; });
    }
    list.push(item);
    writePending(list.slice(-20));
  }

  // ---------- formatting ----------
  function fmt(value, unit) {
    if (unit === "time") {
      var m = Math.floor(value / 60), s = value - m * 60;
      return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
    }
    var n = Number(value).toLocaleString();
    if (unit === "points") return n;
    return n + " " + (value === 1 ? unit.replace(/s$/, "") : unit);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ordinal(n) {
    var t = n % 100, d = n % 10;
    return n + (t > 10 && t < 14 ? "th" : d === 1 ? "st" : d === 2 ? "nd" : d === 3 ? "rd" : "th");
  }

  // ---------- server ----------
  function api(path, opts) {
    opts = opts || {};
    var headers = {};
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    var t = token();
    if (t && opts.auth !== false) headers.Authorization = "Bearer " + t;
    return fetch(API + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (json) {
        if (!r.ok) {
          var err = new Error(json.message || "Something went wrong");
          err.status = r.status; err.errors = json.errors || {};
          throw err;
        }
        return json.data;
      });
    }, function () {
      var err = new Error("Can't reach the server right now. Your score is kept and will be saved later.");
      err.status = 0;
      throw err;
    });
  }

  // ---------- styles ----------
  var css = document.createElement("style");
  css.textContent = [
    ".jgr-lb{--a:var(--glass,#8fe3cf);--i:var(--ink,#e8f0f0);--d:var(--dim,#8aa);--l:var(--line,#2a3a44);--b:var(--bg,#05080c);--bad:var(--coral,#ff6b5b);font:15px/1.4 Outfit,system-ui,sans-serif;color:var(--i)}",
    ".jgr-lb *{box-sizing:border-box}",
    ".jgr-lb button{font:inherit;color:inherit;cursor:pointer}",
    ".jgr-toasts{position:absolute;top:12px;right:max(12px,env(safe-area-inset-right));z-index:30;display:grid;gap:8px;justify-items:end;pointer-events:none;max-width:min(360px,calc(100% - 24px))}",
    ".jgr-toast{pointer-events:auto;display:flex;align-items:center;gap:12px;padding:10px 12px 10px 14px;border-radius:14px;border:1px solid var(--l);background:color-mix(in srgb,var(--b) 88%,transparent);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 10px 30px #0008;animation:jgr-in .25s ease-out}",
    ".jgr-toast b{display:block;font-weight:600}.jgr-toast small{display:block;color:var(--d);font-size:13px}",
    ".jgr-toast .jgr-dot{width:8px;height:8px;border-radius:50%;background:var(--a);flex:none;box-shadow:0 0 12px var(--a)}",
    ".jgr-toast.save{border-color:color-mix(in srgb,var(--a) 55%,var(--l))}",
    ".jgr-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:34px;padding:0 14px;border-radius:999px;border:1px solid var(--l);background:transparent;font-weight:500;white-space:nowrap}",
    ".jgr-btn:hover{border-color:var(--a)}.jgr-btn:focus-visible,.jgr-lb input:focus-visible,.jgr-tab:focus-visible{outline:2px solid var(--a);outline-offset:2px}",
    ".jgr-btn.primary{background:var(--a);border-color:var(--a);color:var(--b);font-weight:600}.jgr-btn.primary:hover{filter:brightness(1.08)}",
    ".jgr-btn[disabled]{opacity:.6;cursor:default}",
    ".jgr-x{width:34px;height:34px;padding:0;border-radius:50%;border:1px solid var(--l);background:transparent;font-size:18px;line-height:1}",
    ".jgr-scrim{position:absolute;inset:0;z-index:40;display:grid;place-items:center;padding:16px;background:#000a;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:jgr-fade .2s}",
    ".jgr-card{width:min(440px,100%);max-height:100%;overflow:auto;border-radius:20px;border:1px solid var(--l);background:var(--b);box-shadow:0 30px 80px #000c;padding:22px;animation:jgr-in .25s ease-out}",
    ".jgr-card.wide{width:min(560px,100%)}",
    ".jgr-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px}",
    ".jgr-kick{margin:0 0 4px;color:var(--a);font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase}",
    ".jgr-card h2{margin:0;font:800 24px/1.1 Syne,Outfit,sans-serif;letter-spacing:-.01em}",
    ".jgr-card p.jgr-sub{margin:6px 0 0;color:var(--d)}",
    ".jgr-score{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 0 16px;padding:12px 14px;border-radius:14px;border:1px solid color-mix(in srgb,var(--a) 40%,var(--l));background:color-mix(in srgb,var(--a) 8%,transparent)}",
    ".jgr-score span{color:var(--d);font-size:13px}.jgr-score strong{font:800 22px/1 Syne,Outfit,sans-serif;color:var(--a);font-variant-numeric:tabular-nums}",
    ".jgr-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}",
    ".jgr-tab{padding:6px 12px;border-radius:999px;border:1px solid var(--l);background:transparent;color:var(--d);font-size:14px}",
    ".jgr-tab[aria-selected=true]{color:var(--b);background:var(--a);border-color:var(--a);font-weight:600}",
    ".jgr-form{display:grid;gap:12px}",
    ".jgr-field{display:grid;gap:5px}.jgr-field span{font-size:13px;color:var(--d)}",
    ".jgr-lb input{width:100%;height:42px;padding:0 12px;border-radius:12px;border:1px solid var(--l);background:color-mix(in srgb,var(--i) 4%,transparent);color:var(--i);font:inherit}",
    ".jgr-lb input[aria-invalid=true]{border-color:var(--bad)}",
    ".jgr-err{color:var(--bad);font-size:13px;min-height:0}",
    ".jgr-note{margin:2px 0 0;color:var(--d);font-size:13px}",
    ".jgr-row2{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:4px}",
    ".jgr-link{border:0;background:none;padding:0;color:var(--a);text-decoration:underline;text-underline-offset:3px}",
    ".jgr-table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}",
    ".jgr-table td{padding:9px 6px;border-top:1px solid var(--l)}",
    ".jgr-table td.r{width:44px;color:var(--d)}.jgr-table td.v{text-align:right;font-weight:600}",
    ".jgr-table td small{display:block;color:var(--d);font-size:12px;font-weight:400}",
    ".jgr-table tr.you td{background:color-mix(in srgb,var(--a) 12%,transparent)}.jgr-table tr.you td:first-child{border-radius:10px 0 0 10px}.jgr-table tr.you td:last-child{border-radius:0 10px 10px 0}",
    ".jgr-table tr.gap td{padding:2px;border:0;text-align:center;color:var(--d)}",
    ".jgr-medal{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;font-size:12px;font-weight:700;color:var(--b)}",
    ".jgr-empty{padding:26px 8px;text-align:center;color:var(--d)}",
    ".jgr-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:16px;padding-top:14px;border-top:1px solid var(--l)}",
    ".jgr-foot a{color:var(--a)}",
    ".jgr-spin{width:16px;height:16px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:jgr-rot .7s linear infinite}",
    "@keyframes jgr-in{from{opacity:0;transform:translateY(-6px)}}@keyframes jgr-fade{from{opacity:0}}@keyframes jgr-rot{to{transform:rotate(1turn)}}",
    "@media (prefers-reduced-motion:reduce){.jgr-toast,.jgr-card,.jgr-scrim{animation:none}.jgr-spin{animation-duration:2s}}",
  ].join("\n");
  document.head.appendChild(css);

  // ---------- mount ----------
  var host = document.querySelector("main") || document.body;
  if (getComputedStyle(host).position === "static") host.style.position = "relative";
  var root = document.createElement("div");
  root.className = "jgr-lb";
  host.appendChild(root);
  var toasts = document.createElement("div");
  toasts.className = "jgr-toasts";
  toasts.setAttribute("aria-live", "polite");
  root.appendChild(toasts);

  // Keys typed in these panels belong to the panel, not the game underneath. Unity listens for keys on
  // the window and swallows them, so this listener is added first (this script loads before the game) and
  // in the capture phase: it stops the event from reaching Unity. Typing still works, because stopping
  // propagation does not cancel the key's default action (the character, or Enter submitting the form).
  ["keydown", "keyup", "keypress"].forEach(function (type) {
    window.addEventListener(type, function (e) {
      if (modal && e.key === "Escape") {
        if (type === "keydown") close();
        e.stopImmediatePropagation();
        return;
      }
      if (!root.contains(e.target)) return;
      e.stopImmediatePropagation();
    }, true);
  });

  function icon(path) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + "</svg>";
  }
  var TROPHY = '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>';

  // "Leaderboard" in the top bar, before Fullscreen
  var header = document.querySelector("header");
  if (header && boards.length) {
    var openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.id = "jgr-lb-open";
    openBtn.setAttribute("aria-label", "Leaderboard");
    openBtn.innerHTML = icon(TROPHY) + '<span class="label">Leaderboard</span>';
    openBtn.addEventListener("click", function () { openBoard(); });
    var fs = document.getElementById("fs");
    var group = document.createElement("span");
    group.style.cssText = "display:inline-flex;gap:8px";
    if (fs) { fs.parentNode.insertBefore(group, fs); group.appendChild(openBtn); group.appendChild(fs); }
    else header.appendChild(openBtn);
  }

  // ---------- toasts ----------
  function toast(title, sub, opts) {
    opts = opts || {};
    var el = document.createElement("div");
    el.className = "jgr-toast" + (opts.save ? " save" : "");
    el.innerHTML = '<span class="jgr-dot"></span><div><b>' + esc(title) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</div>";
    if (opts.action) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "jgr-btn primary";
      b.textContent = opts.action;
      b.addEventListener("click", function () { el.remove(); opts.onAction(); });
      el.appendChild(b);
    }
    if (opts.id) {
      var old = toasts.querySelector('[data-id="' + opts.id + '"]');
      if (old) old.remove();
      el.dataset.id = opts.id;
    }
    toasts.appendChild(el);
    while (toasts.children.length > 3) toasts.firstChild.remove();
    setTimeout(function () { el.remove(); }, opts.ms || 6000);
    return el;
  }

  // ---------- saving ----------
  var flushing = false;

  function submit(board, value, detail) {
    var b = byId[board];
    if (!b || typeof value !== "number" || !isFinite(value) || value <= 0) return;
    addPending({ board: board, value: value, detail: String(detail || "").slice(0, 40), at: Date.now() });
    if (token()) flush();
    else askToSave();
  }

  function askToSave() {
    var list = readPending();
    if (!list.length) return;
    var last = list[list.length - 1], b = byId[last.board] || { unit: "points", label: "" };
    var what = list.length > 1 ? list.length + " results" : fmt(last.value, b.unit) + (boards.length > 1 ? " on " + b.label : "");
    toast("Save " + what + " to the leaderboard?", "Sign in or create a free account. Your score waits here.", {
      id: "ask", action: "Sign in", onAction: function () { openAuth("signin"); }, ms: 12000,
    });
  }

  // Sends every waiting result, one board at a time (total boards one match at a time)
  function flush() {
    if (flushing || !token()) return;
    var list = readPending();
    if (!list.length) return;
    flushing = true;
    var item = list[0];
    api("/api/scores", { method: "POST", body: { board: item.board, value: item.value, detail: item.detail } })
      .then(function (d) {
        writePending(readPending().filter(function (p) { return !(p.board === item.board && p.at === item.at); }));
        announce(item, d);
        return true;
      }, function (err) {
        if (err.status === 401) {
          store(TOKEN, null);
          toast("Your session ended", "Sign in again to save your score.", { id: "ask", action: "Sign in", onAction: function () { openAuth("signin"); } });
          return false;
        }
        if (err.status === 400 || err.status === 404) {
          // Not a result the board accepts: drop it so it is not retried forever
          writePending(readPending().filter(function (p) { return p.at !== item.at; }));
          return true;
        }
        if (err.status === 0) toast("Score kept for later", err.message, { id: "offline" });
        return err.status === 429 ? true : false;
      })
      .then(function (goOn) {
        flushing = false;
        if (goOn && readPending().length) setTimeout(flush, GAP_MS);
      });
  }

  function announce(item, d) {
    var b = byId[item.board];
    var place = ordinal(d.rank) + " of " + d.count;
    if (b.total) {
      toast(b.label + ": " + fmt(d.best, b.unit), "Saved. You're " + place + ".", { save: true, id: "s-" + item.board });
    } else if (d.improved) {
      toast((d.previous == null ? "On the leaderboard" : "New best") + " · " + fmt(d.best, b.unit), (boards.length > 1 ? b.label + ", " : "") + place, { save: true, id: "s-" + item.board });
    } else {
      toast("Saved · best " + fmt(d.best, b.unit), "This run: " + fmt(item.value, b.unit) + ". You're " + place + ".", { save: true, id: "s-" + item.board });
    }
    if (modal && modal.kind === "board") loadBoard(modal.board);
  }

  // ---------- panels ----------
  var modal = null;

  function close() {
    if (!modal) return;
    modal.el.remove();
    modal = null;
    var canvas = document.querySelector("canvas");
    if (canvas) canvas.focus();
  }

  function openPanel(kind, html, wide) {
    close();
    if (document.pointerLockElement) document.exitPointerLock();
    var scrim = document.createElement("div");
    scrim.className = "jgr-scrim";
    scrim.innerHTML = '<div class="jgr-card' + (wide ? " wide" : "") + '" role="dialog" aria-modal="true">' + html + "</div>";
    scrim.addEventListener("pointerdown", function (e) { if (e.target === scrim) close(); });
    root.appendChild(scrim);
    var x = scrim.querySelector(".jgr-x");
    if (x) x.addEventListener("click", close);
    modal = { kind: kind, el: scrim };
    return scrim;
  }

  var X = '<button type="button" class="jgr-x" aria-label="Close">&times;</button>';

  function openAuth(mode) {
    var list = readPending();
    var last = list[list.length - 1];
    var lb = last && byId[last.board];
    var scoreBox = last
      ? '<div class="jgr-score"><span>Waiting to be saved' + (boards.length > 1 ? " · " + esc(lb.label) : "") + (list.length > 1 ? " (+" + (list.length - 1) + " more)" : "") + "</span><strong>" + esc(fmt(last.value, lb.unit)) + "</strong></div>"
      : "";
    var up = mode === "signup";
    var el = openPanel("auth",
      '<div class="jgr-head"><div><p class="jgr-kick">JGR Studios account</p><h2>' + (up ? "Create your account" : "Sign in to save") + '</h2><p class="jgr-sub">' +
      (up ? "Free, and it works across every game on the site." : "Keep your scores on the leaderboard.") + "</p></div>" + X + "</div>" +
      scoreBox +
      '<div class="jgr-tabs" role="tablist"><button type="button" role="tab" class="jgr-tab" data-m="signin" aria-selected="' + !up + '">Sign in</button><button type="button" role="tab" class="jgr-tab" data-m="signup" aria-selected="' + up + '">Create account</button></div>' +
      '<form class="jgr-form" novalidate>' +
      (up ? '<label class="jgr-field"><span>Name</span><input name="name" autocomplete="name" required maxlength="80"></label>' : "") +
      '<label class="jgr-field"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>' +
      '<label class="jgr-field"><span>Password</span><input name="password" type="password" autocomplete="' + (up ? "new-password" : "current-password") + '" required></label>' +
      (up ? '<p class="jgr-note">At least 8 characters, with a letter and a number. Leaderboards show your first name and last initial only.</p>' : "") +
      '<p class="jgr-err" role="alert"></p>' +
      '<button type="submit" class="jgr-btn primary" style="height:44px">' + (up ? "Create account and save" : "Sign in and save") + "</button>" +
      "</form>");
    el.querySelectorAll(".jgr-tab").forEach(function (t) {
      t.addEventListener("click", function () { openAuth(t.dataset.m); });
    });
    var form = el.querySelector("form");
    var err = el.querySelector(".jgr-err");
    var btn = form.querySelector("button[type=submit]");
    setTimeout(function () { var f = form.querySelector("input"); if (f) f.focus(); }, 30);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = {};
      form.querySelectorAll("input").forEach(function (i) { v[i.name] = i.value; i.removeAttribute("aria-invalid"); });
      err.textContent = "";
      var label = btn.textContent;
      btn.disabled = true;
      btn.innerHTML = '<span class="jgr-spin"></span> ' + (up ? "Creating account" : "Signing in");
      var slow = setTimeout(function () { err.style.color = "var(--d)"; err.textContent = "Waking the server up. This can take up to a minute the first time."; }, 4000);
      var signin = function () {
        return api("/auth/signin", { method: "POST", body: { email: v.email, password: v.password }, auth: false });
      };
      (up ? api("/auth/signup", { method: "POST", body: { name: v.name, email: v.email, password: v.password }, auth: false }).then(signin) : signin())
        .then(function (d) {
          clearTimeout(slow);
          store(TOKEN, d.token);
          close();
          toast("Signed in as " + (d.user && d.user.name ? d.user.name.split(" ")[0] : "you"), readPending().length ? "Saving your score…" : "Your next scores will be saved.", { id: "ask" });
          flush();
        }, function (ex) {
          clearTimeout(slow);
          btn.disabled = false;
          btn.textContent = label;
          err.style.color = "";
          var fields = ex.errors || {};
          var firstField = Object.keys(fields)[0];
          err.textContent = firstField ? fields[firstField] : ex.message;
          Object.keys(fields).forEach(function (k) {
            var i = form.querySelector('[name="' + k + '"]');
            if (i) i.setAttribute("aria-invalid", "true");
          });
        });
    });
  }

  function openBoard(id) {
    id = id || (boards[0] && boards[0].id);
    var tabs = boards.length > 1
      ? '<div class="jgr-tabs" role="tablist">' + boards.map(function (b) {
          return '<button type="button" role="tab" class="jgr-tab" data-b="' + b.id + '" aria-selected="' + (b.id === id) + '">' + esc(b.label) + "</button>";
        }).join("") + "</div>"
      : "";
    var signedIn = !!token();
    var el = openPanel("board",
      '<div class="jgr-head"><div><p class="jgr-kick">Leaderboard</p><h2>' + esc(document.title) + "</h2></div>" + X + "</div>" +
      tabs + '<div class="jgr-body"><div class="jgr-empty"><span class="jgr-spin" style="display:inline-block"></span></div></div>' +
      '<div class="jgr-foot">' +
      (signedIn
        ? '<span class="jgr-note">Signed in. Your scores save when a run ends. <button type="button" class="jgr-link" data-act="out">Sign out</button></span>'
        : '<span class="jgr-note">Sign in to put your scores here.</span><button type="button" class="jgr-btn primary" data-act="in">Sign in</button>') +
      '<a href="../../leaderboard/' + GAME + '/" target="_blank" rel="noopener">Full leaderboard &rarr;</a></div>', true);
    modal.board = id;
    el.querySelectorAll(".jgr-tab").forEach(function (t) {
      t.addEventListener("click", function () {
        el.querySelectorAll(".jgr-tab").forEach(function (o) { o.setAttribute("aria-selected", String(o === t)); });
        modal.board = t.dataset.b;
        loadBoard(t.dataset.b);
      });
    });
    var inBtn = el.querySelector('[data-act="in"]');
    if (inBtn) inBtn.addEventListener("click", function () { openAuth("signin"); });
    var outBtn = el.querySelector('[data-act="out"]');
    if (outBtn) outBtn.addEventListener("click", function () {
      store(TOKEN, null);
      api("/auth/signout", { auth: false }).catch(function () {});
      openBoard(modal && modal.board);
    });
    loadBoard(id);
  }

  var MEDALS = ["#f5c84c", "#cfd6de", "#d99a5b"];

  function loadBoard(id) {
    if (!modal || modal.kind !== "board") return;
    var body = modal.el.querySelector(".jgr-body");
    var b = byId[id];
    api("/api/scores/" + id + "?limit=10").then(function (d) {
      if (!modal || modal.board !== id) return;
      if (!d.entries.length) {
        body.innerHTML = '<div class="jgr-empty">No scores yet. Finish a run and be the first on the board.</div>';
        return;
      }
      var rows = d.entries.map(function (e) { return line(e, b); }).join("");
      if (d.me && d.entries.every(function (e) { return !e.you; })) {
        rows += '<tr class="gap"><td colspan="3">&middot;&middot;&middot;</td></tr>' + line(d.me, b);
      }
      body.innerHTML = '<table class="jgr-table"><tbody>' + rows + "</tbody></table>" +
        '<p class="jgr-note" style="margin-top:10px">' + d.count + (d.count === 1 ? " player" : " players") + (b.asc ? " · fastest time wins" : b.total ? " · added up over every match" : "") + "</p>";
    }, function (err) {
      if (!modal || modal.board !== id) return;
      body.innerHTML = '<div class="jgr-empty">' + esc(err.status === 0 ? "Can't reach the leaderboard right now. Try again in a moment." : err.message) + "</div>";
    });
  }

  function line(e, b) {
    var r = e.rank <= 3 ? '<span class="jgr-medal" style="background:' + MEDALS[e.rank - 1] + '">' + e.rank + "</span>" : e.rank;
    return '<tr' + (e.you ? ' class="you"' : "") + '><td class="r">' + r + "</td><td>" + esc(e.name) + (e.you ? " (you)" : "") +
      (e.detail ? "<small>" + esc(e.detail) + "</small>" : "") + '</td><td class="v">' + esc(fmt(e.value, b.unit)) + "</td></tr>";
  }

  // Fullscreen the whole game area (not only the canvas), so these panels stay visible in fullscreen
  var fsBtn = document.getElementById("fs");
  if (fsBtn && host.requestFullscreen) {
    fsBtn.addEventListener("click", function (e) {
      e.stopImmediatePropagation();
      if (document.fullscreenElement) document.exitFullscreen();
      else host.requestFullscreen().catch(function () {});
    }, true);
  }

  window.JGRScores = { submit: submit, open: openBoard, signIn: function () { openAuth("signin"); } };

  // Anything left from an earlier visit (saved when the player signs in)
  setTimeout(function () {
    if (!readPending().length) return;
    if (token()) flush();
    else askToSave();
  }, 4000);
})();
