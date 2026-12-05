"""Ingestion, hotspot detection, dashboard statistics and automatic alert drafting."""
import math
from collections import Counter, defaultdict
from datetime import timedelta

from . import config, db, gazetteer, nlp
from .geo import haversine_km
from .training_data import HAZARD_TYPES

LEVELS = ("watch", "warning", "alert")


# --------------------------------------------------------------------------- ingestion
def _normalise_ts(value: str | None) -> str:
    if not value:
        return db.now_iso()
    try:
        return db.iso(db.parse_iso(value))
    except ValueError:
        return db.now_iso()


def ingest_post(raw: dict) -> int | None:
    """Analyse and store one social post. Returns new id, or None if duplicate/blank."""
    text = (raw.get("text") or "").strip()
    if not text:
        return None
    platform = raw.get("platform") or "unknown"
    ext = raw.get("external_id")
    if ext and db.query_one("SELECT id FROM social_posts WHERE platform=? AND external_id=?", (platform, ext)):
        return None
    a = nlp.analyse(text, raw.get("lat"), raw.get("lon"))
    return db.insert("social_posts", {
        "platform": platform,
        "external_id": ext,
        "author": raw.get("author"),
        "text": text,
        "language": a["language"],
        "hazard_type": a["hazard_type"],
        "relevance": a["relevance"],
        "sentiment": a["sentiment"],
        "urgency": a["urgency"],
        "misinfo_score": a["misinfo_score"],
        "place": a["place"],
        "lat": a["lat"],
        "lon": a["lon"],
        "likes": int(raw.get("likes") or 0),
        "shares": int(raw.get("shares") or 0),
        "keywords": " ".join(a["keywords"]),
        "posted_at": _normalise_ts(raw.get("posted_at")),
        "created_at": db.now_iso(),
    })


_last_refresh = 0.0


def maybe_refresh_auto_alerts(min_interval_s: float = 60.0) -> None:
    """Throttled wrapper so a busy stream does not re-cluster on every post."""
    global _last_refresh
    import time

    if time.monotonic() - _last_refresh >= min_interval_s:
        _last_refresh = time.monotonic()
        refresh_auto_alerts()


def ingest_many(raws: list[dict]) -> int:
    n = sum(1 for r in raws if ingest_post(r))
    if n:
        maybe_refresh_auto_alerts()
    return n


# --------------------------------------------------------------------------- hotspots
def _points(hours: float) -> list[dict]:
    since = db.hours_ago_iso(hours)
    pts = []
    reports = db.query(
        "SELECT r.*, COALESCE(u.credibility, 0.4) AS cred FROM reports r "
        "LEFT JOIN users u ON u.id = r.user_id WHERE r.status != 'rejected' AND r.observed_at >= ?",
        (since,),
    )
    for r in reports:
        w = (r["severity"] / 3.0) * (0.5 + r["cred"]) * (2.0 if r["status"] == "verified" else 1.0)
        pts.append({"kind": "report", "lat": r["lat"], "lon": r["lon"], "w": w, "hazard": r["hazard_type"],
                    "verified": r["status"] == "verified", "sent": None, "urg": None, "id": r["id"]})
    posts = db.query(
        "SELECT * FROM social_posts WHERE posted_at >= ? AND hazard_type != 'none' AND relevance >= 0.5 "
        "AND lat IS NOT NULL",
        (since,),
    )
    for p in posts:
        reach = 1 + math.log10(1 + p["likes"] + 2 * p["shares"])
        w = 0.5 * p["relevance"] * (1 - p["misinfo_score"]) * reach
        if w <= 0.01:
            continue
        pts.append({"kind": "post", "lat": p["lat"], "lon": p["lon"], "w": w, "hazard": p["hazard_type"],
                    "verified": False, "sent": p["sentiment"], "urg": p["urgency"], "id": p["id"]})
    return pts


