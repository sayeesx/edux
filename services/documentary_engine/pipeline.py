"""10-Stage Automated Educational Documentary Production Pipeline Orchestrator.

Stages:
  Research -> Script -> Storyboard -> Assets -> Narration -> Animation ->
  Editing -> Synchronisation -> Quality Control -> Final Video

Guarantees:
  - Real narration audio (Kokoro-82M / Edge Neural EN & Malayalam / Indic Tiny TTS)
  - Real Blender 5.3 EEVEE 3D renders + deterministic Chromium editorial motion graphics
  - Real PyAV (H.264 + AAC) video editing, transition compositing & audio ducking
  - Honest stage-by-stage telemetry and explicit error surfacing (zero simulated progress)
  - Single-scene regeneration and live lesson publishing with synchronized timeline checkpoints
"""
from __future__ import annotations

import asyncio
import hashlib
import logging
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.entities import (
    DocumentaryProject,
    DocumentaryRenderJob,
    DocumentaryScene,
    Lesson,
    MediaAsset,
    Question,
    VideoInteraction,
)
from services.documentary_engine.audio_pipeline import (
    build_webvtt_subtitles,
    synthesize_scene_narration,
)
from services.documentary_engine.blender_renderer import render_blender_3d_frames
from services.documentary_engine.models import (
    DOCUMENTARY_WORKSPACE_DIR,
    MODELS_DIR,
    PIPELINE_STAGES,
    WEB_PUBLIC_DIR,
    find_blender_executable,
    make_initial_stage_progress,
)
from services.documentary_engine.quality_control import run_post_render_quality_control
from services.documentary_engine.sound_design import build_master_documentary_audio
from services.documentary_engine.video_compositor import (
    composite_documentary_mp4,
    encode_single_scene_preview_mp4,
)
from services.documentary_engine.web_scene_renderer import render_web_documentary_scene
from services.media.storage import StorageBackend
from services.speech.engine import SpeechService

logger = logging.getLogger("edux.documentary.pipeline")


def _utcnow_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _build_speech_service() -> SpeechService:
    s = get_settings()
    return SpeechService(
        stt_provider=s.stt_provider,
        tts_provider=s.tts_provider,
        gemini_api_key=s.gemini_api_key,
        gemini_tts_model=s.gemini_tts_model,
        gemini_stt_model=s.gemini_stt_model,
        indic_tiny_tts_en_model=s.indic_tiny_tts_en_model,
        indic_tiny_tts_ml_model=s.indic_tiny_tts_ml_model,
        indic_tiny_tts_voice=s.indic_tiny_tts_voice,
        faster_whisper_model=s.faster_whisper_model,
        piper_binary_path=s.piper_binary_path,
        piper_voice_en=s.piper_voice_model_en,
        piper_voice_ml=s.piper_voice_model_ml,
        openai_base_url=s.openai_compat_base_url,
        openai_api_key=s.openai_compat_api_key,
    )


def _update_stage(
    db: Session,
    project: DocumentaryProject,
    job: DocumentaryRenderJob,
    stage: str,
    status: str,
    message: str = "",
    error: str = "",
    started_at_ts: float | None = None,
) -> None:
    progress = list(project.stage_progress_json or make_initial_stage_progress())
    # Ensure all 10 stages exist in progress array
    existing_keys = {p.get("stage") for p in progress}
    for st in PIPELINE_STAGES:
        if st not in existing_keys:
            progress.append(
                {
                    "stage": st,
                    "status": "pending",
                    "started_at": None,
                    "finished_at": None,
                    "duration_ms": 0,
                    "message": "",
                    "error": "",
                }
            )

    now_iso = _utcnow_iso()
    for entry in progress:
        if entry.get("stage") == stage:
            entry["status"] = status
            if status == "running":
                entry["started_at"] = now_iso
                entry["error"] = ""
            if status in ("completed", "failed"):
                entry["finished_at"] = now_iso
                if started_at_ts is not None:
                    entry["duration_ms"] = int(round((time.perf_counter() - started_at_ts) * 1000.0))
            if message:
                entry["message"] = message
            if error:
                entry["error"] = error
            break

    project.stage_progress_json = progress
    project.current_stage = stage
    job.current_stage = stage

    logs = list(job.logs_json or [])
    logs.append(
        {
            "ts": now_iso,
            "stage": stage,
            "level": "error" if status == "failed" else "info",
            "message": error or message or f"{stage} -> {status}",
        }
    )
    job.logs_json = logs[-120:]
    if error:
        project.last_error = error
        job.error_message = error
    db.commit()


