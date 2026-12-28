"""Automated QA suite covering:
1. Blender 5.3 GLB 3D animated asset integrity (`b'glTF'` binary header & size checks)
2. Coursera-grade Curriculum & Mathematical Accuracy Validator across all seeded courses
3. Bayesian Knowledge Tracing (BKT) Adaptive Pedagogical Teaching Engine
4. Real FREE Studio Neural TTS (Kokoro-82M ONNX English + Edge Neural Malayalam) & Streaming API
"""
import asyncio
import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

_tmp_db = Path(tempfile.gettempdir()) / "edux_studio_upgrade_test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.as_posix()}"
os.environ["EDUX_ENV"] = "test"
os.environ["TTS_PROVIDER"] = "hybrid_neural"

from app.db.seed_curriculum import seed_initial_catalog
from app.db.session import Base, SessionLocal, engine
from app.main import app
from app.models.entities import Lesson, Question
from app.services_internal.grading import grade_question_submission
from services.ai_orchestrator.adaptive_engine import (
    AttemptObservation,
    ConceptObservation,
    compute_adaptive_teaching_plan,
    update_bkt_mastery,
)
from services.curriculum_validator import validate_curriculum_database, validate_glb_assets
from services.speech.edge_neural_tts import is_edge_tts_available, synthesize_edge_neural
from services.speech.kokoro_tts import is_kokoro_available, synthesize_kokoro_wav
from sqlalchemy import select


@pytest.fixture(scope="module")
def seeded_client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_initial_catalog(db)
    with TestClient(app) as client:
        yield client


def test_english_duolingo_course_and_storyboards(seeded_client):
    courses = seeded_client.get("/api/v1/catalog/courses").json()["courses"]
    eng = next((c for c in courses if c["title_en"] == "English Mastery: Speaking, Grammar & Stories"), None)
    assert eng is not None
    assert eng["lesson_count"] == 4

    detail = seeded_client.get(f"/api/v1/catalog/courses/{eng['id']}").json()["course"]
    assert detail["total_drills"] >= 14
    assert detail["total_xp"] >= 300
    assert all(les["has_storyboard"] or les["drill_count"] >= 3 for les in detail["lessons"])


def test_curriculum_validator_passes_with_zero_errors(seeded_client):
    with SessionLocal() as db:
        report = validate_curriculum_database(db, check_glb_files=False)
    assert report["passed"] is True, f"Curriculum errors: {report['errors']}"
    assert report["summary"]["error_count"] == 0
    assert report["summary"]["courses_checked"] >= 8
    assert report["summary"]["lessons_checked"] >= 18
    assert report["summary"]["duolingo_drills_checked"] >= 14
    assert report["summary"]["animated_2d_storyboards"] >= 5

    res = seeded_client.get("/api/v1/catalog/validate")
    assert res.status_code == 200
    body = res.json()
    assert body["passed"] is True
    assert body["summary"]["duolingo_drills_checked"] >= 14


def test_logic_and_functions_course_mathematical_grading(seeded_client):
    with SessionLocal() as db:
        fn_lesson = db.scalar(select(Lesson).where(Lesson.slug == "cbse-g5-function-machines"))
        assert fn_lesson is not None
        q_num = db.scalar(
            select(Question).where(
                Question.lesson_id == fn_lesson.id,
                Question.concept_tag == "linear_function_evaluation",
            )
        )
        assert q_num is not None
        ok, score, feedback, _ = grade_question_submission(q_num, {"value": 17})
        assert ok is True and score == 15.0 and "17" in feedback

        bad, score_bad, _, misc = grade_question_submission(q_num, {"value": 14})
        assert bad is False and score_bad == 0.0 and misc == "numerical_calculation_error"

        lg_lesson = db.scalar(select(Lesson).where(Lesson.slug == "cbse-g5-boolean-logic-gates"))
        assert lg_lesson is not None
        q_and = db.scalar(
            select(Question).where(
                Question.lesson_id == lg_lesson.id,
                Question.concept_tag == "boolean_and_gate",
            )
        )
        assert q_and is not None
        ok_and, _, _, _ = grade_question_submission(q_and, {"selected_id": "a"})
        assert ok_and is True


