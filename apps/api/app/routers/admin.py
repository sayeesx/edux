"""Admin Content Management Studio API (strictly protected by `require_roles("admin")`).

Allows platform administrators to create and manage curricula content:
subjects, approved chapters, courses, multi-scene lessons, assessment questions,
user account states, and inspect audit logs.
"""
import re
import uuid
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.deps import get_client_ip_hash, record_audit, require_roles
from app.db.session import get_db
from app.models.entities import (
    AuditLog,
    Chapter,
    Course,
    Curriculum,
    Lesson,
    LessonVersion,
    MediaAsset,
    Question,
    Scene,
    Subject,
    TeacherProfile,
    User,
    utcnow,
)
from app.schemas.api_schemas import (
    AdminCourseUpsertRequest,
    AdminCreateChapterRequest,
    AdminCreateLessonRequest,
    AdminCreateQuestionRequest,
    AdminCreateSubjectRequest,
    AdminPatchLessonRequest,
    AdminToggleUserActiveRequest,
)
from services.ai_orchestrator.visual_actions import APPROVED_3D_SCENE_IDS, APPROVED_DIAGRAM_IDS

router = APIRouter(prefix="/api/v1/admin", tags=["admin-cms"])


def _slugify(title: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-") or "lesson"
    return f"{base[:60]}-{uuid.uuid4().hex[:6]}"


@router.get("/overview")
def get_admin_overview(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    counts = {
        "curricula": int(db.scalar(select(func.count(Curriculum.id))) or 0),
        "subjects": int(db.scalar(select(func.count(Subject.id))) or 0),
        "chapters": int(db.scalar(select(func.count(Chapter.id))) or 0),
        "courses": int(db.scalar(select(func.count(Course.id))) or 0),
        "lessons_total": int(db.scalar(select(func.count(Lesson.id))) or 0),
        "lessons_published": int(
            db.scalar(select(func.count(Lesson.id)).where(Lesson.status == "published")) or 0
        ),
        "questions": int(db.scalar(select(func.count(Question.id))) or 0),
        "media_assets": int(db.scalar(select(func.count(MediaAsset.id))) or 0),
    }

    role_rows = db.execute(select(User.role, func.count(User.id)).group_by(User.role)).all()
    users_by_role = {str(r): int(c) for r, c in role_rows}

    audits = db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(20)).all()
    return {
        "counts": counts,
        "users_by_role": users_by_role,
        "approved_diagrams": sorted(APPROVED_DIAGRAM_IDS),
        "approved_3d_assets": sorted(APPROVED_3D_SCENE_IDS),
        "recent_audit_logs": [
            {
                "id": a.id,
                "actor_role": a.actor_role,
                "action": a.action,
                "target_type": a.target_type,
                "target_id": a.target_id,
                "metadata": a.metadata_json,
                "created_at": a.created_at.isoformat(),
            }
            for a in audits
        ],
    }


@router.post("/subjects", status_code=status.HTTP_201_CREATED)
def admin_create_subject(
    payload: AdminCreateSubjectRequest,
    request: Request,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))
    if not curr:
        raise HTTPException(status_code=404, detail="Curriculum not found.")
    code = payload.code.strip().upper()
    if db.scalar(select(Subject).where(Subject.code == code)):
        raise HTTPException(status_code=409, detail="A subject with this code already exists.")

    subj = Subject(
        curriculum_id=curr.id,
        code=code,
        grade=payload.grade,
        name_en=payload.name_en.strip(),
        name_ml=(payload.name_ml or payload.name_en).strip(),
        icon_key=payload.icon_key.strip(),
        color_token=payload.color_token.strip(),
    )
    db.add(subj)
    db.flush()
    record_audit(
        db,
        actor=admin,
        action="admin_create_subject",
        target_type="subject",
        target_id=subj.id,
        metadata={"code": subj.code, "grade": subj.grade},
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"id": subj.id, "code": subj.code, "name_en": subj.name_en, "grade": subj.grade}


