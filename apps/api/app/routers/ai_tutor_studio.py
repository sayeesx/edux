"""AI Lesson Generation Studio, Context-Aware AI Tutor, and Real-Time Streaming Voice WebSocket."""
import asyncio
import base64
import json
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, WebSocket, WebSocketDisconnect, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.deps import (
    get_client_ip_hash,
    get_current_student_profile,
    get_current_teacher_profile,
    get_current_user,
    get_current_user_released,
    record_audit,
)
from app.core.security import decode_session_token, rate_limiter
from app.db.session import SessionLocal, get_db
from app.models.entities import (
    AIUsage,
    Chapter,
    Curriculum,
    LearningState,
    Lesson,
    LessonVersion,
    Question,
    Scene,
    StudentAttempt,
    StudentProfile,
    Subject,
    TeacherProfile,
    TutorMessage,
    TutorSession,
    User,
    utcnow,
)
from app.schemas.api_schemas import (
    GenerateLessonRequest,
    StartTutorSessionRequest,
    SynthesizeSpeechRequest,
    TranslateNarrationRequest,
    TutorTurnRequest,
)
from services.ai_orchestrator.adaptive_engine import (
    AttemptObservation,
    ConceptObservation,
    compute_adaptive_teaching_plan,
)
from services.ai_orchestrator.providers import AIOrchestrator, TutorContext
from services.ai_orchestrator.safety import moderate_student_input
from services.speech.engine import SpeechService

router = APIRouter(prefix="/api/v1/ai", tags=["ai-tutor-and-studio"])


def _build_orchestrator() -> AIOrchestrator:
    s = get_settings()
    return AIOrchestrator(
        primary_provider=s.ai_primary_provider,
        gemini_api_key=s.gemini_api_key,
        gemini_tutor_model=s.gemini_tutor_model,
        gemini_generator_model=s.gemini_generator_model,
        ollama_base_url=s.ollama_base_url,
        ollama_tutor_model=s.ollama_tutor_model,
        ollama_generator_model=s.ollama_generator_model,
        openai_base_url=s.openai_compat_base_url,
        openai_api_key=s.openai_compat_api_key,
        openai_tutor_model=s.openai_compat_tutor_model,
        openai_generator_model=s.openai_compat_generator_model,
        timeout_seconds=s.ai_request_timeout_seconds,
        max_retries=s.ai_max_retries,
        enable_curriculum_fallback=s.ai_enable_curriculum_fallback,
    )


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


def _check_ai_budget(db: Session, user_id: str, student_id: Optional[str]) -> None:
    settings = get_settings()
    day_ago = datetime.now(timezone.utc) - timedelta(hours=24)

    if student_id:
        tokens_today = db.scalar(
            select(func.coalesce(func.sum(AIUsage.prompt_tokens + AIUsage.completion_tokens), 0)).where(
                AIUsage.student_id == student_id,
                AIUsage.created_at >= day_ago,
            )
        ) or 0
        if tokens_today >= settings.ai_daily_token_budget_per_student:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Daily AI tutor token budget reached for this student profile.",
            )

    cost_today = db.scalar(
        select(func.coalesce(func.sum(AIUsage.estimated_cost_usd), 0.0)).where(
            AIUsage.user_id == user_id,
            AIUsage.created_at >= day_ago,
        )
    ) or 0.0
    if cost_today >= settings.ai_daily_cost_cap_usd_per_user:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Daily AI usage cost cap reached.",
        )


