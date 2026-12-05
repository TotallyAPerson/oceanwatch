"""SQLite storage layer. Uses only the standard library."""
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone

from . import config

_lock = threading.RLock()

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    phone         TEXT,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'citizen',   -- citizen | official | analyst | admin
    credibility   REAL NOT NULL DEFAULT 0.5,         -- 0..1, adjusted by verification outcomes
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tokens (
    token      TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER REFERENCES users(id),
    client_id       TEXT UNIQUE,                     -- set by offline clients to de-duplicate syncs
    hazard_type     TEXT NOT NULL,
    severity        INTEGER NOT NULL,                -- 1..5
    description     TEXT NOT NULL DEFAULT '',
    lat             REAL NOT NULL,
    lon             REAL NOT NULL,
    place           TEXT,
    media_path      TEXT,
    language        TEXT,
    nlp_hazard_type TEXT,                            -- what the text classifier thinks
    nlp_confidence  REAL,
    status          TEXT NOT NULL DEFAULT 'pending', -- pending | verified | rejected
    review_note     TEXT,
    verified_by     INTEGER REFERENCES users(id),
    verified_at     TEXT,
    observed_at     TEXT NOT NULL,
    created_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reports_created ON reports(created_at);

CREATE TABLE IF NOT EXISTS social_posts (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    platform      TEXT NOT NULL,
    external_id   TEXT,
    author        TEXT,
    text          TEXT NOT NULL,
    language      TEXT,
    hazard_type   TEXT,
    relevance     REAL,                              -- probability post is about an ocean hazard
    sentiment     REAL,                              -- -1 (panic/distress) .. +1 (calm/positive)
    urgency       REAL,                              -- 0..1
    misinfo_score REAL,                              -- 0..1 heuristic rumour risk
    place         TEXT,
    lat           REAL,
    lon           REAL,
    likes         INTEGER DEFAULT 0,
    shares        INTEGER DEFAULT 0,
    keywords      TEXT,                              -- space-separated
    posted_at     TEXT NOT NULL,
    created_at    TEXT NOT NULL,
    UNIQUE(platform, external_id)
);
CREATE INDEX IF NOT EXISTS idx_posts_posted ON social_posts(posted_at);

CREATE TABLE IF NOT EXISTS alerts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    hazard_type TEXT NOT NULL,
    level       TEXT NOT NULL,                       -- watch | warning | alert
    title       TEXT NOT NULL,
    message     TEXT NOT NULL,
    lat         REAL NOT NULL,
    lon         REAL NOT NULL,
    radius_km   REAL NOT NULL,
    status      TEXT NOT NULL DEFAULT 'draft',       -- draft | active | cancelled | expired
    source      TEXT NOT NULL DEFAULT 'manual',      -- manual | auto
    score       REAL,
    created_by  INTEGER REFERENCES users(id),
    created_at  TEXT NOT NULL,
    issued_at   TEXT,
    expires_at  TEXT
);
"""


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(microsecond=0)


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).replace(microsecond=0).isoformat()


def now_iso() -> str:
    return iso(utcnow())


def hours_ago_iso(hours: float) -> str:
    return iso(utcnow() - timedelta(hours=hours))


def parse_iso(value: str) -> datetime:
    dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt


_conn: sqlite3.Connection | None = None


def get_conn() -> sqlite3.Connection:
    global _conn
    with _lock:
        if _conn is None:
            config.DB_PATH.parent.mkdir(parents=True, exist_ok=True)
            _conn = sqlite3.connect(config.DB_PATH, check_same_thread=False)
            _conn.row_factory = sqlite3.Row
            _conn.execute("PRAGMA foreign_keys = ON")
            _conn.execute("PRAGMA journal_mode = WAL")
            _conn.executescript(SCHEMA)
            _conn.commit()
        return _conn


def reset_connection() -> None:
    """Close and forget the connection (used by tests to switch databases)."""
    global _conn
    with _lock:
        if _conn is not None:
            _conn.close()
        _conn = None


@contextmanager
def tx():
    conn = get_conn()
    with _lock:
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise


def query(sql: str, params: tuple | list = ()) -> list[dict]:
    with _lock:
        cur = get_conn().execute(sql, params)
        return [dict(r) for r in cur.fetchall()]


def query_one(sql: str, params: tuple | list = ()) -> dict | None:
    rows = query(sql, params)
    return rows[0] if rows else None


def execute(sql: str, params: tuple | list = ()) -> int:
    with tx() as conn:
        cur = conn.execute(sql, params)
        return cur.lastrowid


def insert(table: str, data: dict) -> int:
    cols = ", ".join(data.keys())
    marks = ", ".join("?" for _ in data)
    return execute(f"INSERT INTO {table} ({cols}) VALUES ({marks})", tuple(data.values()))
