// OceanWatch API — Supabase Edge Function (Deno). Application code; index.ts starts it.
// Serves the same REST paths and JSON shapes as the FastAPI reference server (app/main.py).
// Persistence: Postgres tables ow_* (service role). Auth: Supabase Auth. Media: Storage bucket ow-media.
// Deployed with verify_jwt = false: public routes need no token, protected routes verify the
// Supabase access token themselves (userFor), internal routes need the X-Tick-Key secret.
import { D } from "./data.js";
import { CFG, engine as engineJs } from "./engine.js";
// engine.js is plain JavaScript; treat it as untyped.
const E: any = engineJs;

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
// Shared secrets for pg_cron (tick) and external connectors (ingest). Read from env if set,
// otherwise from ow_meta (RLS: no client access; only this function's service role can read it).
async function secret(name: "tick_key" | "ingest_key") {
  const env = Deno.env.get(name === "tick_key" ? "OW_TICK_KEY" : "OW_INGEST_KEY");
  return env || ((await getMeta(name)) as string | null) || "";
}
const DEMO_PASSWORD = "demo1234";
const STAFF = ["official", "analyst", "admin"];
const OFFICIALS = ["official", "admin"];
const MEDIA_BUCKET = "ow-media";

// supabase-js is injected by start() so this module stays free of npm: imports
// (it is also served as a bundled remote module, where npm: specifiers are not allowed).
type SupabaseClient = any;
// deno-lint-ignore no-explicit-any
let createClient: (url: string, key: string, opts?: any) => SupabaseClient;
let admin: SupabaseClient;
const anonClient = () => createClient(URL_, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

// ------------------------------------------------------------------ http helpers
class HttpError extends Error {
  constructor(public status: number, public detail: string) { super(detail); }
}
const fail = (status: number, detail: string): never => { throw new HttpError(status, detail); };
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-ingest-key, x-tick-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store", ...CORS, ...extra } });

type Profile = { id: string; name: string; email: string; role: string; credibility: number; created_at: string };
type Ctx = { req: Request; url: URL; m: RegExpMatchArray; token: string | null; user: () => Promise<Profile | null> };

const need = (u: Profile | null) => u ?? fail(401, "Sign in to continue.");
const needStaff = (u: Profile | null) => STAFF.includes(need(u).role) ? u! : fail(403, "This action needs an official or analyst account.");
const needOfficial = (u: Profile | null) => OFFICIALS.includes(need(u).role) ? u! : fail(403, "Only officials can verify reports or issue alerts.");
const publicUser = (u: Profile) => ({ id: u.id, name: u.name, email: u.email, role: u.role, credibility: E.round(u.credibility, 3), created_at: u.created_at });

async function bodyJson(req: Request) {
  try { return await req.json(); } catch { return {}; }
}
// deno-lint-ignore no-explicit-any
function check(res: { data: any; error: { message: string } | null }, what = "Database"): any {
  if (res.error) { console.error(what, res.error); fail(500, `${what} error: ${res.error.message}`); }
  return res.data;
}

// ------------------------------------------------------------------ data access
const POST_COLS = "id,platform,external_id,author,text,language,hazard_type,relevance,sentiment,urgency,misinfo_score,place,lat,lon,likes,shares,keywords,posted_at";

async function selectAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>, cap = 20000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < cap; from += 1000) {
    const page = check(await build(from, from + 999)) as T[];
    out.push(...page);
    if (page.length < 1000) break;
  }
  return out;
}
const loadPosts = (hours: number) => selectAll<any>((a, b) =>
  admin.from("ow_social_posts").select(POST_COLS).gte("posted_at", E.iso(E.now() - hours * E.HOUR)).order("posted_at", { ascending: false }).range(a, b));

async function loadReports(hours: number) {
  const rows = await selectAll<any>((a, b) =>
    admin.from("ow_reports").select("*, reporter:ow_profiles!ow_reports_user_id_fkey(name,credibility)")
      .gte("observed_at", E.iso(E.now() - hours * E.HOUR)).order("observed_at", { ascending: false }).range(a, b));
  return rows.map((r) => ({ ...r, credibility: r.reporter?.credibility ?? 0.4 }));
}

async function getMeta(key: string) {
  return check(await admin.from("ow_meta").select("value").eq("key", key).maybeSingle())?.value ?? null;
}
async function setMeta(key: string, value: unknown) {
  check(await admin.from("ow_meta").upsert({ key, value, updated_at: new Date().toISOString() }));
}

async function expireAlerts() {
  check(await admin.from("ow_alerts").update({ status: "expired" }).in("status", ["active", "draft"]).lt("expires_at", new Date().toISOString()));
}

