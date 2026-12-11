/*
 * One place for every call to the Express backend.
 * - Uses relative URLs (/api, /auth). In development Vite proxies them to
 *   http://localhost:3000; set VITE_API_URL to point at another backend.
 * - Sends the HttpOnly auth cookie with credentials: "include".
 * - When the site runs on another domain than the API (GitHub Pages + Render), browsers do not
 *   send that cookie, so the token from sign-in is also kept in localStorage and sent as
 *   "Authorization: Bearer". The server accepts either.
 * - Throws ApiError with the server message and field errors.
 */
const BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const TOKEN_KEY = "jgr_token";

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage blocked: the cookie still works on the same domain */
    }
  },
};

function authHeaders() {
  const token = tokenStore.get();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      credentials: "include",
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...authHeaders() },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Is the backend running?");
  }

  let json = null;
  try {
    json = await response.json();
  } catch {
    json = null;
  }

  if (!response.ok) {
    const message = json?.message || `Request failed (${response.status})`;
    // Tell the auth context the session is gone (expired or invalid token)
    if (response.status === 401 && !path.startsWith("/auth/signin")) {
      tokenStore.set(null);
      if (!path.startsWith("/auth/me")) window.dispatchEvent(new CustomEvent("auth:expired"));
    }
    throw new ApiError(response.status, message, json?.errors || {});
  }
  return json;
}

/** list / read / create / update / remove for one REST collection */
function resource(name) {
  const base = `/api/${name}`;
  return {
    list: () => request(base).then((r) => r.data),
    read: (id) => request(`${base}/${id}`).then((r) => r.data),
    create: (data) => request(base, { method: "POST", body: data }),
    update: (id, data) => request(`${base}/${id}`, { method: "PUT", body: data }),
    remove: (id) => request(`${base}/${id}`, { method: "DELETE" }),
  };
}

const api = {
  auth: {
    signup: (data) => request("/auth/signup", { method: "POST", body: data }),
    signin: (data) =>
      request("/auth/signin", { method: "POST", body: data }).then((r) => {
        tokenStore.set(r.data?.token);
        return r;
      }),
    signout: () => request("/auth/signout").finally(() => tokenStore.set(null)),
    me: () => request("/auth/me").then((r) => r.data),
    updateProfile: (data) => request("/auth/me", { method: "PUT", body: data }),
    changePassword: (data) =>
      request("/auth/me/password", { method: "PUT", body: data }).then((r) => {
        if (r.data?.token) tokenStore.set(r.data.token);
        return r;
      }),
    checkEmail: (email) => request("/auth/check-email", { method: "POST", body: { email } }).then((r) => r.data),
  },
  projects: resource("projects"),
  qualifications: resource("qualifications"),
  contacts: resource("contacts"),
  inquiries: {
    ...resource("inquiries"),
    // Public contact form
    submit: (data) => request("/api/inquiries", { method: "POST", body: data }),
  },
  admin: {
    stats: () => request("/api/admin/stats").then((r) => r.data),
    downloads: () =>
      request(`/api/admin/downloads?tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC")}`).then((r) => r.data),
    plays: () =>
      request(`/api/admin/plays?tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC")}`).then((r) => r.data),
  },
  // Game leaderboards (public to read; saving happens on the game pages)
  scores: {
    overview: () => request("/api/scores").then((r) => r.data),
    // period: "all" (default), "month" or "week"; only best-run boards narrow by period
    board: (id, { limit = 50, period = "all" } = {}) =>
      request(`/api/scores/${encodeURIComponent(id)}?limit=${limit}&period=${period}`).then((r) => r.data),
    mine: () => request("/api/scores/me").then((r) => r.data),
    remove: (entryId) => request(`/api/scores/entry/${entryId}`, { method: "DELETE" }),
  },
  // Download links. The server requires sign-in; start() sends the token, so it works across domains.
  downloads: {
    mine: () => request("/api/downloads/mine").then((r) => r.data),
    start: (href, fileName) => startDownload(href, fileName),
    gameUrl: (projectId) => `${BASE_URL}/api/downloads/game/${projectId}`,
    modelUrl: (file, name) =>
      `${BASE_URL}/api/downloads/model?file=${encodeURIComponent(file.replace(/^\/?assets\//, ""))}&name=${encodeURIComponent(name)}`,
  },
};

/**
 * Starts a member download with the auth token attached.
 * Games: ask the API for the installer link, then open it. 3D models: fetch the file and save it.
 */
async function startDownload(href, fileName) {
  const isGame = href.includes("/api/downloads/game/");
  const url = isGame ? `${href}${href.includes("?") ? "&" : "?"}format=json` : href;
  let response;
  try {
    response = await fetch(url, { credentials: "include", headers: authHeaders() });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Please try again in a moment.");
  }
  if (!response.ok) {
    const json = await response.json().catch(() => null);
    if (response.status === 401) {
      tokenStore.set(null);
      window.dispatchEvent(new CustomEvent("auth:expired"));
    }
    throw new ApiError(response.status, json?.message || `Download failed (${response.status})`);
  }
  if (isGame) {
    const json = await response.json();
    window.location.assign(json.data.url);
    return;
  }
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName || "model.glb";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

export default api;