@router.post("/chapters", status_code=status.HTTP_201_CREATED)
def admin_create_chapter(
    payload: AdminCreateChapterRequest,
    request: Request,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    subj = db.scalar(select(Subject).where(Subject.id == payload.subject_id))
    if not subj:
        raise HTTPException(status_code=404, detail="Subject not found.")

    ch = Chapter(
        subject_id=subj.id,
        order_index=payload.order_index,
        title_en=payload.title_en.strip(),
        title_ml=(payload.title_ml or payload.title_en).strip(),
        summary_en=payload.summary_en.strip(),
        summary_ml=(payload.summary_ml or payload.summary_en).strip(),
        approved_facts_json=[{"fact": f.strip()} for f in payload.approved_facts if f.strip()],
    )
    db.add(ch)
    db.flush()
    record_audit(
        db,
        actor=admin,
        action="admin_create_chapter",
        target_type="chapter",
        target_id=ch.id,
        metadata={"title": ch.title_en},
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"id": ch.id, "title_en": ch.title_en, "subject_id": ch.subject_id}


@router.get("/courses")
def admin_list_all_courses(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    rows = db.scalars(select(Course).order_by(Course.created_at.desc())).all()
    items = []
    for co in rows:
        curr = db.scalar(select(Curriculum).where(Curriculum.id == co.curriculum_id))
        subj = db.scalar(select(Subject).where(Subject.id == co.subject_id))
        les_count = int(db.scalar(select(func.count(Lesson.id)).where(Lesson.course_id == co.id)) or 0)
        items.append(
            {
                "id": co.id,
                "curriculum_code": curr.code if curr else "",
                "subject_id": co.subject_id,
                "subject_name_en": subj.name_en if subj else "",
                "grade": co.grade,
                "title_en": co.title_en,
                "title_ml": co.title_ml,
                "description": co.description,
                "status": co.status,
                "lesson_count": les_count,
            }
        )
    return {"courses": items}


@router.post("/courses", status_code=status.HTTP_201_CREATED)
def admin_create_course(
    payload: AdminCourseUpsertRequest,
    request: Request,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))
    if not curr:
        raise HTTPException(status_code=404, detail="Curriculum not found.")
    subj = db.scalar(select(Subject).where(Subject.id == payload.subject_id))
    if not subj:
        raise HTTPException(status_code=404, detail="Subject not found.")

    tp = db.scalar(select(TeacherProfile).where(TeacherProfile.user_id == admin.id))
    course = Course(
        author_teacher_id=tp.id if tp else None,
        curriculum_id=curr.id,
        subject_id=subj.id,
        grade=payload.grade,
        title_en=payload.title_en.strip(),
        title_ml=(payload.title_ml or payload.title_en).strip(),
        description=payload.description.strip(),
        status=payload.status,
    )
    db.add(course)
    db.flush()
    record_audit(
        db,
        actor=admin,
        action="admin_create_course",
        target_type="course",
        target_id=course.id,
        metadata={"title": course.title_en, "status": course.status},
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"id": course.id, "title_en": course.title_en, "status": course.status}


@router.put("/courses/{course_id}")
def admin_update_course(
    course_id: str,
    payload: AdminCourseUpsertRequest,
    request: Request,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    course = db.scalar(select(Course).where(Course.id == course_id))
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))
    if curr:
        course.curriculum_id = curr.id
    course.subject_id = payload.subject_id
    course.grade = payload.grade
    course.title_en = payload.title_en.strip()
    course.title_ml = (payload.title_ml or payload.title_en).strip()
    course.description = payload.description.strip()
    course.status = payload.status
    record_audit(
        db,
        actor=admin,
        action="admin_update_course",
        target_type="course",
        target_id=course.id,
        metadata={"status": course.status},
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"id": course.id, "title_en": course.title_en, "status": course.status}


@router.delete("/courses/{course_id}")
def admin_delete_course(
    course_id: str,
    request: Request,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, str]:
    course = db.scalar(select(Course).where(Course.id == course_id))
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    # Detach lessons cleanly rather than cascading data loss
    for les in db.scalars(select(Lesson).where(Lesson.course_id == course.id)).all():
        les.course_id = None
    db.delete(course)
    record_audit(
        db,
        actor=admin,
        action="admin_delete_course",
        target_type="course",
        target_id=course_id,
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"status": "deleted", "course_id": course_id}


