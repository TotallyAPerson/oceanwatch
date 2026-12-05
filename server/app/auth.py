"""Password hashing (PBKDF2) and bearer-token sessions."""
import hashlib
import hmac
import secrets
from datetime import timedelta

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from . import config, db

_ITERATIONS = 200_000
_bearer = HTTPBearer(auto_error=False)

ROLES = ("citizen", "official", "analyst", "admin")
STAFF_ROLES = ("official", "analyst", "admin")


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), _ITERATIONS).hex()
    return f"pbkdf2${_ITERATIONS}${salt}${digest}"


def verify_password(password: str, stored: str) -> bool:
    try:
        _, iterations, salt, digest = stored.split("$")
    except ValueError:
        return False
    check = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), int(iterations)).hex()
    return hmac.compare_digest(check, digest)


def issue_token(user_id: int) -> str:
    token = secrets.token_urlsafe(32)
    expires = db.iso(db.utcnow() + timedelta(hours=config.TOKEN_TTL_HOURS))
    db.insert("tokens", {"token": token, "user_id": user_id, "expires_at": expires})
    return token


def revoke_token(token: str) -> None:
    db.execute("DELETE FROM tokens WHERE token = ?", (token,))


def public_user(user: dict) -> dict:
    return {k: user[k] for k in ("id", "name", "email", "role", "credibility", "created_at")}


def _user_for_token(token: str) -> dict | None:
    row = db.query_one(
        "SELECT u.* FROM tokens t JOIN users u ON u.id = t.user_id "
        "WHERE t.token = ? AND t.expires_at > ?",
        (token, db.now_iso()),
    )
    return row


def optional_user(creds: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> dict | None:
    if not creds:
        return None
    return _user_for_token(creds.credentials)


def current_user(creds: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> dict:
    user = _user_for_token(creds.credentials) if creds else None
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Sign in to continue.")
    user["_token"] = creds.credentials
    return user


def staff_user(user: dict = Depends(current_user)) -> dict:
    if user["role"] not in STAFF_ROLES:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This action needs an official or analyst account.")
    return user


def official_user(user: dict = Depends(current_user)) -> dict:
    if user["role"] not in ("official", "admin"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only officials can verify reports or issue alerts.")
    return user