def _aggregate(points: list[dict], cell_deg: float = 0.02) -> list[dict]:
    """Merge points that fall in the same ~2 km cell. Keeps clustering fast when thousands of
    posts are geolocated to the same gazetteer coordinates."""
    cells: dict[tuple[int, int], dict] = {}
    for p in points:
        key = (round(p["lat"] / cell_deg), round(p["lon"] / cell_deg))
        c = cells.get(key)
        if c is None:
            c = cells[key] = {"lat_w": 0.0, "lon_w": 0.0, "w": 0.0, "hz": Counter(), "reports": 0, "posts": 0,
                              "verified": 0, "sent_sum": 0.0, "urg_sum": 0.0, "n_sent": 0}
        c["lat_w"] += p["lat"] * p["w"]
        c["lon_w"] += p["lon"] * p["w"]
        c["w"] += p["w"]
        c["hz"][p["hazard"]] += p["w"]
        c["reports" if p["kind"] == "report" else "posts"] += 1
        c["verified"] += 1 if p["verified"] else 0
        if p["sent"] is not None:
            c["sent_sum"] += p["sent"]
            c["urg_sum"] += p["urg"]
            c["n_sent"] += 1
    out = []
    for c in cells.values():
        c["lat"] = c.pop("lat_w") / c["w"]
        c["lon"] = c.pop("lon_w") / c["w"]
        out.append(c)
    return out


def detect_hotspots(hours: float = 24, eps_km: float | None = None, min_weight: float | None = None) -> list[dict]:
    """Weighted DBSCAN over reports + geolocated posts.

    A point is a core point if the summed weight of its eps-neighbourhood reaches min_weight.
    Clusters are scored by total weight; verified reports count double.
    """
    eps = eps_km or config.HOTSPOT_EPS_KM
    min_w = min_weight or config.HOTSPOT_MIN_WEIGHT
    pts = _aggregate(_points(hours))
    n = len(pts)
    neighbours = [[] for _ in range(n)]
    for i in range(n):
        for j in range(i, n):
            if haversine_km(pts[i]["lat"], pts[i]["lon"], pts[j]["lat"], pts[j]["lon"]) <= eps:
                neighbours[i].append(j)
                if i != j:
                    neighbours[j].append(i)
    core = [sum(pts[j]["w"] for j in neighbours[i]) >= min_w for i in range(n)]
    label = [-1] * n
    cid = 0
    for i in range(n):
        if label[i] != -1 or not core[i]:
            continue
        stack = [i]
        label[i] = cid
        while stack:
            k = stack.pop()
            if not core[k]:
                continue
            for j in neighbours[k]:
                if label[j] == -1:
                    label[j] = cid
                    stack.append(j)
        cid += 1

    clusters = defaultdict(list)
    for i, c in enumerate(label):
        if c >= 0:
            clusters[c].append(pts[i])

    hotspots = []
    for members in clusters.values():
        tw = sum(m["w"] for m in members)
        lat = sum(m["lat"] * m["w"] for m in members) / tw
        lon = sum(m["lon"] * m["w"] for m in members) / tw
        radius = max(5.0, max(haversine_km(lat, lon, m["lat"], m["lon"]) for m in members))
        hz = Counter()
        for m in members:
            hz.update(m["hz"])
        dominant = hz.most_common(1)[0][0]
        verified = sum(m["verified"] for m in members)
        n_sent = sum(m["n_sent"] for m in members)
        sent_avg = sum(m["sent_sum"] for m in members) / n_sent if n_sent else None
        urg_avg = sum(m["urg_sum"] for m in members) / n_sent if n_sent else None
        n_reports = sum(m["reports"] for m in members)
        n_posts = sum(m["posts"] for m in members)
        if tw >= config.AUTO_ALERT_SCORE * 1.5 and verified:
            level = "alert"
        elif tw >= config.AUTO_ALERT_SCORE:
            level = "warning"
        else:
            level = "watch"
        place = gazetteer.nearest_place(lat, lon, max_km=150)
        hotspots.append({
            "lat": round(lat, 4), "lon": round(lon, 4), "radius_km": round(radius, 1),
            "score": round(tw, 2), "level": level,
            "hazard_type": dominant, "hazard_label": HAZARD_TYPES.get(dominant, dominant),
            "hazard_mix": {k: round(v / tw, 2) for k, v in hz.most_common()},
            "reports": n_reports,
            "verified_reports": verified,
            "posts": n_posts,
            "avg_sentiment": round(sent_avg, 2) if sent_avg is not None else None,
            "avg_urgency": round(urg_avg, 2) if urg_avg is not None else None,
            "place": place["name"] if place else None,
            "state": place["state"] if place else None,
        })
    hotspots.sort(key=lambda h: h["score"], reverse=True)
    return hotspots


# --------------------------------------------------------------------------- alerts
def expire_alerts() -> None:
    db.execute("UPDATE alerts SET status='expired' WHERE status IN ('active','draft') AND expires_at IS NOT NULL "
               "AND expires_at < ?", (db.now_iso(),))


