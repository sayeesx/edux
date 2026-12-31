"""Scene-based lesson CRUD, version history, publishing controls, and student progress sync."""
import re
import uuid
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import (
    get_client_ip_hash,
    get_current_student_profile,
    get_current_teacher_profile,
    get_current_user,
    record_audit,
)
from app.db.session import get_db
from app.models.entities import (
    Curriculum,
    DocumentaryProject,
    DocumentaryScene,
    Lesson,
    LessonVersion,
    Progress,
    Question,
    Scene,
    StudentProfile,
    Subject,
    TeacherProfile,
    User,
    VideoInteraction,
    utcnow,
)
from app.schemas.api_schemas import (
    CreateOrUpdateLessonRequest,
    LessonStatusTransitionRequest,
    ProgressSyncRequest,
)
from services.ai_orchestrator.visual_actions import validate_visual_actions

router = APIRouter(prefix="/api/v1/lessons", tags=["lessons"])


def _slugify(title: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-") or "lesson"
    return f"{base[:60]}-{uuid.uuid4().hex[:6]}"


def _serialize_question_for_role(q: Question, include_answers: bool) -> Dict[str, Any]:
    data: Dict[str, Any] = {
        "id": q.id,
        "scene_id": q.scene_id,
        "question_type": q.question_type,
        "language": q.language,
        "difficulty": q.difficulty,
        "concept_tag": q.concept_tag,
        "prompt_text": q.prompt_text,
        "options": q.options_json,
        "hints": q.hints_json,
        "points": q.points,
    }
    if include_answers:
        data["correct_answer"] = q.correct_answer_json
        data["explanation_text"] = q.explanation_text
    return data


@router.get("")
def list_lessons(
    curriculum_code: Optional[str] = Query(default=None),
    subject_id: Optional[str] = Query(default=None),
    grade: Optional[int] = Query(default=None),
    language: Optional[str] = Query(default=None),
    mine: bool = Query(default=False),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    stmt = select(Lesson)
    if mine:
        if user.role not in ("teacher", "admin"):
            raise HTTPException(status_code=403, detail="Only teachers can query authored drafts.")
        tp = db.scalar(select(TeacherProfile).where(TeacherProfile.user_id == user.id))
        if not tp:
            raise HTTPException(status_code=404, detail="Teacher profile not found.")
        stmt = stmt.where(Lesson.author_teacher_id == tp.id)
    else:
        stmt = stmt.where(Lesson.status == "published")

    if curriculum_code:
        curr = db.scalar(select(Curriculum).where(Curriculum.code == curriculum_code))
        if curr:
            stmt = stmt.where(Lesson.curriculum_id == curr.id)
    if subject_id:
        stmt = stmt.where(Lesson.subject_id == subject_id)
    if grade is not None:
        stmt = stmt.where(Lesson.grade == grade)
    if language:
        stmt = stmt.where(Lesson.language == language)

    lessons = db.scalars(stmt.order_by(Lesson.created_at.asc())).all()

    student_progress_map: Dict[str, Progress] = {}
    if user.role == "student":
        sp = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
        if sp:
            progs = db.scalars(select(Progress).where(Progress.student_id == sp.id)).all()
            student_progress_map = {p.lesson_id: p for p in progs}

    items = []
    for les in lessons:
        subj = db.scalar(select(Subject).where(Subject.id == les.subject_id))
        curr = db.scalar(select(Curriculum).where(Curriculum.id == les.curriculum_id))
        prog = student_progress_map.get(les.id)
        items.append(
            {
                "id": les.id,
                "slug": les.slug,
                "title": les.title,
                "title_ml": les.title_ml,
                "summary": les.summary,
                "language": les.language,
                "grade": les.grade,
                "difficulty": les.difficulty,
                "estimated_minutes": les.estimated_minutes,
                "status": les.status,
                "is_sample_content": les.is_sample_content,
                "current_version_number": les.current_version_number,
                "course_id": les.course_id,
                "subject_id": les.subject_id,
                "subject_name_en": subj.name_en if subj else "",
                "subject_name_ml": subj.name_ml if subj else "",
                "curriculum_code": curr.code if curr else "",
                "learning_objectives": les.learning_objectives_json,
                "primary_video_asset_id": les.primary_video_asset_id,
                "progress": {
                    "status": prog.status,
                    "completion_pct": prog.completion_pct,
                    "current_scene_index": prog.current_scene_index,
                }
                if prog
                else None,
            }
        )
    return {"lessons": items}


@router.get("/{lesson_id}")
def get_lesson_detail(
    lesson_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    lesson = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found.")

    is_owner_teacher = False
    if user.role in ("teacher", "admin"):
        tp = db.scalar(select(TeacherProfile).where(TeacherProfile.user_id == user.id))
        if user.role == "admin" or (tp and lesson.author_teacher_id == tp.id):
            is_owner_teacher = True

    if lesson.status != "published" and not is_owner_teacher:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This lesson is not published and cannot be accessed.",
        )

    scenes = db.scalars(
        select(Scene)
        .where(Scene.lesson_id == lesson.id, Scene.version_number == lesson.current_version_number)
        .order_by(Scene.order_index)
    ).all()

    questions = db.scalars(select(Question).where(Question.lesson_id == lesson.id)).all()
    video_interactions = db.scalars(
        select(VideoInteraction)
        .where(VideoInteraction.lesson_id == lesson.id)
        .order_by(VideoInteraction.timestamp_ms, VideoInteraction.order_index)
    ).all()

    progress_data = None
    if user.role == "student":
        sp = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
        if sp:
            prog = db.scalar(
                select(Progress).where(Progress.student_id == sp.id, Progress.lesson_id == lesson.id)
            )
            if prog:
                progress_data = {
                    "status": prog.status,
                    "current_scene_index": prog.current_scene_index,
                    "completed_scene_ids": prog.completed_scene_ids_json,
                    "completed_video_interaction_ids": prog.completed_video_interaction_ids_json,
                    "completion_pct": prog.completion_pct,
                    "saved_answers": prog.saved_answers_json,
                    "time_spent_seconds": prog.time_spent_seconds,
                    "last_video_position_ms": prog.last_video_position_ms,
                }

    subj = db.scalar(select(Subject).where(Subject.id == lesson.subject_id))
    curr = db.scalar(select(Curriculum).where(Curriculum.id == lesson.curriculum_id))

    doc_stmt = select(DocumentaryProject).where(DocumentaryProject.lesson_id == lesson.id)
    if not is_owner_teacher:
        doc_stmt = doc_stmt.where(DocumentaryProject.status == "published")
    doc_project = db.scalar(doc_stmt.order_by(DocumentaryProject.updated_at.desc()))
    documentary_payload = None
    if doc_project and doc_project.final_video_asset_id:
        doc_scenes = db.scalars(
            select(DocumentaryScene)
            .where(DocumentaryScene.project_id == doc_project.id)
            .order_by(DocumentaryScene.order_index)
        ).all()
        documentary_payload = {
            "project_id": doc_project.id,
            "title": doc_project.title,
            "language": doc_project.language,
            "status": doc_project.status,
            "video_asset_id": doc_project.final_video_asset_id,
            "video_stream_url": f"/api/v1/media/{doc_project.final_video_asset_id}/stream",
            "poster_url": (
                f"/api/v1/documentary/files/{doc_project.poster_storage_key}"
                if doc_project.poster_storage_key
                else None
            ),
            "vtt_url": (
                f"/api/v1/documentary/files/{doc_project.vtt_storage_key}"
                if doc_project.vtt_storage_key
                else None
            ),
            "total_duration_ms": doc_project.total_duration_ms,
            "objectives": doc_project.objectives_json or [],
            "research_dossier": doc_project.research_dossier_json or {},
            "qc_score": (doc_project.qc_report_json or {}).get("overall_score", 0),
            "scenes": [
                {
                    "id": ds.id,
                    "scene_key": ds.scene_key,
                    "title": ds.title,
                    "narrative_role": ds.narrative_role,
                    "visual_format": ds.visual_format,
                    "narration_text": ds.narration_text,
                    "start_ms": ds.start_ms,
                    "duration_ms": ds.duration_ms,
                    "word_timings": ds.word_timings_json or [],
                    "interactive_3d_asset_id": (ds.asset_config_json or {}).get("interactive_3d_asset_id"),
                    "on_screen_text": ds.on_screen_text_json or {},
                    "textbook_note": ds.textbook_note_json or {},
                    "knowledge_check": ds.knowledge_check_json,
                }
                for ds in doc_scenes
            ],
        }

    return {
        "lesson": {
            "id": lesson.id,
            "slug": lesson.slug,
            "title": lesson.title,
            "title_ml": lesson.title_ml,
            "summary": lesson.summary,
            "language": lesson.language,
            "grade": lesson.grade,
            "difficulty": lesson.difficulty,
            "estimated_minutes": lesson.estimated_minutes,
            "status": lesson.status,
            "is_sample_content": lesson.is_sample_content,
            "current_version_number": lesson.current_version_number,
            "subject_id": lesson.subject_id,
            "subject_name_en": subj.name_en if subj else "",
            "subject_name_ml": subj.name_ml if subj else "",
            "curriculum_code": curr.code if curr else "CBSE",
            "chapter_id": lesson.chapter_id,
            "learning_objectives": lesson.learning_objectives_json,
            "primary_video_asset_id": lesson.primary_video_asset_id,
            "is_owner_teacher": is_owner_teacher,
        },
        "scenes": [
            {
                "id": sc.id,
                "scene_key": sc.scene_key,
                "order_index": sc.order_index,
                "scene_type": sc.scene_type,
                "title": sc.title,
                "learning_objective": sc.learning_objective,
                "narration_text": sc.narration_text,
                "content": sc.content_json,
                "teacher_instructions": sc.teacher_instructions_json if is_owner_teacher else {},
                "interactions": sc.interactions_json,
                "visual_actions": sc.visual_actions_json,
            }
            for sc in scenes
        ],
        "questions": [_serialize_question_for_role(q, include_answers=is_owner_teacher) for q in questions],
        "video_interactions": [
            {
                "id": vi.id,
                "media_asset_id": vi.media_asset_id,
                "timestamp_ms": vi.timestamp_ms,
                "duration_ms": vi.duration_ms,
                "pause_on_trigger": vi.pause_on_trigger,
                "interaction_type": vi.interaction_type,
                "title": vi.title,
                "payload": vi.payload_json,
                "question_id": vi.question_id,
            }
            for vi in video_interactions
        ],
        "progress": progress_data,
        "documentary": documentary_payload,
    }


def _persist_scenes_and_questions(
    db: Session,
    *,
    lesson: Lesson,
    teacher: TeacherProfile,
    payload: CreateOrUpdateLessonRequest,
    version_number: int,
    generated_by_ai: bool = False,
) -> List[Dict[str, Any]]:
    scene_key_to_id: Dict[str, str] = {}
    scenes_snapshot: List[Dict[str, Any]] = []

    for idx, sc_in in enumerate(payload.scenes):
        valid_actions, action_errors = validate_visual_actions(sc_in.visual_actions_json)
        if action_errors:
            raise HTTPException(
                status_code=422,
                detail=f"Scene '{sc_in.scene_key}' contains disallowed visual actions: {'; '.join(action_errors)}",
            )
        sc = Scene(
            lesson_id=lesson.id,
            version_number=version_number,
            order_index=idx,
            scene_key=sc_in.scene_key,
            scene_type=sc_in.scene_type,
            title=sc_in.title,
            learning_objective=sc_in.learning_objective,
            narration_text=sc_in.narration_text,
            content_json=sc_in.content_json,
            teacher_instructions_json=sc_in.teacher_instructions_json,
            interactions_json=sc_in.interactions_json,
            visual_actions_json=valid_actions,
        )
        db.add(sc)
        db.flush()
        scene_key_to_id[sc.scene_key] = sc.id
        scenes_snapshot.append(
            {
                "scene_key": sc.scene_key,
                "scene_type": sc.scene_type,
                "title": sc.title,
                "learning_objective": sc.learning_objective,
                "narration_text": sc.narration_text,
                "content_json": sc.content_json,
                "visual_actions_json": valid_actions,
            }
        )

    for q_in in payload.questions:
        linked_scene_id = scene_key_to_id.get(q_in.scene_key) if q_in.scene_key else None
        q = Question(
            author_teacher_id=teacher.id,
            subject_id=lesson.subject_id,
            chapter_id=lesson.chapter_id,
            lesson_id=lesson.id,
            scene_id=linked_scene_id,
            question_type=q_in.question_type,
            language=q_in.language,
            difficulty=q_in.difficulty,
            concept_tag=q_in.concept_tag,
            prompt_text=q_in.prompt_text,
            options_json=q_in.options_json,
            correct_answer_json=q_in.correct_answer_json,
            hints_json=q_in.hints_json,
            explanation_text=q_in.explanation_text,
            points=q_in.points,
        )
        db.add(q)

    lv = LessonVersion(
        lesson_id=lesson.id,
        version_number=version_number,
        title=lesson.title,
        language=lesson.language,
        scenes_snapshot_json=scenes_snapshot,
        generated_by_ai=generated_by_ai,
        reviewed_by_teacher_id=teacher.id,
        change_notes=payload.change_notes,
    )
    db.add(lv)
    return scenes_snapshot


@router.post("", status_code=status.HTTP_201_CREATED)
def create_lesson(
    payload: CreateOrUpdateLessonRequest,
    request: Request,
    user: User = Depends(get_current_user),
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))
    if not curr:
        raise HTTPException(status_code=404, detail="Curriculum not found.")
    subj = db.scalar(select(Subject).where(Subject.id == payload.subject_id))
    if not subj:
        raise HTTPException(status_code=404, detail="Subject not found.")

    lesson = Lesson(
        course_id=payload.course_id,
        subject_id=subj.id,
        chapter_id=payload.chapter_id,
        curriculum_id=curr.id,
        author_teacher_id=teacher.id,
        slug=_slugify(payload.title),
        title=payload.title.strip(),
        title_ml=payload.title_ml.strip(),
        summary=payload.summary.strip(),
        language=payload.language,
        grade=payload.grade,
        difficulty=payload.difficulty,
        estimated_minutes=payload.estimated_minutes,
        status="draft",
        is_sample_content=False,
        current_version_number=1,
        learning_objectives_json=payload.learning_objectives,
        primary_video_asset_id=payload.primary_video_asset_id,
    )
    db.add(lesson)
    db.flush()

    _persist_scenes_and_questions(
        db, lesson=lesson, teacher=teacher, payload=payload, version_number=1
    )
    record_audit(
        db,
        actor=user,
        action="teacher_created_lesson",
        target_type="lesson",
        target_id=lesson.id,
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"id": lesson.id, "slug": lesson.slug, "status": lesson.status, "version": 1}


@router.put("/{lesson_id}")
def update_lesson(
    lesson_id: str,
    payload: CreateOrUpdateLessonRequest,
    request: Request,
    user: User = Depends(get_current_user),
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    lesson = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found.")
    if lesson.author_teacher_id != teacher.id and user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to modify another teacher's lesson.",
        )

    curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))
    if curr:
        lesson.curriculum_id = curr.id

    next_version = lesson.current_version_number + 1
    lesson.title = payload.title.strip()
    lesson.title_ml = payload.title_ml.strip()
    lesson.summary = payload.summary.strip()
    lesson.subject_id = payload.subject_id
    lesson.chapter_id = payload.chapter_id
    lesson.course_id = payload.course_id
    lesson.language = payload.language
    lesson.grade = payload.grade
    lesson.difficulty = payload.difficulty
    lesson.estimated_minutes = payload.estimated_minutes
    lesson.learning_objectives_json = payload.learning_objectives
    if payload.primary_video_asset_id is not None:
        lesson.primary_video_asset_id = payload.primary_video_asset_id
    lesson.current_version_number = next_version

    # Remove old questions tied exclusively to previous draft scenes without attempts, keep attempted ones unlinked
    old_questions = db.scalars(select(Question).where(Question.lesson_id == lesson.id)).all()
    for oq in old_questions:
        oq.lesson_id = None

    _persist_scenes_and_questions(
        db, lesson=lesson, teacher=teacher, payload=payload, version_number=next_version
    )
    record_audit(
        db,
        actor=user,
        action="teacher_updated_lesson",
        target_type="lesson",
        target_id=lesson.id,
        metadata={"new_version": next_version},
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {
        "id": lesson.id,
        "status": lesson.status,
        "version": lesson.current_version_number,
    }


@router.post("/{lesson_id}/duplicate", status_code=status.HTTP_201_CREATED)
def duplicate_lesson(
    lesson_id: str,
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    source = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if not source:
        raise HTTPException(status_code=404, detail="Lesson not found.")
    if source.status != "published" and source.author_teacher_id != teacher.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Cannot duplicate another teacher's private draft.")

    clone = Lesson(
        course_id=source.course_id,
        subject_id=source.subject_id,
        chapter_id=source.chapter_id,
        curriculum_id=source.curriculum_id,
        author_teacher_id=teacher.id,
        slug=_slugify(f"{source.title}-copy"),
        title=f"{source.title} (Copy)",
        title_ml=source.title_ml,
        summary=source.summary,
        language=source.language,
        grade=source.grade,
        difficulty=source.difficulty,
        estimated_minutes=source.estimated_minutes,
        status="draft",
        is_sample_content=False,
        current_version_number=1,
        learning_objectives_json=list(source.learning_objectives_json),
        primary_video_asset_id=source.primary_video_asset_id,
    )
    db.add(clone)
    db.flush()

    src_scenes = db.scalars(
        select(Scene)
        .where(Scene.lesson_id == source.id, Scene.version_number == source.current_version_number)
        .order_by(Scene.order_index)
    ).all()
    snapshot = []
    for sc in src_scenes:
        new_sc = Scene(
            lesson_id=clone.id,
            version_number=1,
            order_index=sc.order_index,
            scene_key=sc.scene_key,
            scene_type=sc.scene_type,
            title=sc.title,
            learning_objective=sc.learning_objective,
            narration_text=sc.narration_text,
            content_json=dict(sc.content_json),
            teacher_instructions_json=dict(sc.teacher_instructions_json),
            interactions_json=list(sc.interactions_json),
            visual_actions_json=list(sc.visual_actions_json),
        )
        db.add(new_sc)
        snapshot.append({"scene_key": sc.scene_key, "scene_type": sc.scene_type, "title": sc.title})

    db.add(
        LessonVersion(
            lesson_id=clone.id,
            version_number=1,
            title=clone.title,
            language=clone.language,
            scenes_snapshot_json=snapshot,
            reviewed_by_teacher_id=teacher.id,
            change_notes=f"Duplicated from {source.id}",
        )
    )
    db.commit()
    return {"id": clone.id, "title": clone.title, "status": clone.status}


@router.post("/{lesson_id}/status")
def transition_lesson_status(
    lesson_id: str,
    payload: LessonStatusTransitionRequest,
    request: Request,
    user: User = Depends(get_current_user),
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    lesson = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found.")
    if lesson.author_teacher_id != teacher.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to change status of another teacher's lesson.")

    if payload.target_status == "published":
        scenes_count = len(
            db.scalars(
                select(Scene).where(
                    Scene.lesson_id == lesson.id,
                    Scene.version_number == lesson.current_version_number,
                )
            ).all()
        )
        if scenes_count == 0:
            raise HTTPException(status_code=400, detail="Cannot publish a lesson with zero scenes.")
        latest_ver = db.scalar(
            select(LessonVersion).where(
                LessonVersion.lesson_id == lesson.id,
                LessonVersion.version_number == lesson.current_version_number,
            )
        )
        if latest_ver:
            latest_ver.reviewed_by_teacher_id = teacher.id
            if payload.review_notes:
                latest_ver.change_notes = payload.review_notes

    lesson.status = payload.target_status
    record_audit(
        db,
        actor=user,
        action=f"lesson_status_{payload.target_status}",
        target_type="lesson",
        target_id=lesson.id,
        metadata={"review_notes": payload.review_notes},
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"id": lesson.id, "status": lesson.status}


@router.get("/{lesson_id}/versions")
def list_lesson_versions(
    lesson_id: str,
    user: User = Depends(get_current_user),
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    lesson = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found.")
    if lesson.author_teacher_id != teacher.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Forbidden.")

    versions = db.scalars(
        select(LessonVersion)
        .where(LessonVersion.lesson_id == lesson.id)
        .order_by(LessonVersion.version_number.desc())
    ).all()
    return {
        "versions": [
            {
                "version_number": v.version_number,
                "title": v.title,
                "generated_by_ai": v.generated_by_ai,
                "reviewed_by_teacher_id": v.reviewed_by_teacher_id,
                "change_notes": v.change_notes,
                "scene_count": len(v.scenes_snapshot_json),
                "created_at": v.created_at.isoformat(),
            }
            for v in versions
        ]
    }


@router.post("/{lesson_id}/progress")
def sync_student_lesson_progress(
    lesson_id: str,
    payload: ProgressSyncRequest,
    student: StudentProfile = Depends(get_current_student_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Idempotent scene progress & resume state persistence. Prevents duplicate completion events."""
    lesson = db.scalar(select(Lesson).where(Lesson.id == lesson_id, Lesson.status == "published"))
    if not lesson:
        raise HTTPException(status_code=404, detail="Published lesson not found.")

    scenes = db.scalars(
        select(Scene)
        .where(Scene.lesson_id == lesson.id, Scene.version_number == lesson.current_version_number)
        .order_by(Scene.order_index)
    ).all()
    total_scenes = max(len(scenes), 1)
    valid_scene_ids = {s.id for s in scenes}

    prog = db.scalar(
        select(Progress).where(Progress.student_id == student.id, Progress.lesson_id == lesson.id)
    )
    if not prog:
        prog = Progress(
            student_id=student.id,
            lesson_id=lesson.id,
            lesson_version_number=lesson.current_version_number,
            status="in_progress",
            current_scene_index=0,
            completed_scene_ids_json=[],
            completed_video_interaction_ids_json=[],
            saved_answers_json={},
        )
        db.add(prog)
        db.flush()

    prog.current_scene_index = min(payload.current_scene_index, total_scenes - 1)
    prog.lesson_version_number = lesson.current_version_number

    completed_set = list(prog.completed_scene_ids_json or [])
    newly_completed_lesson = False
    if payload.completed_scene_id and payload.completed_scene_id in valid_scene_ids:
        if payload.completed_scene_id not in completed_set:
            completed_set.append(payload.completed_scene_id)
            prog.completed_scene_ids_json = completed_set

    if payload.completed_video_interaction_id:
        vi_list = list(prog.completed_video_interaction_ids_json or [])
        if payload.completed_video_interaction_id not in vi_list:
            vi_list.append(payload.completed_video_interaction_id)
            prog.completed_video_interaction_ids_json = vi_list

    if payload.saved_answers_patch:
        merged_answers = dict(prog.saved_answers_json or {})
        merged_answers.update(payload.saved_answers_patch)
        prog.saved_answers_json = merged_answers

    prog.time_spent_seconds += payload.time_spent_delta_seconds
    if payload.last_video_position_ms is not None:
        prog.last_video_position_ms = payload.last_video_position_ms

    valid_completed_count = len([sid for sid in completed_set if sid in valid_scene_ids])
    pct = min(100, int(round((valid_completed_count / total_scenes) * 100)))
    prog.completion_pct = pct
    prog.last_active_at = utcnow()

    if pct >= 100 and prog.status != "completed":
        prog.status = "completed"
        prog.completed_at = utcnow()
        newly_completed_lesson = True

    db.commit()
    return {
        "lesson_id": lesson.id,
        "status": prog.status,
        "current_scene_index": prog.current_scene_index,
        "completed_scene_ids": prog.completed_scene_ids_json,
        "completed_video_interaction_ids": prog.completed_video_interaction_ids_json,
        "completion_pct": prog.completion_pct,
        "time_spent_seconds": prog.time_spent_seconds,
        "last_video_position_ms": prog.last_video_position_ms,
        "newly_completed_lesson": newly_completed_lesson,
    }
