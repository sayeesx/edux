"""Cryptographic hashing, signed session tokens, CSRF verification, and rate limiting."""
import base64
import hashlib
import hmac
import json
import secrets
import time
from collections import defaultdict, deque
from threading import Lock
from typing import Any, Deque, Dict, Optional, Tuple

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from fastapi import HTTPException, Request, status

from app.core.config import get_settings

_ph = PasswordHasher(time_cost=2, memory_cost=32768, parallelism=2)


def hash_password(plain_password: str) -> str:
    return _ph.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return _ph.verify(password_hash, plain_password)
    except (VerifyMismatchError, InvalidHashError):
        return False


def hash_ip(ip_address: Optional[str]) -> str:
    if not ip_address:
        return "unknown"
    settings = get_settings()
    return hashlib.sha256(f"{settings.secret_key}:{ip_address}".encode("utf-8")).hexdigest()[:24]


def create_session_token(user_id: str, role: str, session_version: int = 1) -> Tuple[str, str]:
    """Return (signed_session_token, csrf_token)."""
    settings = get_settings()
    csrf_token = secrets.token_urlsafe(24)
    now = int(time.time())
    payload = {
        "sub": user_id,
        "role": role,
        "sv": session_version,
        "csrf": csrf_token,
        "iat": now,
        "exp": now + settings.session_ttl_hours * 3600,
    }
    payload_bytes = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    payload_b64 = base64.urlsafe_b64encode(payload_bytes).decode("ascii").rstrip("=")
    sig = hmac.new(
        settings.secret_key.encode("utf-8"),
        payload_b64.encode("ascii"),
        hashlib.sha256,
    ).hexdigest()
    return f"{payload_b64}.{sig}", csrf_token


def decode_session_token(token: str) -> Optional[Dict[str, Any]]:
    settings = get_settings()
    if not token or "." not in token:
        return None
    parts = token.split(".")
    if len(parts) != 2:
        return None
    payload_b64, provided_sig = parts
    expected_sig = hmac.new(
        settings.secret_key.encode("utf-8"),
        payload_b64.encode("ascii"),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(provided_sig, expected_sig):
        return None
    padding = "=" * (-len(payload_b64) % 4)
    try:
        raw = base64.urlsafe_b64decode(payload_b64 + padding)
        data = json.loads(raw.decode("utf-8"))
    except Exception:
        return None
    if int(data.get("exp", 0)) < int(time.time()):
        return None
    return data


def verify_csrf_if_cookie_auth(request: Request, token_payload: Dict[str, Any], used_cookie: bool) -> None:
    """Enforce CSRF token check on unsafe HTTP methods authenticated via cookies."""
    if not used_cookie:
        return
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return
    header_csrf = request.headers.get("x-csrf-token", "")
    expected_csrf = str(token_payload.get("csrf", ""))
    if not header_csrf or not expected_csrf or not hmac.compare_digest(header_csrf, expected_csrf):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CSRF verification failed. Include a valid X-CSRF-Token header.",
        )


class SlidingWindowRateLimiter:
    """Thread-safe sliding window rate limiter for sensitive endpoints."""

    def __init__(self) -> None:
        self._buckets: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str, limit: int, window_seconds: int) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            dq = self._buckets[key]
            while dq and dq[0] < cutoff:
                dq.popleft()
            if len(dq) >= limit:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Rate limit exceeded. Please wait before trying again.",
                )
            dq.append(now)

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()
