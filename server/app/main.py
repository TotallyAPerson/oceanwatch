"""OceanWatch — crowdsourced ocean hazard reporting and social media analytics.

Run:  uvicorn app.main:app --reload     (from the project root)
"""
import asyncio
import csv
import io
import logging
import random
import uuid
from contextlib import asynccontextmanager
from datetime import timedelta
from typing import Literal

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from starlette.concurrency import run_in_threadpool

from . import analytics, auth, config, connectors, db, gazetteer, nlp, seed, simulator
from .geo import in_service_area
from .training_data import HAZARD_TYPES

log = logging.getLogger("oceanwatch")


# --------------------------------------------------------------------------- background jobs
async def _stream_loop():
    rng = random.Random()
    since_id = None
    ticks = 0
    while True:
        await asyncio.sleep(config.SIMULATE_INTERVAL_SECONDS)
        try:
            if config.SIMULATE_STREAM:
                await run_in_threadpool(analytics.ingest_many, simulator.generate_posts(rng.randint(1, 4), rng=rng))
            ticks += 1
            if config.X_BEARER_TOKEN and ticks % 15 == 0:
                posts = await run_in_threadpool(connectors.fetch_x_recent, 50, since_id)
                if posts:
                    since_id = max(p["external_id"] for p in posts)
                    await run_in_threadpool(analytics.ingest_many, posts)
        except Exception:  # keep the loop alive
            log.exception("stream tick failed")


@asynccontextmanager
async def lifespan(app: FastAPI):
    config.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    db.get_conn()
    if config.SEED_DEMO:
        await run_in_threadpool(seed.seed_if_empty)
    task = asyncio.create_task(_stream_loop()) if (config.SIMULATE_STREAM or config.X_BEARER_TOKEN) else None
    yield
    if task:
        task.cancel()


app = FastAPI(title="OceanWatch API", version="1.0.0", lifespan=lifespan,
              description="Crowdsourced ocean hazard reports, social media analytics, hotspots and alerts.")


# --------------------------------------------------------------------------- models
EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: str = Field(pattern=EMAIL_PATTERN, max_length=254)
    password: str = Field(min_length=8, max_length=128)
    phone: str | None = Field(default=None, max_length=20)


class LoginIn(BaseModel):
    email: str = Field(max_length=254)
    password: str


class ReviewIn(BaseModel):
    status: Literal["verified", "rejected"]
    note: str | None = Field(default=None, max_length=500)


class AlertIn(BaseModel):
    hazard_type: str
    level: Literal["watch", "warning", "alert"]
    title: str = Field(min_length=4, max_length=140)
    message: str = Field(min_length=10, max_length=1000)
    lat: float
    lon: float
    radius_km: float = Field(gt=0, le=500)
    hours_valid: float = Field(default=24, gt=0, le=168)
    issue_now: bool = False

    @field_validator("hazard_type")
    @classmethod
    def known_hazard(cls, v):
        if v not in HAZARD_TYPES:
            raise ValueError("Unknown hazard type")
        return v


class PostIn(BaseModel):
    platform: str = Field(max_length=30)
    text: str = Field(min_length=1, max_length=5000)
    external_id: str | None = None
    author: str | None = None
    lat: float | None = None
    lon: float | None = None
    likes: int = 0
    shares: int = 0
    posted_at: str | None = None


# --------------------------------------------------------------------------- meta & auth
@app.get("/api/health")
def health():
    return {"ok": True, "time": db.now_iso()}


@app.get("/api/meta")
def meta():
    return {
        "hazard_types": HAZARD_TYPES,
        "levels": ["watch", "warning", "alert"],
        "languages": nlp.LANGUAGE_NAMES,
        "places": [{"name": p[0], "state": p[1], "lat": p[2], "lon": p[3]} for p in gazetteer.PLACES],
        "live_connectors": {"x": bool(config.X_BEARER_TOKEN)},
        "simulated_stream": config.SIMULATE_STREAM,
    }


