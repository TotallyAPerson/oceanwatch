"""Synthetic social media stream for demos and load testing.

Generates posts clustered around a few active "events" (e.g. a storm surge near Paradip)
plus background chatter and occasional rumours, in several Indian languages. Swap this
for a live connector (see connectors.py) in production.
"""
import random
from datetime import timedelta

from . import db, gazetteer

PLATFORMS = ["x", "facebook", "instagram", "youtube"]

TEMPLATES = {
    "tsunami": [
        "Strong tremor felt in {place}, people talking about a tsunami. Moving to higher ground",
        "Tsunami sirens near {place}?? Is this a drill or real",
        "{place} में सुनामी की चेतावनी, लोग घर छोड़ रहे हैं",
        "Earthquake then the sea started rising at {place} #tsunami",
    ],
    "storm_surge": [
        "Cyclone winds hammering {place}, storm surge water entering the fishing colony",
        "Storm surge at {place}! Sea water 1 km inland, boats smashed",
        "{place} में चक्रवात, समुद्र का पानी गाँव में घुस गया। मदद चाहिए",
        "Landfall close to {place}, surge flooding the low lying areas #cyclone",
        "{place} புயல், கடல் நீர் ஊருக்குள் புகுந்தது",
    ],
    "high_waves": [
        "Huge waves at {place} beach today, water splashing over the road",
        "Rough sea at {place}, fishermen have pulled their boats up. Very high waves",
        "{place} கடற்கரையில் பெரிய அலைகள், யாரும் கடலுக்கு செல்ல வேண்டாம்",
        "Never seen waves this big at {place}! Stay off the beach",
        "{place} में बहुत ऊँची लहरें, बीच पर मत जाओ",
    ],
    "swell_surge": [
        "Kallakkadal at {place} again, sky is clear but the sea came into the houses",
        "{place} തീരത്ത് കള്ളക്കടൽ, കടൽ കയറി",
        "Swell surge hitting {place} with no wind at all, weird and scary",
    ],
    "coastal_flooding": [
        "Seawater flooding the streets of {place}, knee deep near the market",
        "Houses near the shore in {place} flooded, families shifting to the school",
        "{place} കടൽ വെള്ളം വീടുകളിൽ കയറി",
        "{place} में समुद्र का पानी सड़कों पर, घरों में पानी घुसा",
    ],
    "coastal_erosion": [
        "Erosion at {place} has eaten the beach road, two houses collapsed",
        "{place} കടലാക്രമണം രൂക്ഷം, വീടുകൾ തകർന്നു",
        "Sea wall at {place} gave way, erosion getting worse every day",
    ],
    "rip_current": [
        "Rip current at {place} beach, lifeguards pulled out two tourists",
        "Strong undertow at {place}, a swimmer is missing. Please don't swim",
        "{place} में तेज धारा, दो लोग बह गए",
    ],
    "abnormal_sea": [
        "Sea receded far at {place}, people walking on the sea bed collecting fish",
        "Something strange at {place}, water pulled back suddenly",
        "{place} கடல் உள்வாங்கியது, மக்கள் அச்சம்",
    ],
    "oil_spill": [
        "Oil spill washing up at {place}, black sludge and dead fish",
        "Tar balls all over {place} beach after the ship accident",
        "{place} में तेल रिसाव, तट काला हो गया",
    ],
}

RUMOURS = [
    "NASA says a 100 feet tsunami will hit {place} tonight, forward this to everyone!!!",
    "Heard that the government is hiding a huge wave coming to {place}. Share before deleted!!!",
    "Viral video: sea will swallow {place} tomorrow, astrologer predicted it",
    "{place} में 500 फीट की लहर आएगी, आगे भेजें!!!",
]

BACKGROUND = [
    "Beautiful sunset at {place} today",
    "Evening walk at {place} with family, sea is calm",
    "Best fish fry in {place}, highly recommend",
    "Beach cleanup at {place} this Sunday, join us",
    "Weekend trip to {place}, lovely weather",
    "Traffic is terrible near {place} because of the festival",
    "{place} में समुद्र किनारे आज अच्छा मौसम है",
    "Sea is normal at {place} now, the alert was lifted. Stay safe everyone",
    "Thanks to the coast guard for rescuing the fishermen near {place}",
]

FIRST = ["arun", "meera", "rahul", "fathima", "joseph", "lakshmi", "sanjay", "anita", "vivek", "divya",
         "kiran", "sneha", "imran", "priya", "suresh", "kavya", "rohan", "nisha", "manoj", "asha"]
SUFFIX = ["_live", "_news", "92", "_coast", "official", "_daily", "_tv", "", "_fisher", "_reports"]


def _handle(rng: random.Random) -> str:
    return f"@{rng.choice(FIRST)}{rng.choice(SUFFIX)}{rng.randint(1, 99)}"


def _pick_place(rng: random.Random, name: str | None = None) -> dict:
    if name:
        for p in gazetteer.PLACES:
            if p[0] == name:
                return {"name": p[0], "lat": p[2], "lon": p[3]}
    p = rng.choice(gazetteer.PLACES)
    return {"name": p[0], "lat": p[2], "lon": p[3]}


DEFAULT_EVENTS = [
    {"place": "Paradip", "hazard": "storm_surge", "weight": 4},
    {"place": "Kochi", "hazard": "swell_surge", "weight": 3},
    {"place": "Chennai", "hazard": "high_waves", "weight": 3},
    {"place": "Puri", "hazard": "rip_current", "weight": 1},
    {"place": "Mumbai", "hazard": "coastal_flooding", "weight": 2},
]


def generate_posts(n: int, rng: random.Random | None = None, hours_back: float = 0.0,
                   events: list[dict] | None = None) -> list[dict]:
    """Return n raw posts (not yet analysed). If hours_back > 0, timestamps are spread over that window."""
    rng = rng or random.Random()
    events = events or DEFAULT_EVENTS
    weights = [e["weight"] for e in events]
    now = db.utcnow()
    posts = []
    for _ in range(n):
        roll = rng.random()
        geotag = rng.random() < 0.35
        if roll < 0.62:
            ev = rng.choices(events, weights=weights)[0]
            place = _pick_place(rng, ev["place"])
            text = rng.choice(TEMPLATES[ev["hazard"]]).format(place=place["name"])
        elif roll < 0.70:
            place = _pick_place(rng, rng.choice(events)["place"])
            text = rng.choice(RUMOURS).format(place=place["name"])
            geotag = False
        elif roll < 0.78:
            hazard = rng.choice(list(TEMPLATES))
            place = _pick_place(rng)
            text = rng.choice(TEMPLATES[hazard]).format(place=place["name"])
        else:
            place = _pick_place(rng)
            text = rng.choice(BACKGROUND).format(place=place["name"])
        if rng.random() < 0.25:
            text += rng.choice([" #OceanAlert", " #StaySafe", " #INCOIS", " #Coast", ""])
        ts = now - timedelta(seconds=rng.uniform(0, hours_back * 3600)) if hours_back else now
        jitter = lambda: rng.uniform(-0.08, 0.08)
        posts.append({
            "platform": rng.choice(PLATFORMS),
            "external_id": f"sim-{rng.getrandbits(48):x}",
            "author": _handle(rng),
            "text": text,
            "lat": place["lat"] + jitter() if geotag else None,
            "lon": place["lon"] + jitter() if geotag else None,
            "likes": int(rng.lognormvariate(2.5, 1.3)),
            "shares": int(rng.lognormvariate(1.2, 1.4)),
            "posted_at": db.iso(ts),
        })
    return posts