async function refreshAutoAlerts() {
  await expireAlerts();
  const [reports, posts, open] = await Promise.all([
    loadReports(24), loadPosts(24),
    admin.from("ow_alerts").select("hazard_type,lat,lon,radius_km").in("status", ["draft", "active"]).then((r: any) => check(r)),
  ]);
  const plans = E.planAutoAlerts(E.detectHotspots(E.buildPoints(reports, posts, 24)), open as any[]);
  if (plans.length) check(await admin.from("ow_alerts").insert(plans));
  await setMeta("last_refresh", Date.now());
  return plans.length;
}
async function maybeRefresh(minS = 60) {
  const last = (await getMeta("last_refresh")) as number | null;
  if (!last || Date.now() - last >= minS * 1000) return refreshAutoAlerts();
  return 0;
}

async function insertPosts(raws: any[]) {
  const rows = raws.map(E.analysePost).filter(Boolean);
  let stored = 0;
  for (let i = 0; i < rows.length; i += 500) {
    const res = await admin.from("ow_social_posts").upsert(rows.slice(i, i + 500), { onConflict: "platform,external_id", ignoreDuplicates: true }).select("id");
    stored += (check(res) as any[]).length;
  }
  return stored;
}

// ------------------------------------------------------------------ output shapes
async function profilesById(ids: (string | null)[]) {
  const uniq = [...new Set(ids.filter(Boolean))] as string[];
  if (!uniq.length) return new Map<string, Profile>();
  const rows = check(await admin.from("ow_profiles").select("*").in("id", uniq)) as Profile[];
  return new Map(rows.map((p) => [p.id, p]));
}
function reportOut(r: any, staff: boolean, reporter?: { name?: string; credibility?: number } | null) {
  const rep = reporter ?? r.reporter ?? null;
  const out: any = { ...r, hazard_label: (D.HAZARD_TYPES as any)[r.hazard_type] || r.hazard_type };
  delete out.reporter; delete out.credibility;
  const nt = r.nlp_hazard_type;
  out.text_agrees = !nt || nt === "none" ? null : nt === r.hazard_type;
  if (staff) out.reporter = { name: rep?.name ?? null, credibility: rep ? E.round(rep.credibility ?? 0, 3) : null };
  else { out.reporter = { name: rep?.name ? rep.name.split(" ")[0] : "Anonymous" }; delete out.user_id; delete out.client_id; }
  return out;
}
const alertOut = (a: any) => ({ ...a, hazard_label: (D.HAZARD_TYPES as any)[a.hazard_type] || a.hazard_type });

// ------------------------------------------------------------------ seeding & demo scenarios
async function ensureDemoUsers() {
  const ids: Record<string, string> = {};
  const existing = check(await admin.from("ow_profiles").select("id,email")) as { id: string; email: string }[];
  for (const p of existing) ids[p.email] = p.id;
  for (const [name, email, role, cred] of D.DEMO_USERS as [string, string, string, number][]) {
    if (ids[email]) {
      check(await admin.from("ow_profiles").update({ role, credibility: cred }).eq("id", ids[email]));
      continue;
    }
    let uid: string | undefined;
    const created = await admin.auth.admin.createUser({ email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { name } });
    if (created.error) {
      // Already in auth.users (e.g. profile row was deleted): find it.
      const list = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      uid = list.data?.users.find((u: any) => u.email === email)?.id;
      if (!uid) fail(500, `Could not create demo user ${email}: ${created.error.message}`);
    } else uid = created.data.user!.id;
    check(await admin.from("ow_profiles").upsert({ id: uid, name, email, role, credibility: cred }));
    ids[email] = uid!;
  }
  return ids;
}

function demoReportRow(rng: any, hazard: string, pname: string, citizens: string[], official: string, hoursAgo: number, status?: string) {
  const p = (D.PLACES as any[]).find((x) => x[0] === pname);
  const lat = p[2] + rng.uniform(-0.12, 0.12), lon = p[3] + rng.uniform(-0.06, 0.06);
  const text = rng.choice((D.REPORT_TEXT as any)[hazard]);
  const a = E.analyse(text, lat, lon);
  const observed = E.now() - hoursAgo * E.HOUR;
  status = status ?? rng.weighted(["pending", "verified", "rejected"], [5, 4, 1]);
  return {
    user_id: rng.choice(citizens), hazard_type: hazard, severity: rng.int(2, 5), description: text,
    lat: E.round(lat, 5), lon: E.round(lon, 5), place: a.place || pname, language: a.language,
    nlp_hazard_type: a.hazard_type, nlp_confidence: a.confidence, status,
    review_note: ({ verified: "Confirmed with field team", rejected: "No corroboration" } as any)[status!] ?? null,
    verified_by: status !== "pending" ? official : null,
    verified_at: status !== "pending" ? E.iso(observed + 40 * 60e3) : null,
    observed_at: E.iso(observed), created_at: E.iso(observed + 120e3),
  };
}