@app.post("/api/auth/register", status_code=201)
def register(body: RegisterIn):
    if db.query_one("SELECT id FROM users WHERE email = ?", (body.email.lower(),)):
        raise HTTPException(409, "An account with this email already exists. Sign in instead.")
    uid = db.insert("users", {
        "name": body.name.strip(), "email": body.email.lower(), "phone": body.phone,
        "password_hash": auth.hash_password(body.password), "role": "citizen", "credibility": 0.5,
        "created_at": db.now_iso(),
    })
    user = db.query_one("SELECT * FROM users WHERE id = ?", (uid,))
    return {"token": auth.issue_token(uid), "user": auth.public_user(user)}


@app.post("/api/auth/login")
def login(body: LoginIn):
    user = db.query_one("SELECT * FROM users WHERE email = ?", (body.email.lower(),))
    if not user or not auth.verify_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Email or password is incorrect.")
    return {"token": auth.issue_token(user["id"]), "user": auth.public_user(user)}


@app.post("/api/auth/logout")
def logout(user: dict = Depends(auth.current_user)):
    auth.revoke_token(user["_token"])
    return {"ok": True}


@app.get("/api/auth/me")
def me(user: dict = Depends(auth.current_user)):
    return auth.public_user(user)


# --------------------------------------------------------------------------- reports
def _report_out(r: dict, staff: bool) -> dict:
    out = dict(r)
    name = out.pop("reporter_name", None)
    cred = out.pop("reporter_credibility", None)
    out["hazard_label"] = HAZARD_TYPES.get(r["hazard_type"], r["hazard_type"])
    out["media_url"] = f"/uploads/{r['media_path']}" if r.get("media_path") else None
    # Does the free-text description agree with the hazard the citizen picked?
    nlp_type = r.get("nlp_hazard_type")
    out["text_agrees"] = None if not nlp_type or nlp_type == "none" else nlp_type == r["hazard_type"]
    if staff:
        out["reporter"] = {"name": name, "credibility": cred}
    else:
        out["reporter"] = {"name": name.split()[0] if name else "Anonymous"}
        out.pop("user_id", None)
        out.pop("client_id", None)
    return out


_REPORT_SELECT = ("SELECT r.*, u.name AS reporter_name, u.credibility AS reporter_credibility "
                  "FROM reports r LEFT JOIN users u ON u.id = r.user_id")


@app.post("/api/reports", status_code=201)
async def create_report(
    hazard_type: str = Form(...),
    severity: int = Form(..., ge=1, le=5),
    lat: float = Form(...),
    lon: float = Form(...),
    description: str = Form("", max_length=2000),
    observed_at: str | None = Form(None),
    client_id: str | None = Form(None, max_length=64),
    media: UploadFile | None = File(None),
    user: dict = Depends(auth.current_user),
):
    if hazard_type not in HAZARD_TYPES:
        raise HTTPException(422, f"Choose a hazard type from: {', '.join(HAZARD_TYPES)}")
    if not in_service_area(lat, lon):
        raise HTTPException(422, "This location is outside the Indian coastal service area. Check the map pin.")
    if client_id:
        existing = db.query_one(_REPORT_SELECT + " WHERE r.client_id = ?", (client_id,))
        if existing:  # offline client re-syncing a report it already sent
            return JSONResponse(_report_out(existing, staff=False), status_code=200)

    observed = db.now_iso()
    if observed_at:
        try:
            ts = db.parse_iso(observed_at)
            if ts <= db.utcnow() + timedelta(minutes=5):
                observed = db.iso(ts)
        except ValueError:
            pass

    media_path = None
    if media is not None and media.filename:
        ctype = (media.content_type or "").lower()
        if not (ctype.startswith("image/") or ctype.startswith("video/")):
            raise HTTPException(422, "Attach a photo or a video file.")
        data = await media.read()
        if len(data) > config.MAX_UPLOAD_BYTES:
            raise HTTPException(413, f"Attachments must be under {config.MAX_UPLOAD_BYTES // (1024 * 1024)} MB.")
        ext = (media.filename.rsplit(".", 1)[-1] if "." in media.filename else ctype.split("/")[-1])[:5].lower()
        media_path = f"{uuid.uuid4().hex}.{''.join(c for c in ext if c.isalnum()) or 'bin'}"
        (config.UPLOAD_DIR / media_path).write_bytes(data)

    a = nlp.analyse(description, lat, lon) if description.strip() else None
    place = (a or {}).get("place") or (gazetteer.nearest_place(lat, lon) or {}).get("name")
    rid = db.insert("reports", {
        "user_id": user["id"], "client_id": client_id, "hazard_type": hazard_type, "severity": severity,
        "description": description.strip(), "lat": lat, "lon": lon, "place": place, "media_path": media_path,
        "language": a["language"] if a else None,
        "nlp_hazard_type": a["hazard_type"] if a else None, "nlp_confidence": a["confidence"] if a else None,
        "observed_at": observed, "created_at": db.now_iso(),
    })
    await run_in_threadpool(analytics.maybe_refresh_auto_alerts, 10)
    row = db.query_one(_REPORT_SELECT + " WHERE r.id = ?", (rid,))
    return _report_out(row, staff=user["role"] in auth.STAFF_ROLES)