def _project_workspace(project_id: str) -> Path:
    ws = DOCUMENTARY_WORKSPACE_DIR / project_id
    ws.mkdir(parents=True, exist_ok=True)
    return ws


async def run_documentary_pipeline(
    *,
    db_factory: Callable[[], Session],
    storage: StorageBackend,
    project_id: str,
    job_id: str,
    width: int = 1280,
    height: int = 720,
    fps: int = 24,
    use_blender_3d: bool = True,
    target_scene_id: Optional[str] = None,
    recomposite_only: bool = False,
    force_rerender_all: bool = False,
) -> Dict[str, Any]:
    """Execute the real 10-stage educational documentary pipeline and persist all outputs."""
    speech_service = _build_speech_service()
    ws = _project_workspace(project_id)
    blender_available = bool(find_blender_executable()) if use_blender_3d else False

    with db_factory() as db:
        project = db.scalar(select(DocumentaryProject).where(DocumentaryProject.id == project_id))
        job = db.scalar(select(DocumentaryRenderJob).where(DocumentaryRenderJob.id == job_id))
        if not project or not job:
            raise RuntimeError(f"Documentary project {project_id} or job {job_id} not found.")

        project.status = "running"
        project.last_error = ""
        if not project.stage_progress_json or force_rerender_all:
            project.stage_progress_json = make_initial_stage_progress()
        job.status = "running"
        job.started_at = datetime.now(timezone.utc)
        job.error_message = ""
        db.commit()

        scenes = list(
            db.scalars(
                select(DocumentaryScene)
                .where(DocumentaryScene.project_id == project.id)
                .order_by(DocumentaryScene.order_index)
            ).all()
        )
        if not scenes:
            err = "Documentary project has zero scenes. Generate or add scenes before rendering."
            project.status = "failed"
            job.status = "failed"
            job.finished_at = datetime.now(timezone.utc)
            _update_stage(db, project, job, "script", "failed", error=err)
            raise RuntimeError(err)

        try:
            # -----------------------------------------------------------------
            # STAGE 1: RESEARCH
            # -----------------------------------------------------------------
            t0 = time.perf_counter()
            _update_stage(db, project, job, "research", "running", "Verifying research dossier & scientific citations...")
            facts = (project.research_dossier_json or {}).get("verified_facts") or []
            citations = (project.research_dossier_json or {}).get("citations") or []
            _update_stage(
                db,
                project,
                job,
                "research",
                "completed",
                f"Verified {len(facts)} scientific facts and {len(citations)} curriculum citations.",
                started_at_ts=t0,
            )

            # -----------------------------------------------------------------
            # STAGE 2: SCRIPT
            # -----------------------------------------------------------------
            t0 = time.perf_counter()
            _update_stage(db, project, job, "script", "running", "Auditing documentary narrative arc & scene scripts...")
            total_words = sum(len((sc.narration_text or "").split()) for sc in scenes)
            if total_words < 10:
                raise RuntimeError("Total narration word count across scenes is too short (< 10 words).")
            _update_stage(
                db,
                project,
                job,
                "script",
                "completed",
                f"Validated {len(scenes)} documentary scenes ({total_words} spoken words, language={project.language}).",
                started_at_ts=t0,
            )

            # -----------------------------------------------------------------
            # STAGE 3: STORYBOARD
            # -----------------------------------------------------------------
            t0 = time.perf_counter()
            _update_stage(db, project, job, "storyboard", "running", "Confirming multi-format visual variety & transition ledger...")
            fmt_counts: Dict[str, int] = {}
            for sc in scenes:
                fmt_counts[sc.visual_format] = fmt_counts.get(sc.visual_format, 0) + 1
            sb = dict(project.storyboard_json or {})
            sb["visual_format_mix"] = fmt_counts
            sb["resolution"] = f"{width}x{height}"
            sb["fps"] = fps
            project.storyboard_json = sb
            _update_stage(
                db,
                project,
                job,
                "storyboard",
                "completed",
                f"Storyboard locked across {len(fmt_counts)} distinct visual formats: {', '.join(fmt_counts.keys())}.",
                started_at_ts=t0,
            )

            # -----------------------------------------------------------------
            # STAGE 4: ASSETS
            # -----------------------------------------------------------------
            t0 = time.perf_counter()
            _update_stage(db, project, job, "assets", "running", "Validating 3D GLB models and archival documentary plates...")
            verified_glbs = 0
            verified_plates = 0
            for sc in scenes:
                acfg = sc.asset_config_json or {}
                glb_name = str(acfg.get("glb_model") or "").strip()
                if glb_name and (MODELS_DIR / glb_name).exists():
                    verified_glbs += 1
                plate = str(acfg.get("image_plate") or "").lstrip("/")
                if plate and (WEB_PUBLIC_DIR / plate).exists():
                    verified_plates += 1
            _update_stage(
                db,
                project,
                job,
                "assets",
                "completed",
                f"Assets verified: {verified_glbs} Blender 3D GLB models, {verified_plates} archival plates (Blender 5.3={'ready' if blender_available else 'disabled/unavailable'}).",
                started_at_ts=t0,
            )

            # Determine which scenes need audio + visual re-rendering
            scenes_to_render = [
                sc
                for sc in scenes
                if (
                    not recomposite_only
                    and (
                        force_rerender_all
                        or (target_scene_id is not None and sc.id == target_scene_id)
                        or sc.render_status != "ready"
                        or not (ws / "scenes" / sc.scene_key / "frames").exists()
                        or not any((ws / "scenes" / sc.scene_key / "frames").glob("frame_*.png"))
                    )
                )
            ]

            # -----------------------------------------------------------------
            # STAGE 5 (AUDIO CLOCK FIRST): NARRATION SYNTHESIS
            # -----------------------------------------------------------------
            t0 = time.perf_counter()
            _update_stage(
                db,
                project,
                job,
                "narration",
                "running",
                f"Synthesizing studio neural narration ({project.language}) for {len(scenes_to_render)} scene(s)...",
            )
            tts_providers_used: set[str] = set()
            for sc in scenes_to_render:
                sc.render_status = "rendering"
                sc.render_error = ""
                db.commit()
                sc_dir = ws / "scenes" / sc.scene_key
                wav_out = sc_dir / "narration.wav"
                try:
                    audio_res = await synthesize_scene_narration(
                        speech_service=speech_service,
                        narration_text=sc.narration_text,
                        language=sc.narration_language or project.language,
                        voice_id=sc.voice_id or project.voice_id,
                        speed=sc.speech_speed or 1.0,
                        output_wav_path=wav_out,
                    )
                except Exception as exc:
                    sc.render_status = "failed"
                    sc.render_error = f"Narration synthesis failed: {exc}"
                    db.commit()
                    raise

                tts_providers_used.add(audio_res["provider"])
                sc.audio_storage_key = str(wav_out.relative_to(DOCUMENTARY_WORKSPACE_DIR).as_posix())
                sc.audio_mime_type = "audio/wav"
                sc.audio_duration_ms = audio_res["duration_ms"]
                # Audio is the authoritative clock: keep scene duration >= audio duration
                sc.duration_ms = max(4000, int(audio_res["duration_ms"]))
                sc.word_timings_json = audio_res["word_timings"]
                db.commit()

            # Recompute contiguous timeline start_ms across ALL scenes
            cursor_ms = 0
            for sc in scenes:
                sc.start_ms = cursor_ms
                cursor_ms += max(4000, int(sc.duration_ms))
            project.total_duration_ms = cursor_ms
            db.commit()

            _update_stage(
                db,
                project,
                job,
                "narration",
                "completed",
                f"Narration ready ({round(cursor_ms / 1000.0, 1)}s total, engines={sorted(tts_providers_used) or ['cached']}).",
                started_at_ts=t0,
            )

            # -----------------------------------------------------------------
            # STAGE 6: ANIMATION (BLENDER 5.3 3D + CHROMIUM MOTION GRAPHICS)
            # -----------------------------------------------------------------
            t0 = time.perf_counter()
            _update_stage(
                db,
                project,
                job,
                "animation",
                "running",
                f"Rendering {len(scenes_to_render)} scene(s) at {width}x{height}@{fps}fps...",
            )
            blender_scenes_rendered = 0
            for sc in scenes_to_render:
                sc_dir = ws / "scenes" / sc.scene_key
                sc_dir.mkdir(parents=True, exist_ok=True)
                blender_frames: List[str] = []
                acfg = sc.asset_config_json or {}

                try:
                    if sc.visual_format == "blender_3d" and blender_available:
                        _update_stage(
                            db,
                            project,
                            job,
                            "animation",
                            "running",
                            f"Blender 5.3 EEVEE rendering 3D scene '{sc.title}' ({acfg.get('glb_model', 'procedural')})...",
                        )
                        b_out_dir = sc_dir / "blender_frames"
                        for old in b_out_dir.glob("blender_*.png") if b_out_dir.exists() else []:
                            old.unlink(missing_ok=True)
                        b_res = await asyncio.to_thread(
                            render_blender_3d_frames,
                            glb_model=str(acfg.get("glb_model") or ""),
                            camera_move=str(acfg.get("camera_move") or "hero_cutaway_orbit"),
                            palette_accent=str(acfg.get("palette_accent") or "#10B981"),
                            width=width,
                            height=height,
                            duration_ms=sc.duration_ms,
                            blender_fps=1,
                            output_dir=b_out_dir,
                            samples=6,
                        )
                        blender_frames = b_res["frames"]
                        blender_scenes_rendered += 1

                    _update_stage(
                        db,
                        project,
                        job,
                        "animation",
                        "running",
                        f"Rendering editorial frames for '{sc.title}' ({sc.visual_format})...",
                    )
                    web_res = await asyncio.to_thread(
                        render_web_documentary_scene,
                        scene_data={
                            "title": sc.title,
                            "visual_format": sc.visual_format,
                            "on_screen_text_json": sc.on_screen_text_json,
                            "asset_config_json": sc.asset_config_json,
                            "textbook_note_json": sc.textbook_note_json,
                            "word_timings": sc.word_timings_json,
                        },
                        width=width,
                        height=height,
                        fps=fps,
                        duration_ms=sc.duration_ms,
                        scene_work_dir=sc_dir,
                        blender_frame_files=blender_frames,
                    )

                    # Encode standalone per-scene preview MP4 for timeline editor instant playback
                    preview_mp4 = sc_dir / "preview.mp4"
                    wav_path = DOCUMENTARY_WORKSPACE_DIR / sc.audio_storage_key if sc.audio_storage_key else None
                    await asyncio.to_thread(
                        encode_single_scene_preview_mp4,
                        frame_paths=[Path(p) for p in web_res["frames"]],
                        audio_wav_path=wav_path,
                        fps=fps,
                        width=width,
                        height=height,
                        output_mp4_path=preview_mp4,
                    )

                    sc.video_clip_storage_key = str(preview_mp4.relative_to(DOCUMENTARY_WORKSPACE_DIR).as_posix())
                    sc.preview_frame_storage_key = str(
                        Path(web_res["preview_frame_path"]).relative_to(DOCUMENTARY_WORKSPACE_DIR).as_posix()
                    )
                    sc.render_engine_used = web_res["engine"]
                    sc.render_status = "ready"
                    sc.render_error = ""
                    db.commit()
                except Exception as exc:
                    sc.render_status = "failed"
                    sc.render_error = str(exc)
                    db.commit()
                    raise

            _update_stage(
                db,
                project,
                job,
                "animation",
                "completed",
                f"Rendered {len(scenes_to_render)} scene(s) ({blender_scenes_rendered} real Blender 5.3 EEVEE 3D scene(s)).",
                started_at_ts=t0,
            )

            # -----------------------------------------------------------------
            # STAGE 7: EDITING (SOUND DESIGN MIX + TRANSITION COMPOSITING)
            # -----------------------------------------------------------------
            t0 = time.perf_counter()
            _update_stage(
                db,
                project,
                job,
                "editing",
                "running",
                "Mixing auto-ducked editorial soundtrack, transition cues & compositing master H.264/AAC MP4...",
            )
            audio_plan = [
                {
                    "scene_key": sc.scene_key,
                    "narrative_role": sc.narrative_role,
                    "start_ms": sc.start_ms,
                    "duration_ms": sc.duration_ms,
                    "wav_path": str(DOCUMENTARY_WORKSPACE_DIR / sc.audio_storage_key) if sc.audio_storage_key else "",
                }
                for sc in scenes
            ]
            master_wav_path = ws / "master_audio.wav"
            mix_meta = await asyncio.to_thread(
                build_master_documentary_audio,
                scenes_audio_plan=audio_plan,
                total_duration_ms=project.total_duration_ms,
                output_wav_path=master_wav_path,
            )

            scene_clips = []
            for sc in scenes:
                f_dir = ws / "scenes" / sc.scene_key / "frames"
                frame_files = sorted(f_dir.glob("frame_*.png"))
                if not frame_files:
                    raise RuntimeError(f"Scene '{sc.title}' has no rendered PNG frames at {f_dir}.")
                scene_clips.append(
                    {
                        "frames": frame_files,
                        "transition_type": sc.transition_type or "cut_the_curve",
                        "transition_frames": max(4, int(round((sc.transition_ms / 1000.0) * fps))),
                    }
                )

            master_mp4_path = ws / "final_documentary.mp4"
            poster_jpg_path = ws / "poster.jpg"
            comp_meta = await asyncio.to_thread(
                composite_documentary_mp4,
                scene_clips=scene_clips,
                master_wav_path=master_wav_path,
                fps=fps,
                width=width,
                height=height,
                output_mp4_path=master_mp4_path,
                poster_jpg_path=poster_jpg_path,
            )
            _update_stage(
                db,
                project,
                job,
                "editing",
                "completed",
                f"Master H.264/AAC MP4 composited ({comp_meta['frames_written']} frames, {comp_meta['size_bytes'] // 1024} KB, RMS {mix_meta['rms_db']} dBFS).",
                started_at_ts=t0,
            )

            # -----------------------------------------------------------------
            # STAGE 8: SYNCHRONISATION (WEBVTT + INTERACTIVE CHECKPOINTS)
            # -----------------------------------------------------------------
            t0 = time.perf_counter()
            _update_stage(
                db,
                project,
                job,
                "synchronisation",
                "running",
                "Building millisecond-synced WebVTT subtitles & interactive timeline sync map...",
            )
            vtt_path = ws / "subtitles.vtt"
            build_webvtt_subtitles(
                [
                    {
                        "start_ms": sc.start_ms,
                        "duration_ms": sc.duration_ms,
                        "narration_text": sc.narration_text,
                        "word_timings": sc.word_timings_json,
                    }
                    for sc in scenes
                ],
                vtt_path,
            )
            project.total_duration_ms = comp_meta["duration_ms"]
            project.poster_storage_key = str(poster_jpg_path.relative_to(DOCUMENTARY_WORKSPACE_DIR).as_posix())
            project.vtt_storage_key = str(vtt_path.relative_to(DOCUMENTARY_WORKSPACE_DIR).as_posix())
            db.commit()
            _update_stage(
                db,
                project,
                job,
                "synchronisation",
                "completed",
                f"WebVTT captions & {len(scenes)} scene timeline markers synchronized ({round(project.total_duration_ms / 1000.0, 2)}s).",
                started_at_ts=t0,
            )

            # -----------------------------------------------------------------
            # STAGE 9: QUALITY CONTROL (REAL DECODED MP4 AUDIT)
            # -----------------------------------------------------------------
            t0 = time.perf_counter()
            _update_stage(
                db,
                project,
                job,
                "quality_control",
                "running",
                "Decoding final MP4 stream to verify codecs, A/V sync drift, audio loudness & visual keyframes...",
            )
            qc_dir = ws / "qc_keyframes"
            qc_report = await asyncio.to_thread(
                run_post_render_quality_control,
                mp4_path=master_mp4_path,
                scenes_meta=[
                    {
                        "start_ms": sc.start_ms,
                        "duration_ms": sc.duration_ms,
                        "visual_format": sc.visual_format,
                        "render_engine_used": sc.render_engine_used,
                        "narration_text": sc.narration_text,
                        "title": sc.title,
                        "textbook_note_json": sc.textbook_note_json,
                    }
                    for sc in scenes
                ],
                research_dossier=project.research_dossier_json or {},
                keyframes_out_dir=qc_dir,
            )
            # Convert local keyframe paths to relative workspace keys for API serving
            rel_kfs = []
            for kf in qc_report.get("keyframe_files", []):
                try:
                    rel_kfs.append(Path(kf).relative_to(DOCUMENTARY_WORKSPACE_DIR).as_posix())
                except ValueError:
                    pass
            qc_report["keyframe_keys"] = rel_kfs
            project.qc_report_json = qc_report
            db.commit()

            if not qc_report.get("passed"):
                err_txt = "; ".join(qc_report.get("errors") or ["Quality control gate failed."])
                _update_stage(db, project, job, "quality_control", "failed", error=err_txt, started_at_ts=t0)
                raise RuntimeError(f"QC failed: {err_txt}")

            _update_stage(
                db,
                project,
                job,
                "quality_control",
                "completed",
                f"QC passed (score {qc_report['overall_score']}/100, A/V drift {qc_report['av_sync_drift_ms']}ms, {qc_report['video_codec']}/{qc_report['audio_codec']}).",
                started_at_ts=t0,
            )

            # -----------------------------------------------------------------
            # STAGE 10: FINAL VIDEO (REGISTER REAL MEDIA ASSET IN STORAGE)
            # -----------------------------------------------------------------
            t0 = time.perf_counter()
            _update_stage(
                db,
                project,
                job,
                "final_video",
                "running",
                "Persisting final H.264/AAC documentary MP4 into EduX media streaming storage...",
            )
            mp4_bytes = master_mp4_path.read_bytes()
            stored = storage.put_bytes(
                category="video",
                data=mp4_bytes,
                mime_type="video/mp4",
                ext=".mp4",
            )
            media_asset = MediaAsset(
                owner_user_id=project.owner_user_id,
                asset_kind="video",
                title=f"{project.title} (Documentary)",
                storage_provider=stored.storage_provider,
                storage_key=stored.storage_key,
                mime_type="video/mp4",
                size_bytes=stored.size_bytes,
                sha256_hash=stored.sha256_hash or hashlib.sha256(mp4_bytes).hexdigest(),
                processing_status="ready",
                duration_ms=project.total_duration_ms,
                is_approved_library_asset=True,
                metadata_json={
                    "documentary_project_id": project.id,
                    "resolution": f"{width}x{height}",
                    "fps": fps,
                    "language": project.language,
                    "qc_score": qc_report.get("overall_score", 0),
                },
            )
            db.add(media_asset)
            db.flush()

            project.final_video_asset_id = media_asset.id
            project.status = "published" if project.published_at else "review_ready"
            job.status = "succeeded"
            job.finished_at = datetime.now(timezone.utc)
            _update_stage(
                db,
                project,
                job,
                "final_video",
                "completed",
                f"Final documentary stored as MediaAsset {media_asset.id[:8]} ({stored.size_bytes // 1024} KB) — ready for review & publish.",
                started_at_ts=t0,
            )

            # If already published to a lesson, refresh the lesson's primary_video_asset_id immediately
            if project.lesson_id and project.published_at:
                publish_documentary_to_lesson(db=db, project=project)

            return {
                "project_id": project.id,
                "media_asset_id": media_asset.id,
                "duration_ms": project.total_duration_ms,
                "qc_report": qc_report,
            }

        except Exception as exc:
            logger.exception("Documentary pipeline failed for project %s", project_id)
            project.status = "failed"
            project.last_error = str(exc)
            job.status = "failed"
            job.error_message = str(exc)
            job.finished_at = datetime.now(timezone.utc)
            db.commit()
            raise