function baselineAlert(official: string) {
  const t = E.now();
  return {
    hazard_type: "storm_surge", level: "alert", title: "Storm surge alert for Odisha coast",
    message: "Storm surge of 1–1.5 m above astronomical tide likely near Paradip and Jagatsinghpur. Move away from the shoreline and follow district administration instructions.",
    lat: 20.27, lon: 86.66, radius_km: 60, status: "active", source: "manual", created_by: official,
    created_at: E.iso(t - 5 * E.HOUR), issued_at: E.iso(t - 5 * E.HOUR), expires_at: E.iso(t + 19 * E.HOUR),
  };
}

async function seedContent(wipe: boolean) {
  const ids = await ensureDemoUsers();
  if (wipe) {
    for (const t of ["ow_alerts", "ow_reports", "ow_social_posts"]) check(await admin.from(t).delete().gte("id", 0));
  }
  const rng = E.R(E.mulberry32((Date.now() / 1000) | 0));
  const citizens = (D.DEMO_USERS as any[]).filter((u) => u[2] === "citizen").map((u) => ids[u[1]]);
  const official = ids["official@demo.in"];
  const plan: [string, string][] = [];
  for (const ev of D.DEFAULT_EVENTS as any[]) for (let i = 0; i < ev.weight * 3; i++) plan.push([ev.hazard, ev.place]);
  plan.push(["coastal_erosion", "Kozhikode"], ["oil_spill", "Mumbai"], ["abnormal_sea", "Nagapattinam"],
    ["high_waves", "Visakhapatnam"], ["coastal_erosion", "Kanyakumari"], ["high_waves", "Udupi"]);
  const reports = plan.map(([hz, pn]) => demoReportRow(rng, hz, pn, citizens, official, rng.uniform(0.2, 34)));
  check(await admin.from("ow_reports").insert(reports));
  const stored = await insertPosts(E.generatePosts(700, rng, 36));
  check(await admin.from("ow_alerts").insert(baselineAlert(official)));
  await setMeta("seeded_at", new Date().toISOString());
  const drafted = await refreshAutoAlerts();
  return { reports: reports.length, posts: stored, drafted };
}

const SCENARIOS: Record<string, { label: string; events: any[]; reports: [string, string, string, number][] }> = {
  tsunami: {
    label: "Tsunami signs near Andaman",
    events: [{ place: "Port Blair", hazard: "tsunami", weight: 3 }, { place: "Car Nicobar", hazard: "abnormal_sea", weight: 2 }],
    reports: [["tsunami", "Port Blair", "Strong tremor and then the sea rose fast at the harbour, people running uphill", 5],
      ["abnormal_sea", "Car Nicobar", "The sea pulled back far from the beach after the earthquake", 4],
      ["tsunami", "Port Blair", "Water rushing into the jetty area after the quake, boats lifted", 5]],
  },
  oil: {
    label: "Oil spill off Mangaluru",
    events: [{ place: "Mangaluru", hazard: "oil_spill", weight: 4 }],
    reports: [["oil_spill", "Mangaluru", "Black oil and tar balls on Panambur beach, dead fish", 3],
      ["oil_spill", "Udupi", "Oil sheen on the water near Malpe harbour", 3]],
  },
};

async function runScenario(key: string) {
  const sc = SCENARIOS[key] ?? fail(404, "Unknown scenario.");
  const rng = E.R(E.mulberry32((Math.random() * 2 ** 31) | 0));
  const posts = E.generatePosts(45, rng, 0.75, sc.events);
  posts.forEach((p: any) => { p.likes *= 3; p.shares *= 3; });
  const stored = await insertPosts(posts);
  const citizens = (check(await admin.from("ow_profiles").select("id").eq("role", "citizen")) as any[]).map((r) => r.id);
  const rows = sc.reports.map(([hz, pname, text, sev]) => {
    const p = (D.PLACES as any[]).find((x) => x[0] === pname);
    const lat = p[2] + rng.uniform(-0.05, 0.05), lon = p[3] + rng.uniform(-0.05, 0.05), a = E.analyse(text, lat, lon);
    return {
      user_id: citizens.length ? rng.choice(citizens) : null, hazard_type: hz, severity: sev, description: text,
      lat: E.round(lat, 5), lon: E.round(lon, 5), place: a.place || pname, language: a.language,
      nlp_hazard_type: a.hazard_type, nlp_confidence: a.confidence, status: "pending",
      observed_at: E.iso(E.now() - rng.uniform(2, 30) * 60e3),
    };
  });
  check(await admin.from("ow_reports").insert(rows));
  const drafted = await refreshAutoAlerts();
  const place = (D.PLACES as any[]).find((x) => x[0] === sc.events[0].place);
  return { posts: stored, reports: rows.length, drafted, lat: place[2], lon: place[3], label: sc.label };
}

