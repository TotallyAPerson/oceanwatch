/* OceanWatch analytics engine: pure functions shared by the Supabase Edge Function (Deno)
 and the local tests (Node). No I/O here: callers pass rows in and store rows out.
 Ported line-for-line from the Python modules app/nlp.py, app/analytics.py and app/simulator.py;
 outputs were checked against the Python engine on 417 sample posts. */
import { D } from "./data.js";

export const CFG = { EPS_KM: 30, MIN_WEIGHT: 3.0, AUTO_ALERT_SCORE: 12.0 };
// ------------------------------------------------------------------ utils
const HOUR = 3600e3;
const now = () => Date.now();
const iso = (ms) => new Date(Math.floor(ms / 1000) * 1000).toISOString().replace(".000Z", "+00:00");
const ms = (s) => Date.parse(s);
const isAscii = (s) => /^[\x00-\x7f]*$/.test(s);
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const R = (rand) => ({
  random: rand,
  uniform: (a, b) => a + (b - a) * rand(),
  int: (a, b) => a + Math.floor(rand() * (b - a + 1)),
  choice: (arr) => arr[Math.floor(rand() * arr.length)],
  weighted: (arr, w) => { const tot = w.reduce((x, y) => x + y, 0); let r = rand() * tot;
    for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; } return arr[arr.length - 1]; },
  lognorm: (mu, sigma) => { const u = 1 - rand(), v = rand();
    return Math.exp(mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)); },
  hex: () => Math.floor(rand() * 2 ** 48).toString(16),
});

function haversine(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180, p1 = lat1 * rad, p2 = lat2 * rad;
  const a = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.sqrt(a));
}
const inServiceArea = (lat, lon) => lat >= 5 && lat <= 25.5 && lon >= 66 && lon <= 95;

// ------------------------------------------------------------------ gazetteer
const GAZ = [];
for (const [name, state, lat, lon, aliases] of D.PLACES) {
  const rec = { name, state, lat, lon };
  for (const t of [name.toLowerCase(), ...aliases.map((a) => a.toLowerCase())]) GAZ.push([t, rec]);
}
GAZ.sort((a, b) => b[0].length - a[0].length);

function findPlace(text) {
  const lowered = ` ${text.toLowerCase()} `;
  for (const [term, rec] of GAZ) {
    if (isAscii(term)) {
      for (const sep of [" ", "#", "@", "(", "\n", ",", "."]) {
        const at = lowered.indexOf(sep + term);
        if (at >= 0) {
          const nxt = lowered[at + 1 + term.length] || " ";
          if (!/\p{L}/u.test(nxt)) return rec;
        }
      }
    } else if (lowered.includes(term)) return rec;
  }
  return null;
}
function nearestPlace(lat, lon, maxKm = 60) {
  let best = null, bd = maxKm;
  for (const [name, state, plat, plon] of D.PLACES) {
    const d = haversine(lat, lon, plat, plon);
    if (d < bd) { best = { name, state, lat: plat, lon: plon }; bd = d; }
  }
  return best;
}

// ------------------------------------------------------------------ NLP
const TOKEN_RE = /[a-z0-9]+|[ऀ-෿‌‍]+/g;
const tokenize = (t) => t.toLowerCase().match(TOKEN_RE) || [];
const STOP = new Set(D.STOPWORDS), NEG = new Set(D.NEGATIVE), POS = new Set(D.POSITIVE), URG = new Set(D.URGENT);
const PLACE_TERMS = new Set();
for (const [name, , , , aliases] of D.PLACES) for (const t of [name, ...aliases]) tokenize(t).forEach((x) => PLACE_TERMS.add(x));

function detectLanguage(text) {
  const counts = {};
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    for (const [code, lo, hi] of D.SCRIPTS) if (cp >= lo && cp <= hi) { counts[code] = (counts[code] || 0) + 1; break; }
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : "en";
}
const features = (text) => { const t = tokenize(text); return t.concat(t.slice(1).map((b, i) => `${t[i]}_${b}`)); };
const KW_RE = {};
for (const [label, terms] of Object.entries(D.KEYWORDS))
  KW_RE[label] = terms.map((t) => (isAscii(t) ? new RegExp(`(?<![a-z])${reEsc(t)}(?![a-z])`) : t));
