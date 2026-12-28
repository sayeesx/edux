"""Curricula, subjects, chapters, courses, classes, and approved visual asset catalog."""
import secrets
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import (
    get_current_student_profile,
    get_current_teacher_profile,
    get_current_user,
)
from app.db.session import get_db
from app.models.entities import (
    Chapter,
    Classroom,
    Course,
    Curriculum,
    Enrolment,
    Lesson,
    MediaAsset,
    Question,
    Scene,
    StudentProfile,
    Subject,
    TeacherProfile,
    User,
)
from app.schemas.api_schemas import CreateClassRequest, CreateCourseRequest, EnrolClassRequest
from services.ai_orchestrator.visual_actions import APPROVED_3D_SCENE_IDS, APPROVED_DIAGRAM_IDS
from services.curriculum_validator import validate_curriculum_database

router = APIRouter(prefix="/api/v1/catalog", tags=["catalog"])


@router.get("/curricula")
def list_curricula(db: Session = Depends(get_db)) -> Dict[str, Any]:
    rows = db.scalars(select(Curriculum).where(Curriculum.is_active.is_(True))).all()
    return {
        "curricula": [
            {
                "id": c.id,
                "code": c.code,
                "name_en": c.name_en,
                "name_ml": c.name_ml,
                "description_en": c.description_en,
                "description_ml": c.description_ml,
            }
            for c in rows
        ]
    }


