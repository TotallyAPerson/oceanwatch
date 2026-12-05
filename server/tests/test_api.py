import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["OCEANWATCH_DB"] = os.path.join(_tmp, "test.db")
os.environ["OCEANWATCH_UPLOADS"] = os.path.join(_tmp, "uploads")
os.environ["OCEANWATCH_SIMULATE_STREAM"] = "0"
os.environ["OCEANWATCH_SEED_DEMO"] = "1"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import analytics, nlp  # noqa: E402
from app.main import app  # noqa: E402

PNG = (b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
       b"\x00\x00\x00\x0cIDATx\x9cc\xf8\x0f\x00\x00\x01\x01\x00\x05\x18\xd8N\x00\x00\x00\x00IEND\xaeB`\x82")


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def login(client, email, password="demo1234"):
    r = client.post("/api/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


# ------------------------------------------------------------------ NLP
@pytest.mark.parametrize("text,expected", [
    ("Huge waves smashing the sea wall at Marine Drive, stay away", "high_waves"),
    ("Cyclone landfall near Paradip, storm surge flooding villages", "storm_surge"),
    ("Two boys dragged out by a strong rip current at Puri beach", "rip_current"),
    ("Tar balls and black oil on Juhu beach after the ship leak", "oil_spill"),
    ("Kallakkadal at Alappuzha, sea came in on a calm sunny day", "swell_surge"),
    ("சென்னை கடற்கரையில் பெரிய அலைகள்", "high_waves"),
    ("കൊല്ലം സുനാമി മുന്നറിയിപ്പ്", "tsunami"),
    ("Lovely evening at the beach with friends", "none"),
])
def test_classifier(text, expected):
    assert nlp.analyse(text)["hazard_type"] == expected


def test_language_place_and_rumour():
    a = nlp.analyse("NASA says 100 feet tsunami will hit Chennai tonight, forward this!!!")
    assert a["place"] == "Chennai" and a["lat"] is not None
    assert a["misinfo_score"] >= 0.5
    assert nlp.analyse("मुंबई में ऊँची लहरें")["language"] == "hi"
    assert nlp.analyse("Help! trapped by flood water, need rescue now")["urgency"] >= 0.5


# ------------------------------------------------------------------ auth
def test_register_login_me(client):
    r = client.post("/api/auth/register", json={"name": "Test User", "email": "t@example.com", "password": "secret123"})
    assert r.status_code == 201
    tok = r.json()["token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {tok}"}).json()
    assert me["role"] == "citizen"
    assert client.post("/api/auth/register", json={"name": "Dup", "email": "t@example.com",
                                                   "password": "secret123"}).status_code == 409
    assert client.post("/api/auth/login", json={"email": "t@example.com", "password": "nope"}).status_code == 401


# ------------------------------------------------------------------ reports
def test_report_flow(client):
    citizen = login(client, "citizen@demo.in")
    official = login(client, "official@demo.in")

    data = {"hazard_type": "high_waves", "severity": "4", "lat": "13.05", "lon": "80.28",
            "description": "Very high waves at Marina beach, water on the road", "client_id": "offline-abc-1"}
    r = client.post("/api/reports", data=data, files={"media": ("wave.png", PNG, "image/png")}, headers=citizen)
    assert r.status_code == 201, r.text
    rep = r.json()
    assert rep["place"] == "Chennai" and rep["nlp_hazard_type"] == "high_waves" and rep["text_agrees"] is True
    assert client.get(rep["media_url"]).status_code == 200

    # Offline re-sync with the same client_id is idempotent.
    again = client.post("/api/reports", data=data, headers=citizen)
    assert again.status_code == 200 and again.json()["id"] == rep["id"]

    # Validation
    assert client.post("/api/reports", data={**data, "client_id": "x2", "lat": "51.5", "lon": "0"},
                       headers=citizen).status_code == 422
    assert client.post("/api/reports", data={**data, "client_id": "x3"}).status_code == 401

    # Citizens cannot review; officials can, and reviewer credibility moves.
    assert client.post(f"/api/reports/{rep['id']}/review", json={"status": "verified"},
                       headers=citizen).status_code == 403
    before = client.get("/api/auth/me", headers=citizen).json()["credibility"]
    r = client.post(f"/api/reports/{rep['id']}/review", json={"status": "verified", "note": "CCTV confirms"},
                    headers=official)
    assert r.status_code == 200 and r.json()["status"] == "verified"
    after = client.get("/api/auth/me", headers=citizen).json()["credibility"]
    assert after == pytest.approx(min(1.0, before + 0.05))

    mine = client.get("/api/reports?mine=true", headers=citizen).json()
    assert any(x["id"] == rep["id"] for x in mine)
    public = client.get("/api/reports").json()
    assert all("user_id" not in x for x in public)


