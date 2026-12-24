"""Parent monitoring, child account creation, consent controls, and DPDP data deletion."""
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.deps import (
    get_client_ip_hash,
    get_current_parent_profile,
    get_current_user,
    record_audit,
)
from app.core.security import hash_password
from app.db.session import get_db
from app.models.entities import (
    ConsentRecord,
    Curriculum,
    LearningState,
    Lesson,
    ParentProfile,
    Progress,
    StudentAttempt,
    StudentProfile,
    Subject,
    TutorSession,
    User,
    utcnow,
)
from app.schemas.api_schemas import (
    CreateChildByParentRequest,
    UpdateChildControlsRequest,
    UpdateConsentRequest,
)

router = APIRouter(prefix="/api/v1/parent", tags=["parent"])


def _verify_parent_owns_child(db: Session, parent: ParentProfile, student_id: str) -> StudentProfile:
    child = db.scalar(
        select(StudentProfile).where(
            StudentProfile.id == student_id,
            StudentProfile.parent_id == parent.id,
        )
    )
    if not child:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this child profile.",
        )
    return child


@router.get("/children")
def list_children(
    parent: ParentProfile = Depends(get_current_parent_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    children = db.scalars(
        select(StudentProfile).where(StudentProfile.parent_id == parent.id)
    ).all()
    items: List[Dict[str, Any]] = []
    for sp in children:
        stu_user = db.scalar(select(User).where(User.id == sp.user_id))
        curr = db.scalar(select(Curriculum).where(Curriculum.id == sp.curriculum_id)) if sp.curriculum_id else None
        consents = db.scalars(
            select(ConsentRecord).where(
                ConsentRecord.parent_id == parent.id,
                ConsentRecord.student_id == sp.id,
            )
        ).all()
        completed_count = db.scalar(
            select(func.count(Progress.id)).where(
                Progress.student_id == sp.id,
                Progress.status == "completed",
            )
        ) or 0
        total_time_sec = db.scalar(
            select(func.coalesce(func.sum(Progress.time_spent_seconds), 0)).where(
                Progress.student_id == sp.id
            )
        ) or 0
        attempts_total = db.scalar(
            select(func.count(StudentAttempt.id)).where(StudentAttempt.student_id == sp.id)
        ) or 0
        attempts_correct = db.scalar(
            select(func.count(StudentAttempt.id)).where(
                StudentAttempt.student_id == sp.id,
                StudentAttempt.is_correct.is_(True),
            )
        ) or 0

        items.append(
            {
                "student_id": sp.id,
                "user_id": sp.user_id,
                "username": stu_user.username if stu_user else "",
                "display_name": stu_user.display_name if stu_user else "",
                "preferred_language": stu_user.preferred_language if stu_user else "en",
                "grade": sp.grade,
                "age_years": sp.age_years,
                "curriculum_code": curr.code if curr else "CBSE",
                "daily_limit_minutes": sp.daily_limit_minutes,
                "microphone_allowed": sp.microphone_allowed,
                "ai_tutor_allowed": sp.ai_tutor_allowed,
                "parental_consent_verified": sp.parental_consent_verified,
                "low_perf_3d_fallback": sp.low_perf_3d_fallback,
                "high_contrast": sp.high_contrast,
                "consents": {c.consent_type: c.granted for c in consents},
                "measured_summary": {
                    "completed_lessons": completed_count,
                    "total_study_minutes": round(total_time_sec / 60, 1),
                    "total_question_attempts": attempts_total,
                    "correct_question_attempts": attempts_correct,
                    "measured_accuracy_pct": round((attempts_correct / attempts_total) * 100, 1)
                    if attempts_total > 0
                    else None,
                },
            }
        )
    return {"children": items}


@router.post("/children", status_code=status.HTTP_201_CREATED)
def create_child_account(
    payload: CreateChildByParentRequest,
    request: Request,
    user: User = Depends(get_current_user),
    parent: ParentProfile = Depends(get_current_parent_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    ip_hash = get_client_ip_hash(request)
    if not payload.consent_granted:
        raise HTTPException(status_code=400, detail="Parental consent must be granted to create a child profile.")

    if db.scalar(select(User).where(User.username == payload.username.lower())):
        raise HTTPException(status_code=409, detail="Username is already taken.")

    curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))

    stu_user = User(
        email=None,
        username=payload.username.lower(),
        password_hash=hash_password(payload.password),
        role="student",
        display_name=payload.display_name.strip(),
        preferred_language=payload.preferred_language,
    )
    db.add(stu_user)
    db.flush()

    sp = StudentProfile(
        user_id=stu_user.id,
        parent_id=parent.id,
        curriculum_id=curr.id if curr else None,
        grade=payload.grade,
        age_years=payload.age_years,
        daily_limit_minutes=payload.daily_limit_minutes,
        microphone_allowed=payload.microphone_allowed,
        ai_tutor_allowed=payload.ai_tutor_allowed,
        parental_consent_verified=True,
    )
    db.add(sp)
    db.flush()

    consent_map = {
        "account_creation": True,
        "ai_tutor": payload.ai_tutor_allowed,
        "voice_microphone": payload.microphone_allowed,
        "progress_analytics": True,
    }
    for c_type, c_granted in consent_map.items():
        db.add(
            ConsentRecord(
                parent_id=parent.id,
                student_id=sp.id,
                consent_type=c_type,
                granted=c_granted,
                ip_hash=ip_hash,
            )
        )

    record_audit(
        db,
        actor=user,
        action="parent_created_child",
        target_type="student_profile",
        target_id=sp.id,
        metadata={"username": stu_user.username, "grade": sp.grade},
        ip_hash=ip_hash,
    )
    db.commit()
    return {
        "student_id": sp.id,
        "username": stu_user.username,
        "display_name": stu_user.display_name,
        "grade": sp.grade,
        "curriculum_code": payload.curriculum_code,
    }


@router.patch("/children/{student_id}/controls")
def update_child_controls(
    student_id: str,
    payload: UpdateChildControlsRequest,
    request: Request,
    user: User = Depends(get_current_user),
    parent: ParentProfile = Depends(get_current_parent_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    sp = _verify_parent_owns_child(db, parent, student_id)
    stu_user = db.scalar(select(User).where(User.id == sp.user_id))

    if payload.preferred_language is not None and stu_user:
        stu_user.preferred_language = payload.preferred_language
    if payload.grade is not None:
        sp.grade = payload.grade
    if payload.curriculum_code is not None:
        curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))
        if curr:
            sp.curriculum_id = curr.id
    if payload.daily_limit_minutes is not None:
        sp.daily_limit_minutes = payload.daily_limit_minutes
    if payload.microphone_allowed is not None:
        sp.microphone_allowed = payload.microphone_allowed
    if payload.ai_tutor_allowed is not None:
        sp.ai_tutor_allowed = payload.ai_tutor_allowed
    if payload.low_perf_3d_fallback is not None:
        sp.low_perf_3d_fallback = payload.low_perf_3d_fallback
    if payload.high_contrast is not None:
        sp.high_contrast = payload.high_contrast

    record_audit(
        db,
        actor=user,
        action="parent_updated_child_controls",
        target_type="student_profile",
        target_id=sp.id,
        metadata=payload.model_dump(exclude_none=True),
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"status": "updated", "student_id": sp.id}


@router.put("/children/{student_id}/consent")
def update_child_consent(
    student_id: str,
    payload: UpdateConsentRequest,
    request: Request,
    user: User = Depends(get_current_user),
    parent: ParentProfile = Depends(get_current_parent_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    sp = _verify_parent_owns_child(db, parent, student_id)
    ip_hash = get_client_ip_hash(request)
    rec = db.scalar(
        select(ConsentRecord).where(
            ConsentRecord.parent_id == parent.id,
            ConsentRecord.student_id == sp.id,
            ConsentRecord.consent_type == payload.consent_type,
        )
    )
    if rec:
        rec.granted = payload.granted
        rec.updated_at = utcnow()
        rec.ip_hash = ip_hash
    else:
        rec = ConsentRecord(
            parent_id=parent.id,
            student_id=sp.id,
            consent_type=payload.consent_type,
            granted=payload.granted,
            ip_hash=ip_hash,
        )
        db.add(rec)

    # Synchronize enforced capabilities immediately
    if payload.consent_type == "voice_microphone":
        sp.microphone_allowed = payload.granted
    elif payload.consent_type == "ai_tutor":
        sp.ai_tutor_allowed = payload.granted
    elif payload.consent_type == "account_creation":
        sp.parental_consent_verified = payload.granted

    record_audit(
        db,
        actor=user,
        action="parent_updated_consent",
        target_type="student_profile",
        target_id=sp.id,
        metadata={"consent_type": payload.consent_type, "granted": payload.granted},
        ip_hash=ip_hash,
    )
    db.commit()
    return {"consent_type": payload.consent_type, "granted": payload.granted}


@router.get("/children/{student_id}/activity")
def get_child_measured_activity(
    student_id: str,
    parent: ParentProfile = Depends(get_current_parent_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Return strictly measured learning progress, assessment attempts, and mastery evidence."""
    sp = _verify_parent_owns_child(db, parent, student_id)

    progress_rows = db.scalars(
        select(Progress).where(Progress.student_id == sp.id).order_by(Progress.last_active_at.desc())
    ).all()
    lessons_activity = []
    for pr in progress_rows:
        lesson = db.scalar(select(Lesson).where(Lesson.id == pr.lesson_id))
        lessons_activity.append(
            {
                "lesson_id": pr.lesson_id,
                "lesson_title": lesson.title if lesson else "Unknown Lesson",
                "status": pr.status,
                "completion_pct": pr.completion_pct,
                "time_spent_seconds": pr.time_spent_seconds,
                "last_active_at": pr.last_active_at.isoformat(),
                "completed_at": pr.completed_at.isoformat() if pr.completed_at else None,
            }
        )

    attempts = db.scalars(
        select(StudentAttempt)
        .where(StudentAttempt.student_id == sp.id)
        .order_by(StudentAttempt.created_at.desc())
        .limit(50)
    ).all()
    recent_attempts = [
        {
            "attempt_id": a.id,
            "question_id": a.question_id,
            "lesson_id": a.lesson_id,
            "is_correct": a.is_correct,
            "score_awarded": a.score_awarded,
            "hints_used": a.hints_used,
            "response_time_ms": a.response_time_ms,
            "created_at": a.created_at.isoformat(),
        }
        for a in attempts
    ]

    states = db.scalars(select(LearningState).where(LearningState.student_id == sp.id)).all()
    learning_states = []
    for ls in states:
        subj = db.scalar(select(Subject).where(Subject.id == ls.subject_id))
        learning_states.append(
            {
                "subject_name": subj.name_en if subj else "",
                "concept_tag": ls.concept_tag,
                "mastery_status": ls.mastery_status,
                "correct_attempts": ls.correct_attempts,
                "incorrect_attempts": ls.incorrect_attempts,
                "evidence_accuracy_pct": ls.evidence_accuracy_pct,
                "last_assessed_at": ls.last_assessed_at.isoformat() if ls.last_assessed_at else None,
            }
        )

    tutor_sessions_count = db.scalar(
        select(func.count(TutorSession.id)).where(TutorSession.student_id == sp.id)
    ) or 0

    return {
        "student_id": sp.id,
        "lessons_activity": lessons_activity,
        "recent_attempts": recent_attempts,
        "learning_states": learning_states,
        "tutor_sessions_count": tutor_sessions_count,
    }


@router.delete("/children/{student_id}")
def delete_child_account_and_data(
    student_id: str,
    request: Request,
    user: User = Depends(get_current_user),
    parent: ParentProfile = Depends(get_current_parent_profile),
    db: Session = Depends(get_db),
) -> Dict[str, str]:
    """Parent-controlled permanent deletion of child account and associated learning records (DPDP right to erasure)."""
    sp = _verify_parent_owns_child(db, parent, student_id)
    stu_user = db.scalar(select(User).where(User.id == sp.user_id))
    record_audit(
        db,
        actor=user,
        action="parent_deleted_child_account",
        target_type="student_profile",
        target_id=sp.id,
        metadata={"deleted_student_user_id": sp.user_id},
        ip_hash=get_client_ip_hash(request),
    )
    if stu_user:
        db.delete(stu_user)  # Cascades to StudentProfile, Progress, StudentAttempt, LearningState, TutorSession, ConsentRecord
    else:
        db.delete(sp)
    db.commit()
    return {"status": "deleted", "student_id": student_id}