function keywordHits(text) {
  const low = text.toLowerCase(), hits = {};
  for (const [label, terms] of Object.entries(KW_RE)) {
    const n = terms.filter((t) => (typeof t === "string" ? low.includes(t) : t.test(low))).length;
    if (n) hits[label] = n;
  }
  return hits;
}

const KW_BONUS = 3.0;
const NB = (() => {
  const classCounts = {}, tokCounts = {}, vocab = new Set();
  for (const [text, label] of D.LABELLED) {
    classCounts[label] = (classCounts[label] || 0) + 1;
    tokCounts[label] = tokCounts[label] || {};
    for (const f of features(text)) { tokCounts[label][f] = (tokCounts[label][f] || 0) + 1; vocab.add(f); }
  }
  const labels = Object.keys(classCounts).sort();
  const total = Object.fromEntries(labels.map((c) => [c, Object.values(tokCounts[c]).reduce((a, b) => a + b, 0)]));
  const nDocs = Object.values(classCounts).reduce((a, b) => a + b, 0);
  return { classCounts, tokCounts, vocab, labels, total, nDocs };
})();

function predictProba(text) {
  const feats = features(text).filter((f) => NB.vocab.has(f));
  const hits = keywordHits(text), v = NB.vocab.size, scores = {};
  for (const c of NB.labels) {
    let s = Math.log(NB.classCounts[c] / NB.nDocs);
    const denom = NB.total[c] + v;
    for (const f of feats) s += Math.log(((NB.tokCounts[c][f] || 0) + 1) / denom);
    s += KW_BONUS * (hits[c] || 0);
    scores[c] = s;
  }
  const nHits = Object.values(hits).reduce((a, b) => a + b, 0);
  if (nHits) scores.none -= KW_BONUS * nHits;
  const temp = Math.max(1, Math.sqrt(feats.length || 1));
  const m = Math.max(...Object.values(scores));
  const ex = Object.fromEntries(Object.entries(scores).map(([c, s]) => [c, Math.exp((s - m) / temp)]));
  const z = Object.values(ex).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(ex).map(([c, e]) => [c, e / z]));
}

function sentiment(text) {
  const toks = tokenize(text), low = text.toLowerCase();
  let neg = toks.filter((t) => NEG.has(t)).length + D.NEGATIVE.filter((w) => !isAscii(w) && low.includes(w)).length;
  const pos = toks.filter((t) => POS.has(t)).length + D.POSITIVE.filter((w) => !isAscii(w) && low.includes(w)).length;
  if ((text.match(/!/g) || []).length >= 2) neg += 1;
  if (!neg && !pos) return 0;
  return round((pos - neg) / (pos + neg));
}

function classify(text) {
  const p = predictProba(text);
  let relevance = 1 - (p.none || 0);
  const hz = Object.entries(p).filter(([c]) => c !== "none").sort((a, b) => b[1] - a[1]);
  const [best, bp] = hz[0];
  const conf = bp / Math.max(relevance, 1e-9);
  if (!Object.keys(keywordHits(text)).length && sentiment(text) > 0) relevance *= 0.7;
  if (relevance < 0.5) return ["none", 1 - relevance, relevance];
  return [best, conf, relevance];
}

function urgency(text) {
  const toks = tokenize(text), low = text.toLowerCase();
  const hits = toks.filter((t) => URG.has(t)).length + D.URGENT.filter((w) => !isAscii(w) && low.includes(w)).length;
  const letters = [...text].filter((c) => /[a-zA-Z]/.test(c));
  const caps = letters.length > 15 ? letters.filter((c) => c === c.toUpperCase()).length / letters.length : 0;
  const bangs = Math.min((text.match(/!/g) || []).length, 4);
  return round(Math.min(1, 0.25 * hits + 0.1 * bangs + (caps > 0.6 ? 0.3 : 0)));
}

function misinfo(text, hasLoc) {
  const low = text.toLowerCase();
  let s = 0.3 * D.RUMOUR_PHRASES.filter((p) => low.includes(p)).length;
  if ((text.match(/!/g) || []).length >= 3) s += 0.15;
  if (!hasLoc) s += 0.15;
  if (/\b\d{3,}\s*(feet|ft|metre|meter|m)\b/.test(low)) s += 0.2;
  return round(Math.min(1, s));
}