# ------------------------------------------------------------------ social, hotspots, alerts
def test_social_and_analytics(client):
    analyst = login(client, "analyst@demo.in")
    assert client.post("/api/social/simulate?count=40", headers=analyst).json()["stored"] == 40
    posts = client.get("/api/social/posts?limit=50").json()
    assert posts and all(p["hazard_type"] != "none" for p in posts)
    rumours = client.get("/api/social/posts?rumours_only=true").json()
    assert all(p["misinfo_score"] >= 0.5 for p in rumours)

    r = client.post("/api/social/ingest", headers=analyst, json=[
        {"platform": "x", "external_id": "t1", "text": "Storm surge flooding Digha beach road #cyclone"},
        {"platform": "x", "external_id": "t1", "text": "duplicate"},
    ])
    assert r.json() == {"received": 2, "stored": 1}
    assert client.post("/api/social/ingest", json=[{"platform": "x", "text": "hi"}]).status_code == 401

    hs = client.get("/api/hotspots").json()
    assert hs and hs[0]["score"] >= hs[-1]["score"]
    assert {"lat", "lon", "level", "hazard_type", "posts", "reports"} <= hs[0].keys()

    st = client.get("/api/stats").json()
    assert st["totals"]["relevant_posts"] > 0 and len(st["timeline"]["hours"]) == 24
    assert client.get("/api/heatmap").json()


def test_alert_lifecycle(client):
    official = login(client, "official@demo.in")
    citizen = login(client, "citizen@demo.in")
    analytics.refresh_auto_alerts()
    drafts = client.get("/api/alerts?status=draft", headers=official).json()
    assert drafts, "seeded hotspots should produce auto-drafted alerts"
    assert all(a["status"] == "active" for a in client.get("/api/alerts").json())  # public sees only active

    body = {"hazard_type": "high_waves", "level": "warning", "title": "High waves off Goa",
            "message": "Waves of 3.5 m expected, avoid beaches.", "lat": 15.49, "lon": 73.83, "radius_km": 40}
    assert client.post("/api/alerts", json=body, headers=citizen).status_code == 403
    a = client.post("/api/alerts", json=body, headers=official).json()
    assert a["status"] == "draft"
    issued = client.post(f"/api/alerts/{a['id']}/issue", headers=official).json()
    assert issued["status"] == "active"
    assert any(x["id"] == a["id"] for x in client.get("/api/alerts").json())
    assert client.post(f"/api/alerts/{a['id']}/issue", headers=official).status_code == 409
    assert client.post(f"/api/alerts/{a['id']}/cancel", headers=official).json()["status"] == "cancelled"


def test_exports(client):
    analyst = login(client, "analyst@demo.in")
    csv_text = client.get("/api/export/reports.csv", headers=analyst).text
    assert csv_text.startswith("id,hazard_type")
    gj = client.get("/api/export/reports.geojson", headers=analyst).json()
    assert gj["type"] == "FeatureCollection" and gj["features"]
    assert client.get("/api/export/reports.csv").status_code == 401


def test_frontend_served(client):
    assert client.get("/").status_code == 200
    assert client.get("/static/app.js").status_code == 200


def test_ingest_key(client, monkeypatch):
    monkeypatch.setenv("OCEANWATCH_INGEST_KEY", "k123")
    post = [{"platform": "facebook", "external_id": "fb-1", "text": "Kallakkadal at Kollam, sea entered houses"}]
    assert client.post("/api/social/ingest", json=post, headers={"X-Ingest-Key": "wrong"}).status_code == 401
    assert client.post("/api/social/ingest", json=post, headers={"X-Ingest-Key": "k123"}).json()["stored"] == 1
