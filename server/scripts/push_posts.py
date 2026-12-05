"""Example external connector: push posts into OceanWatch over HTTP.

Use this pattern for any source (Facebook Graph API, YouTube comments, a WhatsApp
tip-line bot, a news RSS scraper). Start the server with an ingest key:

    OCEANWATCH_INGEST_KEY=change-me uvicorn app.main:app

then run:

    python scripts/push_posts.py --key change-me
"""
import argparse
import json
import urllib.request
from datetime import datetime, timezone

SAMPLE = [
    {"platform": "facebook", "external_id": "fb-1001", "author": "Kollam Fishers Group",
     "text": "Kallakkadal again at Kollam, sea came into houses near the harbour this morning"},
    {"platform": "youtube", "external_id": "yt-2002", "author": "Coastal TV",
     "text": "Huge waves at Visakhapatnam RK beach, police asking people to leave", "likes": 340, "shares": 52},
    {"platform": "x", "external_id": "x-3003", "author": "@odisha_watch",
     "text": "ପାରାଦୀପ ବାତ୍ୟା ପରେ ସମୁଦ୍ର ପାଣି ଗାଁରେ ପଶିଲା", "lat": 20.30, "lon": 86.61},
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://localhost:8000")
    ap.add_argument("--key", required=True, help="value of OCEANWATCH_INGEST_KEY on the server")
    args = ap.parse_args()
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    body = json.dumps([{**p, "posted_at": now} for p in SAMPLE]).encode()
    req = urllib.request.Request(f"{args.url}/api/social/ingest", data=body, method="POST",
                                 headers={"Content-Type": "application/json", "X-Ingest-Key": args.key})
    with urllib.request.urlopen(req) as resp:
        print(json.load(resp))


if __name__ == "__main__":
    main()
