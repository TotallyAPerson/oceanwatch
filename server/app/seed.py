"""Demo data: accounts, citizen reports and a 36-hour social media history."""
import random
from datetime import timedelta

from . import analytics, auth, db, nlp, simulator

DEMO_PASSWORD = "demo1234"

DEMO_USERS = [
    ("Ravi Kumar", "citizen@demo.in", "citizen", 0.6),
    ("Dr. Anjali Menon", "official@demo.in", "official", 0.9),
    ("Sameer Patil", "analyst@demo.in", "analyst", 0.8),
    ("Fathima Beevi", "fathima@demo.in", "citizen", 0.75),
    ("Joseph D'Souza", "joseph@demo.in", "citizen", 0.55),
    ("Lakshmi Narayanan", "lakshmi@demo.in", "citizen", 0.7),
    ("Bikash Sahoo", "bikash@demo.in", "citizen", 0.65),
    ("Arjun Nair", "arjun@demo.in", "citizen", 0.4),
]

REPORT_TEXT = {
    "storm_surge": ["Sea water came into our street with the cyclone wind, boats damaged at the jetty",
                    "Surge flooding the fishing hamlet, families moving to the cyclone shelter"],
    "swell_surge": ["Kallakkadal again, waves entered houses even though there is no wind",
                    "Sea came in suddenly on a sunny morning, seawall overtopped"],
    "high_waves": ["Very high waves crashing on the promenade, water on the road",
                   "Rough sea, waves 3-4 m, fishermen have not gone out"],
    "rip_current": ["Strong current pulling swimmers out, lifeguards blowing whistles",
                    "Two tourists rescued from rip current near the main beach"],
    "coastal_flooding": ["High tide water flooding the low lying lanes near the shore",
                         "Knee deep seawater near the market, shops closed"],
    "coastal_erosion": ["Erosion has taken away the beach road, two houses cracked"],
    "abnormal_sea": ["The sea pulled back far from the usual line, people walking on exposed sand"],
    "oil_spill": ["Black oil and tar balls on the beach, dead fish"],
}


def seed_if_empty(n_posts: int = 700, rng_seed: int = 7) -> bool:
    if db.query_one("SELECT COUNT(*) AS n FROM users")["n"]:
        return False
    rng = random.Random(rng_seed)
    now = db.utcnow()

    ids = {}
    for name, email, role, cred in DEMO_USERS:
        ids[email] = db.insert("users", {
            "name": name, "email": email, "password_hash": auth.hash_password(DEMO_PASSWORD),
            "role": role, "credibility": cred, "created_at": db.iso(now - timedelta(days=rng.randint(10, 200))),
        })
    citizens = [ids[e] for _, e, r, _ in DEMO_USERS if r == "citizen"]
    official = ids["official@demo.in"]

    # Citizen reports: clustered on the simulator's events plus scattered reports elsewhere.
    plan = []
    for ev in simulator.DEFAULT_EVENTS:
        plan += [ev["hazard"] + "|" + ev["place"]] * (ev["weight"] * 3)
    plan += ["coastal_erosion|Kozhikode", "oil_spill|Mumbai", "abnormal_sea|Nagapattinam", "high_waves|Visakhapatnam",
             "coastal_erosion|Kanyakumari", "high_waves|Udupi"]
    for item in plan:
        hazard, place_name = item.split("|")
        place = next(p for p in simulator.gazetteer.PLACES if p[0] == place_name)
        lat = place[2] + rng.uniform(-0.12, 0.12)
        lon = place[3] + rng.uniform(-0.06, 0.06)
        text = rng.choice(REPORT_TEXT[hazard])
        a = nlp.analyse(text, lat, lon)
        observed = now - timedelta(hours=rng.uniform(0.2, 34))
        status = rng.choices(["pending", "verified", "rejected"], weights=[5, 4, 1])[0]
        db.insert("reports", {
            "user_id": rng.choice(citizens), "hazard_type": hazard, "severity": rng.randint(2, 5),
            "description": text, "lat": round(lat, 5), "lon": round(lon, 5), "place": a["place"] or place_name,
            "language": a["language"], "nlp_hazard_type": a["hazard_type"], "nlp_confidence": a["confidence"],
            "status": status, "verified_by": official if status != "pending" else None,
            "verified_at": db.iso(observed + timedelta(minutes=40)) if status != "pending" else None,
            "review_note": {"verified": "Confirmed with field team", "rejected": "No corroboration"}.get(status),
            "observed_at": db.iso(observed), "created_at": db.iso(observed + timedelta(minutes=2)),
        })

    for raw in simulator.generate_posts(n_posts, rng=rng, hours_back=36):
        analytics.ingest_post(raw)

    # One alert already issued by the duty officer, the rest drafted automatically.
    db.insert("alerts", {
        "hazard_type": "storm_surge", "level": "alert", "title": "Storm surge alert for Odisha coast",
        "message": "Storm surge of 1–1.5 m above astronomical tide likely near Paradip and Jagatsinghpur. "
                   "Move away from the shoreline and follow district administration instructions.",
        "lat": 20.27, "lon": 86.66, "radius_km": 60, "status": "active", "source": "manual", "score": None,
        "created_by": official, "created_at": db.iso(now - timedelta(hours=5)),
        "issued_at": db.iso(now - timedelta(hours=5)), "expires_at": db.iso(now + timedelta(hours=19)),
    })
    analytics.refresh_auto_alerts()
    return True
