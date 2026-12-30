"""REST API for the FERN-Inspired AI Educational Documentary Production Engine & Visual Timeline Editor."""
from __future__ import annotations

import asyncio
import mimetypes
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.deps import (
    get_client_ip_hash,
    get_current_user,
    get_storage,
    record_audit,
)
from app.db.session import SessionLocal, get_db
from app.models.entities import (
    Chapter,
    Course,
    DocumentaryProject,
    DocumentaryRenderJob,
    DocumentaryScene,
    Lesson,
    Scene,
    Subject,
    User,
)
from app.schemas.documentary_schemas import (
    CreateDocumentaryProjectRequest,
    ReorderDocumentaryScenesRequest,
    ReviewDocumentaryAccuracyRequest,
    TriggerRenderRequest,
    UpdateDocumentarySceneRequest,
)
from services.documentary_engine.models import (
    DOCUMENTARY_WORKSPACE_DIR,
    detect_production_capabilities,
    make_initial_stage_progress,
)
from services.documentary_engine.pipeline import (
    publish_documentary_to_lesson,
    run_documentary_pipeline,
)
from services.documentary_engine.script_generator import generate_documentary_blueprint
from services.media.storage import StorageBackend

router = APIRouter(prefix="/api/v1/documentary", tags=["documentary-engine"])

# Keep strong references to background render tasks so Python GC never cancels them
_ACTIVE_RENDER_TASKS: Dict[str, asyncio.Task[Any]] = {}


def _require_producer(user: User = Depends(get_current_user)) -> User:
    if user.role not in ("admin", "teacher"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators and teachers can operate the documentary production studio.",
        )
    return user


def _serialize_scene(sc: DocumentaryScene) -> Dict[str, Any]:
    return {
        "id": sc.id,
        "project_id": sc.project_id,
        "order_index": sc.order_index,
        "scene_key": sc.scene_key,
        "title": sc.title,
        "narrative_role": sc.narrative_role,
        "visual_format": sc.visual_format,
        "narration_text": sc.narration_text,
        "narration_language": sc.narration_language,
        "voice_id": sc.voice_id,
        "speech_speed": sc.speech_speed,
        "visual_direction": sc.visual_direction,
        "animation_instructions": sc.animation_instructions,
        "sound_design_instructions": sc.sound_design_instructions,
        "on_screen_text_json": sc.on_screen_text_json,
        "asset_config_json": sc.asset_config_json,
        "knowledge_check_json": sc.knowledge_check_json,
        "textbook_note_json": sc.textbook_note_json,
        "start_ms": sc.start_ms,
        "duration_ms": sc.duration_ms,
        "transition_type": sc.transition_type,
        "transition_ms": sc.transition_ms,
        "audio_url": f"/api/v1/documentary/files/{sc.audio_storage_key}" if sc.audio_storage_key else None,
        "audio_duration_ms": sc.audio_duration_ms,
        "word_timings": sc.word_timings_json,
        "preview_video_url": f"/api/v1/documentary/files/{sc.video_clip_storage_key}" if sc.video_clip_storage_key else None,
        "preview_frame_url": f"/api/v1/documentary/files/{sc.preview_frame_storage_key}" if sc.preview_frame_storage_key else None,
        "render_status": sc.render_status,
        "render_error": sc.render_error,
        "render_engine_used": sc.render_engine_used,
        "scientific_verified": sc.scientific_verified,
        "scientific_notes": sc.scientific_notes,
        "updated_at": sc.updated_at.isoformat() if sc.updated_at else None,
    }