@app.get("/api/reports")
def list_reports(
    hours: float = Query(48, gt=0, le=720),
    status: str | None = None,
    hazard_type: str | None = None,
    mine: bool = False,
    limit: int = Query(500, gt=0, le=5000),
    user: dict | None = Depends(auth.optional_user),
):
    sql = _REPORT_SELECT + " WHERE r.observed_at >= ?"
    params: list = [db.hours_ago_iso(hours)]
    staff = bool(user and user["role"] in auth.STAFF_ROLES)
    if status:
        sql += " AND r.status = ?"
        params.append(status)
    elif not staff and not mine:
        sql += " AND r.status != 'rejected'"
    if hazard_type:
        sql += " AND r.hazard_type = ?"
        params.append(hazard_type)
    if mine:
        if not user:
            raise HTTPException(401, "Sign in to see your reports.")
        sql += " AND r.user_id = ?"
        params.append(user["id"])
    sql += " ORDER BY r.observed_at DESC LIMIT ?"
    params.append(limit)
    return [_report_out(r, staff) for r in db.query(sql, params)]


@app.get("/api/reports/{rid}")
def get_report(rid: int, user: dict | None = Depends(auth.optional_user)):
    r = db.query_one(_REPORT_SELECT + " WHERE r.id = ?", (rid,))
    if not r:
        raise HTTPException(404, "Report not found.")
    return _report_out(r, staff=bool(user and user["role"] in auth.STAFF_ROLES))


@app.post("/api/reports/{rid}/review")
def review_report(rid: int, body: ReviewIn, user: dict = Depends(auth.official_user)):
    r = db.query_one("SELECT * FROM reports WHERE id = ?", (rid,))
    if not r:
        raise HTTPException(404, "Report not found.")
    with db.tx() as conn:
        conn.execute("UPDATE reports SET status=?, review_note=?, verified_by=?, verified_at=? WHERE id=?",
                     (body.status, body.note, user["id"], db.now_iso(), rid))
        if r["user_id"] and r["status"] != body.status:
            delta = 0.05 if body.status == "verified" else -0.1
            if r["status"] in ("verified", "rejected"):  # undo the earlier decision's effect
                delta += -0.05 if r["status"] == "verified" else 0.1
            conn.execute("UPDATE users SET credibility = MIN(1.0, MAX(0.05, credibility + ?)) WHERE id = ?",
                         (delta, r["user_id"]))
    analytics.refresh_auto_alerts()
    return _report_out(db.query_one(_REPORT_SELECT + " WHERE r.id = ?", (rid,)), staff=True)