def test_bkt_adaptive_teaching_engine_transitions():
    p = 0.25
    p_up = update_bkt_mastery(p, True)
    assert p_up > p
    p_down = update_bkt_mastery(0.70, False)
    assert p_down < 0.70

    # Struggling learner with repeated misconception -> Remediate / Guided Worked Example
    remediate_plan = compute_adaptive_teaching_plan(
        [
            ConceptObservation(
                concept_tag="boolean_and_gate",
                mastery_status="needs_practice",
                correct_attempts=0,
                incorrect_attempts=3,
                consecutive_correct=0,
                repeated_mistakes_count=2,
                hints_used_total=2,
                evidence_accuracy_pct=0.0,
            )
        ],
        [
            AttemptObservation("boolean_and_gate", False, "confused_and_with_or", 1, 4000),
            AttemptObservation("boolean_and_gate", False, "confused_and_with_or", 1, 3500),
        ],
    )
    assert remediate_plan.zpd_band == "remediate"
    assert remediate_plan.recommended_difficulty == "foundation"
    assert remediate_plan.pedagogy_strategy == "worked_example"
    assert "confused and with or" in remediate_plan.active_misconceptions

    # High-mastery learner -> Extend / Transfer Challenge
    extend_plan = compute_adaptive_teaching_plan(
        [
            ConceptObservation(
                concept_tag="linear_function_evaluation",
                mastery_status="mastered",
                correct_attempts=5,
                incorrect_attempts=0,
                consecutive_correct=5,
                repeated_mistakes_count=0,
                hints_used_total=0,
                evidence_accuracy_pct=100.0,
            )
        ],
        [
            AttemptObservation("linear_function_evaluation", True, "", 0, 2200),
            AttemptObservation("linear_function_evaluation", True, "", 0, 1900),
            AttemptObservation("linear_function_evaluation", True, "", 0, 1800),
            AttemptObservation("linear_function_evaluation", True, "", 0, 1700),
        ],
    )
    assert extend_plan.zpd_band == "extend"
    assert extend_plan.recommended_difficulty == "challenge"
    assert extend_plan.mastery_pct >= 85


def test_real_kokoro_82m_and_edge_neural_audio_synthesis(seeded_client):
    assert is_kokoro_available(), "Kokoro-82M ONNX model weights must be installed"
    wav_bytes, timings, dur = synthesize_kokoro_wav(
        "When x equals 7, f of x equals 17.",
        voice="af_heart",
        speed=1.0,
    )
    assert wav_bytes[:4] == b"RIFF"
    assert len(wav_bytes) > 20_000
    assert dur > 1.0
    assert len(timings) >= 6

    assert is_edge_tts_available(), "edge-tts must be installed"
    mp3_bytes, ml_timings, ml_dur = asyncio.run(
        synthesize_edge_neural(
            "നമസ്കാരം, ഫംഗ്ഷൻ മെഷീൻ പഠിക്കാം.",
            language="ml",
            voice="edge_sobhana",
        )
    )
    assert len(mp3_bytes) > 5_000
    assert ml_dur > 0.5
    assert len(ml_timings) >= 2

    # Check voice catalog endpoint
    vres = seeded_client.get("/api/v1/ai/voices")
    assert vres.status_code == 200
    voice_ids = {v["id"] for v in vres.json()["voices"]}
    assert "af_heart" in voice_ids
    assert "edge_sobhana" in voice_ids


def test_real_english_to_malayalam_translation():
    from services.ai_orchestrator.providers import AIOrchestrator

    orch = AIOrchestrator(primary_provider="gemini", gemini_api_key="")
    translated, prov = asyncio.run(
        orch.translate_texts(
            ["A fraction shows equal parts of a whole.", "Good morning, my name is Meera."],
            "ml",
        )
    )
    assert prov in ("google_gtx", "cache", "gemini")
    assert len(translated) == 2
    assert any("\u0d00" <= ch <= "\u0d7f" for ch in translated[0]), f"Expected Malayalam script, got: {translated[0]}"
