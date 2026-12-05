"""Runtime configuration, read from environment variables with sensible defaults."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _bool(name: str, default: bool) -> bool:
    val = os.getenv(name)
    if val is None:
        return default
    return val.strip().lower() in {"1", "true", "yes", "on"}


DB_PATH = Path(os.getenv("OCEANWATCH_DB", BASE_DIR / "oceanwatch.db"))
UPLOAD_DIR = Path(os.getenv("OCEANWATCH_UPLOADS", BASE_DIR / "uploads"))
STATIC_DIR = BASE_DIR / "static"

# Seed demo users, reports and social posts on first start (empty database).
SEED_DEMO = _bool("OCEANWATCH_SEED_DEMO", True)

# Continuously generate simulated social media posts in the background.
SIMULATE_STREAM = _bool("OCEANWATCH_SIMULATE_STREAM", True)
SIMULATE_INTERVAL_SECONDS = int(os.getenv("OCEANWATCH_SIMULATE_INTERVAL", "20"))

# Hotspot detection parameters.
HOTSPOT_EPS_KM = float(os.getenv("OCEANWATCH_HOTSPOT_EPS_KM", "30"))
HOTSPOT_MIN_WEIGHT = float(os.getenv("OCEANWATCH_HOTSPOT_MIN_WEIGHT", "3.0"))
AUTO_ALERT_SCORE = float(os.getenv("OCEANWATCH_AUTO_ALERT_SCORE", "12.0"))

# Session token lifetime.
TOKEN_TTL_HOURS = int(os.getenv("OCEANWATCH_TOKEN_TTL_HOURS", "72"))

# Max upload size for report photos/videos (bytes).
MAX_UPLOAD_BYTES = int(os.getenv("OCEANWATCH_MAX_UPLOAD_BYTES", str(8 * 1024 * 1024)))

# Optional live connector: X (Twitter) API v2 recent search.
X_BEARER_TOKEN = os.getenv("X_BEARER_TOKEN", "")
