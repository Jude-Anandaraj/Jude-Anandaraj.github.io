/*
 * One place for every call to the Express backend.
 * - Uses relative URLs (/api, /auth). In development Vite proxies them to
 *   http://localhost:3000; set VITE_API_URL to point at another backend.
 * - Sends the HttpOnly auth cookie with credentials: "include".
 * - Throws ApiError with the server message and field errors.
 */
const BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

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
      headers: body !== undefined ? { "Content-Type": "application/json" } : {},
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
    if (response.status === 401 && !path.startsWith("/auth/signin") && !path.startsWith("/auth/me")) {
      window.dispatchEvent(new CustomEvent("auth:expired"));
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
    signin: (data) => request("/auth/signin", { method: "POST", body: data }),
    signout: () => request("/auth/signout"),
    me: () => request("/auth/me").then((r) => r.data),
    updateProfile: (data) => request("/auth/me", { method: "PUT", body: data }),
    changePassword: (data) => request("/auth/me/password", { method: "PUT", body: data }),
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
  },
  // Plain links (the browser follows them and saves the file). The server requires sign-in.
  downloads: {
    mine: () => request("/api/downloads/mine").then((r) => r.data),
    gameUrl: (projectId) => `${BASE_URL}/api/downloads/game/${projectId}`,
    modelUrl: (file, name) =>
      `${BASE_URL}/api/downloads/model?file=${encodeURIComponent(file.replace(/^\/?assets\//, ""))}&name=${encodeURIComponent(name)}`,
  },
};

export default api;