def _assemble_tutor_context(
    db: Session,
    *,
    student: StudentProfile,
    student_user: User,
    tutor_session: TutorSession,
    override_scene_id: Optional[str] = None,
    intent_hint: Optional[str] = None,
) -> TutorContext:
    curr = db.scalar(select(Curriculum).where(Curriculum.id == student.curriculum_id)) if student.curriculum_id else None
    lesson = db.scalar(select(Lesson).where(Lesson.id == tutor_session.lesson_id)) if tutor_session.lesson_id else None
    subj = db.scalar(select(Subject).where(Subject.id == lesson.subject_id)) if lesson else None
    chap = db.scalar(select(Chapter).where(Chapter.id == lesson.chapter_id)) if (lesson and lesson.chapter_id) else None

    scene_id = override_scene_id or tutor_session.current_scene_id
    scene = db.scalar(select(Scene).where(Scene.id == scene_id)) if scene_id else None
    if not scene and lesson:
        scene = db.scalar(
            select(Scene)
            .where(Scene.lesson_id == lesson.id, Scene.version_number == lesson.current_version_number)
            .order_by(Scene.order_index)
        )

    facts: List[str] = []
    if chap and chap.approved_facts_json:
        facts = [str(item.get("fact", "")) for item in chap.approved_facts_json if item.get("fact")]
    elif lesson and lesson.learning_objectives_json:
        facts = list(lesson.learning_objectives_json)

    recent_attempts = db.scalars(
        select(StudentAttempt)
        .where(StudentAttempt.student_id == student.id)
        .order_by(StudentAttempt.created_at.desc())
        .limit(8)
    ).all()
    attempts_summary = "; ".join(
        f"{'Correct' if a.is_correct else f'Incorrect ({a.misconception_note})'}"
        for a in recent_attempts[:4]
    )

    ls_stmt = select(LearningState).where(LearningState.student_id == student.id)
    if subj:
        ls_stmt = ls_stmt.where(LearningState.subject_id == subj.id)
    ls_rows = db.scalars(ls_stmt).all()

    concept_obs = [
        ConceptObservation(
            concept_tag=ls.concept_tag,
            mastery_status=ls.mastery_status,
            correct_attempts=ls.correct_attempts,
            incorrect_attempts=ls.incorrect_attempts,
            consecutive_correct=ls.consecutive_correct,
            repeated_mistakes_count=ls.repeated_mistakes_count,
            hints_used_total=ls.hints_used_total,
            evidence_accuracy_pct=ls.evidence_accuracy_pct,
        )
        for ls in ls_rows
    ]
    attempt_obs = [
        AttemptObservation(
            concept_tag=str(a.question_id or "general"),
            is_correct=a.is_correct,
            misconception_note=a.misconception_note or "",
            hints_used=a.hints_used,
            response_time_ms=a.response_time_ms,
        )
        for a in recent_attempts
    ]
    adaptive = compute_adaptive_teaching_plan(
        concept_obs,
        attempt_obs,
        intent_hint=intent_hint,
    )
    tutor_session.difficulty_level = adaptive.recommended_difficulty

    prior_msgs = db.scalars(
        select(TutorMessage)
        .where(TutorMessage.session_id == tutor_session.id)
        .order_by(TutorMessage.created_at.desc())
        .limit(6)
    ).all()

    return TutorContext(
        student_name=student_user.display_name,
        grade=student.grade,
        language=tutor_session.language,
        curriculum_code=curr.code if curr else "CBSE",
        subject_name=subj.name_en if subj else "General Science",
        chapter_title=chap.title_en if chap else (lesson.title if lesson else "General Exploration"),
        lesson_title=lesson.title if lesson else "Interactive Study Session",
        current_scene_title=scene.title if scene else "Overview",
        current_scene_type=scene.scene_type if scene else "text_explanation",
        learning_objective=(scene.learning_objective if scene else "") or (
            lesson.learning_objectives_json[0] if (lesson and lesson.learning_objectives_json) else ""
        ),
        approved_facts=facts,
        recent_attempts_summary=attempts_summary,
        difficulty=adaptive.recommended_difficulty,
        intent_hint=intent_hint,
        prior_messages=[{"sender": m.sender, "text": m.content_text} for m in reversed(prior_msgs)],
        adaptive_plan=adaptive.to_dict(),
    )


@router.get("/capabilities")
async def get_ai_and_speech_capabilities() -> Dict[str, Any]:
    orchestrator = _build_orchestrator()
    speech = _build_speech_service()
    settings = get_settings()
    llm_status = await orchestrator.probe_providers()
    return {
        "llm": llm_status,
        "speech": speech.capabilities(),
        "budgets": {
            "daily_token_budget_per_student": settings.ai_daily_token_budget_per_student,
            "daily_cost_cap_usd_per_user": settings.ai_daily_cost_cap_usd_per_user,
            "request_timeout_seconds": settings.ai_request_timeout_seconds,
        },
    }


@router.get("/voices")
async def list_neural_voices() -> Dict[str, Any]:
    """Return available studio neural TTS voices (Kokoro-82M ONNX + Edge Neural + Offline Indic Tiny)."""
    speech = _build_speech_service()
    return {
        "voices": speech.list_voices(),
        "capabilities": speech.capabilities(),
    }