/** Scheduled every 2 minutes by pg_cron: new posts, keep the demo window populated, housekeeping. */
async function tick() {
  const rng = E.R(Math.random);
  const added = await insertPosts(E.generatePosts(rng.int(1, 3), rng));
  const since = E.iso(E.now() - 24 * E.HOUR);
  const { count } = await admin.from("ow_reports").select("id", { count: "exact", head: true }).gte("observed_at", since);
  let topped = 0;
  if ((count ?? 0) < 30) {
    const ids = await ensureDemoUsers();
    const citizens = (D.DEMO_USERS as any[]).filter((u) => u[2] === "citizen").map((u) => ids[u[1]]);
    const ev = rng.weighted(D.DEFAULT_EVENTS as any[], (D.DEFAULT_EVENTS as any[]).map((e) => e.weight));
    check(await admin.from("ow_reports").insert(demoReportRow(rng, ev.hazard, ev.place, citizens, ids["official@demo.in"], rng.uniform(0, 0.5),
      rng.weighted(["pending", "verified", "rejected"], [6, 3, 1]))));
    topped = 1;
  }
  const active = check(await admin.from("ow_alerts").select("id").eq("status", "active").eq("source", "manual").limit(1)) as any[];
  const recent = check(await admin.from("ow_alerts").select("id").eq("source", "manual").eq("title", "Storm surge alert for Odisha coast")
    .gte("created_at", E.iso(E.now() - 20 * E.HOUR)).limit(1)) as any[];
  if (!active.length && !recent.length) {
    const off = check(await admin.from("ow_profiles").select("id").eq("email", "official@demo.in").maybeSingle()) as any;
    if (off) check(await admin.from("ow_alerts").insert(baselineAlert(off.id)));
  }
  check(await admin.from("ow_social_posts").delete().lt("posted_at", E.iso(E.now() - 3 * 24 * E.HOUR)));
  check(await admin.from("ow_reports").delete().lt("observed_at", E.iso(E.now() - 30 * 24 * E.HOUR)));
  const drafted = await maybeRefresh(110);
  return { added, topped, drafted };
}

// ------------------------------------------------------------------ routes
type Handler = (c: Ctx) => Promise<unknown> | unknown;
const ROUTES: { method: string; re: RegExp; fn: Handler }[] = [];
const route = (method: string, pattern: string, fn: Handler) => ROUTES.push({ method, re: new RegExp(`^/api${pattern}$`), fn });

route("GET", "/health", () => ({ ok: true, time: E.iso(E.now()) }));
route("GET", "/meta", () => ({
  hazard_types: D.HAZARD_TYPES, levels: ["watch", "warning", "alert"], languages: D.LANGUAGE_NAMES,
  places: (D.PLACES as any[]).map(([name, state, lat, lon]) => ({ name, state, lat, lon })),
  live_connectors: { x: false }, simulated_stream: true, backend: "supabase",
}));

// --- auth (Supabase Auth)
async function sessionFor(email: string, password: string) {
  const { data, error } = await anonClient().auth.signInWithPassword({ email, password });
  if (error || !data.session) fail(401, "Email or password is incorrect.");
  const prof = check(await admin.from("ow_profiles").select("*").eq("id", data.user!.id).maybeSingle()) as Profile | null;
  if (!prof) fail(403, "This account has no OceanWatch profile.");
  return { token: data.session!.access_token, refresh_token: data.session!.refresh_token, expires_at: data.session!.expires_at, user: publicUser(prof!) };
}
route("POST", "/auth/register", async ({ req }) => {
  const b = await bodyJson(req);
  const name = String(b.name || "").trim(), email = String(b.email || "").trim().toLowerCase(), pw = String(b.password || "");
  if (name.length < 2 || name.length > 80) fail(422, "Enter your full name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) fail(422, "Enter a valid email address.");
  if (pw.length < 8 || pw.length > 128) fail(422, "Use a password of at least 8 characters.");
  const created = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true, user_metadata: { name } });
  if (created.error) fail(409, "An account with this email already exists. Sign in instead.");
  check(await admin.from("ow_profiles").insert({ id: created.data.user!.id, name, email, role: "citizen", credibility: 0.5 }));
  return new Response(JSON.stringify(await sessionFor(email, pw)), { status: 201, headers: { "Content-Type": "application/json", ...CORS } });
});
route("POST", "/auth/login", async ({ req }) => {
  const b = await bodyJson(req);
  return sessionFor(String(b.email || "").trim().toLowerCase(), String(b.password || ""));
});
route("POST", "/auth/refresh", async ({ req }) => {
  const b = await bodyJson(req);
  const { data, error } = await anonClient().auth.refreshSession({ refresh_token: String(b.refresh_token || "") });
  if (error || !data.session) fail(401, "Your session has ended. Sign in again.");
  return { token: data.session!.access_token, refresh_token: data.session!.refresh_token, expires_at: data.session!.expires_at };
});
route("POST", "/auth/logout", async ({ token, user }) => {
  need(await user());
  try { await admin.auth.admin.signOut(token!); } catch { /* token already invalid */ }
  return { ok: true };
});
route("GET", "/auth/me", async ({ user }) => publicUser(need(await user())));

