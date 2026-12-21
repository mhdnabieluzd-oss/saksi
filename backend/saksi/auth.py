"""Small, dependency-free session authentication for the SAKSI analyst console.

The deployment should set SAKSI_SESSION_SECRET and SAKSI_DFIR_PASSWORD_HASH. The fallback
hash below is a one-way PBKDF2 hash of the project's requested demo credentials, not the
plaintext password. Anyone deploying this outside a lab must override both values.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import os
import secrets
import time
from typing import Optional

USERNAME = os.environ.get("SAKSI_DFIR_USERNAME") or "Analyst@67"
_DEFAULT_HASH = (
    "pbkdf2_sha256$260000$qT5YK5PLNHa8QDXMEpA7Kg==$"
    "R6oeJeHBGf0qIQAp4SywUnscXbTKYabF4WiAppGLkJc="
)
PASSWORD_HASH = os.environ.get("SAKSI_DFIR_PASSWORD_HASH") or _DEFAULT_HASH
SESSION_SECRET = os.environ.get("SAKSI_SESSION_SECRET") or secrets.token_hex(32)
TOKEN_TTL_SECONDS = 2 * 60 * 60


def _b64(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).decode("ascii").rstrip("=")


def _unb64(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def _normalise_hash(value: str) -> str:
    """Accept a PBKDF2 hash or a plain SHA-256 hex digest for controlled deployments."""
    if value.startswith("pbkdf2_sha256$"):
        return value
    if len(value) == 64 and all(ch in "0123456789abcdef" for ch in value.lower()):
        # Legacy/alternate deployments may set SHA-256(password). Keep the comparison one-way.
        return "sha256$" + value.lower()
    raise ValueError("SAKSI_DFIR_PASSWORD_HASH must be a PBKDF2 or SHA-256 hash")


def _check_password(password: str) -> bool:
    configured = _normalise_hash(PASSWORD_HASH)
    if configured.startswith("sha256$"):
        return hmac.compare_digest(hashlib.sha256(password.encode("utf-8")).hexdigest(), configured[7:])
    _, iterations, salt_b64, digest_b64 = configured.split("$", 3)
    actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), _unb64(salt_b64), int(iterations))
    return hmac.compare_digest(actual, _unb64(digest_b64))


def authenticate(username: str, password: str) -> bool:
    """Constant-time check for the configured analyst account."""
    user_ok = hmac.compare_digest(username.strip().encode("utf-8"), USERNAME.encode("utf-8"))
    pass_ok = _check_password(password)
    return user_ok and pass_ok


def issue_token(username: str = USERNAME) -> str:
    """Return a compact HMAC-signed bearer token with an expiry timestamp."""
    expires = int(time.time()) + TOKEN_TTL_SECONDS
    payload = f"{username}|{expires}|{secrets.token_urlsafe(12)}"
    body = _b64(payload.encode("utf-8"))
    signature = _b64(hmac.new(SESSION_SECRET.encode("utf-8"), body.encode("ascii"), hashlib.sha256).digest())
    return f"{body}.{signature}"


def verify_token(token: Optional[str]) -> Optional[str]:
    """Return the username for a valid unexpired token, otherwise None."""
    if not token or "." not in token:
        return None
    body, signature = token.rsplit(".", 1)
    try:
        expected = _b64(hmac.new(SESSION_SECRET.encode("utf-8"), body.encode("ascii"), hashlib.sha256).digest())
    except UnicodeEncodeError:
        return None
    if not hmac.compare_digest(signature.encode("utf-8"), expected.encode("utf-8")):
        return None
    try:
        username, expires, _nonce = _unb64(body).decode("utf-8").split("|", 2)
        if int(expires) < int(time.time()):
            return None
    except (ValueError, UnicodeDecodeError):
        return None
    return username if hmac.compare_digest(username.encode("utf-8"), USERNAME.encode("utf-8")) else None


def bearer_token(authorization: Optional[str]) -> Optional[str]:
    if not authorization:
        return None
    scheme, _, value = authorization.partition(" ")
    return value.strip() if scheme.lower() == "bearer" else None