# --------------------------------------------------------------------------- social media
@app.get("/api/social/posts")
def list_posts(
    hours: float = Query(24, gt=0, le=720),
    hazard_type: str | None = None,
    min_relevance: float = Query(0.5, ge=0, le=1),
    rumours_only: bool = False,
    place: str | None = None,
    limit: int = Query(100, gt=0, le=2000),
):
    sql = "SELECT * FROM social_posts WHERE posted_at >= ? AND relevance >= ?"
    params: list = [db.hours_ago_iso(hours), min_relevance]
    if min_relevance > 0:
        sql += " AND hazard_type != 'none'"
    if hazard_type:
        sql += " AND hazard_type = ?"
        params.append(hazard_type)
    if rumours_only:
        sql += " AND misinfo_score >= 0.5"
    if place:
        sql += " AND place = ?"
        params.append(place)
    sql += " ORDER BY posted_at DESC LIMIT ?"
    params.append(limit)
    rows = db.query(sql, params)
    for r in rows:
        r["hazard_label"] = HAZARD_TYPES.get(r["hazard_type"], "Not a hazard")
        r["keywords"] = (r["keywords"] or "").split()
    return rows


@app.post("/api/social/ingest")
def ingest(posts: list[PostIn], x_ingest_key: str | None = Header(None),
           user: dict | None = Depends(auth.optional_user)):
    import os

    key = os.getenv("OCEANWATCH_INGEST_KEY")
    if not ((key and x_ingest_key == key) or (user and user["role"] in auth.STAFF_ROLES)):
        raise HTTPException(401, "Send an X-Ingest-Key header or sign in with a staff account.")
    n = analytics.ingest_many([p.model_dump() for p in posts])
    return {"received": len(posts), "stored": n}


@app.post("/api/social/simulate")
def simulate(count: int = Query(25, gt=0, le=1000), user: dict = Depends(auth.staff_user)):
    n = analytics.ingest_many(simulator.generate_posts(count))
    analytics.refresh_auto_alerts()
    return {"stored": n}


@app.post("/api/social/analyse")
def analyse_text(body: dict):
    text = str(body.get("text", ""))[:5000]
    if not text.strip():
        raise HTTPException(422, "Send some text to analyse.")
    out = nlp.analyse(text)
    out["hazard_label"] = HAZARD_TYPES.get(out["hazard_type"], "Not a hazard")
    out["language_name"] = nlp.LANGUAGE_NAMES.get(out["language"], out["language"])
    return out


# --------------------------------------------------------------------------- analytics
@app.get("/api/hotspots")
def hotspots(hours: float = Query(24, gt=0, le=168), eps_km: float | None = Query(None, gt=1, le=200)):
    return analytics.detect_hotspots(hours=hours, eps_km=eps_km)


@app.get("/api/stats")
def stats(hours: float = Query(24, gt=0, le=168)):
    return analytics.dashboard_stats(hours)


@app.get("/api/heatmap")
def heatmap(hours: float = Query(24, gt=0, le=168)):
    """[lat, lon, intensity] triples for a heat layer."""
    return [[p["lat"], p["lon"], round(min(1.0, p["w"] / 3), 3)] for p in analytics._points(hours)]


# --------------------------------------------------------------------------- alerts
def _alert_out(a: dict) -> dict:
    a = dict(a)
    a["hazard_label"] = HAZARD_TYPES.get(a["hazard_type"], a["hazard_type"])
    return a


@app.get("/api/alerts")
def list_alerts(status: str | None = None, user: dict | None = Depends(auth.optional_user)):
    analytics.expire_alerts()
    staff = bool(user and user["role"] in auth.STAFF_ROLES)
    if not staff:
        rows = db.query("SELECT * FROM alerts WHERE status='active' ORDER BY issued_at DESC")
    elif status:
        rows = db.query("SELECT * FROM alerts WHERE status=? ORDER BY created_at DESC", (status,))
    else:
        rows = db.query("SELECT * FROM alerts WHERE status IN ('draft','active') ORDER BY "
                        "CASE status WHEN 'draft' THEN 0 ELSE 1 END, created_at DESC")
    return [_alert_out(a) for a in rows]