// --- reports
route("POST", "/reports", async ({ req, user }) => {
  const u = need(await user());
  const ct = req.headers.get("content-type") || "";
  const form = ct.includes("multipart/form-data") ? await req.formData() : null;
  const b = form ? null : await bodyJson(req);
  const f = (k: string) => (form ? form.get(k) : b[k]) as any;
  const hazard = String(f("hazard_type") || ""), severity = parseInt(f("severity"), 10);
  const lat = parseFloat(f("lat")), lon = parseFloat(f("lon"));
  if (!(D.HAZARD_TYPES as any)[hazard]) fail(422, `Choose a hazard type from: ${Object.keys(D.HAZARD_TYPES).join(", ")}`);
  if (!(severity >= 1 && severity <= 5)) fail(422, "Severity must be between 1 and 5.");
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !E.inServiceArea(lat, lon)) fail(422, "This location is outside the Indian coastal service area. Check the map pin.");
  const clientId = f("client_id") ? String(f("client_id")).slice(0, 64) : null;
  if (clientId) {
    const ex = check(await admin.from("ow_reports").select("*").eq("client_id", clientId).maybeSingle()) as any;
    if (ex) return reportOut(ex, false, u);
  }
  let observed = E.iso(E.now());
  const oa = f("observed_at");
  if (oa && E.ms(String(oa)) && E.ms(String(oa)) <= E.now() + 5 * 60e3) observed = E.iso(E.ms(String(oa)));
  const desc = String(f("description") || "").trim().slice(0, 2000);

  let media_url: string | null = null, media_type: string | null = null;
  const media = f("media");
  if (media && typeof media !== "string" && media.size) {
    media_type = media.type || "application/octet-stream";
    if (!/^(image|video)\//.test(media_type!)) fail(422, "Attach a photo or a video file.");
    if (media.size > 8 * 1024 * 1024) fail(413, "Attachments must be under 8 MB.");
    const ext = (media.name?.split(".").pop() || media_type!.split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "").slice(0, 5).toLowerCase() || "bin";
    const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
    check(await admin.storage.from(MEDIA_BUCKET).upload(path, media, { contentType: media_type!, upsert: false }), "Storage");
    media_url = admin.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
  }
  const a = desc ? E.analyse(desc, lat, lon) : null;
  const row = {
    user_id: u.id, client_id: clientId, hazard_type: hazard, severity, description: desc, lat, lon,
    place: a?.place || E.nearestPlace(lat, lon)?.name || null, media_url, media_type,
    language: a?.language ?? null, nlp_hazard_type: a?.hazard_type ?? null, nlp_confidence: a?.confidence ?? null,
    observed_at: observed,
  };
  const ins = await admin.from("ow_reports").insert(row).select("*").single();
  if (ins.error?.code === "23505" && clientId) {   // concurrent re-sync of the same offline report
    const ex = check(await admin.from("ow_reports").select("*").eq("client_id", clientId).single());
    return reportOut(ex, false, u);
  }
  const r = check(ins);
  await maybeRefresh(10);
  return new Response(JSON.stringify(reportOut(r, STAFF.includes(u.role), u)), { status: 201, headers: { "Content-Type": "application/json", ...CORS } });
});

