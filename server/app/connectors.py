"""Live social media connectors.

Only X (Twitter) API v2 recent search is wired in; it activates when X_BEARER_TOKEN is set.
Any other source (Facebook Graph API, YouTube comments, a WhatsApp tip-line, a news RSS
scraper) can push posts to POST /api/social/ingest using the same JSON shape:
  {"platform", "external_id", "author", "text", "lat", "lon", "likes", "shares", "posted_at"}
"""
import json
import urllib.parse
import urllib.request

from . import config

X_QUERY = (
    "(tsunami OR \"storm surge\" OR \"high waves\" OR kallakkadal OR \"coastal flooding\" OR \"sea erosion\" "
    "OR \"rip current\" OR \"oil spill\" OR cyclone OR सुनामी OR சுனாமி OR புயல் OR കടലാക്രമണം) "
    "(india OR kerala OR odisha OR chennai OR mumbai OR goa OR andaman) -is:retweet"
)


def fetch_x_recent(max_results: int = 50, since_id: str | None = None) -> list[dict]:
    if not config.X_BEARER_TOKEN:
        return []
    params = {
        "query": X_QUERY,
        "max_results": str(max(10, min(100, max_results))),
        "tweet.fields": "created_at,public_metrics,geo,lang,author_id",
        "expansions": "geo.place_id",
        "place.fields": "geo,full_name",
    }
    if since_id:
        params["since_id"] = since_id
    url = "https://api.x.com/2/tweets/search/recent?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {config.X_BEARER_TOKEN}"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        payload = json.load(resp)

    places = {}
    for pl in payload.get("includes", {}).get("places", []):
        bbox = pl.get("geo", {}).get("bbox")
        if bbox and len(bbox) == 4:
            places[pl["id"]] = ((bbox[1] + bbox[3]) / 2, (bbox[0] + bbox[2]) / 2)

    posts = []
    for t in payload.get("data", []):
        lat = lon = None
        geo = t.get("geo") or {}
        coords = (geo.get("coordinates") or {}).get("coordinates")
        if coords:
            lon, lat = coords
        elif geo.get("place_id") in places:
            lat, lon = places[geo["place_id"]]
        metrics = t.get("public_metrics", {})
        posts.append({
            "platform": "x",
            "external_id": t["id"],
            "author": t.get("author_id"),
            "text": t.get("text", ""),
            "lat": lat,
            "lon": lon,
            "likes": metrics.get("like_count", 0),
            "shares": metrics.get("retweet_count", 0) + metrics.get("quote_count", 0),
            "posted_at": t.get("created_at"),
        })
    return posts