@app.post("/api/alerts", status_code=201)
def create_alert(body: AlertIn, user: dict = Depends(auth.official_user)):
    now = db.utcnow()
    aid = db.insert("alerts", {
        "hazard_type": body.hazard_type, "level": body.level, "title": body.title, "message": body.message,
        "lat": body.lat, "lon": body.lon, "radius_km": body.radius_km,
        "status": "active" if body.issue_now else "draft", "source": "manual", "created_by": user["id"],
        "created_at": db.iso(now), "issued_at": db.iso(now) if body.issue_now else None,
        "expires_at": db.iso(now + timedelta(hours=body.hours_valid)),
    })
    return _alert_out(db.query_one("SELECT * FROM alerts WHERE id=?", (aid,)))


@app.post("/api/alerts/{aid}/{action}")
def alert_action(aid: int, action: Literal["issue", "cancel"], user: dict = Depends(auth.official_user)):
    a = db.query_one("SELECT * FROM alerts WHERE id=?", (aid,))
    if not a:
        raise HTTPException(404, "Alert not found.")
    if action == "issue":
        if a["status"] != "draft":
            raise HTTPException(409, "Only draft alerts can be issued.")
        db.execute("UPDATE alerts SET status='active', issued_at=?, created_by=COALESCE(created_by, ?) WHERE id=?",
                   (db.now_iso(), user["id"], aid))
    else:
        db.execute("UPDATE alerts SET status='cancelled' WHERE id=?", (aid,))
    return _alert_out(db.query_one("SELECT * FROM alerts WHERE id=?", (aid,)))


# --------------------------------------------------------------------------- exports
_EXPORT_COLS = ["id", "hazard_type", "severity", "status", "lat", "lon", "place", "description", "observed_at",
                "created_at", "nlp_hazard_type", "nlp_confidence", "reporter_name", "reporter_credibility"]


@app.get("/api/export/reports.csv")
def export_csv(hours: float = Query(168, gt=0, le=8760), user: dict = Depends(auth.staff_user)):
    rows = db.query(_REPORT_SELECT + " WHERE r.observed_at >= ? ORDER BY r.observed_at", (db.hours_ago_iso(hours),))
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=_EXPORT_COLS, extrasaction="ignore")
    w.writeheader()
    w.writerows(rows)
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv",
                             headers={"Content-Disposition": "attachment; filename=oceanwatch-reports.csv"})


@app.get("/api/export/reports.geojson")
def export_geojson(hours: float = Query(168, gt=0, le=8760), user: dict = Depends(auth.staff_user)):
    rows = db.query(_REPORT_SELECT + " WHERE r.observed_at >= ?", (db.hours_ago_iso(hours),))
    fc = {"type": "FeatureCollection", "features": [
        {"type": "Feature", "geometry": {"type": "Point", "coordinates": [r["lon"], r["lat"]]},
         "properties": {k: r[k] for k in _EXPORT_COLS if k not in ("lat", "lon")}}
        for r in rows
    ]}
    return JSONResponse(fc, headers={"Content-Disposition": "attachment; filename=oceanwatch-reports.geojson"})


# --------------------------------------------------------------------------- frontend
config.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=config.UPLOAD_DIR), name="uploads")
app.mount("/static", StaticFiles(directory=config.STATIC_DIR), name="static")


@app.get("/", include_in_schema=False)
def index():
    return FileResponse(config.STATIC_DIR / "index.html")


@app.get("/sw.js", include_in_schema=False)
def service_worker():
    return FileResponse(config.STATIC_DIR / "sw.js", media_type="application/javascript")