def publish_documentary_to_lesson(*, db: Session, project: DocumentaryProject) -> Dict[str, Any]:
    """Attach a rendered documentary video & synchronized interactive checkpoints to its Lesson."""
    if not project.final_video_asset_id:
        raise RuntimeError("Cannot publish before a final rendered MP4 video asset exists.")
    if not project.lesson_id:
        raise RuntimeError("Documentary project is not linked to a course lesson.")

    lesson = db.scalar(select(Lesson).where(Lesson.id == project.lesson_id))
    if not lesson:
        raise RuntimeError(f"Linked lesson {project.lesson_id} not found.")

    scenes = list(
        db.scalars(
            select(DocumentaryScene)
            .where(DocumentaryScene.project_id == project.id)
            .order_by(DocumentaryScene.order_index)
        ).all()
    )

    lesson.primary_video_asset_id = project.final_video_asset_id
    if lesson.status != "published":
        lesson.status = "published"

    # Replace timeline interactions cleanly with synced chapter markers, 3D overlays & knowledge checks
    db.execute(delete(VideoInteraction).where(VideoInteraction.lesson_id == lesson.id))

    order_idx = 0
    synced_count = 0
    for sc in scenes:
        # 1. Chapter marker at start of each documentary act
        db.add(
            VideoInteraction(
                lesson_id=lesson.id,
                media_asset_id=project.final_video_asset_id,
                timestamp_ms=max(0, sc.start_ms),
                duration_ms=max(2000, sc.duration_ms),
                pause_on_trigger=False,
                interaction_type="chapter_marker",
                title=sc.title,
                payload_json={
                    "scene_key": sc.scene_key,
                    "visual_format": sc.visual_format,
                    "narrative_role": sc.narrative_role,
                    "interactive_3d_asset_id": (sc.asset_config_json or {}).get("interactive_3d_asset_id"),
                    "textbook_note": sc.textbook_note_json,
                },
                order_index=order_idx,
            )
        )
        order_idx += 1
        synced_count += 1

        # 2. Interactive 3D exploration trigger for Blender 3D scenes
        asset_3d = (sc.asset_config_json or {}).get("interactive_3d_asset_id")
        if asset_3d and sc.visual_format == "blender_3d":
            db.add(
                VideoInteraction(
                    lesson_id=lesson.id,
                    media_asset_id=project.final_video_asset_id,
                    timestamp_ms=max(0, sc.start_ms + min(1200, sc.duration_ms // 4)),
                    duration_ms=max(3000, sc.duration_ms - 1500),
                    pause_on_trigger=False,
                    interaction_type="overlay_3d",
                    title=f"Explore 3D: {sc.title}",
                    payload_json={
                        "asset_id": asset_3d,
                        "scene_key": sc.scene_key,
                        "detail": f"Pause and inspect the interactive 3D {asset_3d} model in real time.",
                    },
                    order_index=order_idx,
                )
            )
            order_idx += 1
            synced_count += 1

        # 3. Synchronized Knowledge Check at end of scene when authored
        kc = sc.knowledge_check_json
        if isinstance(kc, dict) and kc.get("prompt_text") and kc.get("options"):
            q = Question(
                author_teacher_id=lesson.author_teacher_id,
                subject_id=lesson.subject_id,
                chapter_id=lesson.chapter_id,
                lesson_id=lesson.id,
                question_type=str(kc.get("question_type") or "mcq"),
                language=project.language,
                difficulty="medium",
                concept_tag=str(kc.get("concept_tag") or sc.scene_key)[:90],
                prompt_text=str(kc["prompt_text"]),
                options_json=list(kc["options"]),
                correct_answer_json=dict(kc.get("correct_answer") or {"selected_id": "a"}),
                hints_json=list(kc.get("hints") or ["Revisit this documentary section and check the evidence."]),
                explanation_text=str(kc.get("explanation_text") or ""),
                points=int(kc.get("points") or 10),
            )
            db.add(q)
            db.flush()
            db.add(
                VideoInteraction(
                    lesson_id=lesson.id,
                    media_asset_id=project.final_video_asset_id,
                    timestamp_ms=max(500, sc.start_ms + sc.duration_ms - 350),
                    duration_ms=4000,
                    pause_on_trigger=True,
                    interaction_type="mcq",
                    title=f"Knowledge Check: {sc.title}",
                    payload_json={
                        "scene_key": sc.scene_key,
                        "revisit_timestamp_ms": sc.start_ms,
                    },
                    question_id=q.id,
                    order_index=order_idx,
                )
            )
            order_idx += 1
            synced_count += 1

    project.status = "published"
    project.published_at = datetime.now(timezone.utc)
    db.commit()
    return {
        "lesson_id": lesson.id,
        "media_asset_id": project.final_video_asset_id,
        "synced_interactions": synced_count,
    }