def _serialize_project(
    db: Session,
    project: DocumentaryProject,
    include_scenes: bool = True,
) -> Dict[str, Any]:
    scenes = (
        list(
            db.scalars(
                select(DocumentaryScene)
                .where(DocumentaryScene.project_id == project.id)
                .order_by(DocumentaryScene.order_index)
            ).all()
        )
        if include_scenes
        else []
    )
    jobs = list(
        db.scalars(
            select(DocumentaryRenderJob)
            .where(DocumentaryRenderJob.project_id == project.id)
            .order_by(DocumentaryRenderJob.created_at.desc())
            .limit(5)
        ).all()
    )

    qc = dict(project.qc_report_json or {})
    if qc.get("keyframe_keys"):
        qc["keyframe_urls"] = [f"/api/v1/documentary/files/{k}" for k in qc["keyframe_keys"]]

    return {
        "id": project.id,
        "lesson_id": project.lesson_id,
        "course_id": project.course_id,
        "title": project.title,
        "subject_name": project.subject_name,
        "topic": project.topic,
        "curriculum_code": project.curriculum_code,
        "grade": project.grade,
        "language": project.language,
        "voice_id": project.voice_id,
        "visual_style": project.visual_style,
        "status": project.status,
        "current_stage": project.current_stage,
        "stage_progress": project.stage_progress_json or make_initial_stage_progress(),
        "objectives": project.objectives_json or [],
        "research_dossier": project.research_dossier_json or {},
        "narrative_arc": project.narrative_arc_json or {},
        "storyboard": project.storyboard_json or {},
        "qc_report": qc,
        "final_video_asset_id": project.final_video_asset_id,
        "video_stream_url": (
            f"/api/v1/media/{project.final_video_asset_id}/stream"
            if project.final_video_asset_id
            else None
        ),
        "poster_url": (
            f"/api/v1/documentary/files/{project.poster_storage_key}"
            if project.poster_storage_key
            else None
        ),
        "vtt_url": (
            f"/api/v1/documentary/files/{project.vtt_storage_key}"
            if project.vtt_storage_key
            else None
        ),
        "total_duration_ms": project.total_duration_ms,
        "scientific_review_approved": project.scientific_review_approved,
        "scientific_review_notes": project.scientific_review_notes,
        "last_error": project.last_error,
        "created_at": project.created_at.isoformat() if project.created_at else None,
        "updated_at": project.updated_at.isoformat() if project.updated_at else None,
        "published_at": project.published_at.isoformat() if project.published_at else None,
        "scenes": [_serialize_scene(s) for s in scenes] if include_scenes else [],
        "recent_jobs": [
            {
                "id": j.id,
                "job_kind": j.job_kind,
                "target_scene_id": j.target_scene_id,
                "status": j.status,
                "current_stage": j.current_stage,
                "error_message": j.error_message,
                "logs": j.logs_json or [],
                "started_at": j.started_at.isoformat() if j.started_at else None,
                "finished_at": j.finished_at.isoformat() if j.finished_at else None,
            }
            for j in jobs
        ],
    }


def _launch_background_render(
    *,
    project_id: str,
    job_id: str,
    storage: StorageBackend,
    width: int = 1280,
    height: int = 720,
    fps: int = 24,
    use_blender_3d: bool = True,
    target_scene_id: Optional[str] = None,
    recomposite_only: bool = False,
    force_rerender_all: bool = False,
) -> None:
    async def _runner() -> None:
        try:
            await run_documentary_pipeline(
                db_factory=SessionLocal,
                storage=storage,
                project_id=project_id,
                job_id=job_id,
                width=width,
                height=height,
                fps=fps,
                use_blender_3d=use_blender_3d,
                target_scene_id=target_scene_id,
                recomposite_only=recomposite_only,
                force_rerender_all=force_rerender_all,
            )
        except Exception:
            pass
        finally:
            _ACTIVE_RENDER_TASKS.pop(job_id, None)

    task = asyncio.create_task(_runner())
    _ACTIVE_RENDER_TASKS[job_id] = task


@router.get("/capabilities")
def get_documentary_capabilities(_: User = Depends(get_current_user)) -> Dict[str, Any]:
    return detect_production_capabilities()


