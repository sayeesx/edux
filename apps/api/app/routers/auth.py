"""Authentication, session management, CSRF cookie setup, and user profile endpoints."""
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.deps import get_client_ip_hash, get_current_user, record_audit
from app.core.security import create_session_token, hash_password, rate_limiter, verify_password
from app.db.session import get_db
from app.models.entities import (
    ConsentRecord,
    Curriculum,
    ParentProfile,
    StudentProfile,
    TeacherProfile,
    User,
)
from app.schemas.api_schemas import (
    LoginRequest,
    RegisterAdminRequest,
    RegisterParentRequest,
    RegisterStudentWithConsentRequest,
    RegisterTeacherRequest,
    UpdatePreferencesRequest,
)

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def _set_auth_cookies(response: Response, session_token: str, csrf_token: str) -> None:
    settings = get_settings()
    max_age = settings.session_ttl_hours * 3600
    response.set_cookie(
        key=settings.session_cookie_name,
        value=session_token,
        max_age=max_age,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        path="/",
    )
    response.set_cookie(
        key=settings.csrf_cookie_name,
        value=csrf_token,
        max_age=max_age,
        httponly=False,
        samesite="lax",
        secure=settings.cookie_secure,
        path="/",
    )


def serialize_user_bundle(db: Session, user: User) -> Dict[str, Any]:
    bundle: Dict[str, Any] = {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role,
        "display_name": user.display_name,
        "preferred_language": user.preferred_language,
    }
    if user.role == "student":
        sp = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
        if sp:
            curr = db.scalar(select(Curriculum).where(Curriculum.id == sp.curriculum_id)) if sp.curriculum_id else None
            bundle["student_profile"] = {
                "id": sp.id,
                "grade": sp.grade,
                "age_years": sp.age_years,
                "curriculum_id": sp.curriculum_id,
                "curriculum_code": curr.code if curr else "CBSE",
                "daily_limit_minutes": sp.daily_limit_minutes,
                "microphone_allowed": sp.microphone_allowed,
                "ai_tutor_allowed": sp.ai_tutor_allowed,
                "parental_consent_verified": sp.parental_consent_verified,
                "low_perf_3d_fallback": sp.low_perf_3d_fallback,
                "high_contrast": sp.high_contrast,
                "large_text_mode": sp.large_text_mode,
            }
    elif user.role == "teacher":
        tp = db.scalar(select(TeacherProfile).where(TeacherProfile.user_id == user.id))
        if tp:
            bundle["teacher_profile"] = {
                "id": tp.id,
                "specialization": tp.specialization,
                "is_verified_teacher": tp.is_verified_teacher,
            }
    elif user.role == "parent":
        pp = db.scalar(select(ParentProfile).where(ParentProfile.user_id == user.id))
        if pp:
            bundle["parent_profile"] = {
                "id": pp.id,
                "verified_adult": pp.verified_adult,
                "default_daily_limit_minutes": pp.default_daily_limit_minutes,
            }
    return bundle