route("GET", "/reports", async ({ url, user }) => {
  const q = url.searchParams, u = await user();
  const hours = Math.min(Math.max(+(q.get("hours") || 48), 0.1), 720), status = q.get("status"), hz = q.get("hazard_type");
  const mine = q.get("mine") === "true", staff = !!u && STAFF.includes(u.role);
  if (mine) need(u);
  let qb = admin.from("ow_reports").select("*, reporter:ow_profiles!ow_reports_user_id_fkey(name,credibility)")
    .gte("observed_at", E.iso(E.now() - hours * E.HOUR)).order("observed_at", { ascending: false })
    .limit(Math.min(+(q.get("limit") || 500), 1000));
  if (status) qb = qb.eq("status", status); else if (!staff && !mine) qb = qb.neq("status", "rejected");
  if (hz) qb = qb.eq("hazard_type", hz);
  if (mine) qb = qb.eq("user_id", u!.id);
  return (check(await qb) as any[]).map((r) => reportOut(r, staff));
});
route("GET", "/reports/(\\d+)", async ({ m, user }) => {
  const u = await user();
  const r = check(await admin.from("ow_reports").select("*, reporter:ow_profiles!ow_reports_user_id_fkey(name,credibility)").eq("id", +m[1]).maybeSingle());
  return reportOut(r ?? fail(404, "Report not found."), !!u && STAFF.includes(u.role));
});
route("POST", "/reports/(\\d+)/review", async ({ req, m, user }) => {
  const u = needOfficial(await user());
  const b = await bodyJson(req);
  if (!["verified", "rejected"].includes(b.status)) fail(422, "Status must be verified or rejected.");
  const r = (check(await admin.from("ow_reports").select("*").eq("id", +m[1]).maybeSingle()) as any) ?? fail(404, "Report not found.");
  if (r.user_id && r.status !== b.status) {
    let delta = b.status === "verified" ? 0.05 : -0.1;
    if (r.status === "verified") delta -= 0.05; else if (r.status === "rejected") delta += 0.1;
    const rep = check(await admin.from("ow_profiles").select("credibility").eq("id", r.user_id).maybeSingle()) as any;
    if (rep) check(await admin.from("ow_profiles").update({ credibility: Math.min(1, Math.max(0.05, rep.credibility + delta)) }).eq("id", r.user_id));
  }
  const upd = check(await admin.from("ow_reports").update({ status: b.status, review_note: b.note ? String(b.note).slice(0, 500) : null, verified_by: u.id, verified_at: new Date().toISOString() })
    .eq("id", r.id).select("*, reporter:ow_profiles!ow_reports_user_id_fkey(name,credibility)").single());
  await refreshAutoAlerts();
  return reportOut(upd, true);
});

// --- social media
route("GET", "/social/posts", async ({ url }) => {
  const q = url.searchParams;
  const hours = Math.min(Math.max(+(q.get("hours") || 24), 0.1), 720);
  const minRel = q.has("min_relevance") ? +q.get("min_relevance")! : 0.5;
  let qb = admin.from("ow_social_posts").select(POST_COLS).gte("posted_at", E.iso(E.now() - hours * E.HOUR)).gte("relevance", minRel)
    .order("posted_at", { ascending: false }).limit(Math.min(+(q.get("limit") || 100), 2000));
  if (minRel > 0) qb = qb.neq("hazard_type", "none");
  if (q.get("hazard_type")) qb = qb.eq("hazard_type", q.get("hazard_type")!);
  if (q.get("rumours_only") === "true") qb = qb.gte("misinfo_score", 0.5);
  if (q.get("place")) qb = qb.eq("place", q.get("place")!);
  return (check(await qb) as any[]).map((p) => ({ ...p, hazard_label: (D.HAZARD_TYPES as any)[p.hazard_type] || "Not a hazard", keywords: (p.keywords || "").split(" ").filter(Boolean) }));
});
route("POST", "/social/ingest", async ({ req, user }) => {
  const key = req.headers.get("x-ingest-key"), expected = await secret("ingest_key");
  if (!(expected && key === expected)) needStaff(await user());
  const arr = await bodyJson(req);
  if (!Array.isArray(arr) || arr.length > 1000) fail(422, "Send a JSON array of up to 1000 posts.");
  const stored = await insertPosts(arr);
  if (stored) await maybeRefresh(60);
  return { received: arr.length, stored };
});
route("POST", "/social/simulate", async ({ url, user }) => {
  needStaff(await user());
  const n = Math.min(Math.max(+(url.searchParams.get("count") || 25), 1), 500);
  const stored = await insertPosts(E.generatePosts(n, E.R(Math.random)));
  await refreshAutoAlerts();
  return { stored };
});
route("POST", "/social/analyse", async ({ req }) => {
  const text = String((await bodyJson(req)).text || "").slice(0, 5000);
  if (!text.trim()) fail(422, "Send some text to analyse.");
  const a = E.analyse(text);
  return { ...a, hazard_label: (D.HAZARD_TYPES as any)[a.hazard_type] || "Not a hazard", language_name: (D.LANGUAGE_NAMES as any)[a.language] || a.language };
});

