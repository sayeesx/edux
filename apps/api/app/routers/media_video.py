"""Media uploads, HTTP 206 Range video streaming, and interactive video timeline authoring."""
import re
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, Response, UploadFile, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.deps import (
    get_client_ip_hash,
    get_current_teacher_profile,
    get_current_user,
    get_storage,
    record_audit,
)
from app.core.security import rate_limiter
from app.db.session import get_db
from app.models.entities import Lesson, MediaAsset, Question, TeacherProfile, User, VideoInteraction
from app.schemas.api_schemas import SaveVideoTimelineRequest
from services.media.storage import MediaValidationError, StorageBackend, validate_upload_bytes

router = APIRouter(prefix="/api/v1/media", tags=["media-video"])


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_media_asset(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(default="Uploaded Educational Media"),
    duration_ms: int = Form(default=0),
    user: User = Depends(get_current_user),
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    storage: StorageBackend = Depends(get_storage),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    ip_hash = get_client_ip_hash(request)
    rate_limiter.check(f"upload:{user.id}", limit=20, window_seconds=60)

    settings = get_settings()
    max_bytes = settings.storage_max_upload_mb * 1024 * 1024
    raw_bytes = await file.read()

    try:
        mime_type, ext = validate_upload_bytes(
            raw_bytes,
            file.content_type or "application/octet-stream",
            max_bytes=max_bytes,
        )
    except MediaValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    if mime_type.startswith("video/"):
        asset_kind = "video"
    elif mime_type.startswith("image/"):
        asset_kind = "image"
    elif mime_type.startswith("audio/"):
        asset_kind = "audio"
    else:
        asset_kind = "caption"

    stored = storage.put_bytes(category=asset_kind, data=raw_bytes, mime_type=mime_type, ext=ext)

    asset = MediaAsset(
        owner_user_id=user.id,
        asset_kind=asset_kind,
        title=title.strip()[:200] or "Educational Media",
        storage_provider=stored.storage_provider,
        storage_key=stored.storage_key,
        mime_type=stored.mime_type,
        size_bytes=stored.size_bytes,
        sha256_hash=stored.sha256_hash,
        processing_status="ready",
        duration_ms=max(0, duration_ms),
    )
    db.add(asset)
    record_audit(
        db,
        actor=user,
        action="teacher_uploaded_media",
        target_type="media_asset",
        target_id=asset.id,
        metadata={"mime_type": mime_type, "size_bytes": stored.size_bytes},
        ip_hash=ip_hash,
    )
    db.commit()
    return {
        "id": asset.id,
        "title": asset.title,
        "asset_kind": asset.asset_kind,
        "mime_type": asset.mime_type,
        "size_bytes": asset.size_bytes,
        "processing_status": asset.processing_status,
        "duration_ms": asset.duration_ms,
        "stream_url": f"/api/v1/media/{asset.id}/stream",
    }


@router.get("/{asset_id}/status")
def get_media_status(
    asset_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    asset = db.scalar(select(MediaAsset).where(MediaAsset.id == asset_id))
    if not asset:
        raise HTTPException(status_code=404, detail="Media asset not found.")
    return {
        "id": asset.id,
        "title": asset.title,
        "asset_kind": asset.asset_kind,
        "mime_type": asset.mime_type,
        "size_bytes": asset.size_bytes,
        "processing_status": asset.processing_status,
        "duration_ms": asset.duration_ms,
        "stream_url": f"/api/v1/media/{asset.id}/stream",
    }


@router.get("/{asset_id}/stream")
def stream_media_asset(
    asset_id: str,
    request: Request,
    storage: StorageBackend = Depends(get_storage),
    db: Session = Depends(get_db),
) -> Response:
    """Support HTTP 206 Partial Content Range requests for authoritative HTML5 video seeking."""
    asset = db.scalar(select(MediaAsset).where(MediaAsset.id == asset_id))
    if not asset:
        raise HTTPException(status_code=404, detail="Media asset not found.")

    range_header: Optional[str] = request.headers.get("range")
    try:
        if range_header:
            m = re.match(r"bytes=(\d+)-(\d*)", range_header)
            if m:
                start = int(m.group(1))
                end = int(m.group(2)) if m.group(2) else None
                chunk, total = storage.read_range(asset.storage_key, start=start, end=end)
                actual_end = start + len(chunk) - 1 if chunk else start
                return Response(
                    content=chunk,
                    status_code=status.HTTP_206_PARTIAL_CONTENT,
                    media_type=asset.mime_type,
                    headers={
                        "Content-Range": f"bytes {start}-{actual_end}/{total}",
                        "Accept-Ranges": "bytes",
                        "Content-Length": str(len(chunk)),
                        "Cache-Control": "private, max-age=3600",
                    },
                )
        chunk, total = storage.read_range(asset.storage_key, start=0, end=None)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="Stored media file missing.") from exc

    return Response(
        content=chunk,
        status_code=status.HTTP_200_OK,
        media_type=asset.mime_type,
        headers={
            "Accept-Ranges": "bytes",
            "Content-Length": str(len(chunk)),
            "Cache-Control": "private, max-age=3600",
        },
    )


@router.put("/lessons/{lesson_id}/video-timeline")
def save_lesson_video_timeline(
    lesson_id: str,
    payload: SaveVideoTimelineRequest,
    user: User = Depends(get_current_user),
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    lesson = db.scalar(select(Lesson).where(Lesson.id == lesson_id))
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found.")
    if lesson.author_teacher_id != teacher.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Cannot edit another teacher's video lesson.")

    asset = db.scalar(select(MediaAsset).where(MediaAsset.id == payload.media_asset_id))
    if not asset:
        raise HTTPException(status_code=404, detail="Video asset not found.")

    lesson.primary_video_asset_id = asset.id
    db.execute(delete(VideoInteraction).where(VideoInteraction.lesson_id == lesson.id))

    saved_items = []
    sorted_inputs = sorted(payload.interactions, key=lambda item: item.timestamp_ms)
    for idx, item in enumerate(sorted_inputs):
        linked_q_id: Optional[str] = None
        if item.question:
            q = Question(
                author_teacher_id=teacher.id,
                subject_id=lesson.subject_id,
                chapter_id=lesson.chapter_id,
                lesson_id=lesson.id,
                question_type=item.question.question_type,
                language=item.question.language,
                difficulty=item.question.difficulty,
                concept_tag=item.question.concept_tag,
                prompt_text=item.question.prompt_text,
                options_json=item.question.options_json,
                correct_answer_json=item.question.correct_answer_json,
                hints_json=item.question.hints_json,
                explanation_text=item.question.explanation_text,
                points=item.question.points,
            )
            db.add(q)
            db.flush()
            linked_q_id = q.id

        vi = VideoInteraction(
            lesson_id=lesson.id,
            media_asset_id=asset.id,
            timestamp_ms=item.timestamp_ms,
            duration_ms=item.duration_ms,
            pause_on_trigger=item.pause_on_trigger,
            interaction_type=item.interaction_type,
            title=item.title,
            payload_json=item.payload_json,
            question_id=linked_q_id,
            order_index=idx,
        )
        db.add(vi)
        db.flush()
        saved_items.append(
            {
                "id": vi.id,
                "timestamp_ms": vi.timestamp_ms,
                "duration_ms": vi.duration_ms,
                "pause_on_trigger": vi.pause_on_trigger,
                "interaction_type": vi.interaction_type,
                "title": vi.title,
                "question_id": vi.question_id,
            }
        )

    db.commit()
    return {"lesson_id": lesson.id, "media_asset_id": asset.id, "interactions": saved_items}