@router.post("/tts/preview")
async def preview_voice_sample(
    request: Request,
    payload: SynthesizeSpeechRequest,
) -> Dict[str, Any]:
    """Rate-limited studio voice audition endpoint for the Settings Voice & Style Studio."""
    ip_hash = get_client_ip_hash(request)
    rate_limiter.check(f"tts_preview:{ip_hash}", limit=25, window_seconds=60)
    speech = _build_speech_service()
    sample_text = " ".join(payload.text.strip().split())[:220]
    res = await speech.synthesize_rich(
        sample_text,
        language=payload.language,
        voice=payload.voice,
        speed=payload.speed,
    )
    if not res:
        return {
            "audio_base64": None,
            "mime_type": None,
            "provider": "browser_fallback",
            "voice_used": payload.voice or "af_heart",
            "duration_sec": 0.0,
            "word_timings": [],
        }
    return {
        "audio_base64": res.audio_base64,
        "mime_type": res.mime_type,
        "provider": res.provider,
        "voice_used": res.voice_used,
        "duration_sec": res.duration_sec,
        "word_timings": res.word_timings,
    }


@router.post("/tts")
async def synthesize_classroom_narration(
    payload: SynthesizeSpeechRequest,
    user: User = Depends(get_current_user_released),
) -> Dict[str, Any]:
    """Synthesize studio neural teacher speech with word-level karaoke timings."""
    rate_limiter.check(f"tts:{user.id}", limit=80, window_seconds=60)
    speech = _build_speech_service()
    res = await speech.synthesize_rich(
        payload.text,
        language=payload.language,
        voice=payload.voice,
        speed=payload.speed,
    )
    if not res:
        return {
            "audio_base64": None,
            "mime_type": None,
            "provider": "browser_fallback",
            "voice_used": None,
            "duration_sec": 0.0,
            "word_timings": [],
            "rate_limited": speech.is_gemini_tts_cooling_down(),
        }
    return {
        "audio_base64": res.audio_base64,
        "mime_type": res.mime_type,
        "provider": res.provider,
        "voice_used": res.voice_used,
        "duration_sec": res.duration_sec,
        "word_timings": res.word_timings,
        "rate_limited": False,
    }


@router.post("/tts/stream")
async def stream_classroom_narration(
    payload: SynthesizeSpeechRequest,
    user: User = Depends(get_current_user_released),
) -> StreamingResponse:
    """Stream neural teacher audio chunks directly over HTTP for minimal time-to-first-audio."""
    rate_limiter.check(f"tts_stream:{user.id}", limit=80, window_seconds=60)
    speech = _build_speech_service()
    media_type, byte_iter = await speech.stream_audio_bytes(
        payload.text,
        language=payload.language,
        voice=payload.voice,
        speed=payload.speed,
    )
    return StreamingResponse(
        byte_iter,
        media_type=media_type,
        headers={
            "Cache-Control": "private, max-age=3600",
            "X-EduX-TTS-Engine": speech.capabilities()["effective_tts"],
        },
    )


@router.post("/translate")
async def translate_lesson_narration(
    payload: TranslateNarrationRequest,
    user: User = Depends(get_current_user_released),
) -> Dict[str, Any]:
    """Translate lesson narration (English <-> Malayalam) so any lesson can be narrated in the learner's language."""
    rate_limiter.check(f"translate:{user.id}", limit=20, window_seconds=60)
    orchestrator = _build_orchestrator()
    translations, provider = await orchestrator.translate_texts(payload.texts, payload.target_language)
    return {"translations": translations, "provider": provider}


