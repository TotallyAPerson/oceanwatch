/* OceanWatch dashboard — vanilla JS, Leaflet, Chart.js. */
(() => {
  "use strict";

  // ------------------------------------------------------------------ constants
  const HAZARD_COLORS = {
    tsunami: "#7A2E8C", storm_surge: "#C42E2E", high_waves: "#2A5D87", swell_surge: "#178A8F",
    coastal_flooding: "#4D86C9", coastal_erosion: "#94673A", rip_current: "#DE7A22",
    abnormal_sea: "#6B7D2A", oil_spill: "#2B2B2B", none: "#9AA9B5",
  };
  const LEVEL_COLORS = { watch: "#C99A12", warning: "#DE7A22", alert: "#C42E2E" };
  const LEVEL_NAMES = { watch: "Watch", warning: "Warning", alert: "Alert" };
  const PLATFORM_NAMES = { x: "X", facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", unknown: "Other" };
  const QUEUE_KEY = "ow-offline-queue";
  const TOKEN_KEY = "ow-token";

  const I18N = {
    en: {
      title: "Report a hazard", what: "What are you seeing?", severity: "How serious is it?", where: "Where?",
      tapmap: "Tap the map to set the location", geo: "Use my location", when: "When did you see it?",
      describe: "Describe what you see", media: "Add a photo or video", send: "Send report",
      sev: ["Minor", "Moderate", "Serious", "Severe", "Extreme"],
      hazards: {
        tsunami: "Tsunami", storm_surge: "Storm surge", high_waves: "High waves", swell_surge: "Swell surge (Kallakkadal)",
        coastal_flooding: "Coastal flooding", coastal_erosion: "Coastal erosion", rip_current: "Rip current",
        abnormal_sea: "Abnormal sea behaviour", oil_spill: "Oil spill",
      },
    },
    hi: {
      title: "खतरे की रिपोर्ट करें", what: "आप क्या देख रहे हैं?", severity: "यह कितना गंभीर है?", where: "कहाँ?",
      tapmap: "लोकेशन चुनने के लिए नक्शे पर टैप करें", geo: "मेरी लोकेशन लें", when: "आपने यह कब देखा?",
      describe: "जो दिख रहा है, लिखें", media: "फोटो या वीडियो जोड़ें", send: "रिपोर्ट भेजें",
      sev: ["मामूली", "मध्यम", "गंभीर", "बहुत गंभीर", "अत्यंत गंभीर"],
      hazards: {
        tsunami: "सुनामी", storm_surge: "तूफ़ानी लहर", high_waves: "ऊँची लहरें", swell_surge: "स्वेल लहरें (कल्लक्कडल)",
        coastal_flooding: "तटीय बाढ़", coastal_erosion: "तटीय कटाव", rip_current: "तेज़ समुद्री धारा",
        abnormal_sea: "असामान्य समुद्री व्यवहार", oil_spill: "तेल रिसाव",
      },
    },
    ta: {
      title: "ஆபத்தைப் புகாரளிக்கவும்", what: "நீங்கள் என்ன பார்க்கிறீர்கள்?", severity: "இது எவ்வளவு தீவிரமானது?", where: "எங்கே?",
      tapmap: "இருப்பிடத்தை அமைக்க வரைபடத்தைத் தட்டவும்", geo: "என் இருப்பிடத்தைப் பயன்படுத்து", when: "எப்போது பார்த்தீர்கள்?",
      describe: "நீங்கள் பார்ப்பதை விவரிக்கவும்", media: "புகைப்படம் அல்லது வீடியோ சேர்க்கவும்", send: "அறிக்கையை அனுப்பு",
      sev: ["சிறியது", "மிதமானது", "தீவிரமானது", "மிகத் தீவிரம்", "அதி தீவிரம்"],
      hazards: {
        tsunami: "சுனாமி", storm_surge: "புயல் கடல் எழுச்சி", high_waves: "உயர் அலைகள்", swell_surge: "கள்ளக்கடல் அலை எழுச்சி",
        coastal_flooding: "கடலோர வெள்ளம்", coastal_erosion: "கடல் அரிப்பு", rip_current: "இழுப்பு நீரோட்டம்",
        abnormal_sea: "அசாதாரண கடல் நிலை", oil_spill: "எண்ணெய் கசிவு",
      },
    },
  };

  // ------------------------------------------------------------------ state
  const state = {
    token: safeGet(TOKEN_KEY),
    user: null,
    meta: null,
    view: "map",
    hours: 24,
    lang: "en",
    pick: null,           // {lat, lon} for the report form
    media: null,          // {blob, name, type, preview}
    charts: {},
  };

  // ------------------------------------------------------------------ helpers
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
  function safeSet(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } }

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function ago(iso) {
    if (!iso) return "";
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.round(s / 60)} min ago`;
    if (s < 86400) return `${Math.round(s / 3600)} h ago`;
    return `${Math.round(s / 86400)} d ago`;
  }
  const hazardName = (t) => (state.meta?.hazard_types?.[t]) || (t === "none" ? "Not a hazard" : t);
  const isStaff = () => state.user && ["official", "analyst", "admin"].includes(state.user.role);
  const isOfficial = () => state.user && ["official", "admin"].includes(state.user.role);

  let toastTimer;
  function toast(msg, isError = false) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.toggle("error", isError);
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 4200);
  }

  const isOnline = () => navigator.onLine && !OWBackend.isOffline();

  class ApiError extends Error {
    constructor(msg, status) { super(msg); this.status = status; }
  }

  // In this static build every /api/* call is answered by the in-browser backend (backend.js).
  async function api(path, opts = {}) {
    const method = opts.method || (opts.body ? "POST" : "GET");
    try {
      return await OWBackend.request(method, path, opts.body, state.token);
    } catch (e) {
      if (e instanceof OWBackend.HttpError) {
        if (e.status === 401 && state.token && !path.startsWith("/api/auth/login")) setSession(null, null);
        throw new ApiError(e.detail, e.status);
      }
      throw e; // network-style failure (simulated offline)
    }
  }

  const isImageMedia = (r) => !!r.media_url && ((r.media_type || "").startsWith("image/") || /\.(png|jpe?g|gif|webp|heic)$/i.test(r.media_url));

  // ------------------------------------------------------------------ session
  function setSession(token, user) {
    state.token = token;
    state.user = user;
    safeSet(TOKEN_KEY, token);
    renderSession();
  }

  function renderSession() {
    const btn = $("#auth-btn");
    btn.textContent = state.user ? "Sign out" : "Sign in";
    const who = $("#who");
    who.hidden = !state.user;
    who.textContent = state.user ? `${state.user.name} (${state.user.role})` : "";
    $$(".staff-only").forEach((el) => (el.hidden = !isStaff()));
    if (!isStaff() && state.view === "review") go("map");
    $("#my-reports-hint").hidden = !!state.user;
    renderDemoRole();
    if (state.view === "report") loadMyReports();
  }

  async function restoreSession() {
    if (!state.token) return renderSession();
    try { state.user = await api("/api/auth/me"); } catch { state.token = null; safeSet(TOKEN_KEY, null); }
    renderSession();
  }

  let authMode = "login";
  let afterAuth = null;
  function openAuth(then) {
    afterAuth = then || null;
    setAuthMode("login");
    $("#auth-error").hidden = true;
    $("#auth-dialog").showModal();
    $("#auth-email").focus();
  }
  function setAuthMode(mode) {
    authMode = mode;
    const reg = mode === "register";
    $("#auth-title").textContent = reg ? "Create an account" : "Sign in";
    $("#auth-submit").textContent = reg ? "Create account" : "Sign in";
    $("#auth-toggle").textContent = reg ? "Already have an account? Sign in" : "New here? Create an account";
    $("#name-field").hidden = !reg;
    $("#auth-name").required = reg;
    $("#auth-password").autocomplete = reg ? "new-password" : "current-password";
  }

  async function submitAuth(e) {
    e.preventDefault();
    const email = $("#auth-email").value.trim();
    const password = $("#auth-password").value;
    const err = $("#auth-error");
    err.hidden = true;
    try {
      const out = authMode === "register"
        ? await api("/api/auth/register", { body: { name: $("#auth-name").value.trim(), email, password } })
        : await api("/api/auth/login", { body: { email, password } });
      setSession(out.token, out.user);
      $("#auth-dialog").close();
      toast(`Signed in as ${out.user.name} (${out.user.role})`);
      flushQueue();
      refreshCurrent();
      if (afterAuth) { const f = afterAuth; afterAuth = null; f(); }
    } catch (ex) {
      err.textContent = ex.message;
      err.hidden = false;
    }
  }

  // ------------------------------------------------------------------ routing
  function go(view) {
    if (view === "review" && !isStaff()) view = "map";
    state.view = view;
    $$(".view").forEach((v) => (v.hidden = v.dataset.view !== view));
    $$(".tabs a").forEach((a) => { if (a.dataset.view !== view) a.removeAttribute("aria-current"); else a.setAttribute("aria-current", "page"); });
    if (location.hash !== `#${view}`) history.replaceState(null, "", `#${view}`);
    window.scrollTo(0, 0);
    refreshCurrent();
    if (view === "map") setTimeout(() => map.invalidateSize(), 0);
    if (view === "report") setTimeout(() => pickMap.invalidateSize(), 0);
  }

  function refreshCurrent() {
    if (!isOnline()) { updateNetStatus(); return; }
    if (state.view === "map") loadSituation();
    else if (state.view === "report") loadMyReports();
    else if (state.view === "social") loadSocial();
    else if (state.view === "review") loadReview();
    loadAlertBand();
  }

  // ------------------------------------------------------------------ base maps (no API keys)
  // Default base map: a nautical-chart style coastline bundled with the app (Natural Earth,
  // public domain), so the map needs no API key, no third-party tiles and no connection.
  // Optional: OpenStreetMap street tiles for close-up detail, which also need no key.
  const MAJOR_PORTS = new Set(["Mumbai", "Panaji", "Mangaluru", "Kochi", "Thiruvananthapuram", "Kanyakumari", "Chennai",
    "Visakhapatnam", "Paradip", "Puri", "Kolkata", "Port Blair", "Porbandar", "Kavaratti"]);

  function chartBase(m) {
    if (!m.getPane("chartBase")) { m.createPane("chartBase"); m.getPane("chartBase").style.zIndex = 250; }
    const renderer = L.canvas({ pane: "chartBase", padding: 0.5 });
    const grid = { renderer, color: "#A9C3D0", weight: 0.7, dashArray: "2 5", interactive: false };
    const g = L.layerGroup([], { attribution: 'Coastline: <a href="https://www.naturalearthdata.com/">Natural Earth</a>' });
    for (let lon = 55; lon <= 105; lon += 5) L.polyline([[-5, lon], [37, lon]], grid).addTo(g);
    for (let lat = -5; lat <= 35; lat += 5) L.polyline([[lat, 54], [lat, 106]], grid).addTo(g);
    if (window.OW_BASEMAP) {
      L.geoJSON(window.OW_BASEMAP, {
        renderer, interactive: false,
        style: { color: "#58788C", weight: 1, fillColor: "#F4F2EA", fillOpacity: 1 },
      }).addTo(g);
    }
    return g;
  }
  const streetBase = () => L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  });

  function addPlaceLabels(m, places) {
    const g = L.layerGroup().addTo(m);
    for (const p of places) {
      L.marker([p.lat, p.lon], {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: `place-label${MAJOR_PORTS.has(p.name) ? "" : " minor"}`, html: `<span>${esc(p.name)}</span>`, iconSize: null }),
      }).addTo(g);
    }
    const sync = () => m.getContainer().classList.toggle("zoom-detail", m.getZoom() >= 7);
    m.on("zoomend", sync);
    sync();
  }

  // ------------------------------------------------------------------ situation map
  const map = L.map("situation-map", { zoomControl: true, worldCopyJump: false, maxZoom: 18 }).setView([15.2, 80.5], 5);
  const mainBases = { chart: chartBase(map), street: streetBase() };
  mainBases.chart.addTo(map);
  $("#basemap").addEventListener("change", (e) => {
    Object.values(mainBases).forEach((b) => map.removeLayer(b));
    mainBases[e.target.value].addTo(map);
  });

  const layers = {
    reports: L.layerGroup().addTo(map),
    posts: L.layerGroup(),
    heat: L.heatLayer ? L.heatLayer([], { radius: 26, blur: 20, maxZoom: 9, max: 1, minOpacity: 0.3, gradient: { 0: "#9cc3d5", 0.4: "#f0c33c", 0.7: "#de7a22", 1: "#c42e2e" } }).addTo(map) : L.layerGroup(),
    hotspots: L.layerGroup().addTo(map),
    alerts: L.layerGroup().addTo(map),
  };
  // leaflet-heat throws if it redraws while the map is hidden (another tab is showing).
  if (layers.heat._redraw) {
    const redraw = layers.heat._redraw;
    layers.heat._redraw = function () { if (this._map && this._map.getSize().x > 0) redraw.call(this); };
  }

  function renderLegend() {
    $("#legend").innerHTML = Object.entries(state.meta.hazard_types)
      .map(([k, v]) => `<span><i class="swatch" style="background:${HAZARD_COLORS[k]}"></i>${esc(v)}</span>`).join("");
  }

  function reportPopup(r) {
    const img = isImageMedia(r) ? `<img src="${esc(r.media_url)}" alt="Photo attached to the report">` : "";
    const vid = r.media_url && !img ? `<p><a href="${esc(r.media_url)}" target="_blank" rel="noopener">Open attached video</a></p>` : "";
    return `<div class="pop"><h3>${esc(r.hazard_label)}</h3>
      <p class="meta">${esc(r.place || "")} · severity ${r.severity}/5 · ${ago(r.observed_at)}</p>
      <p><span class="status ${r.status}">${esc(r.status)}</span> reported by ${esc(r.reporter?.name || "Anonymous")}</p>
      ${r.description ? `<p>${esc(r.description)}</p>` : ""}${img}${vid}</div>`;
  }

  function postPopup(p) {
    return `<div class="pop"><h3>${esc(hazardName(p.hazard_type))}</h3>
      <p class="meta">${esc(PLATFORM_NAMES[p.platform] || p.platform)} · ${esc(p.author || "")} · ${ago(p.posted_at)}</p>
      <p>${esc(p.text)}</p>
      ${p.misinfo_score >= 0.5 ? '<p class="meta"><strong>Possible rumour</strong> — check before acting</p>' : ""}</div>`;
  }

  async function loadSituation() {
    const h = state.hours;
    const wantPosts = $("#layer-controls [name=posts]").checked;
    try {
      const [reports, hotspots, alerts, stats, heat, posts] = await Promise.all([
        api(`/api/reports?hours=${h}`),
        api(`/api/hotspots?hours=${Math.min(h, 168)}`),
        api("/api/alerts?status=active"),
        api(`/api/stats?hours=${Math.min(h, 168)}`),
        api(`/api/heatmap?hours=${Math.min(h, 168)}`),
        wantPosts ? api(`/api/social/posts?hours=${h}&limit=1500`) : Promise.resolve([]),
      ]);
      renderReports(reports);
      renderHotspots(hotspots);
      renderMapAlerts(alerts);
      renderKpis(stats);
      if (layers.heat.setLatLngs && map.getSize().x > 0) layers.heat.setLatLngs(heat);
      renderPosts(posts);
    } catch (e) {
      toast(`Could not load the situation: ${e.message}`, true);
    }
  }

  function renderReports(reports) {
    layers.reports.clearLayers();
    for (const r of reports) {
      const color = HAZARD_COLORS[r.hazard_type] || "#555";
      L.circleMarker([r.lat, r.lon], {
        radius: 4 + r.severity * 1.6, color: r.status === "verified" ? "#123049" : color,
        weight: r.status === "verified" ? 2.5 : 1.5, fillColor: color, fillOpacity: r.status === "pending" ? 0.35 : 0.8,
        dashArray: r.status === "pending" ? "3 3" : null,
      }).bindPopup(reportPopup(r)).addTo(layers.reports);
    }
    const list = $("#report-list");
    list.innerHTML = reports.slice(0, 8).map((r) => `
      <li><button class="row-btn" type="button" data-lat="${r.lat}" data-lon="${r.lon}">
        <i class="swatch" style="background:${HAZARD_COLORS[r.hazard_type]}"></i>
        <span class="row-title">${esc(r.hazard_label)}</span>
        <span class="status ${r.status}">${esc(r.status)}</span>
        <span class="row-sub">${esc(r.place || "")} · severity ${r.severity} · ${ago(r.observed_at)}</span>
      </button></li>`).join("") || '<li class="empty">No reports in this window.</li>';
  }

  function renderPosts(posts) {
    layers.posts.clearLayers();
    for (const p of posts) {
      if (p.lat == null) continue;
      const jitter = () => (Math.random() - 0.5) * 0.06; // spread posts that share a gazetteer point
      L.circleMarker([p.lat + jitter(), p.lon + jitter()], {
        radius: 3, weight: 0, fillOpacity: p.misinfo_score >= 0.5 ? 0.25 : 0.7,
        fillColor: HAZARD_COLORS[p.hazard_type] || "#777",
      }).bindPopup(postPopup(p)).addTo(layers.posts);
    }
  }

  function renderHotspots(hs) {
    layers.hotspots.clearLayers();
    for (const h of hs) {
      // Pixel-sized ring so small clusters stay legible at country zoom.
      L.circleMarker([h.lat, h.lon], {
        radius: 10 + Math.min(26, Math.sqrt(h.score) * 2), color: LEVEL_COLORS[h.level], weight: 2.5, dashArray: "5 4",
        fill: false,
      }).bindPopup(`<div class="pop"><h3>${esc(h.hazard_label)} near ${esc(h.place || "")}</h3>
        <p class="meta">${LEVEL_NAMES[h.level]} level · score ${h.score}</p>
        <p>${h.reports} citizen reports (${h.verified_reports} verified), ${h.posts} social posts</p>
        ${h.avg_sentiment != null ? `<p class="meta">Average tone ${h.avg_sentiment} · urgency ${h.avg_urgency}</p>` : ""}</div>`)
        .addTo(layers.hotspots);
    }
    $("#hotspot-note").textContent = hs.length ? `${hs.length} detected` : "";
    $("#hotspot-list").innerHTML = hs.slice(0, 8).map((h) => `
      <li><button class="row-btn" type="button" data-lat="${h.lat}" data-lon="${h.lon}" data-zoom="9">
        <i class="flag ${h.level}" title="${LEVEL_NAMES[h.level]}"></i>
        <span class="row-title">${esc(h.hazard_label)} · ${esc(h.place || "Open sea")}</span>
        <span class="row-figure">${Math.round(h.score)}<small>score</small></span>
        <span class="row-sub">${LEVEL_NAMES[h.level]} · ${h.reports} reports (${h.verified_reports} verified) · ${h.posts} posts</span>
      </button></li>`).join("") || '<li class="empty">No clusters of reports or posts right now.</li>';
  }

  function renderMapAlerts(alerts) {
    layers.alerts.clearLayers();
    for (const a of alerts) {
      L.circle([a.lat, a.lon], { radius: a.radius_km * 1000, color: LEVEL_COLORS[a.level], weight: 1.5, fillColor: LEVEL_COLORS[a.level], fillOpacity: 0.1 })
        .bindPopup(`<div class="pop"><h3>${esc(a.title)}</h3><p class="meta">${LEVEL_NAMES[a.level]} · issued ${ago(a.issued_at)}</p><p>${esc(a.message)}</p></div>`)
        .addTo(layers.alerts);
    }
    $("#alert-list").innerHTML = alerts.map((a) => `
      <li><button class="row-btn" type="button" data-lat="${a.lat}" data-lon="${a.lon}" data-zoom="8">
        <i class="flag ${a.level}" title="${LEVEL_NAMES[a.level]}"></i>
        <span class="row-title">${esc(a.title)}</span>
        <span class="row-figure">${Math.round(a.radius_km)}<small>km</small></span>
        <span class="row-sub">${LEVEL_NAMES[a.level]} · issued ${ago(a.issued_at)}</span>
      </button></li>`).join("") || '<li class="empty">No alerts in force.</li>';
  }

  function renderKpis(s) {
    const t = s.totals;
    const vals = [t.reports, t.verified, t.relevant_posts, t.possible_rumours];
    $$("#kpis dd").forEach((dd, i) => (dd.textContent = vals[i].toLocaleString("en-IN")));
  }

  async function loadAlertBand() {
    try {
      const alerts = await api("/api/alerts?status=active");
      const band = $("#alert-band");
      const active = alerts.filter((a) => a.status === "active");
      band.hidden = !active.length;
      band.innerHTML = active.map((a) => `
        <button class="band-item" type="button" data-lat="${a.lat}" data-lon="${a.lon}" data-zoom="8">
          <i class="flag ${a.level}"></i><strong>${LEVEL_NAMES[a.level]}: ${esc(a.title)}</strong>
          <span class="when">issued ${ago(a.issued_at)}</span>
        </button>`).join("");
      document.documentElement.style.setProperty("--band-h", active.length ? `${band.offsetHeight}px` : "0px");
    } catch { /* offline: keep last band */ }
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lat][data-lon]");
    if (!b || b.closest("#view-report")) return;
    if (state.view !== "map") go("map");
    map.flyTo([+b.dataset.lat, +b.dataset.lon], +(b.dataset.zoom || 10), { duration: 0.8 });
  });

  $("#hours").addEventListener("change", (e) => { state.hours = +e.target.value; loadSituation(); });
  $("#layer-controls").addEventListener("change", (e) => {
    const name = e.target.name;
    if (!layers[name]) return;
    if (e.target.checked) { layers[name].addTo(map); if (name === "posts") loadSituation(); }
    else map.removeLayer(layers[name]);
  });

  // ------------------------------------------------------------------ report form
  const pickMap = L.map("pick-map", { maxZoom: 18 }).setView([13.05, 80.28], 6);
  const pickChart = chartBase(pickMap).addTo(pickMap);
  L.control.layers({ "Coast chart": pickChart, "Street map": streetBase() }, null, { position: "topright" }).addTo(pickMap);
  let pickMarker = null;
  function setPick(lat, lon, zoom) {
    state.pick = { lat: +lat.toFixed(5), lon: +lon.toFixed(5) };
    if (!pickMarker) {
      pickMarker = L.marker([lat, lon], { draggable: true }).addTo(pickMap);
      pickMarker.on("dragend", () => { const p = pickMarker.getLatLng(); setPick(p.lat, p.lng); });
    } else pickMarker.setLatLng([lat, lon]);
    if (zoom) pickMap.setView([lat, lon], zoom);
    $("#loc-readout").textContent = `${state.pick.lat}, ${state.pick.lon}`;
  }
  pickMap.on("click", (e) => setPick(e.latlng.lat, e.latlng.lng));

  $("#geo-btn").addEventListener("click", () => {
    if (!navigator.geolocation) return toast("This browser cannot share its location. Tap the map instead.", true);
    $("#loc-readout").textContent = "Finding your location…";
    navigator.geolocation.getCurrentPosition(
      (pos) => setPick(pos.coords.latitude, pos.coords.longitude, 13),
      () => { $("#loc-readout").textContent = "Location unavailable. Tap the map instead."; },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  });

  function renderHazardTiles() {
    const t = I18N[state.lang];
    const checked = $("#hazard-grid input:checked")?.value;
    $("#hazard-grid").innerHTML = Object.keys(state.meta.hazard_types).map((k) => `
      <label class="hazard-tile"><input type="radio" name="hazard" value="${k}" ${k === checked ? "checked" : ""}>
        <span><i class="swatch" style="background:${HAZARD_COLORS[k]}"></i>${esc(t.hazards[k] || state.meta.hazard_types[k])}</span></label>`).join("");
  }

  function applyLang(lang) {
    state.lang = lang;
    const t = I18N[lang];
    $$("[data-i18n]").forEach((el) => { if (t[el.dataset.i18n]) el.textContent = t[el.dataset.i18n]; });
    $$(".lang-switch button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    $("#report-form").lang = lang;
    renderHazardTiles();
    renderSeverity();
  }

  function renderSeverity() {
    const v = +$("#severity").value;
    $("#severity-label").innerHTML = `<span class="num">${v}</span>${esc(I18N[state.lang].sev[v - 1])}`;
  }
  $("#severity").addEventListener("input", renderSeverity);
  $$(".lang-switch button").forEach((b) => b.addEventListener("click", () => applyLang(b.dataset.lang)));

  function localNow() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }

  async function compressImage(file, maxSide = 1600) {
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * scale);
      c.height = Math.round(bmp.height * scale);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.85));
      return blob || file;
    } catch { return file; }
  }

  // Photos are resized before upload. Keep the promise so a quick "Send" waits for it
  // instead of sending the report without its photo.
  state.mediaReady = Promise.resolve();
  $("#media").addEventListener("change", (e) => {
    const f = e.target.files[0];
    const box = $("#media-preview");
    state.media = null;
    if (!f) { box.hidden = true; state.mediaReady = Promise.resolve(); return; }
    state.mediaReady = (async () => {
      const isImg = f.type.startsWith("image/");
      const blob = isImg ? await compressImage(f) : f;
      const url = URL.createObjectURL(blob);
      state.media = { blob, name: isImg ? f.name.replace(/\.\w+$/, "") + ".jpg" : f.name, type: blob.type || f.type };
      box.innerHTML = isImg ? `<img src="${url}" alt="Preview of the attached photo">` : `<video src="${url}" controls muted></video>`;
      box.hidden = false;
    })();
  });

  function blobToDataUrl(blob) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  }
  async function dataUrlToBlob(u) { return (await fetch(u)).blob(); }

  function readQueue() { try { return JSON.parse(safeGet(QUEUE_KEY) || "[]"); } catch { return []; } }
  function writeQueue(q) { return safeSet(QUEUE_KEY, JSON.stringify(q)); }

  function updateNetStatus() {
    const q = readQueue().length;
    const el = $("#net-status");
    if (!isOnline()) { el.textContent = q ? `Offline · ${q} report${q > 1 ? "s" : ""} waiting` : "Offline"; el.hidden = false; }
    else if (q) { el.textContent = `${q} report${q > 1 ? "s" : ""} waiting to send`; el.hidden = false; }
    else el.hidden = true;
    const note = $("#queue-note");
    note.hidden = !q;
    note.textContent = q ? `${q} report${q > 1 ? "s are" : " is"} saved on this device and will be sent when you are online and signed in.` : "";
  }

  function toFormData(fields, mediaBlob, mediaName) {
    const fd = new FormData();
    Object.entries(fields).forEach(([k, v]) => { if (v != null && v !== "") fd.append(k, v); });
    if (mediaBlob) fd.append("media", mediaBlob, mediaName || "attachment");
    return fd;
  }

  async function queueReport(fields) {
    const item = { fields };
    if (state.media) {
      if (state.media.blob.size <= 3 * 1024 * 1024) {
        item.media = await blobToDataUrl(state.media.blob);
        item.mediaName = state.media.name;
      } else toast("The video is too large to keep offline. The report will be sent without it.", true);
    }
    const q = readQueue();
    q.push(item);
    if (!writeQueue(q)) {
      delete item.media;
      q[q.length - 1] = item;
      writeQueue(q);
    }
    updateNetStatus();
  }

  let flushing = false;
  async function flushQueue() {
    if (flushing || !isOnline() || !state.token) return;
    const q = readQueue();
    if (!q.length) return;
    flushing = true;
    let sent = 0;
    const remaining = [];
    for (const item of q) {
      try {
        const blob = item.media ? await dataUrlToBlob(item.media) : null;
        await api("/api/reports", { body: toFormData(item.fields, blob, item.mediaName) });
        sent++;
      } catch (e) {
        if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 401) {
          toast(`A saved report could not be sent: ${e.message}`, true); // drop invalid ones
        } else remaining.push(item);
      }
    }
    writeQueue(remaining);
    flushing = false;
    updateNetStatus();
    if (sent) { toast(`Sent ${sent} saved report${sent > 1 ? "s" : ""}.`); markDone("offline"); refreshCurrent(); }
  }

  function resetReportForm() {
    $("#report-form").reset();
    $("#severity").value = 3;
    $("#observed-at").value = localNow();
    $("#media-preview").hidden = true;
    state.media = null;
    state.mediaReady = Promise.resolve();
    renderHazardTiles();
    renderSeverity();
  }

  $("#report-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("#report-error");
    err.hidden = true;
    const hazard = $("#hazard-grid input:checked")?.value;
    const problems = [];
    if (!hazard) problems.push("choose what you are seeing");
    if (!state.pick) problems.push("set the location on the map");
    if (problems.length) { err.textContent = `To send the report, ${problems.join(" and ")}.`; err.hidden = false; return; }
    await state.mediaReady;

    const observed = $("#observed-at").value;
    const fields = {
      hazard_type: hazard, severity: $("#severity").value, lat: state.pick.lat, lon: state.pick.lon,
      description: $("#description").value.trim(),
      observed_at: observed ? new Date(observed).toISOString() : "",
      client_id: (crypto.randomUUID ? crypto.randomUUID() : `c-${Date.now()}-${Math.random().toString(16).slice(2)}`),
    };

    if (!isOnline()) {
      await queueReport(fields);
      toast("You are offline. The report is saved and will be sent automatically.");
      resetReportForm();
      return;
    }
    if (!state.token) {
      await queueReport(fields);
      resetReportForm();
      openAuth(() => flushQueue());
      toast("Sign in to send your report. It is saved on this device until then.");
      return;
    }
    const btn = e.submitter || $("#report-form button[type=submit]");
    btn.disabled = true;
    try {
      const r = await api("/api/reports", { body: toFormData(fields, state.media?.blob, state.media?.name) });
      toast(`Report sent. ${r.text_agrees === false ? "Your description reads like " + hazardName(r.nlp_hazard_type).toLowerCase() + "; an official will check it." : "An official will review it."}`);
      resetReportForm();
      loadMyReports();
      markDone("report");
    } catch (ex) {
      if (ex instanceof ApiError) { err.textContent = ex.message; err.hidden = false; }
      else { await queueReport(fields); toast("Connection dropped. The report is saved and will be sent when you reconnect."); resetReportForm(); }
    } finally { btn.disabled = false; }
  });

  async function loadMyReports() {
    updateNetStatus();
    const list = $("#my-reports");
    if (!state.user) { list.innerHTML = ""; return; }
    try {
      const rows = await api("/api/reports?mine=true&hours=720");
      list.innerHTML = rows.map((r) => `
        <li><div class="row-btn">
          <i class="swatch" style="background:${HAZARD_COLORS[r.hazard_type]}"></i>
          <span class="row-title">${esc(r.hazard_label)}</span>
          <span class="status ${r.status}">${esc(r.status)}</span>
          <span class="row-sub">${esc(r.place || "")} · ${ago(r.observed_at)}${r.review_note ? ` · “${esc(r.review_note)}”` : ""}</span>
        </div></li>`).join("") || '<li class="empty">You have not sent any reports yet.</li>';
    } catch { /* offline */ }
  }

  // ------------------------------------------------------------------ social
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.color = "#46627A";
  Chart.defaults.borderColor = "rgba(18,48,73,0.12)";

  function chart(id, config) {
    if (state.charts[id]) { state.charts[id].data = config.data; state.charts[id].update(); return; }
    state.charts[id] = new Chart($(`#${id}`), config);
  }
  const barOpts = (horizontal = true) => ({
    indexAxis: horizontal ? "y" : "x", responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { x: { grid: { display: !horizontal }, ticks: { precision: 0 } }, y: { grid: { display: horizontal ? false : true } } },
  });

  async function loadSocial() {
    const hz = $("#social-hazard").value;
    const hours = $("#social-hours").value;
    const rum = $("#social-rumours").checked;
    try {
      const [stats, posts] = await Promise.all([
        api(`/api/stats?hours=${hours}`),
        api(`/api/social/posts?hours=${hours}&limit=150${hz ? `&hazard_type=${hz}` : ""}${rum ? "&rumours_only=true" : ""}`),
      ]);
      const tl = stats.timeline;
      chart("chart-timeline", {
        type: "line",
        data: {
          labels: tl.hours.map((h) => new Date(h).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })),
          datasets: [
            { label: "Relevant posts", data: tl.posts, borderColor: "#2A5D87", backgroundColor: "rgba(42,93,135,0.12)", fill: true, tension: 0.3, pointRadius: 0 },
            { label: "Citizen reports", data: tl.reports, borderColor: "#C42E2E", tension: 0.3, pointRadius: 2 },
          ],
        },
        options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
          plugins: { legend: { position: "top", align: "end", labels: { boxWidth: 12 } } }, scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 12 } }, y: { ticks: { precision: 0 } } } },
      });

      const hzEntries = Object.entries(stats.by_hazard.posts).sort((a, b) => b[1] - a[1]);
      chart("chart-hazard", { type: "bar", data: { labels: hzEntries.map(([k]) => hazardName(k)),
        datasets: [{ data: hzEntries.map(([, v]) => v), backgroundColor: hzEntries.map(([k]) => HAZARD_COLORS[k]), borderRadius: 2 }] }, options: barOpts() });
      const s = stats.sentiment;
      chart("chart-sentiment", { type: "bar", data: { labels: ["Distress", "Neutral", "Calm"],
        datasets: [{ data: [s.distress, s.neutral, s.calm], backgroundColor: ["#C42E2E", "#9AA9B5", "#2C7A57"], borderRadius: 2 }] }, options: barOpts() });
      const langs = Object.entries(stats.languages);
      chart("chart-lang", { type: "bar", data: { labels: langs.map(([k]) => state.meta.languages[k] || k),
        datasets: [{ data: langs.map(([, v]) => v), backgroundColor: "#2A5D87", borderRadius: 2 }] }, options: barOpts() });

      $("#keywords").innerHTML = stats.top_keywords.map(([k, n]) => `<li>${esc(k)}<b>${n}</b></li>`).join("") || '<li>No terms yet</li>';

      $("#feed-count").textContent = `${posts.length} shown`;
      $("#feed").innerHTML = posts.map((p) => `
        <li>
          <div class="post-head"><span class="author">${esc(p.author || "unknown")}</span>
            <span>${esc(PLATFORM_NAMES[p.platform] || p.platform)}</span><span>${ago(p.posted_at)}</span>
            ${p.place ? `<span>${esc(p.place)}</span>` : ""}<span>${esc(state.meta.languages[p.language] || p.language)}</span></div>
          <p class="post-text" lang="${esc(p.language)}">${esc(p.text)}</p>
          <div class="tags">
            <span class="tag"><i class="swatch" style="background:${HAZARD_COLORS[p.hazard_type]}"></i>${esc(p.hazard_label)} · ${Math.round(p.relevance * 100)}%</span>
            <span class="tag">tone ${p.sentiment > 0.2 ? "calm" : p.sentiment < -0.2 ? "distress" : "neutral"}</span>
            ${p.urgency >= 0.5 ? '<span class="tag urgent">Urgent</span>' : ""}
            ${p.misinfo_score >= 0.5 ? '<span class="tag rumour">Possible rumour</span>' : ""}
            <span class="tag">♥ ${p.likes} · ↻ ${p.shares}</span>
          </div>
        </li>`).join("") || '<li class="empty">No posts match these filters.</li>';
    } catch (e) { toast(`Could not load social signals: ${e.message}`, true); }
  }
  $("#social-filters").addEventListener("change", () => { if ($("#social-rumours").checked) markDone("rumours"); loadSocial(); });

  $("#analyse-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const a = await api("/api/social/analyse", { body: { text: $("#analyse-text").value } });
      const meter = (v) => `<span class="meter"><i style="width:${Math.round(v * 100)}%"></i></span>${Math.round(v * 100)}%`;
      $("#analyse-out").innerHTML = `
        <dt>Hazard</dt><dd>${esc(a.hazard_label)}</dd>
        <dt>Relevance</dt><dd>${meter(a.relevance)}</dd>
        <dt>Confidence</dt><dd>${meter(a.confidence)}</dd>
        <dt>Language</dt><dd>${esc(a.language_name)}</dd>
        <dt>Place</dt><dd>${esc(a.place || "Not found")}</dd>
        <dt>Tone</dt><dd>${a.sentiment > 0.2 ? "Calm" : a.sentiment < -0.2 ? "Distress" : "Neutral"} (${a.sentiment})</dd>
        <dt>Urgency</dt><dd>${meter(a.urgency)}</dd>
        <dt>Rumour risk</dt><dd>${meter(a.misinfo_score)}</dd>
        <dt>Terms</dt><dd>${esc(a.keywords.join(", ") || "–")}</dd>`;
      $("#analyse-out").hidden = false;
    } catch (ex) { toast(ex.message, true); }
  });

  // ------------------------------------------------------------------ review (staff)
  async function loadReview() {
    if (!isStaff()) return;
    $("#review-role-hint").textContent = isOfficial() ? "" : "Analysts can view the queue. Only officials can verify reports or issue alerts.";
    try {
      const [pending, drafts] = await Promise.all([
        api("/api/reports?status=pending&hours=168"),
        api("/api/alerts?status=draft"),
      ]);
      $("#review-count").textContent = pending.length || "";
      const dis = isOfficial() ? "" : "disabled";
      $("#queue").innerHTML = pending.map((r) => {
        const isImg = isImageMedia(r);
        const thumb = isImg ? `<img class="thumb" src="${esc(r.media_url)}" alt="Photo from the reporter">`
          : `<div class="thumb">${r.media_url ? `<a href="${esc(r.media_url)}" target="_blank" rel="noopener">Video</a>` : "No photo"}</div>`;
        const agree = r.text_agrees === true ? '<span class="ok">Description matches the hazard</span>'
          : r.text_agrees === false ? `<span class="warn">Description reads like ${esc(hazardName(r.nlp_hazard_type).toLowerCase())}</span>`
          : "<span>No description to check</span>";
        const cred = r.reporter?.credibility;
        return `<li data-id="${r.id}">${thumb}
          <div>
            <h3>${esc(r.hazard_label)} · severity ${r.severity}/5</h3>
            <p class="meta">${esc(r.place || "")} (${r.lat.toFixed(3)}, ${r.lon.toFixed(3)}) · observed ${ago(r.observed_at)} · by ${esc(r.reporter?.name || "Anonymous")}</p>
            ${r.description ? `<p class="desc">${esc(r.description)}</p>` : ""}
            <div class="checks">${agree}${cred != null ? `<span>Reporter credibility ${Math.round(cred * 100)}%</span>` : ""}
              <button class="link" type="button" data-lat="${r.lat}" data-lon="${r.lon}" data-zoom="11">Show on map</button></div>
            <div class="actions">
              <input type="text" placeholder="Note for the record (optional)" aria-label="Review note" ${dis}>
              <button class="btn btn-verify btn-small" type="button" data-review="verified" ${dis}>Verify</button>
              <button class="btn btn-reject btn-small" type="button" data-review="rejected" ${dis}>Reject</button>
            </div>
          </div></li>`;
      }).join("") || '<li class="empty">Nothing waiting. New citizen reports will appear here.</li>';

      $("#draft-alerts").innerHTML = drafts.map((a) => `
        <li><div class="row-btn" data-alert="${a.id}">
          <i class="flag ${a.level}" title="${LEVEL_NAMES[a.level]}"></i>
          <span class="row-title">${esc(a.title)}</span>
          <span class="row-figure">${a.score ? Math.round(a.score) : "–"}<small>score</small></span>
          <span class="row-sub">${LEVEL_NAMES[a.level]} · ${a.source === "auto" ? "auto-drafted" : "manual"} ${ago(a.created_at)}</span>
          <span class="draft-actions">
            <button class="btn btn-primary btn-small" type="button" data-alert-action="issue" ${dis}>Issue</button>
            <button class="btn btn-quiet btn-small" type="button" data-alert-action="cancel" ${dis}>Discard</button>
          </span>
        </div></li>`).join("") || '<li class="empty">No drafts.</li>';
    } catch (e) { toast(`Could not load the review queue: ${e.message}`, true); }
  }

  $("#queue").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-review]");
    if (!b) return;
    const li = b.closest("li");
    try {
      await api(`/api/reports/${li.dataset.id}/review`, { body: { status: b.dataset.review, note: $("input", li).value || null } });
      toast(b.dataset.review === "verified" ? "Report verified." : "Report rejected.");
      loadReview();
    } catch (ex) { toast(ex.message, true); }
  });

  $("#draft-alerts").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-alert-action]");
    if (!b) return;
    const id = b.closest("[data-alert]").dataset.alert;
    try {
      await api(`/api/alerts/${id}/${b.dataset.alertAction}`, { method: "POST" });
      toast(b.dataset.alertAction === "issue" ? "Alert issued to the public map." : "Draft discarded.");
      if (b.dataset.alertAction === "issue") markDone("issue");
      loadReview(); loadAlertBand();
    } catch (ex) { toast(ex.message, true); }
  });

  $("#alert-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const place = state.meta.places[+$("#alert-place").value];
    try {
      await api("/api/alerts", { body: {
        hazard_type: $("#alert-hazard").value, level: $("#alert-level").value, title: $("#alert-title").value.trim(),
        message: $("#alert-message").value.trim(), lat: place.lat, lon: place.lon, radius_km: +$("#alert-radius").value,
        issue_now: $("#alert-issue").checked,
      } });
      if ($("#alert-issue").checked) markDone("issue");
      toast($("#alert-issue").checked ? "Alert issued to the public map." : "Alert saved as a draft.");
      e.target.reset();
      loadReview(); loadAlertBand();
    } catch (ex) { toast(ex.message, true); }
  });

  $$("[data-export]").forEach((b) => b.addEventListener("click", async () => {
    try {
      const blob = await api(`/api/export/reports.${b.dataset.export}`);
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob instanceof Blob ? blob : new Blob([JSON.stringify(blob)])), download: `oceanwatch-reports.${b.dataset.export}` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (ex) { toast(ex.message, true); }
  }));

  $("#simulate-btn").addEventListener("click", async () => {
    try { const r = await api("/api/social/simulate?count=25", { method: "POST" }); toast(`Added ${r.stored} simulated posts.`); loadReview(); }
    catch (ex) { toast(ex.message, true); }
  });

  // ------------------------------------------------------------------ demo guide
  const STEPS_KEY = "ow-demo-steps";
  const doneSteps = new Set(JSON.parse(safeGet(STEPS_KEY) || "[]"));
  function markDone(step) {
    doneSteps.add(step);
    safeSet(STEPS_KEY, JSON.stringify([...doneSteps]));
    $$(".steps li").forEach((li) => li.classList.toggle("done", doneSteps.has(li.dataset.step)));
  }
  const compact = () => matchMedia("(max-width: 900px)").matches;

  function setDemoOpen(open) {
    $("#demo-panel").hidden = !open;
    document.body.classList.toggle("demo-open", open);
    $("#demo-btn").setAttribute("aria-expanded", String(open));
    setTimeout(() => {
      if (state.view === "map") map.invalidateSize();
      if (state.view === "report") pickMap.invalidateSize();
      if (state.view === "social") Object.values(state.charts).forEach((c) => c.resize());
    }, 0);
    safeSet("ow-demo-seen", "1");
  }
  function afterDemoAction() { if (compact()) setDemoOpen(false); }

  function renderDemoRole() {
    const email = state.user?.email;
    $$(".role-switch button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.roleEmail === email)));
    const who = $("#demo-who");
    if (who) who.textContent = state.user
      ? `Signed in as ${state.user.name}, ${state.user.role}. Credibility ${Math.round(state.user.credibility * 100)}%.`
      : "Not signed in. Anyone can view the map; reporting needs an account.";
  }

  async function signInAs(email) {
    if (state.user?.email === email) return;
    const out = await api("/api/auth/login", { body: { email, password: "demo1234" } });
    setSession(out.token, out.user);
    toast(`Signed in as ${out.user.name} (${out.user.role})`);
    flushQueue();
    refreshCurrent();
  }

  $("#demo-btn").addEventListener("click", () => setDemoOpen($("#demo-panel").hidden));
  $("#demo-close").addEventListener("click", () => setDemoOpen(false));
  $$(".role-switch button").forEach((b) => b.addEventListener("click", async () => {
    try { await signInAs(b.dataset.roleEmail); } catch (ex) { toast(ex.message, true); }
  }));
  $$("[data-demo-go]").forEach((b) => b.addEventListener("click", () => { go(b.dataset.demoGo); afterDemoAction(); }));

  $("#demo-offline").addEventListener("change", (e) => {
    OWBackend.setOffline(e.target.checked);
    toast(e.target.checked ? "Connection off. Reports you send now are saved on this device." : "Connection back. Sending any saved reports.");
  });

  $("#scenario-buttons").innerHTML = Object.entries(OWBackend.scenarios())
    .map(([k, label]) => `<button class="btn btn-small" type="button" data-scenario="${k}">${esc(label)}</button>`).join("");
  $("#scenario-buttons").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-scenario]");
    if (!b) return;
    if (!isOnline()) return toast("Switch the connection back on to receive new social media posts.", true);
    b.disabled = true;
    try {
      const r = await OWBackend.runScenario(b.dataset.scenario);
      markDone("scenario");
      go("map");
      map.flyTo([r.lat, r.lon], 7, { duration: 1 });
      const drafted = r.drafted ? ` ${r.drafted} alert${r.drafted > 1 ? "s" : ""} drafted for officials to review.` : "";
      toast(`${r.label}: ${r.posts} posts and ${r.reports} citizen reports added.${drafted}`);
      afterDemoAction();
    } catch (ex) { toast(ex.message, true); }
    finally { b.disabled = false; }
  });

  $("#demo-review").addEventListener("click", async () => {
    try {
      if (!isOfficial()) await signInAs("official@demo.in");
      go("review");
      afterDemoAction();
    } catch (ex) { toast(ex.message, true); }
  });
  $("#demo-rumours").addEventListener("click", () => {
    $("#social-rumours").checked = true;
    go("social");
    markDone("rumours");
    afterDemoAction();
  });
  // Two-step confirm (no browser dialog): the first click arms the button for five seconds.
  let resetArmed = 0;
  $("#demo-reset").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    if (!isStaff()) return toast("Sign in as the official or analyst to reset the shared demo data.", true);
    if (Date.now() - resetArmed > 5000) {
      resetArmed = Date.now();
      btn.textContent = "Click again to replace all demo data";
      setTimeout(() => { if (Date.now() - resetArmed >= 5000) btn.textContent = "Reset demo data"; }, 5100);
      return;
    }
    resetArmed = 0;
    btn.disabled = true;
    btn.textContent = "Resetting…";
    try {
      await OWBackend.reset();
      safeSet(STEPS_KEY, null);
      safeSet(QUEUE_KEY, null);
      toast("Demo data reset.");
      setTimeout(() => location.reload(), 800);
    } catch (ex) {
      toast(ex.message, true);
      btn.disabled = false;
      btn.textContent = "Reset demo data";
    }
  });

  // ------------------------------------------------------------------ boot
  $("#auth-btn").addEventListener("click", async () => {
    if (!state.user) return openAuth();
    try { await api("/api/auth/logout", { method: "POST" }); } catch { /* ignore */ }
    setSession(null, null);
    toast("Signed out.");
  });
  $("#auth-form").addEventListener("submit", submitAuth);
  $("#auth-cancel").addEventListener("click", () => $("#auth-dialog").close());
  $("#auth-toggle").addEventListener("click", () => setAuthMode(authMode === "login" ? "register" : "login"));
  $$("[data-demo]").forEach((b) => b.addEventListener("click", () => {
    setAuthMode("login");
    $("#auth-email").value = b.dataset.demo;
    $("#auth-password").value = "demo1234";
    $("#auth-form").requestSubmit();
  }));

  $$("a[data-view]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); go(a.dataset.view); }));
  window.addEventListener("hashchange", () => go(location.hash.slice(1) || "map"));
  window.addEventListener("online", () => { updateNetStatus(); flushQueue(); refreshCurrent(); });
  window.addEventListener("offline", updateNetStatus);

  async function boot() {
    try { state.meta = await api("/api/meta"); }
    catch { toast("The server is not reachable. Showing what is saved on this device.", true); return; }
    renderLegend();
    addPlaceLabels(map, state.meta.places);
    addPlaceLabels(pickMap, state.meta.places);
    if (matchMedia("(max-width: 640px)").matches) $("#layer-details").open = false;
    applyLang("en");
    $("#observed-at").value = localNow();
    const hzOpts = Object.entries(state.meta.hazard_types).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("");
    $("#social-hazard").insertAdjacentHTML("beforeend", hzOpts);
    $("#alert-hazard").innerHTML = hzOpts;
    $("#alert-place").innerHTML = state.meta.places.map((p, i) => `<option value="${i}">${esc(p.name)}, ${esc(p.state)}</option>`).join("");
    await restoreSession();
    go(location.hash.slice(1) || "map");
    markDone("__init");
    if (!safeGet("ow-demo-seen")) setDemoOpen(true);
    flushQueue();
    setInterval(() => { if (!document.hidden && isOnline()) refreshCurrent(); }, 20000);
  }

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  boot();
})();