@router.get("/lessons")
def admin_list_all_lessons(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    rows = db.scalars(select(Lesson).order_by(Lesson.updated_at.desc())).all()
    out = []
    for les in rows:
        subj = db.scalar(select(Subject).where(Subject.id == les.subject_id))
        curr = db.scalar(select(Curriculum).where(Curriculum.id == les.curriculum_id))
        co = db.scalar(select(Course).where(Course.id == les.course_id)) if les.course_id else None
        scene_count = int(
            db.scalar(
                select(func.count(Scene.id)).where(
                    Scene.lesson_id == les.id,
                    Scene.version_number == les.current_version_number,
                )
            )
            or 0
        )
        out.append(
            {
                "id": les.id,
                "title": les.title,
                "title_ml": les.title_ml,
                "summary": les.summary,
                "language": les.language,
                "grade": les.grade,
                "status": les.status,
                "estimated_minutes": les.estimated_minutes,
                "curriculum_code": curr.code if curr else "",
                "subject_id": les.subject_id,
                "subject_name_en": subj.name_en if subj else "",
                "course_id": les.course_id,
                "course_title": co.title_en if co else None,
                "scene_count": scene_count,
            }
        )
    return {"lessons": out}


@router.post("/lessons", status_code=status.HTTP_201_CREATED)
def admin_create_lesson(
    payload: AdminCreateLessonRequest,
    request: Request,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))
    if not curr:
        raise HTTPException(status_code=404, detail="Curriculum not found.")
    subj = db.scalar(select(Subject).where(Subject.id == payload.subject_id))
    if not subj:
        raise HTTPException(status_code=404, detail="Subject not found.")
    if payload.course_id and not db.scalar(select(Course).where(Course.id == payload.course_id)):
        raise HTTPException(status_code=404, detail="Course not found.")

    tp = db.scalar(select(TeacherProfile).where(TeacherProfile.user_id == admin.id))
    les = Lesson(
        course_id=payload.course_id,
        subject_id=subj.id,
        chapter_id=payload.chapter_id,
        curriculum_id=curr.id,
        author_teacher_id=tp.id if tp else None,
        slug=_slugify(payload.title),
        title=payload.title.strip(),
        title_ml=(payload.title_ml or payload.title).strip(),
        summary=payload.summary.strip() or f"Interactive {subj.name_en} lesson on {payload.title.strip()}.",
        language=payload.language,
        grade=payload.grade,
        difficulty=payload.difficulty,
        estimated_minutes=payload.estimated_minutes,
        status=payload.status,
        is_sample_content=False,
        current_version_number=1,
        learning_objectives_json=[o.strip() for o in payload.learning_objectives if o.strip()],
    )
    db.add(les)
    db.flush()

    snapshot: List[Dict[str, Any]] = []
    for idx, sc_in in enumerate(payload.scenes):
        content: Dict[str, Any] = {"headline": sc_in.title.strip()}
        if sc_in.body_text.strip():
            content["body"] = sc_in.body_text.strip()
        if sc_in.formula_latex.strip():
            content["formula_latex"] = sc_in.formula_latex.strip()
        if sc_in.key_terms:
            content["key_terms"] = sc_in.key_terms

        actions: List[Dict[str, Any]] = []
        if sc_in.diagram_id and sc_in.diagram_id in APPROVED_DIAGRAM_IDS:
            content["diagram_id"] = sc_in.diagram_id
            actions.append(
                {
                    "action": "show_diagram",
                    "diagram_id": sc_in.diagram_id,
                    "title": sc_in.title.strip()[:120],
                    "visible_layers": [],
                }
            )
        if sc_in.asset_3d_id and sc_in.asset_3d_id in APPROVED_3D_SCENE_IDS:
            content["asset_id"] = sc_in.asset_3d_id
            actions.append(
                {
                    "action": "show_3d_scene",
                    "asset_id": sc_in.asset_3d_id,
                    "focus_part": None,
                    "hidden_parts": [],
                    "show_labels": True,
                }
            )
        if sc_in.formula_latex.strip():
            actions.append(
                {
                    "action": "show_formula",
                    "latex": sc_in.formula_latex.strip()[:230],
                    "label": sc_in.title.strip()[:120],
                    "steps": [],
                }
            )

        sc = Scene(
            lesson_id=les.id,
            version_number=1,
            order_index=idx,
            scene_key=f"scene-{idx + 1}",
            scene_type=sc_in.scene_type,
            title=sc_in.title.strip(),
            learning_objective=sc_in.learning_objective.strip(),
            narration_text=sc_in.narration_text.strip(),
            content_json=content,
            visual_actions_json=actions,
        )
        db.add(sc)
        snapshot.append({"scene_key": sc.scene_key, "scene_type": sc.scene_type})

    db.add(
        LessonVersion(
            lesson_id=les.id,
            version_number=1,
            title=les.title,
            language=les.language,
            scenes_snapshot_json=snapshot,
            reviewed_by_teacher_id=tp.id if tp else None,
            change_notes="Created via Admin Content Studio",
        )
    )
    record_audit(
        db,
        actor=admin,
        action="admin_create_lesson",
        target_type="lesson",
        target_id=les.id,
        metadata={"title": les.title, "course_id": les.course_id, "status": les.status},
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"id": les.id, "title": les.title, "status": les.status, "scene_count": len(payload.scenes)}