@router.get("/subjects")
def list_subjects(
    curriculum_code: Optional[str] = Query(default=None),
    grade: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    stmt = select(Subject)
    if curriculum_code:
        curr = db.scalar(select(Curriculum).where(Curriculum.code == curriculum_code))
        if curr:
            stmt = stmt.where(Subject.curriculum_id == curr.id)
    if grade is not None:
        stmt = stmt.where(Subject.grade == grade)
    active_subject_ids = db.scalars(
        select(Course.subject_id).where(Course.status == "published").distinct()
    ).all()
    if active_subject_ids:
        stmt = stmt.where(Subject.id.in_(active_subject_ids))
    rows = db.scalars(stmt.order_by(Subject.grade, Subject.name_en)).all()
    return {
        "subjects": [
            {
                "id": s.id,
                "curriculum_id": s.curriculum_id,
                "code": s.code,
                "grade": s.grade,
                "name_en": s.name_en,
                "name_ml": s.name_ml,
                "icon_key": s.icon_key,
                "color_token": s.color_token,
            }
            for s in rows
        ]
    }


@router.get("/chapters")
def list_chapters(
    subject_id: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    stmt = select(Chapter)
    if subject_id:
        stmt = stmt.where(Chapter.subject_id == subject_id)
    rows = db.scalars(stmt.order_by(Chapter.order_index)).all()
    return {
        "chapters": [
            {
                "id": ch.id,
                "subject_id": ch.subject_id,
                "order_index": ch.order_index,
                "title_en": ch.title_en,
                "title_ml": ch.title_ml,
                "summary_en": ch.summary_en,
                "summary_ml": ch.summary_ml,
                "approved_facts": ch.approved_facts_json,
            }
            for ch in rows
        ]
    }


@router.get("/courses")
def list_courses(
    curriculum_code: Optional[str] = Query(default=None),
    grade: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    stmt = select(Course).where(Course.status == "published")
    if curriculum_code:
        curr = db.scalar(select(Curriculum).where(Curriculum.code == curriculum_code))
        if curr:
            stmt = stmt.where(Course.curriculum_id == curr.id)
    if grade is not None:
        stmt = stmt.where(Course.grade == grade)
    rows = db.scalars(stmt.order_by(Course.grade, Course.title_en)).all()
    out = []
    for co in rows:
        curr = db.scalar(select(Curriculum).where(Curriculum.id == co.curriculum_id))
        subj = db.scalar(select(Subject).where(Subject.id == co.subject_id))
        course_lessons = db.scalars(
            select(Lesson)
            .where(Lesson.course_id == co.id, Lesson.status == "published")
            .order_by(Lesson.created_at)
        ).all()
        out.append(
            {
                "id": co.id,
                "curriculum_id": co.curriculum_id,
                "curriculum_code": curr.code if curr else "",
                "subject_id": co.subject_id,
                "subject_code": subj.code if subj else "",
                "subject_name_en": subj.name_en if subj else "",
                "subject_name_ml": subj.name_ml if subj else "",
                "grade": co.grade,
                "title_en": co.title_en,
                "title_ml": co.title_ml,
                "description": co.description,
                "status": co.status,
                "lesson_count": len(course_lessons),
                "total_minutes": sum(l.estimated_minutes for l in course_lessons),
                "lessons": [
                    {
                        "id": l.id,
                        "title": l.title,
                        "title_ml": l.title_ml,
                        "language": l.language,
                        "estimated_minutes": l.estimated_minutes,
                    }
                    for l in course_lessons
                ],
            }
        )
    return {"courses": out}


@router.get("/courses/{course_id}")
def get_course_detail(
    course_id: str,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    co = db.scalar(select(Course).where(Course.id == course_id))
    if not co:
        raise HTTPException(status_code=404, detail="Course not found.")
    curr = db.scalar(select(Curriculum).where(Curriculum.id == co.curriculum_id))
    subj = db.scalar(select(Subject).where(Subject.id == co.subject_id))
    course_lessons = db.scalars(
        select(Lesson)
        .where(Lesson.course_id == co.id, Lesson.status == "published")
        .order_by(Lesson.created_at)
    ).all()
    objectives: list[str] = []
    verified_facts: list[str] = []
    seen_chapters: set[str] = set()
    enriched_lessons = []
    total_questions = 0
    total_drills = 0

    bloom_by_diff = {
        "foundation": "Remember & Understand",
        "standard": "Apply & Analyze",
        "challenge": "Evaluate & Create",
    }

    for unit_idx, les in enumerate(course_lessons, start=1):
        for obj in les.learning_objectives_json or []:
            if obj not in objectives:
                objectives.append(obj)
        if les.chapter_id and les.chapter_id not in seen_chapters:
            seen_chapters.add(les.chapter_id)
            ch = db.scalar(select(Chapter).where(Chapter.id == les.chapter_id))
            if ch and ch.approved_facts_json:
                for item in ch.approved_facts_json:
                    f_txt = str(item.get("fact", "")).strip()
                    if f_txt and f_txt not in verified_facts:
                        verified_facts.append(f_txt)

        sc_rows = db.scalars(
            select(Scene)
            .where(Scene.lesson_id == les.id, Scene.version_number == les.current_version_number)
            .order_by(Scene.order_index)
        ).all()
        q_rows = db.scalars(select(Question).where(Question.lesson_id == les.id)).all()
        lesson_drills = []
        has_storyboard = False
        for s in sc_rows:
            cj = s.content_json or {}
            if cj.get("dialogue_storyboard") or cj.get("phonetics") or cj.get("grammar_slots"):
                has_storyboard = True
            if isinstance(cj.get("duolingo_drills"), list):
                lesson_drills.extend(cj["duolingo_drills"])

        has_diagram = any(
            s.scene_type in ("diagram", "simulation", "interactive_2d")
            or (s.content_json or {}).get("diagram_id")
            for s in sc_rows
        )
        drill_count = max(len(lesson_drills), len(q_rows))
        total_drills += drill_count
        total_questions += len(q_rows)

        enriched_lessons.append(
            {
                "id": les.id,
                "unit_number": unit_idx,
                "title": les.title,
                "title_ml": les.title_ml,
                "summary": les.summary,
                "language": les.language,
                "grade": les.grade,
                "difficulty": les.difficulty,
                "bloom_level": bloom_by_diff.get(les.difficulty, "Apply & Analyze"),
                "estimated_minutes": les.estimated_minutes,
                "xp_reward": 50 + drill_count * 10,
                "learning_objectives": les.learning_objectives_json or [],
                "scene_count": len(sc_rows),
                "question_count": len(q_rows),
                "drill_count": drill_count,
                "has_storyboard": has_storyboard,
                "has_interactive_diagram": has_diagram,
                "scenes_preview": [
                    {"title": s.title, "scene_type": s.scene_type}
                    for s in sc_rows[:6]
                ],
            }
        )

    return {
        "course": {
            "id": co.id,
            "curriculum_code": curr.code if curr else "",
            "subject_id": co.subject_id,
            "subject_code": subj.code if subj else "",
            "subject_name_en": subj.name_en if subj else "",
            "subject_name_ml": subj.name_ml if subj else "",
            "grade": co.grade,
            "title_en": co.title_en,
            "title_ml": co.title_ml,
            "description": co.description,
            "status": co.status,
            "verification_badge": "Verified Curriculum · Interactive Textbook & Workbook",
            "lesson_count": len(course_lessons),
            "total_minutes": sum(l.estimated_minutes for l in course_lessons),
            "total_questions": total_questions,
            "total_drills": total_drills,
            "total_xp": sum(l["xp_reward"] for l in enriched_lessons),
            "learning_objectives": objectives[:10],
            "verified_facts": verified_facts[:8],
            "lessons": enriched_lessons,
        }
    }


@router.get("/validate")
def validate_curriculum_integrity(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Run automated curriculum integrity, Duolingo drill, and 2D storyboard validation."""
    return validate_curriculum_database(db, check_glb_files=False)


@router.post("/courses", status_code=status.HTTP_201_CREATED)
def create_course(
    payload: CreateCourseRequest,
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))
    if not curr:
        raise HTTPException(status_code=404, detail="Curriculum not found.")
    subj = db.scalar(select(Subject).where(Subject.id == payload.subject_id))
    if not subj:
        raise HTTPException(status_code=404, detail="Subject not found.")

    course = Course(
        author_teacher_id=teacher.id,
        curriculum_id=curr.id,
        subject_id=subj.id,
        grade=payload.grade,
        title_en=payload.title_en,
        title_ml=payload.title_ml or payload.title_en,
        description=payload.description,
        status="published",
    )
    db.add(course)
    db.commit()
    return {"id": course.id, "title_en": course.title_en}


@router.get("/visual-assets")
def list_approved_visual_assets(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Return approved 2D diagram IDs, 3D educational scene IDs, and library media assets."""
    media = db.scalars(
        select(MediaAsset).where(MediaAsset.is_approved_library_asset.is_(True))
    ).all()
    return {
        "diagrams_2d": sorted(APPROVED_DIAGRAM_IDS),
        "scenes_3d": sorted(APPROVED_3D_SCENE_IDS),
        "library_media": [
            {
                "id": m.id,
                "title": m.title,
                "asset_kind": m.asset_kind,
                "mime_type": m.mime_type,
                "duration_ms": m.duration_ms,
                "metadata": m.metadata_json,
            }
            for m in media
        ],
    }


@router.post("/classes", status_code=status.HTTP_201_CREATED)
def create_classroom(
    payload: CreateClassRequest,
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))
    if not curr:
        raise HTTPException(status_code=404, detail="Curriculum not found.")
    invite_code = f"EDX-{secrets.token_hex(3).upper()}"
    cls = Classroom(
        teacher_id=teacher.id,
        curriculum_id=curr.id,
        name=payload.name.strip(),
        grade=payload.grade,
        invite_code=invite_code,
    )
    db.add(cls)
    db.commit()
    return {
        "id": cls.id,
        "name": cls.name,
        "grade": cls.grade,
        "invite_code": cls.invite_code,
    }


@router.get("/classes")
def list_teacher_classes(
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Strictly scoped to the authenticated teacher's own classes."""
    rows = db.scalars(select(Classroom).where(Classroom.teacher_id == teacher.id)).all()
    result = []
    for c in rows:
        enrols = db.scalars(select(Enrolment).where(Enrolment.class_id == c.id)).all()
        students = []
        for e in enrols:
            sp = db.scalar(select(StudentProfile).where(StudentProfile.id == e.student_id))
            su = db.scalar(select(User).where(User.id == sp.user_id)) if sp else None
            if sp and su:
                students.append(
                    {
                        "student_id": sp.id,
                        "display_name": su.display_name,
                        "grade": sp.grade,
                        "enrolled_at": e.enrolled_at.isoformat(),
                    }
                )
        result.append(
            {
                "id": c.id,
                "name": c.name,
                "grade": c.grade,
                "invite_code": c.invite_code,
                "student_count": len(students),
                "students": students,
            }
        )
    return {"classes": result}


@router.post("/classes/enrol")
def enrol_in_class(
    payload: EnrolClassRequest,
    student: StudentProfile = Depends(get_current_student_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    cls = db.scalar(select(Classroom).where(Classroom.invite_code == payload.invite_code.strip().upper()))
    if not cls:
        raise HTTPException(status_code=404, detail="Invalid class invite code.")
    existing = db.scalar(
        select(Enrolment).where(Enrolment.class_id == cls.id, Enrolment.student_id == student.id)
    )
    if existing:
        return {"status": "already_enrolled", "class_id": cls.id, "class_name": cls.name}
    enrol = Enrolment(class_id=cls.id, student_id=student.id)
    db.add(enrol)
    db.commit()
    return {"status": "enrolled", "class_id": cls.id, "class_name": cls.name}