function keywords(text, limit = 8) {
  const tags = [...text.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => `#${m[1].toLowerCase()}`);
  const toks = tokenize(text).filter((t) => !STOP.has(t) && !PLACE_TERMS.has(t) && t.length > 2 && !/^\d+$/.test(t));
  return [...new Set([...tags, ...toks])].slice(0, limit);
}

function analyse(text, lat = null, lon = null) {
  const [hazard, conf, relevance] = classify(text);
  let place = findPlace(text);
  if (!place && lat != null && lon != null) place = nearestPlace(lat, lon);
  if (lat == null && place) { lat = place.lat; lon = place.lon; }
  return {
    language: detectLanguage(text), hazard_type: hazard, confidence: round(conf), relevance: round(relevance),
    sentiment: sentiment(text), urgency: urgency(text), misinfo_score: misinfo(text, !!place),
    place: place ? place.name : null, lat, lon, keywords: keywords(text),
  };
}

// ------------------------------------------------------------------ simulator
function pickPlace(rng, name) {
  const p = name ? D.PLACES.find((x) => x[0] === name) : rng.choice(D.PLACES);
  return { name: p[0], lat: p[2], lon: p[3] };
}
function generatePosts(n, rng, hoursBack = 0, events = D.DEFAULT_EVENTS) {
  const weights = events.map((e) => e.weight), t0 = now(), out = [];
  for (let i = 0; i < n; i++) {
    const roll = rng.random();
    let geotag = rng.random() < 0.35, place, text;
    if (roll < 0.62) { const ev = rng.weighted(events, weights); place = pickPlace(rng, ev.place); text = rng.choice(D.TEMPLATES[ev.hazard]).replaceAll("{place}", place.name); }
    else if (roll < 0.70) { place = pickPlace(rng, rng.choice(events).place); text = rng.choice(D.RUMOURS).replaceAll("{place}", place.name); geotag = false; }
    else if (roll < 0.78) { const hz = rng.choice(Object.keys(D.TEMPLATES)); place = pickPlace(rng); text = rng.choice(D.TEMPLATES[hz]).replaceAll("{place}", place.name); }
    else { place = pickPlace(rng); text = rng.choice(D.BACKGROUND).replaceAll("{place}", place.name); }
    if (rng.random() < 0.25) text += rng.choice([" #OceanAlert", " #StaySafe", " #INCOIS", " #Coast", ""]);
    const ts = hoursBack ? t0 - rng.uniform(0, hoursBack * HOUR) : t0;
    out.push({
      platform: rng.choice(D.PLATFORMS), external_id: `sim-${rng.hex()}`,
      author: `@${rng.choice(D.FIRST)}${rng.choice(D.SUFFIX)}${rng.int(1, 99)}`, text,
      lat: geotag ? place.lat + rng.uniform(-0.08, 0.08) : null, lon: geotag ? place.lon + rng.uniform(-0.08, 0.08) : null,
      likes: Math.floor(rng.lognorm(2.5, 1.3)), shares: Math.floor(rng.lognorm(1.2, 1.4)), posted_at: iso(ts),
    });
  }
  return out;
}


// ------------------------------------------------------------------ analytics
/** Analyse a raw post and return the row to store (without id). */
function analysePost(raw) {
  const text = (raw.text || "").trim();
  if (!text) return null;
  const a = analyse(text, raw.lat ?? null, raw.lon ?? null);
  return {
    platform: raw.platform || "unknown", external_id: raw.external_id || null, author: raw.author || null, text,
    language: a.language, hazard_type: a.hazard_type, relevance: a.relevance, sentiment: a.sentiment, urgency: a.urgency,
    misinfo_score: a.misinfo_score, place: a.place, lat: a.lat, lon: a.lon,
    likes: Math.max(0, Math.floor(+raw.likes || 0)), shares: Math.max(0, Math.floor(+raw.shares || 0)),
    keywords: a.keywords.join(" "),
    posted_at: raw.posted_at && ms(raw.posted_at) ? iso(ms(raw.posted_at)) : iso(now()),
  };
}