def refresh_auto_alerts() -> list[int]:
    """Draft alerts for warning/alert-level hotspots not already covered by an open alert."""
    expire_alerts()
    created = []
    open_alerts = db.query("SELECT * FROM alerts WHERE status IN ('draft','active')")
    for h in detect_hotspots():
        if h["level"] == "watch":
            continue
        covered = any(
            a["hazard_type"] == h["hazard_type"]
            and haversine_km(a["lat"], a["lon"], h["lat"], h["lon"]) <= a["radius_km"] + config.HOTSPOT_EPS_KM
            for a in open_alerts
        )
        if covered:
            continue
        where = h["place"] or f"{h['lat']:.2f}, {h['lon']:.2f}"
        aid = db.insert("alerts", {
            "hazard_type": h["hazard_type"], "level": h["level"],
            "title": f"{h['hazard_label']} near {where}",
            "message": (f"{h['reports']} citizen reports ({h['verified_reports']} verified) and {h['posts']} social "
                        f"media posts indicate {h['hazard_label'].lower()} around {where}. Review before issuing."),
            "lat": h["lat"], "lon": h["lon"], "radius_km": max(h["radius_km"], 10.0),
            "status": "draft", "source": "auto", "score": h["score"],
            "created_at": db.now_iso(), "expires_at": db.iso(db.utcnow() + timedelta(hours=24)),
        })
        open_alerts.append(db.query_one("SELECT * FROM alerts WHERE id=?", (aid,)))
        created.append(aid)
    return created


# --------------------------------------------------------------------------- stats
def _bucket_hour(ts: str) -> str:
    return ts[:13] + ":00:00+00:00"


def dashboard_stats(hours: float = 24) -> dict:
    since = db.hours_ago_iso(hours)
    reports = db.query("SELECT hazard_type, status, severity, observed_at, place FROM reports WHERE observed_at >= ?",
                       (since,))
    posts = db.query("SELECT hazard_type, relevance, sentiment, urgency, misinfo_score, language, platform, place, "
                     "keywords, posted_at FROM social_posts WHERE posted_at >= ?", (since,))
    relevant = [p for p in posts if p["hazard_type"] != "none" and p["relevance"] >= 0.5]

    # hourly timeline
    now = db.utcnow().replace(minute=0, second=0)
    n_buckets = int(min(hours, 168))
    buckets = [db.iso(now - timedelta(hours=i)) for i in range(n_buckets - 1, -1, -1)]
    tl_reports = Counter(_bucket_hour(r["observed_at"]) for r in reports)
    tl_posts = Counter(_bucket_hour(p["posted_at"]) for p in relevant)

    kw = Counter()
    for p in relevant:
        for k in (p["keywords"] or "").split():
            kw[k] += 1
    sentiment_bins = {"distress": 0, "neutral": 0, "calm": 0}
    for p in relevant:
        s = p["sentiment"]
        sentiment_bins["distress" if s < -0.2 else "calm" if s > 0.2 else "neutral"] += 1

    return {
        "window_hours": hours,
        "totals": {
            "reports": len(reports),
            "verified": sum(1 for r in reports if r["status"] == "verified"),
            "pending": sum(1 for r in reports if r["status"] == "pending"),
            "posts": len(posts),
            "relevant_posts": len(relevant),
            "possible_rumours": sum(1 for p in relevant if p["misinfo_score"] >= 0.5),
            "active_alerts": db.query_one("SELECT COUNT(*) AS n FROM alerts WHERE status='active'")["n"],
            "draft_alerts": db.query_one("SELECT COUNT(*) AS n FROM alerts WHERE status='draft'")["n"],
        },
        "by_hazard": {
            "reports": dict(Counter(r["hazard_type"] for r in reports)),
            "posts": dict(Counter(p["hazard_type"] for p in relevant)),
        },
        "timeline": {
            "hours": buckets,
            "reports": [tl_reports.get(b, 0) for b in buckets],
            "posts": [tl_posts.get(b, 0) for b in buckets],
        },
        "sentiment": sentiment_bins,
        "languages": dict(Counter(p["language"] for p in relevant).most_common()),
        "platforms": dict(Counter(p["platform"] for p in relevant).most_common()),
        "top_keywords": kw.most_common(20),
        "top_places": Counter(p["place"] for p in relevant + reports if p["place"]).most_common(10),
    }