@router.patch("/lessons/{lesson_id}")
def admin_patch_lesson(
    lesson_id: str,
    payload: AdminPatchLessonRequest,
    request: Request,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    les = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if not les:
        raise HTTPException(status_code=404, detail="Lesson not found.")
    if payload.course_id is not None:
        les.course_id = payload.course_id or None
    if payload.status is not None:
        les.status = payload.status
    if payload.title is not None:
        les.title = payload.title.strip()
    if payload.title_ml is not None:
        les.title_ml = payload.title_ml.strip()
    if payload.summary is not None:
        les.summary = payload.summary.strip()
    les.updated_at = utcnow()
    record_audit(
        db,
        actor=admin,
        action="admin_update_lesson",
        target_type="lesson",
        target_id=les.id,
        metadata={"status": les.status, "course_id": les.course_id},
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"id": les.id, "title": les.title, "status": les.status, "course_id": les.course_id}


@router.delete("/lessons/{lesson_id}")
def admin_delete_lesson(
    lesson_id: str,
    request: Request,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, str]:
    les = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if not les:
        raise HTTPException(status_code=404, detail="Lesson not found.")
    db.delete(les)
    record_audit(
        db,
        actor=admin,
        action="admin_delete_lesson",
        target_type="lesson",
        target_id=lesson_id,
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"status": "deleted", "lesson_id": lesson_id}


@router.post("/questions", status_code=status.HTTP_201_CREATED)
def admin_create_question(
    payload: AdminCreateQuestionRequest,
    request: Request,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    subj = db.scalar(select(Subject).where(Subject.id == payload.subject_id))
    if not subj:
        raise HTTPException(status_code=404, detail="Subject not found.")
    scene_id = payload.scene_id
    if not scene_id and payload.lesson_id:
        last_scene = db.scalar(
            select(Scene)
            .where(Scene.lesson_id == payload.lesson_id)
            .order_by(Scene.order_index.desc())
        )
        if last_scene:
            scene_id = last_scene.id

    tp = db.scalar(select(TeacherProfile).where(TeacherProfile.user_id == admin.id))
    q = Question(
        author_teacher_id=tp.id if tp else None,
        subject_id=subj.id,
        lesson_id=payload.lesson_id,
        scene_id=scene_id,
        question_type=payload.question_type,
        language=payload.language,
        difficulty=payload.difficulty,
        concept_tag=payload.concept_tag.strip(),
        prompt_text=payload.prompt_text.strip(),
        options_json=payload.options,
        correct_answer_json=payload.correct_answer,
        hints_json=[h.strip() for h in payload.hints if h.strip()],
        explanation_text=payload.explanation_text.strip(),
        points=payload.points,
    )
    db.add(q)
    db.flush()
    record_audit(
        db,
        actor=admin,
        action="admin_create_question",
        target_type="question",
        target_id=q.id,
        metadata={"lesson_id": q.lesson_id, "concept": q.concept_tag},
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"id": q.id, "concept_tag": q.concept_tag, "lesson_id": q.lesson_id}


@router.get("/users")
def admin_list_users(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    rows = db.scalars(select(User).order_by(User.created_at.desc()).limit(100)).all()
    return {
        "users": [
            {
                "id": u.id,
                "username": u.username,
                "email": u.email,
                "role": u.role,
                "display_name": u.display_name,
                "preferred_language": u.preferred_language,
                "is_active": u.is_active,
                "created_at": u.created_at.isoformat(),
            }
            for u in rows
        ]
    }


@router.patch("/users/{user_id}/active")
def admin_toggle_user_active(
    user_id: str,
    payload: AdminToggleUserActiveRequest,
    request: Request,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    target = db.scalar(select(User).where(User.id == user_id))
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")
    if target.id == admin.id and not payload.is_active:
        raise HTTPException(status_code=400, detail="Cannot deactivate your own admin account.")
    target.is_active = payload.is_active
    target.session_version += 1
    record_audit(
        db,
        actor=admin,
        action="admin_toggle_user_active",
        target_type="user",
        target_id=target.id,
        metadata={"is_active": payload.is_active},
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"id": target.id, "is_active": target.is_active}