// --- analytics
const hoursOf = (url: URL, def = 24) => Math.min(Math.max(+(url.searchParams.get("hours") || def), 1), 168);
route("GET", "/hotspots", async ({ url }) => {
  const h = hoursOf(url);
  const [reports, posts] = await Promise.all([loadReports(h), loadPosts(h)]);
  return E.detectHotspots(E.buildPoints(reports, posts, h), +(url.searchParams.get("eps_km") || CFG.EPS_KM));
});
route("GET", "/stats", async ({ url }) => {
  const h = hoursOf(url);
  const [reports, posts, al] = await Promise.all([loadReports(h), loadPosts(h),
    admin.from("ow_alerts").select("status").in("status", ["active", "draft"]).then((r: any) => check(r) as any[])]);
  const counts = al.reduce((acc: any, a: any) => ((acc[a.status] = (acc[a.status] || 0) + 1), acc), {});
  return E.stats(reports, posts, counts, h);
});
route("GET", "/heatmap", async ({ url }) => {
  const h = hoursOf(url);
  const [reports, posts] = await Promise.all([loadReports(h), loadPosts(h)]);
  return E.buildPoints(reports, posts, h).map((p: any) => [p.lat, p.lon, E.round(Math.min(1, p.w / 3))]);
});

// --- alerts
route("GET", "/alerts", async ({ url, user }) => {
  await expireAlerts();
  const u = await user(), staff = !!u && STAFF.includes(u.role), status = url.searchParams.get("status");
  let rows: any[];
  if (!staff) rows = check(await admin.from("ow_alerts").select("*").eq("status", "active").order("issued_at", { ascending: false })) as any[];
  else if (status) rows = check(await admin.from("ow_alerts").select("*").eq("status", status).order("created_at", { ascending: false }).limit(200)) as any[];
  else {
    rows = check(await admin.from("ow_alerts").select("*").in("status", ["draft", "active"]).order("created_at", { ascending: false })) as any[];
    rows.sort((a, b) => (a.status === "draft" ? 0 : 1) - (b.status === "draft" ? 0 : 1));
  }
  return rows.map(alertOut);
});
route("POST", "/alerts", async ({ req, user }) => {
  const u = needOfficial(await user());
  const b = await bodyJson(req);
  if (!(D.HAZARD_TYPES as any)[b.hazard_type]) fail(422, "Unknown hazard type");
  if (!["watch", "warning", "alert"].includes(b.level)) fail(422, "Choose a level.");
  const title = String(b.title || "").trim(), message = String(b.message || "").trim();
  if (title.length < 4 || title.length > 140) fail(422, "Give the alert a title of 4 to 140 characters.");
  if (message.length < 10 || message.length > 1000) fail(422, "Write a message of 10 to 1000 characters for the public.");
  const radius = +b.radius_km, lat = +b.lat, lon = +b.lon;
  if (!(radius > 0 && radius <= 500)) fail(422, "Radius must be between 1 and 500 km.");
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) fail(422, "Choose where the alert is centred.");
  const t = E.now(), hrs = Math.min(Math.max(+b.hours_valid || 24, 1), 168);
  const row = {
    hazard_type: b.hazard_type, level: b.level, title, message, lat, lon, radius_km: radius,
    status: b.issue_now ? "active" : "draft", source: "manual", created_by: u.id,
    created_at: E.iso(t), issued_at: b.issue_now ? E.iso(t) : null, expires_at: E.iso(t + hrs * E.HOUR),
  };
  return new Response(JSON.stringify(alertOut(check(await admin.from("ow_alerts").insert(row).select("*").single()))), { status: 201, headers: { "Content-Type": "application/json", ...CORS } });
});
route("POST", "/alerts/(\\d+)/(issue|cancel)", async ({ m, user }) => {
  const u = needOfficial(await user());
  const a = (check(await admin.from("ow_alerts").select("*").eq("id", +m[1]).maybeSingle()) as any) ?? fail(404, "Alert not found.");
  let patch: any;
  if (m[2] === "issue") {
    if (a.status !== "draft") fail(409, "Only draft alerts can be issued.");
    patch = { status: "active", issued_at: new Date().toISOString(), created_by: a.created_by ?? u.id };
  } else patch = { status: "cancelled" };
  return alertOut(check(await admin.from("ow_alerts").update(patch).eq("id", a.id).select("*").single()));
});