@router.post("/register/parent", status_code=status.HTTP_201_CREATED)
def register_parent(
    payload: RegisterParentRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    ip_hash = get_client_ip_hash(request)
    rate_limiter.check(f"register:{ip_hash}", limit=15, window_seconds=60)

    existing = db.scalar(
        select(User).where(
            or_(User.email == payload.email.strip().lower(), User.username == payload.username.strip().lower())
        )
    )
    if existing:
        raise HTTPException(status_code=409, detail="Email or username is already registered.")

    user = User(
        email=payload.email.strip().lower(),
        username=payload.username.strip().lower(),
        password_hash=hash_password(payload.password),
        role="parent",
        display_name=payload.display_name.strip(),
        preferred_language=payload.preferred_language,
    )
    db.add(user)
    db.flush()

    parent_profile = ParentProfile(user_id=user.id, verified_adult=True)
    db.add(parent_profile)
    record_audit(db, actor=user, action="register_parent", target_type="user", target_id=user.id, ip_hash=ip_hash)
    db.commit()

    session_token, csrf_token = create_session_token(user.id, user.role, user.session_version)
    _set_auth_cookies(response, session_token, csrf_token)
    return {
        "user": serialize_user_bundle(db, user),
        "access_token": session_token,
        "csrf_token": csrf_token,
    }


@router.post("/register/teacher", status_code=status.HTTP_201_CREATED)
def register_teacher(
    payload: RegisterTeacherRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    ip_hash = get_client_ip_hash(request)
    rate_limiter.check(f"register:{ip_hash}", limit=15, window_seconds=60)

    existing = db.scalar(
        select(User).where(
            or_(User.email == payload.email.strip().lower(), User.username == payload.username.strip().lower())
        )
    )
    if existing:
        raise HTTPException(status_code=409, detail="Email or username is already registered.")

    user = User(
        email=payload.email.strip().lower(),
        username=payload.username.strip().lower(),
        password_hash=hash_password(payload.password),
        role="teacher",
        display_name=payload.display_name.strip(),
        preferred_language=payload.preferred_language,
    )
    db.add(user)
    db.flush()

    teacher_profile = TeacherProfile(
        user_id=user.id,
        specialization=payload.specialization.strip(),
        is_verified_teacher=True,
    )
    db.add(teacher_profile)
    record_audit(db, actor=user, action="register_teacher", target_type="user", target_id=user.id, ip_hash=ip_hash)
    db.commit()

    session_token, csrf_token = create_session_token(user.id, user.role, user.session_version)
    _set_auth_cookies(response, session_token, csrf_token)
    return {
        "user": serialize_user_bundle(db, user),
        "access_token": session_token,
        "csrf_token": csrf_token,
    }


@router.post("/register/admin", status_code=status.HTTP_201_CREATED)
def register_admin(
    payload: RegisterAdminRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Register an administrator (in production requires EDUX_ADMIN_SIGNUP_CODE)."""
    settings = get_settings()
    ip_hash = get_client_ip_hash(request)
    rate_limiter.check(f"register:{ip_hash}", limit=10, window_seconds=60)

    if settings.admin_signup_code:
        if payload.admin_invite_code.strip() != settings.admin_signup_code:
            raise HTTPException(status_code=403, detail="Invalid admin invite code.")
    elif settings.edux_env == "production":
        raise HTTPException(
            status_code=403,
            detail="Admin registration requires EDUX_ADMIN_SIGNUP_CODE in production.",
        )

    existing = db.scalar(
        select(User).where(
            or_(User.email == payload.email.strip().lower(), User.username == payload.username.strip().lower())
        )
    )
    if existing:
        raise HTTPException(status_code=409, detail="Email or username is already registered.")

    user = User(
        email=payload.email.strip().lower(),
        username=payload.username.strip().lower(),
        password_hash=hash_password(payload.password),
        role="admin",
        display_name=payload.display_name.strip(),
        preferred_language=payload.preferred_language,
    )
    db.add(user)
    db.flush()
    db.add(
        TeacherProfile(
            user_id=user.id,
            specialization="Platform Administration & Curriculum",
            is_verified_teacher=True,
        )
    )
    record_audit(db, actor=user, action="register_admin", target_type="user", target_id=user.id, ip_hash=ip_hash)
    db.commit()

    session_token, csrf_token = create_session_token(user.id, user.role, user.session_version)
    _set_auth_cookies(response, session_token, csrf_token)
    return {
        "user": serialize_user_bundle(db, user),
        "access_token": session_token,
        "csrf_token": csrf_token,
    }


@router.post("/register/student", status_code=status.HTTP_201_CREATED)
def register_student_with_parent_consent(
    payload: RegisterStudentWithConsentRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Child-safe registration workflow creating/linking parent guardian account + DPDP consent."""
    ip_hash = get_client_ip_hash(request)
    rate_limiter.check(f"register:{ip_hash}", limit=15, window_seconds=60)

    if not payload.parental_consent_accepted:
        raise HTTPException(
            status_code=400,
            detail="Verifiable parental consent is required to create a child student account.",
        )

    clean_student_username = payload.username.strip().lower()
    clean_parent_email = payload.parent_email.strip().lower()
    existing_student = db.scalar(select(User).where(User.username == clean_student_username))
    if existing_student:
        raise HTTPException(status_code=409, detail="Student username is already taken.")

    # Resolve or create parent account
    parent_user = db.scalar(select(User).where(User.email == clean_parent_email))
    if parent_user:
        if parent_user.role != "parent" or not verify_password(payload.parent_password, parent_user.password_hash):
            raise HTTPException(
                status_code=403,
                detail="Existing parent email requires matching parent account credentials to authorize a child profile.",
            )
        parent_profile = db.scalar(select(ParentProfile).where(ParentProfile.user_id == parent_user.id))
        if not parent_profile:
            parent_profile = ParentProfile(user_id=parent_user.id, verified_adult=True)
            db.add(parent_profile)
            db.flush()
    else:
        parent_username = f"parent_{clean_student_username}"[:60]
        if db.scalar(select(User).where(User.username == parent_username)):
            parent_username = f"parent_{clean_student_username}_{ip_hash[:4]}"[:60]
        parent_user = User(
            email=clean_parent_email,
            username=parent_username,
            password_hash=hash_password(payload.parent_password),
            role="parent",
            display_name=payload.parent_display_name.strip(),
            preferred_language=payload.preferred_language,
        )
        db.add(parent_user)
        db.flush()
        parent_profile = ParentProfile(user_id=parent_user.id, verified_adult=True)
        db.add(parent_profile)
        db.flush()

    curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))

    student_user = User(
        email=None,  # Minimal child PII collection: no child personal email collected!
        username=clean_student_username,
        password_hash=hash_password(payload.password),
        role="student",
        display_name=payload.display_name.strip(),
        preferred_language=payload.preferred_language,
    )
    db.add(student_user)
    db.flush()

    student_profile = StudentProfile(
        user_id=student_user.id,
        parent_id=parent_profile.id,
        curriculum_id=curr.id if curr else None,
        grade=payload.grade,
        age_years=payload.age_years,
        parental_consent_verified=True,
        microphone_allowed=True,
        ai_tutor_allowed=True,
    )
    db.add(student_profile)
    db.flush()

    for consent_kind in ("account_creation", "ai_tutor", "voice_microphone", "progress_analytics"):
        db.add(
            ConsentRecord(
                parent_id=parent_profile.id,
                student_id=student_profile.id,
                consent_type=consent_kind,
                granted=True,
                ip_hash=ip_hash,
            )
        )

    record_audit(
        db,
        actor=parent_user,
        action="register_student_with_parental_consent",
        target_type="student_profile",
        target_id=student_profile.id,
        metadata={"student_username": student_user.username, "grade": payload.grade},
        ip_hash=ip_hash,
    )
    db.commit()

    session_token, csrf_token = create_session_token(
        student_user.id, student_user.role, student_user.session_version
    )
    _set_auth_cookies(response, session_token, csrf_token)
    return {
        "user": serialize_user_bundle(db, student_user),
        "parent_username": parent_user.username,
        "access_token": session_token,
        "csrf_token": csrf_token,
    }


@router.post("/login")
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    ip_hash = get_client_ip_hash(request)
    rate_limiter.check(f"login:{ip_hash}", limit=20, window_seconds=60)

    ident = payload.identifier.strip().lower()
    user = db.scalar(select(User).where(or_(User.username == ident, User.email == ident)))
    if not user or not verify_password(payload.password, user.password_hash):
        record_audit(db, actor=None, action="login_failed", metadata={"identifier": ident}, ip_hash=ip_hash)
        db.commit()
        raise HTTPException(status_code=401, detail="Invalid username/email or password.")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="This account is deactivated.")

    session_token, csrf_token = create_session_token(user.id, user.role, user.session_version)
    _set_auth_cookies(response, session_token, csrf_token)
    record_audit(db, actor=user, action="login_success", target_type="user", target_id=user.id, ip_hash=ip_hash)
    db.commit()
    return {
        "user": serialize_user_bundle(db, user),
        "access_token": session_token,
        "csrf_token": csrf_token,
    }


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, str]:
    settings = get_settings()
    user.session_version += 1
    record_audit(
        db,
        actor=user,
        action="logout",
        target_type="user",
        target_id=user.id,
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    response.delete_cookie(settings.session_cookie_name, path="/")
    response.delete_cookie(settings.csrf_cookie_name, path="/")
    return {"status": "logged_out"}


@router.get("/me")
def get_me(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Dict[str, Any]:
    return {"user": serialize_user_bundle(db, user)}


@router.patch("/preferences")
def update_preferences(
    payload: UpdatePreferencesRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    if payload.preferred_language is not None:
        user.preferred_language = payload.preferred_language
    if user.role == "student":
        sp = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
        if sp:
            if payload.curriculum_code is not None:
                curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))
                if curr:
                    sp.curriculum_id = curr.id
            if payload.grade is not None:
                sp.grade = payload.grade
            if payload.low_perf_3d_fallback is not None:
                sp.low_perf_3d_fallback = payload.low_perf_3d_fallback
            if payload.high_contrast is not None:
                sp.high_contrast = payload.high_contrast
            if payload.large_text_mode is not None:
                sp.large_text_mode = payload.large_text_mode
    db.commit()
    return {"user": serialize_user_bundle(db, user)}