/** Weighted points for clustering. reports need .credibility (reporter's), posts are stored rows. */
function buildPoints(reports, posts, hours) {
  const since = now() - hours * HOUR, pts = [];
  for (const r of reports) {
    if (r.status === "rejected" || ms(r.observed_at) < since) continue;
    const w = (r.severity / 3) * (0.5 + (r.credibility ?? 0.4)) * (r.status === "verified" ? 2 : 1);
    pts.push({ kind: "report", lat: r.lat, lon: r.lon, w, hazard: r.hazard_type, verified: r.status === "verified", sent: null, urg: null });
  }
  for (const p of posts) {
    if (ms(p.posted_at) < since || p.hazard_type === "none" || p.relevance < 0.5 || p.lat == null) continue;
    const reach = 1 + Math.log10(1 + p.likes + 2 * p.shares);
    const w = 0.5 * p.relevance * (1 - p.misinfo_score) * reach;
    if (w <= 0.01) continue;
    pts.push({ kind: "post", lat: p.lat, lon: p.lon, w, hazard: p.hazard_type, verified: false, sent: p.sentiment, urg: p.urgency });
  }
  return pts;
}

function aggregate(pts, cell = 0.02) {
  const cells = new Map();
  for (const p of pts) {
    const key = `${Math.round(p.lat / cell)}|${Math.round(p.lon / cell)}`;
    let c = cells.get(key);
    if (!c) cells.set(key, (c = { latW: 0, lonW: 0, w: 0, hz: {}, reports: 0, posts: 0, verified: 0, sentSum: 0, urgSum: 0, nSent: 0 }));
    c.latW += p.lat * p.w; c.lonW += p.lon * p.w; c.w += p.w;
    c.hz[p.hazard] = (c.hz[p.hazard] || 0) + p.w;
    c[p.kind === "report" ? "reports" : "posts"] += 1;
    if (p.verified) c.verified += 1;
    if (p.sent != null) { c.sentSum += p.sent; c.urgSum += p.urg; c.nSent += 1; }
  }
  return [...cells.values()].map((c) => ({ ...c, lat: c.latW / c.w, lon: c.lonW / c.w }));
}


function detectHotspots(points, epsKm = CFG.EPS_KM, minW = CFG.MIN_WEIGHT) {
  const pts = aggregate(points), n = pts.length;
  const nb = pts.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i; j < n; j++) {
    if (haversine(pts[i].lat, pts[i].lon, pts[j].lat, pts[j].lon) <= epsKm) { nb[i].push(j); if (i !== j) nb[j].push(i); }
  }
  const core = nb.map((ns) => ns.reduce((s, j) => s + pts[j].w, 0) >= minW);
  const label = new Array(n).fill(-1);
  let cid = 0;
  for (let i = 0; i < n; i++) {
    if (label[i] !== -1 || !core[i]) continue;
    const stack = [i]; label[i] = cid;
    while (stack.length) { const k = stack.pop(); if (!core[k]) continue; for (const j of nb[k]) if (label[j] === -1) { label[j] = cid; stack.push(j); } }
    cid++;
  }
  const clusters = {};
  label.forEach((c, i) => { if (c >= 0) (clusters[c] = clusters[c] || []).push(pts[i]); });
  const out = Object.values(clusters).map((m) => {
    const tw = m.reduce((s, x) => s + x.w, 0);
    const lat = m.reduce((s, x) => s + x.lat * x.w, 0) / tw, lon = m.reduce((s, x) => s + x.lon * x.w, 0) / tw;
    const radius = Math.max(5, ...m.map((x) => haversine(lat, lon, x.lat, x.lon)));
    const hz = {};
    m.forEach((x) => Object.entries(x.hz).forEach(([k, v]) => (hz[k] = (hz[k] || 0) + v)));
    const mix = Object.entries(hz).sort((a, b) => b[1] - a[1]);
    const dominant = mix[0][0];
    const verified = m.reduce((s, x) => s + x.verified, 0), nSent = m.reduce((s, x) => s + x.nSent, 0);
    const level = tw >= CFG.AUTO_ALERT_SCORE * 1.5 && verified ? "alert" : tw >= CFG.AUTO_ALERT_SCORE ? "warning" : "watch";
    const place = nearestPlace(lat, lon, 150);
    return {
      lat: round(lat, 4), lon: round(lon, 4), radius_km: round(radius, 1), score: round(tw, 2), level,
      hazard_type: dominant, hazard_label: D.HAZARD_TYPES[dominant] || dominant,
      hazard_mix: Object.fromEntries(mix.map(([k, v]) => [k, round(v / tw, 2)])),
      reports: m.reduce((s, x) => s + x.reports, 0), verified_reports: verified, posts: m.reduce((s, x) => s + x.posts, 0),
      avg_sentiment: nSent ? round(m.reduce((s, x) => s + x.sentSum, 0) / nSent, 2) : null,
      avg_urgency: nSent ? round(m.reduce((s, x) => s + x.urgSum, 0) / nSent, 2) : null,
      place: place?.name || null, state: place?.state || null,
    };
  });
  return out.sort((a, b) => b.score - a.score);
}