// --- exports
const EXPORT_COLS = ["id", "hazard_type", "severity", "status", "lat", "lon", "place", "description", "observed_at", "created_at", "nlp_hazard_type", "nlp_confidence", "reporter_name", "reporter_credibility"];
async function exportRows(url: URL) {
  const h = Math.min(Math.max(+(url.searchParams.get("hours") || 168), 1), 8760);
  const rows = await selectAll<any>((a, b) => admin.from("ow_reports").select("*, reporter:ow_profiles!ow_reports_user_id_fkey(name,credibility)")
    .gte("observed_at", E.iso(E.now() - h * E.HOUR)).order("observed_at").range(a, b));
  return rows.map((r) => ({ ...r, reporter_name: r.reporter?.name ?? "", reporter_credibility: r.reporter ? E.round(r.reporter.credibility, 3) : "" }));
}
route("GET", "/export/reports\\.csv", async ({ url, user }) => {
  needStaff(await user());
  const cell = (v: unknown) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = [EXPORT_COLS.join(","), ...(await exportRows(url)).map((r) => EXPORT_COLS.map((c) => cell(r[c])).join(","))];
  return new Response(lines.join("\r\n") + "\r\n", { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=oceanwatch-reports.csv", ...CORS } });
});
route("GET", "/export/reports\\.geojson", async ({ url, user }) => {
  needStaff(await user());
  const fc = { type: "FeatureCollection", features: (await exportRows(url)).map((r) => ({
    type: "Feature", geometry: { type: "Point", coordinates: [r.lon, r.lat] },
    properties: Object.fromEntries(EXPORT_COLS.filter((c) => c !== "lat" && c !== "lon").map((c) => [c, r[c] ?? null])),
  })) };
  return new Response(JSON.stringify(fc), { headers: { "Content-Type": "application/geo+json", "Content-Disposition": "attachment; filename=oceanwatch-reports.geojson", ...CORS } });
});

// --- demo controls
route("GET", "/demo/scenarios", () => Object.fromEntries(Object.entries(SCENARIOS).map(([k, v]) => [k, v.label])));
route("POST", "/demo/scenario/(\\w+)", async ({ m }) => {
  const key = m[1];
  if (!SCENARIOS[key]) fail(404, "Unknown scenario.");
  const last = (await getMeta(`scenario_${key}`)) as number | null;
  if (last && Date.now() - last < 45_000) fail(429, "This scenario ran less than a minute ago. Try again shortly.");
  await setMeta(`scenario_${key}`, Date.now());
  return runScenario(key);
});
route("POST", "/demo/reset", async ({ user }) => {
  needStaff(await user());
  const last = (await getMeta("reset_at")) as number | null;
  if (last && Date.now() - last < 60_000) fail(429, "The demo was reset less than a minute ago.");
  await setMeta("reset_at", Date.now());
  return seedContent(true);
});

// --- internal (pg_cron / admin), protected by the X-Tick-Key secret
async function needTick(req: Request) {
  const expected = await secret("tick_key");
  if (!expected || req.headers.get("x-tick-key") !== expected) fail(401, "Missing or wrong tick key.");
}
route("POST", "/internal/tick", async ({ req }) => { await needTick(req); return tick(); });
route("POST", "/internal/seed", async ({ req, url }) => {
  await needTick(req);
  const { count } = await admin.from("ow_social_posts").select("id", { count: "exact", head: true });
  if ((count ?? 0) > 0 && url.searchParams.get("wipe") !== "true") return { skipped: true, existing_posts: count, users: Object.keys(await ensureDemoUsers()).length };
  return seedContent(url.searchParams.get("wipe") === "true");
});

// ------------------------------------------------------------------ server
export function start(cc: typeof createClient) {
  createClient = cc;
  admin = cc(URL_, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  Deno.serve(handle);
}

async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  // Supabase passes "/api/..." (function name first); tolerate "/functions/v1/api/..." too.
  const path = url.pathname.replace(/^\/functions\/v1/, "").replace(/\/+$/, "") || "/";
  const auth = req.headers.get("authorization") || "";
  const raw = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  // The publishable/anon key is not a user session: treat it as "no user".
  const token = raw && raw !== ANON_KEY && raw.split(".").length === 3 ? raw : null;
  let cached: Promise<Profile | null> | null = null;
  const user = () => (cached ??= (async () => {
    if (!token) return null;
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return null;
    return (check(await admin.from("ow_profiles").select("*").eq("id", data.user.id).maybeSingle()) as Profile | null);
  })());
  try {
    for (const r of ROUTES) {
      if (r.method !== req.method) continue;
      const m = path.match(r.re);
      if (!m) continue;
      const out = await r.fn({ req, url, m, token, user });
      const res = out instanceof Response ? out : json(out);
      // Responses can depend on who is signed in: never let a CDN or shared cache keep them.
      res.headers.set("Cache-Control", "private, no-store");
      return res;
    }
    return json({ detail: "Not found." }, 404);
  } catch (e) {
    if (e instanceof HttpError) return json({ detail: e.detail }, e.status);
    console.error(e);
    return json({ detail: "Something went wrong on the server. Try again." }, 500);
  }
}
