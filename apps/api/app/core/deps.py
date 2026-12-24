"""Authentication dependencies, RBAC enforcement, storage singleton, and audit logging."""
from typing import Any, Callable, Dict, Optional

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import decode_session_token, hash_ip, verify_csrf_if_cookie_auth
from app.db.session import get_db
from app.models.entities import AuditLog, ParentProfile, StudentProfile, TeacherProfile, User
from services.media.storage import LocalFilesystemStorage, S3CompatibleStorage, StorageBackend


def get_storage() -> StorageBackend:
    settings = get_settings()
    if settings.storage_provider == "s3" and settings.s3_access_key_id:
        return S3CompatibleStorage(
            endpoint_url=settings.s3_endpoint_url,
            access_key_id=settings.s3_access_key_id,
            secret_access_key=settings.s3_secret_access_key,
            bucket_name=settings.s3_bucket_name,
            region=settings.s3_region,
        )
    return LocalFilesystemStorage(settings.resolved_storage_dir)


def get_client_ip_hash(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")
    return hash_ip(ip)


def record_audit(
    db: Session,
    *,
    actor: Optional[User],
    action: str,
    target_type: str = "",
    target_id: str = "",
    metadata: Optional[Dict[str, Any]] = None,
    ip_hash: str = "",
) -> None:
    entry = AuditLog(
        actor_user_id=actor.id if actor else None,
        actor_role=actor.role if actor else "anonymous",
        action=action,
        target_type=target_type,
        target_id=target_id,
        metadata_json=metadata or {},
        ip_hash=ip_hash,
    )
    db.add(entry)


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    settings = get_settings()
    auth_header = request.headers.get("authorization", "")
    token = ""
    used_cookie = False

    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
    else:
        cookie_val = request.cookies.get(settings.session_cookie_name, "")
        if cookie_val:
            token = cookie_val
            used_cookie = True

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    payload = decode_session_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session.",
        )

    verify_csrf_if_cookie_auth(request, payload, used_cookie)

    user = db.scalar(select(User).where(User.id == str(payload.get("sub", ""))))
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account inactive or not found.",
        )

    if user.session_version != int(payload.get("sv", 0)):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has been invalidated. Please sign in again.",
        )

    return user


def get_current_user_released(request: Request) -> User:
    """Authenticate, then immediately return the DB connection to the pool.

    Use for endpoints that spend seconds waiting on external AI providers (TTS, translation)
    so slow network calls never hold database connections.
    """
    from app.db.session import SessionLocal

    with SessionLocal() as db:
        return get_current_user(request, db)


def require_roles(*allowed_roles: str) -> Callable[[User], User]:
    def _checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required role: {', '.join(allowed_roles)}.",
            )
        return user

    return _checker


def get_current_student_profile(
    user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
) -> StudentProfile:
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    if profile.deletion_requested_at is not None:
        raise HTTPException(status_code=403, detail="Account pending parent-requested deletion.")
    return profile


def get_current_teacher_profile(
    user: User = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
) -> TeacherProfile:
    profile = db.scalar(select(TeacherProfile).where(TeacherProfile.user_id == user.id))
    if not profile:
        raise HTTPException(status_code=404, detail="Teacher profile not found.")
    return profile


def get_current_parent_profile(
    user: User = Depends(require_roles("parent")),
    db: Session = Depends(get_db),
) -> ParentProfile:
    profile = db.scalar(select(ParentProfile).where(ParentProfile.user_id == user.id))
    if not profile:
        raise HTTPException(status_code=404, detail="Parent profile not found.")
    return profile