@router.post("/studio/generate-lesson", status_code=status.HTTP_201_CREATED)
async def generate_teacher_lesson_draft(
    payload: GenerateLessonRequest,
    request: Request,
    user: User = Depends(get_current_user),
    teacher: TeacherProfile = Depends(get_current_teacher_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Execute 14-step AI lesson generation and store strictly as an unapproved teacher DRAFT."""
    ip_hash = get_client_ip_hash(request)
    rate_limiter.check(f"ai_gen:{user.id}", limit=10, window_seconds=60)
    _check_ai_budget(db, user_id=user.id, student_id=None)

    curr = db.scalar(select(Curriculum).where(Curriculum.code == payload.curriculum_code))
    if not curr:
        raise HTTPException(status_code=404, detail="Curriculum not found.")
    subj = db.scalar(select(Subject).where(Subject.id == payload.subject_id))
    if not subj:
        raise HTTPException(status_code=404, detail="Subject not found.")
    chap = db.scalar(select(Chapter).where(Chapter.id == payload.chapter_id)) if payload.chapter_id else None

    facts: List[str] = []
    if chap and chap.approved_facts_json:
        facts = [str(f.get("fact", "")) for f in chap.approved_facts_json if f.get("fact")]

    db.commit()  # release the pooled DB connection while waiting on the AI provider
    orchestrator = _build_orchestrator()
    draft = await orchestrator.generate_structured_lesson(
        topic=payload.topic.strip(),
        grade=payload.grade,
        curriculum_code=curr.code,
        subject_name=subj.name_en,
        chapter_title=chap.title_en if chap else subj.name_en,
        approved_facts=facts,
        learning_objectives=payload.learning_objectives,
        language=payload.language,
        duration_minutes=payload.duration_minutes,
        difficulty=payload.difficulty,
    )

    slug = f"ai-draft-{uuid.uuid4().hex[:10]}"
    lesson = Lesson(
        subject_id=subj.id,
        chapter_id=chap.id if chap else None,
        curriculum_id=curr.id,
        author_teacher_id=teacher.id,
        slug=slug,
        title=draft.title,
        title_ml=draft.title_ml,
        summary=draft.summary,
        language=payload.language,
        grade=payload.grade,
        difficulty=payload.difficulty,
        estimated_minutes=payload.duration_minutes,
        status="draft",  # NEVER published automatically without explicit teacher review!
        is_sample_content=False,
        current_version_number=1,
        learning_objectives_json=draft.learning_objectives,
    )
    db.add(lesson)
    db.flush()

    scene_key_map: Dict[str, str] = {}
    for idx, sc_data in enumerate(draft.scenes):
        sc = Scene(
            lesson_id=lesson.id,
            version_number=1,
            order_index=idx,
            scene_key=sc_data["scene_key"],
            scene_type=sc_data["scene_type"],
            title=sc_data["title"],
            learning_objective=sc_data["learning_objective"],
            narration_text=sc_data["narration_text"],
            content_json=sc_data["content_json"],
            teacher_instructions_json=sc_data["teacher_instructions_json"],
            interactions_json=sc_data["interactions_json"],
            visual_actions_json=sc_data["visual_actions_json"],
        )
        db.add(sc)
        db.flush()
        scene_key_map[sc.scene_key] = sc.id

    for q_data in draft.questions:
        q = Question(
            author_teacher_id=teacher.id,
            subject_id=subj.id,
            chapter_id=chap.id if chap else None,
            lesson_id=lesson.id,
            scene_id=scene_key_map.get(q_data.get("scene_key", "")),
            question_type=q_data["question_type"],
            language=q_data["language"],
            difficulty=q_data["difficulty"],
            concept_tag=q_data["concept_tag"],
            prompt_text=q_data["prompt_text"],
            options_json=q_data["options_json"],
            correct_answer_json=q_data["correct_answer_json"],
            hints_json=q_data["hints_json"],
            explanation_text=q_data["explanation_text"],
            points=q_data["points"],
        )
        db.add(q)

    db.add(
        LessonVersion(
            lesson_id=lesson.id,
            version_number=1,
            title=lesson.title,
            language=lesson.language,
            scenes_snapshot_json=draft.scenes,
            generated_by_ai=True,
            reviewed_by_teacher_id=None,  # Must be reviewed by teacher prior to publish
            change_notes="AI Lesson Studio 14-step generated draft (pending teacher review)",
        )
    )
    db.add(
        AIUsage(
            user_id=user.id,
            feature="lesson_generation",
            provider=draft.provider_used,
            model_name=draft.model_name,
            prompt_tokens=draft.prompt_tokens,
            completion_tokens=draft.completion_tokens,
            estimated_cost_usd=draft.estimated_cost_usd,
            duration_ms=draft.latency_ms,
        )
    )
    record_audit(
        db,
        actor=user,
        action="ai_generated_lesson_draft",
        target_type="lesson",
        target_id=lesson.id,
        metadata={"provider": draft.provider_used, "topic": payload.topic},
        ip_hash=ip_hash,
    )
    db.commit()
    return {
        "lesson_id": lesson.id,
        "status": lesson.status,
        "requires_teacher_approval": True,
        "pipeline_report": draft.pipeline_report,
        "provider_used": draft.provider_used,
    }


@router.post("/tutor/sessions", status_code=status.HTTP_201_CREATED)
def start_tutor_session(
    payload: StartTutorSessionRequest,
    user: User = Depends(get_current_user),
    student: StudentProfile = Depends(get_current_student_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    if not student.ai_tutor_allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="AI Tutor access has been disabled by your parent or guardian.",
        )
    if payload.mode == "voice_stream" and not student.microphone_allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Voice microphone access is disabled in parent privacy controls. You can still use text mode.",
        )
    _check_ai_budget(db, user_id=user.id, student_id=student.id)

    ts = TutorSession(
        student_id=student.id,
        lesson_id=payload.lesson_id,
        current_scene_id=payload.current_scene_id,
        language=payload.language,
        mode=payload.mode,
        status="active",
    )
    db.add(ts)
    db.flush()

    greeting = (
        f"നമസ്കാരം {user.display_name}! ഞാൻ നിങ്ങളുടെ AI പഠന സഹായിയാണ്. ഈ പാഠഭാഗത്തിലെ ഏത് സംശയവും എന്നോട് ചോദിക്കാം!"
        if payload.language == "ml"
        else f"Hello {user.display_name}! I am your EduX AI Tutor. Ask me anything about this scene, request a visual diagram or 3D view, or ask me to simplify!"
    )
    db.add(
        TutorMessage(
            session_id=ts.id,
            sender="tutor",
            modality="text",
            content_text=greeting,
            visual_actions_json=[],
            provider_used="system",
        )
    )
    db.commit()
    return {
        "session_id": ts.id,
        "status": ts.status,
        "language": ts.language,
        "mode": ts.mode,
        "microphone_allowed": student.microphone_allowed,
        "greeting": greeting,
    }


@router.get("/tutor/sessions/{session_id}")
def get_tutor_session_history(
    session_id: str,
    student: StudentProfile = Depends(get_current_student_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    ts = db.scalar(
        select(TutorSession).where(TutorSession.id == session_id, TutorSession.student_id == student.id)
    )
    if not ts:
        raise HTTPException(status_code=404, detail="Tutor session not found.")
    msgs = db.scalars(
        select(TutorMessage).where(TutorMessage.session_id == ts.id).order_by(TutorMessage.created_at)
    ).all()
    return {
        "session_id": ts.id,
        "status": ts.status,
        "language": ts.language,
        "turn_count": ts.turn_count,
        "messages": [
            {
                "id": m.id,
                "sender": m.sender,
                "modality": m.modality,
                "content_text": m.content_text,
                "visual_actions": m.visual_actions_json,
                "safety_flagged": m.safety_flagged,
                "created_at": m.created_at.isoformat(),
            }
            for m in msgs
        ],
    }


@router.post("/tutor/sessions/{session_id}/turn")
async def post_tutor_turn(
    session_id: str,
    payload: TutorTurnRequest,
    user: User = Depends(get_current_user),
    student: StudentProfile = Depends(get_current_student_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    rate_limiter.check(f"tutor_turn:{student.id}", limit=25, window_seconds=60)
    if not student.ai_tutor_allowed:
        raise HTTPException(status_code=403, detail="AI Tutor access is disabled by parent settings.")
    if payload.modality == "voice" and not student.microphone_allowed:
        raise HTTPException(status_code=403, detail="Microphone input is disabled by parent settings.")

    ts = db.scalar(
        select(TutorSession).where(TutorSession.id == session_id, TutorSession.student_id == student.id)
    )
    if not ts or ts.status != "active":
        raise HTTPException(status_code=400, detail="Tutor session is not active.")

    _check_ai_budget(db, user_id=user.id, student_id=student.id)

    if payload.current_scene_id:
        ts.current_scene_id = payload.current_scene_id

    moderation = moderate_student_input(payload.message, language=ts.language)
    db.add(
        TutorMessage(
            session_id=ts.id,
            sender="student",
            modality=payload.modality,
            content_text=moderation.redacted_text,
            safety_flagged=not moderation.allowed,
            refusal_reason=moderation.reason,
        )
    )

    if not moderation.allowed:
        tutor_msg = TutorMessage(
            session_id=ts.id,
            sender="tutor",
            modality="text",
            content_text=moderation.safe_response,
            safety_flagged=True,
            refusal_reason=moderation.reason,
            provider_used="safety_guardrail",
        )
        db.add(tutor_msg)
        ts.turn_count += 1
        db.commit()
        return {
            "reply_text": moderation.safe_response,
            "visual_actions": [],
            "safety_flagged": True,
            "provider_used": "safety_guardrail",
        }

    ctx = _assemble_tutor_context(
        db,
        student=student,
        student_user=user,
        tutor_session=ts,
        override_scene_id=payload.current_scene_id,
        intent_hint=payload.intent_hint,
    )
    db.commit()  # persist the student turn and release the DB connection during the AI call
    orchestrator = _build_orchestrator()
    ai_resp = await orchestrator.generate_tutor_turn(moderation.redacted_text, ctx)

    db.add(
        TutorMessage(
            session_id=ts.id,
            sender="tutor",
            modality=payload.modality,
            content_text=ai_resp.reply_text,
            visual_actions_json=ai_resp.visual_actions,
            provider_used=ai_resp.provider_used,
            latency_ms=ai_resp.latency_ms,
        )
    )
    ts.turn_count += 1
    ts.total_tokens_used += ai_resp.prompt_tokens + ai_resp.completion_tokens

    db.add(
        AIUsage(
            user_id=user.id,
            student_id=student.id,
            feature="tutor_turn",
            provider=ai_resp.provider_used,
            model_name=ai_resp.model_name,
            prompt_tokens=ai_resp.prompt_tokens,
            completion_tokens=ai_resp.completion_tokens,
            estimated_cost_usd=ai_resp.estimated_cost_usd,
            duration_ms=ai_resp.latency_ms,
        )
    )
    db.commit()
    return {
        "reply_text": ai_resp.reply_text,
        "visual_actions": ai_resp.visual_actions,
        "safety_flagged": False,
        "provider_used": ai_resp.provider_used,
        "latency_ms": ai_resp.latency_ms,
        "adaptive_state": ctx.adaptive_plan,
    }


@router.get("/tutor/sessions/{session_id}/learner-state")
def get_tutor_learner_state(
    session_id: str,
    user: User = Depends(get_current_user),
    student: StudentProfile = Depends(get_current_student_profile),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Return the live Bayesian Knowledge Tracing (BKT) adaptive learner state for a tutor session."""
    ts = db.scalar(
        select(TutorSession).where(TutorSession.id == session_id, TutorSession.student_id == student.id)
    )
    if not ts:
        raise HTTPException(status_code=404, detail="Tutor session not found.")
    ctx = _assemble_tutor_context(db, student=student, student_user=user, tutor_session=ts)
    db.commit()
    return {"session_id": ts.id, "adaptive_state": ctx.adaptive_plan}


@router.post("/tutor/sessions/{session_id}/end")
def end_tutor_session(
    session_id: str,
    student: StudentProfile = Depends(get_current_student_profile),
    db: Session = Depends(get_db),
) -> Dict[str, str]:
    ts = db.scalar(
        select(TutorSession).where(TutorSession.id == session_id, TutorSession.student_id == student.id)
    )
    if not ts:
        raise HTTPException(status_code=404, detail="Tutor session not found.")
    ts.status = "ended"
    ts.ended_at = utcnow()
    db.commit()
    return {"status": "ended", "session_id": ts.id}


@router.websocket("/tutor/sessions/{session_id}/live")
async def tutor_live_streaming_websocket(websocket: WebSocket, session_id: str) -> None:
    """Real-time full-duplex streaming voice & visual AI tutor WebSocket with instant barge-in cancellation."""
    settings = get_settings()
    token = websocket.query_params.get("token") or websocket.cookies.get(settings.session_cookie_name, "")
    payload = decode_session_token(token)
    if not payload:
        await websocket.close(code=4401)
        return

    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.id == str(payload.get("sub", ""))))
        if not user or user.role != "student" or not user.is_active:
            await websocket.close(code=4403)
            return
        student = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
        ts = db.scalar(
            select(TutorSession).where(
                TutorSession.id == session_id,
                TutorSession.student_id == (student.id if student else ""),
            )
        )
        if not student or not ts or ts.status != "active" or not student.ai_tutor_allowed:
            await websocket.close(code=4403)
            return
        mic_allowed = student.microphone_allowed
        session_lang = ts.language
        session_voice: Optional[str] = settings.indic_tiny_tts_voice or "af_heart"

    await websocket.accept()
    orchestrator = _build_orchestrator()
    speech = _build_speech_service()
    active_generation_task: Optional[asyncio.Task[None]] = None
    audio_buffer = bytearray()

    await websocket.send_json(
        {
            "type": "session_ready",
            "session_id": session_id,
            "language": session_lang,
            "microphone_allowed": mic_allowed,
            "speech_capabilities": speech.capabilities(),
        }
    )

    async def _cancel_active_stream() -> None:
        nonlocal active_generation_task
        if active_generation_task and not active_generation_task.done():
            active_generation_task.cancel()
            try:
                await active_generation_task
            except asyncio.CancelledError:
                pass
            await websocket.send_json({"type": "interrupted"})
        active_generation_task = None

    async def _run_streaming_turn(
        text_input: str,
        modality: str,
        scene_id: Optional[str],
        intent_hint: Optional[str],
    ) -> None:
        try:
            with SessionLocal() as turn_db:
                stu_user = turn_db.scalar(select(User).where(User.id == user.id))
                stu_prof = turn_db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
                sess = turn_db.scalar(select(TutorSession).where(TutorSession.id == session_id))
                if not stu_user or not stu_prof or not sess or sess.status != "active":
                    return

                mod = moderate_student_input(text_input, language=sess.language)
                turn_db.add(
                    TutorMessage(
                        session_id=sess.id,
                        sender="student",
                        modality=modality,
                        content_text=mod.redacted_text,
                        safety_flagged=not mod.allowed,
                        refusal_reason=mod.reason,
                    )
                )
                turn_db.commit()

                if not mod.allowed:
                    turn_db.add(
                        TutorMessage(
                            session_id=sess.id,
                            sender="tutor",
                            modality="text",
                            content_text=mod.safe_response,
                            safety_flagged=True,
                            refusal_reason=mod.reason,
                            provider_used="safety_guardrail",
                        )
                    )
                    turn_db.commit()
                    await websocket.send_json({"type": "tutor_chunk", "text": mod.safe_response})
                    await websocket.send_json(
                        {
                            "type": "turn_complete",
                            "full_text": mod.safe_response,
                            "visual_actions": [],
                            "safety_flagged": True,
                        }
                    )
                    return

                if scene_id:
                    sess.current_scene_id = scene_id
                    turn_db.commit()

                ctx = _assemble_tutor_context(
                    turn_db,
                    student=stu_prof,
                    student_user=stu_user,
                    tutor_session=sess,
                    override_scene_id=scene_id,
                    intent_hint=intent_hint,
                )
                turn_db.commit()

            if ctx.adaptive_plan:
                await websocket.send_json({"type": "adaptive_state", "plan": ctx.adaptive_plan})

            async for event in orchestrator.stream_tutor_turn(mod.redacted_text, ctx):
                if event["type"] == "tts_segment":
                    res = await speech.synthesize_rich(
                        event["text"],
                        language=event["language"],
                        voice=session_voice,
                    )
                    await websocket.send_json(
                        {
                            "type": "tts_segment",
                            "text": event["text"],
                            "language": event["language"],
                            "audio_base64": res.audio_base64 if res else None,
                            "mime_type": res.mime_type if res else None,
                            "provider": res.provider if res else "browser_fallback",
                            "word_timings": res.word_timings if res else [],
                        }
                    )
                elif event["type"] == "turn_complete":
                    with SessionLocal() as fin_db:
                        sess_fin = fin_db.scalar(select(TutorSession).where(TutorSession.id == session_id))
                        if sess_fin:
                            fin_db.add(
                                TutorMessage(
                                    session_id=sess_fin.id,
                                    sender="tutor",
                                    modality=modality,
                                    content_text=event["full_text"],
                                    visual_actions_json=event["visual_actions"],
                                    provider_used=event["provider_used"],
                                    latency_ms=event["latency_ms"],
                                )
                            )
                            sess_fin.turn_count += 1
                            sess_fin.total_tokens_used += event["prompt_tokens"] + event["completion_tokens"]
                            fin_db.add(
                                AIUsage(
                                    user_id=user.id,
                                    student_id=student.id,
                                    feature="tutor_live_stream",
                                    provider=event["provider_used"],
                                    model_name=event["model_name"],
                                    prompt_tokens=event["prompt_tokens"],
                                    completion_tokens=event["completion_tokens"],
                                    estimated_cost_usd=event["estimated_cost_usd"],
                                    duration_ms=event["latency_ms"],
                                )
                            )
                            fin_db.commit()
                    await websocket.send_json(event)
                else:
                    await websocket.send_json(event)
        except asyncio.CancelledError:
            raise

    try:
        while True:
            raw_msg = await websocket.receive_text()
            try:
                frame = json.loads(raw_msg)
            except json.JSONDecodeError:
                await websocket.send_json({"type": "error", "detail": "Invalid JSON frame."})
                continue

            ftype = frame.get("type")
            if ftype == "ping":
                await websocket.send_json({"type": "pong"})

            elif ftype in ("interrupt", "speech_start"):
                # Instant barge-in cancellation when the child begins speaking or taps interrupt
                audio_buffer.clear()
                await _cancel_active_stream()

            elif ftype == "audio_chunk":
                if not mic_allowed:
                    await websocket.send_json({"type": "error", "detail": "Microphone disabled by parent."})
                    continue
                b64 = frame.get("data", "")
                if b64 and len(audio_buffer) < 2 * 1024 * 1024:
                    audio_buffer.extend(base64.b64decode(b64))

            elif ftype == "audio_end":
                if not mic_allowed:
                    audio_buffer.clear()
                    continue
                ephemeral_bytes = bytes(audio_buffer)
                audio_buffer.clear()  # Immediate ephemeral memory wipe!
                transcript = frame.get("client_transcript", "").strip()
                if not transcript and ephemeral_bytes:
                    transcript = await speech.transcribe_ephemeral_audio(ephemeral_bytes, language=session_lang) or ""
                if transcript:
                    await websocket.send_json({"type": "transcript_confirmed", "text": transcript})
                    await _cancel_active_stream()
                    active_generation_task = asyncio.create_task(
                        _run_streaming_turn(
                            transcript,
                            modality="voice",
                            scene_id=frame.get("current_scene_id"),
                            intent_hint=frame.get("intent_hint"),
                        )
                    )

            elif ftype == "user_turn":
                text_val = str(frame.get("text", "")).strip()
                if not text_val:
                    continue
                await _cancel_active_stream()
                active_generation_task = asyncio.create_task(
                    _run_streaming_turn(
                        text_val,
                        modality=str(frame.get("modality", "text")),
                        scene_id=frame.get("current_scene_id"),
                        intent_hint=frame.get("intent_hint"),
                    )
                )

            elif ftype == "set_voice":
                new_voice = str(frame.get("voice") or "").strip()[:64]
                if new_voice:
                    session_voice = new_voice
                    await websocket.send_json({"type": "voice_updated", "voice": session_voice})

            elif ftype == "set_language":
                new_lang = frame.get("language")
                if new_lang in ("en", "ml"):
                    session_lang = new_lang
                    with SessionLocal() as ldb:
                        sess_l = ldb.scalar(select(TutorSession).where(TutorSession.id == session_id))
                        if sess_l:
                            sess_l.language = new_lang
                            ldb.commit()
                    await websocket.send_json({"type": "language_updated", "language": session_lang})

            elif ftype == "end_session":
                await _cancel_active_stream()
                with SessionLocal() as edb:
                    sess_e = edb.scalar(select(TutorSession).where(TutorSession.id == session_id))
                    if sess_e:
                        sess_e.status = "ended"
                        sess_e.ended_at = utcnow()
                        edb.commit()
                await websocket.send_json({"type": "session_ended"})
                await websocket.close(code=1000)
                return

    except WebSocketDisconnect:
        if active_generation_task and not active_generation_task.done():
            active_generation_task.cancel()
        audio_buffer.clear()
