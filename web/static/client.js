/* OceanWatch API client.
   Every /api/* call goes to the Supabase Edge Function "api" (Vercel rewrites /api/* to it, so the
   page and the API share one origin). Handles Supabase Auth session refresh and the demo's
   "No connection" switch, and exposes the same OWBackend interface the dashboard was written against. */
(() => {
  "use strict";
  const TOKEN_KEY = "ow-token";
  const REFRESH_KEY = "ow-refresh";
  const SCENARIOS = { tsunami: "Tsunami signs near Andaman", oil: "Oil spill off Mangaluru" };

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  class HttpError extends Error {
    constructor(status, detail) { super(detail); this.status = status; this.detail = detail; }
  }

  let simulatedOffline = false;
  // Access tokens last an hour. After a refresh, the dashboard may still hold the old token,
  // so map old -> new instead of making every caller re-read it.
  const renamed = new Map();
  const current = (token) => (token && renamed.get(token)) || token;

  async function send(method, path, body, token) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    let payload = body;
    if (body != null && !(body instanceof FormData) && typeof body !== "string") {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
    return fetch(path, { method, headers, body: method === "GET" ? undefined : payload });
  }

  async function refresh(oldToken) {
    const rt = store.get(REFRESH_KEY);
    if (!rt) return null;
    const res = await send("POST", "/api/auth/refresh", { refresh_token: rt });
    if (!res.ok) { store.set(REFRESH_KEY, null); return null; }
    const s = await res.json();
    store.set(REFRESH_KEY, s.refresh_token);
    store.set(TOKEN_KEY, s.token);
    if (oldToken) renamed.set(oldToken, s.token);
    return s.token;
  }

  async function parse(res) {
    const ct = res.headers.get("content-type") || "";
    if (res.ok) return ct.includes("json") && !ct.includes("geo+json") ? res.json() : res.blob();
    let detail = `Request failed (${res.status})`;
    try {
      const j = await res.json();
      if (typeof j.detail === "string") detail = j.detail;
    } catch { /* not JSON */ }
    throw new HttpError(res.status, detail);
  }

  window.OWBackend = {
    HttpError,
    ready: () => Promise.resolve(),
    isOffline: () => simulatedOffline,
    setOffline(v) {
      simulatedOffline = !!v;
      window.dispatchEvent(new Event(v ? "offline" : "online"));
    },
    scenarios: () => ({ ...SCENARIOS }),

    async request(method, path, body, token) {
      if (simulatedOffline) throw new TypeError("Network unavailable (simulated offline)");
      let tok = current(token);
      let res = await send(method, path, body, tok);
      if (res.status === 401 && tok && !path.startsWith("/api/auth/")) {
        const fresh = await refresh(tok);
        if (fresh) { tok = fresh; res = await send(method, path, body, tok); }
      }
      const out = await parse(res);
      if (path === "/api/auth/login" || path === "/api/auth/register") store.set(REFRESH_KEY, out.refresh_token || null);
      if (path === "/api/auth/logout") { store.set(REFRESH_KEY, null); renamed.clear(); }
      return out;
    },

    async runScenario(key) {
      return this.request("POST", `/api/demo/scenario/${encodeURIComponent(key)}`, {}, current(store.get(TOKEN_KEY)));
    },
    async reset() {
      return this.request("POST", "/api/demo/reset", {}, current(store.get(TOKEN_KEY)));
    },
  };
})();