@router.get("/projects")
def list_documentary_projects(
    lesson_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    user: User = Depends(_require_producer),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    stmt = select(DocumentaryProject).order_by(DocumentaryProject.updated_at.desc())
    if lesson_id:
        stmt = stmt.where(DocumentaryProject.lesson_id == lesson_id)
    if course_id:
        stmt = stmt.where(DocumentaryProject.course_id == course_id)
    projects = db.scalars(stmt).all()
    return {"projects": [_serialize_project(db, p, include_scenes=True) for p in projects]}


@router.post("/projects", status_code=status.HTTP_201_CREATED)
async def create_documentary_project(
    request: Request,
    payload: CreateDocumentaryProjectRequest,
    user: User = Depends(_require_producer),
    storage: StorageBackend = Depends(get_storage),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    lesson = db.scalar(select(Lesson).where(Lesson.id == payload.lesson_id)) if payload.lesson_id else None
    course = db.scalar(select(Course).where(Course.id == payload.course_id)) if payload.course_id else None

    subject_name = payload.subject_name
    grade = payload.grade
    curriculum_code = payload.curriculum_code
    existing_lesson_scenes: List[Dict[str, Any]] = []
    approved_facts: List[str] = []

    if lesson:
        if not course and lesson.course_id:
            course = db.scalar(select(Course).where(Course.id == lesson.course_id))
        subj = db.scalar(select(Subject).where(Subject.id == lesson.subject_id))
        if subj:
            subject_name = subj.name_en
        grade = lesson.grade
        raw_scenes = db.scalars(
            select(Scene)
            .where(Scene.lesson_id == lesson.id, Scene.version_number == lesson.current_version_number)
            .order_by(Scene.order_index)
        ).all()
        existing_lesson_scenes = [
            {
                "title": s.title,
                "learning_objective": s.learning_objective,
                "narration_text": s.narration_text,
                "content": s.content_json,
            }
            for s in raw_scenes
        ]
        if lesson.chapter_id:
            chap = db.scalar(select(Chapter).where(Chapter.id == lesson.chapter_id))
            if chap and chap.approved_facts_json:
                approved_facts = [str(f.get("fact", "")) for f in chap.approved_facts_json if f.get("fact")]

    settings = get_settings()
    blueprint = await generate_documentary_blueprint(
        topic=payload.topic,
        subject_name=subject_name,
        grade=grade,
        curriculum_code=curriculum_code,
        language=payload.language,
        existing_lesson_scenes=existing_lesson_scenes,
        approved_facts=approved_facts,
        use_llm_enrichment=False,
        ollama_base_url=settings.ollama_base_url,
        ollama_model=settings.ollama_generator_model,
    )

    project = DocumentaryProject(
        lesson_id=lesson.id if lesson else None,
        course_id=course.id if course else None,
        owner_user_id=user.id,
        title=payload.title or blueprint["title"],
        subject_name=subject_name,
        topic=payload.topic,
        curriculum_code=curriculum_code,
        grade=grade,
        language=payload.language,
        voice_id=payload.voice_id if payload.language == "en" else (
            payload.voice_id if payload.voice_id.startswith("edge_") or payload.voice_id == "indic_offline" else "edge_sobhana"
        ),
        status="draft",
        current_stage="storyboard",
        stage_progress_json=make_initial_stage_progress(),
        objectives_json=blueprint["objectives"],
        research_dossier_json=blueprint["research_dossier"],
        narrative_arc_json=blueprint["narrative_arc"],
        storyboard_json=blueprint["storyboard"],
    )
    db.add(project)
    db.flush()

    total_ms = 0
    for idx, sc_bp in enumerate(blueprint["scenes"]):
        dur = int(sc_bp.get("duration_ms", 8000))
        sc = DocumentaryScene(
            project_id=project.id,
            order_index=idx,
            scene_key=sc_bp["scene_key"],
            title=sc_bp["title"],
            narrative_role=sc_bp.get("narrative_role", "mechanism"),
            visual_format=sc_bp.get("visual_format", "motion_graphics"),
            narration_text=sc_bp.get("narration_text", ""),
            narration_language=payload.language,
            voice_id=project.voice_id,
            speech_speed=1.0,
            visual_direction=sc_bp.get("visual_direction", ""),
            animation_instructions=sc_bp.get("animation_instructions", ""),
            sound_design_instructions=sc_bp.get("sound_design_instructions", ""),
            on_screen_text_json=sc_bp.get("on_screen_text_json") or {},
            asset_config_json=sc_bp.get("asset_config_json") or {},
            knowledge_check_json=sc_bp.get("knowledge_check_json"),
            textbook_note_json=sc_bp.get("textbook_note_json") or {},
            start_ms=total_ms,
            duration_ms=dur,
            transition_type=sc_bp.get("transition_type", "cut_the_curve"),
            transition_ms=int(sc_bp.get("transition_ms", 420)),
            render_status="pending",
        )
        db.add(sc)
        total_ms += dur

    project.total_duration_ms = total_ms
    record_audit(
        db,
        actor=user,
        action="created_documentary_project",
        target_type="documentary_project",
        target_id=project.id,
        metadata={"topic": project.topic, "language": project.language, "lesson_id": project.lesson_id},
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()

    if payload.start_render:
        job = DocumentaryRenderJob(
            project_id=project.id,
            job_kind="full_pipeline",
            status="queued",
            current_stage="research",
            logs_json=[],
        )
        project.status = "queued"
        db.add(job)
        db.commit()
        _launch_background_render(project_id=project.id, job_id=job.id, storage=storage)

    return {"project": _serialize_project(db, project, include_scenes=True)}


@router.get("/projects/{project_id}")
def get_documentary_project(
    project_id: str,
    user: User = Depends(_require_producer),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    project = db.scalar(select(DocumentaryProject).where(DocumentaryProject.id == project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Documentary project not found.")
    return {"project": _serialize_project(db, project, include_scenes=True)}


@router.put("/projects/{project_id}/scenes/{scene_id}")
def update_documentary_scene(
    project_id: str,
    scene_id: str,
    payload: UpdateDocumentarySceneRequest,
    user: User = Depends(_require_producer),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    project = db.scalar(select(DocumentaryProject).where(DocumentaryProject.id == project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Documentary project not found.")
    sc = db.scalar(
        select(DocumentaryScene).where(
            DocumentaryScene.id == scene_id,
            DocumentaryScene.project_id == project.id,
        )
    )
    if not sc:
        raise HTTPException(status_code=404, detail="Documentary scene not found.")

    needs_rerender = False
    update_data = payload.model_dump(exclude_unset=True)
    for field_name, val in update_data.items():
        if field_name in (
            "title",
            "visual_format",
            "narration_text",
            "narration_language",
            "voice_id",
            "speech_speed",
            "on_screen_text_json",
            "asset_config_json",
            "duration_ms",
        ):
            if getattr(sc, field_name) != val:
                needs_rerender = True
        setattr(sc, field_name, val)

    if needs_rerender and sc.render_status == "ready":
        sc.render_status = "pending"

    # Recalculate contiguous scene start_ms across the project
    all_scenes = list(
        db.scalars(
            select(DocumentaryScene)
            .where(DocumentaryScene.project_id == project.id)
            .order_by(DocumentaryScene.order_index)
        ).all()
    )
    cursor = 0
    for item in all_scenes:
        item.start_ms = cursor
        cursor += max(2500, int(item.duration_ms))
    project.total_duration_ms = cursor
    db.commit()
    return {"scene": _serialize_scene(sc), "project": _serialize_project(db, project, include_scenes=True)}


@router.post("/projects/{project_id}/scenes/reorder")
def reorder_documentary_scenes(
    project_id: str,
    payload: ReorderDocumentaryScenesRequest,
    user: User = Depends(_require_producer),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    project = db.scalar(select(DocumentaryProject).where(DocumentaryProject.id == project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Documentary project not found.")
    scenes = list(
        db.scalars(select(DocumentaryScene).where(DocumentaryScene.project_id == project.id)).all()
    )
    by_id = {s.id: s for s in scenes}
    cursor = 0
    for idx, sid in enumerate(payload.scene_ids):
        if sid in by_id:
            by_id[sid].order_index = idx
            by_id[sid].start_ms = cursor
            cursor += by_id[sid].duration_ms
    project.total_duration_ms = cursor
    db.commit()
    return {"project": _serialize_project(db, project, include_scenes=True)}


@router.post("/projects/{project_id}/render", status_code=status.HTTP_202_ACCEPTED)
async def trigger_documentary_render(
    project_id: str,
    payload: TriggerRenderRequest,
    user: User = Depends(_require_producer),
    storage: StorageBackend = Depends(get_storage),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    project = db.scalar(select(DocumentaryProject).where(DocumentaryProject.id == project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Documentary project not found.")
    if project.status == "running":
        raise HTTPException(status_code=409, detail="A render job is already running for this project.")

    job = DocumentaryRenderJob(
        project_id=project.id,
        job_kind="full_pipeline",
        status="queued",
        current_stage="research",
        logs_json=[],
    )
    project.status = "queued"
    project.last_error = ""
    db.add(job)
    db.commit()

    _launch_background_render(
        project_id=project.id,
        job_id=job.id,
        storage=storage,
        width=payload.width,
        height=payload.height,
        fps=payload.fps,
        use_blender_3d=payload.use_blender_3d,
        force_rerender_all=payload.force_rerender_all,
    )
    return {"job_id": job.id, "status": job.status, "project_id": project.id}


@router.post("/projects/{project_id}/scenes/{scene_id}/regenerate", status_code=status.HTTP_202_ACCEPTED)
async def regenerate_single_scene(
    project_id: str,
    scene_id: str,
    payload: TriggerRenderRequest,
    user: User = Depends(_require_producer),
    storage: StorageBackend = Depends(get_storage),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    project = db.scalar(select(DocumentaryProject).where(DocumentaryProject.id == project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Documentary project not found.")
    sc = db.scalar(
        select(DocumentaryScene).where(
            DocumentaryScene.id == scene_id,
            DocumentaryScene.project_id == project.id,
        )
    )
    if not sc:
        raise HTTPException(status_code=404, detail="Documentary scene not found.")
    if project.status == "running":
        raise HTTPException(status_code=409, detail="A render job is already running for this project.")

    sc.render_status = "pending"
    job = DocumentaryRenderJob(
        project_id=project.id,
        target_scene_id=sc.id,
        job_kind="regenerate_scene",
        status="queued",
        current_stage="narration",
        logs_json=[],
    )
    project.status = "queued"
    project.last_error = ""
    db.add(job)
    db.commit()

    _launch_background_render(
        project_id=project.id,
        job_id=job.id,
        storage=storage,
        width=payload.width,
        height=payload.height,
        fps=payload.fps,
        use_blender_3d=payload.use_blender_3d,
        target_scene_id=sc.id,
    )
    return {"job_id": job.id, "scene_id": sc.id, "status": job.status}


@router.post("/projects/{project_id}/recomposite", status_code=status.HTTP_202_ACCEPTED)
async def recomposite_documentary(
    project_id: str,
    payload: TriggerRenderRequest,
    user: User = Depends(_require_producer),
    storage: StorageBackend = Depends(get_storage),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    project = db.scalar(select(DocumentaryProject).where(DocumentaryProject.id == project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Documentary project not found.")
    if project.status == "running":
        raise HTTPException(status_code=409, detail="A render job is already running for this project.")

    job = DocumentaryRenderJob(
        project_id=project.id,
        job_kind="recomposite_only",
        status="queued",
        current_stage="editing",
        logs_json=[],
    )
    project.status = "queued"
    db.add(job)
    db.commit()

    _launch_background_render(
        project_id=project.id,
        job_id=job.id,
        storage=storage,
        width=payload.width,
        height=payload.height,
        fps=payload.fps,
        use_blender_3d=payload.use_blender_3d,
        recomposite_only=True,
    )
    return {"job_id": job.id, "status": job.status}


@router.put("/projects/{project_id}/review")
def review_documentary_accuracy(
    project_id: str,
    payload: ReviewDocumentaryAccuracyRequest,
    user: User = Depends(_require_producer),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    project = db.scalar(select(DocumentaryProject).where(DocumentaryProject.id == project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Documentary project not found.")
    project.scientific_review_approved = payload.scientific_review_approved
    project.scientific_review_notes = payload.scientific_review_notes
    db.commit()
    return {"project": _serialize_project(db, project, include_scenes=True)}


@router.post("/projects/{project_id}/publish")
def publish_documentary_project(
    request: Request,
    project_id: str,
    user: User = Depends(_require_producer),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    project = db.scalar(select(DocumentaryProject).where(DocumentaryProject.id == project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Documentary project not found.")
    try:
        res = publish_documentary_to_lesson(db=db, project=project)
    except RuntimeError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    record_audit(
        db,
        actor=user,
        action="published_documentary_lesson",
        target_type="documentary_project",
        target_id=project.id,
        metadata=res,
        ip_hash=get_client_ip_hash(request),
    )
    db.commit()
    return {"published": res, "project": _serialize_project(db, project, include_scenes=True)}


@router.get("/files/{file_path:path}")
def serve_documentary_workspace_file(file_path: str, request: Request) -> Response:
    """Serve rendered documentary workspace media (scene previews, WAV, VTT, poster, QC keyframes)."""
    root = DOCUMENTARY_WORKSPACE_DIR.resolve()
    target = (root / file_path).resolve()
    if not str(target).startswith(str(root)) or not target.exists() or not target.is_file():
        raise HTTPException(status_code=404, detail="Documentary artifact not found.")

    mime_type, _ = mimetypes.guess_type(str(target))
    if target.suffix.lower() == ".vtt":
        mime_type = "text/vtt; charset=utf-8"
    elif target.suffix.lower() == ".mp4":
        mime_type = "video/mp4"
    elif target.suffix.lower() == ".wav":
        mime_type = "audio/wav"
    elif not mime_type:
        mime_type = "application/octet-stream"

    total = target.stat().st_size
    range_header = request.headers.get("range")
    if range_header:
        m = re.match(r"bytes=(\d+)-(\d*)", range_header)
        if m:
            start = int(m.group(1))
            end = int(m.group(2)) if m.group(2) else total - 1
            end = min(end, total - 1)
            with target.open("rb") as f:
                f.seek(start)
                chunk = f.read(end - start + 1)
            return Response(
                content=chunk,
                status_code=status.HTTP_206_PARTIAL_CONTENT,
                media_type=mime_type,
                headers={
                    "Content-Range": f"bytes {start}-{end}/{total}",
                    "Accept-Ranges": "bytes",
                    "Content-Length": str(len(chunk)),
                    "Cache-Control": "no-cache",
                },
            )

    return Response(
        content=target.read_bytes(),
        status_code=status.HTTP_200_OK,
        media_type=mime_type,
        headers={
            "Accept-Ranges": "bytes",
            "Content-Length": str(total),
            "Cache-Control": "no-cache",
        },
    )