/** New draft alerts for warning/alert hotspots not already covered by an open alert. */
function planAutoAlerts(hotspots, openAlerts) {
  const out = [], open = [...openAlerts];
  for (const h of hotspots) {
    if (h.level === "watch") continue;
    if (open.some((a) => a.hazard_type === h.hazard_type && haversine(a.lat, a.lon, h.lat, h.lon) <= a.radius_km + CFG.EPS_KM)) continue;
    const where = h.place || `${h.lat.toFixed(2)}, ${h.lon.toFixed(2)}`;
    const a = {
      hazard_type: h.hazard_type, level: h.level, title: `${h.hazard_label} near ${where}`,
      message: `${h.reports} citizen reports (${h.verified_reports} verified) and ${h.posts} social media posts indicate ${h.hazard_label.toLowerCase()} around ${where}. Review before issuing.`,
      lat: h.lat, lon: h.lon, radius_km: Math.max(h.radius_km, 10), status: "draft", source: "auto", score: h.score,
      created_at: iso(now()), expires_at: iso(now() + 24 * HOUR),
    };
    out.push(a); open.push(a);
  }
  return out;
}

function stats(reports, posts, alertCounts, hours = 24) {
  const since = now() - hours * HOUR;
  reports = reports.filter((r) => ms(r.observed_at) >= since);
  posts = posts.filter((p) => ms(p.posted_at) >= since);
  const rel = posts.filter((p) => p.hazard_type !== "none" && p.relevance >= 0.5);
  const top = new Date(); top.setUTCMinutes(0, 0, 0);
  const nb = Math.min(hours, 168), buckets = [];
  for (let i = nb - 1; i >= 0; i--) buckets.push(top.getTime() - i * HOUR);
  const bucketOf = (s) => { const d = new Date(ms(s)); d.setUTCMinutes(0, 0, 0); return d.getTime(); };
  const count = (arr, f) => arr.reduce((acc, x) => { const k = f(x); if (k != null) acc[k] = (acc[k] || 0) + 1; return acc; }, {});
  const tlR = count(reports, (r) => bucketOf(r.observed_at)), tlP = count(rel, (p) => bucketOf(p.posted_at));
  const kw = {};
  rel.forEach((p) => (p.keywords || "").split(" ").filter(Boolean).forEach((k) => (kw[k] = (kw[k] || 0) + 1)));
  const sent = { distress: 0, neutral: 0, calm: 0 };
  rel.forEach((p) => sent[p.sentiment < -0.2 ? "distress" : p.sentiment > 0.2 ? "calm" : "neutral"]++);
  const sorted = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
  return {
    window_hours: hours,
    totals: {
      reports: reports.length, verified: reports.filter((r) => r.status === "verified").length,
      pending: reports.filter((r) => r.status === "pending").length, posts: posts.length, relevant_posts: rel.length,
      possible_rumours: rel.filter((p) => p.misinfo_score >= 0.5).length,
      active_alerts: alertCounts.active || 0, draft_alerts: alertCounts.draft || 0,
    },
    by_hazard: { reports: count(reports, (r) => r.hazard_type), posts: count(rel, (p) => p.hazard_type) },
    timeline: { hours: buckets.map(iso), reports: buckets.map((b) => tlR[b] || 0), posts: buckets.map((b) => tlP[b] || 0) },
    sentiment: sent,
    languages: Object.fromEntries(sorted(count(rel, (p) => p.language), 20)),
    platforms: Object.fromEntries(sorted(count(rel, (p) => p.platform), 20)),
    top_keywords: sorted(kw, 20),
    top_places: sorted(count([...rel, ...reports], (x) => x.place), 10),
  };
}

export const engine = {
HOUR, now, iso, ms, round, mulberry32, R, haversine, inServiceArea, findPlace, nearestPlace,
analyse, generatePosts, analysePost, buildPoints, detectHotspots, planAutoAlerts, stats,
};
