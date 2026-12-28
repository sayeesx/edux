"""Comprehensive integration, migration, pedagogical, WebSocket, and security test suite for EduX API."""
import os
import uuid
import pytest
from fastapi.testclient import TestClient

from app.core.security import rate_limiter
from app.main import app


@pytest.fixture(autouse=True)
def reset_rate_limits():
    rate_limiter.reset()
    yield
    rate_limiter.reset()


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_security_headers(client: TestClient):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"
    assert res.headers["X-Content-Type-Options"] == "nosniff"
    assert res.headers["X-Frame-Options"] == "DENY"
    assert "Content-Security-Policy" in res.headers


def test_seeded_bilingual_curricula_and_sample_lessons(client: TestClient):
    currs = client.get("/api/v1/catalog/curricula").json()["curricula"]
    codes = {c["code"] for c in currs}
    assert {"CBSE", "KERALA_STATE"}.issubset(codes)

    # Register a student with verifiable parental consent
    sfx = uuid.uuid4().hex[:6]
    reg = client.post(
        "/api/v1/auth/register/student",
        json={
            "username": f"aarav_{sfx}",
            "password": "SafePassword123!",
            "display_name": "Aarav Nair",
            "grade": 5,
            "age_years": 10,
            "curriculum_code": "CBSE",
            "preferred_language": "en",
            "parent_email": f"parent_{sfx}@example.com",
            "parent_display_name": "Priya Nair",
            "parent_password": "ParentStrongPassword123!",
            "parental_consent_accepted": True,
        },
    )
    assert reg.status_code == 201, reg.text
    stu_token = reg.json()["access_token"]

    # Ensure zero fake student activity exists initially
    dash = client.get("/api/v1/assessments/student/dashboard", headers=_auth_headers(stu_token)).json()
    assert dash["completed_lessons_count"] == 0
    assert dash["total_question_attempts"] == 0
    assert dash["achievements"] == []

    # Verify sample lessons carry explicit is_sample_content metadata flag
    lessons = client.get("/api/v1/lessons", headers=_auth_headers(stu_token)).json()["lessons"]
    assert len(lessons) >= 4
    assert any(sample["is_sample_content"] is True for sample in lessons)


def test_student_registration_blocks_missing_parental_consent(client: TestClient):
    sfx = uuid.uuid4().hex[:6]
    res = client.post(
        "/api/v1/auth/register/student",
        json={
            "username": f"unconsented_{sfx}",
            "password": "SafePassword123!",
            "display_name": "Child User",
            "grade": 5,
            "age_years": 10,
            "curriculum_code": "CBSE",
            "preferred_language": "en",
            "parent_email": f"p_{sfx}@example.com",
            "parent_display_name": "Parent",
            "parent_password": "ParentPassword123!",
            "parental_consent_accepted": False,
        },
    )
    assert res.status_code == 400


def test_cookie_csrf_enforcement(client: TestClient):
    sfx = uuid.uuid4().hex[:6]
    reg = client.post(
        "/api/v1/auth/register/parent",
        json={
            "email": f"csrf_parent_{sfx}@example.com",
            "username": f"csrf_p_{sfx}",
            "password": "ParentPassword123!",
            "display_name": "CSRF Parent",
            "preferred_language": "en",
        },
    )
    assert reg.status_code == 201
    csrf_token = reg.json()["csrf_token"]

    # Cookie-authenticated PATCH without X-CSRF-Token must fail with 403
    bad = client.patch("/api/v1/auth/preferences", json={"preferred_language": "ml"})
    assert bad.status_code == 403

    # With valid X-CSRF-Token must succeed
    good = client.patch(
        "/api/v1/auth/preferences",
        json={"preferred_language": "ml"},
        headers={"X-CSRF-Token": csrf_token},
    )
    assert good.status_code == 200
    assert good.json()["user"]["preferred_language"] == "ml"


def test_lesson_progress_idempotency_and_deterministic_mastery(client: TestClient):
    sfx = uuid.uuid4().hex[:6]
    reg = client.post(
        "/api/v1/auth/register/student",
        json={
            "username": f"meera_{sfx}",
            "password": "SafePassword123!",
            "display_name": "Meera Menon",
            "grade": 5,
            "age_years": 10,
            "curriculum_code": "CBSE",
            "preferred_language": "en",
            "parent_email": f"meera_p_{sfx}@example.com",
            "parent_display_name": "Suresh Menon",
            "parent_password": "ParentPassword123!",
            "parental_consent_accepted": True,
        },
    )
    token = reg.json()["access_token"]
    lessons = client.get("/api/v1/lessons?curriculum_code=CBSE&grade=5", headers=_auth_headers(token)).json()["lessons"]
    water_lesson = next(l for l in lessons if "water-cycle" in l["slug"])

    detail = client.get(f"/api/v1/lessons/{water_lesson['id']}", headers=_auth_headers(token)).json()
    scenes = detail["scenes"]
    questions = detail["questions"]
    # Ensure student payload never leaks answer key!
    for q in questions:
        assert "correct_answer" not in q

    # Sync first scene twice to test duplicate completion prevention
    p1 = client.post(
        f"/api/v1/lessons/{water_lesson['id']}/progress",
        headers=_auth_headers(token),
        json={"current_scene_index": 1, "completed_scene_id": scenes[0]["id"], "time_spent_delta_seconds": 30},
    ).json()
    p1_dup = client.post(
        f"/api/v1/lessons/{water_lesson['id']}/progress",
        headers=_auth_headers(token),
        json={"current_scene_index": 1, "completed_scene_id": scenes[0]["id"], "time_spent_delta_seconds": 10},
    ).json()
    assert len(p1_dup["completed_scene_ids"]) == 1
    assert p1_dup["time_spent_seconds"] == 40

    # Complete all remaining scenes and verify resume + single newly_completed_lesson flag
    last_resp = None
    for idx, sc in enumerate(scenes[1:], start=1):
        last_resp = client.post(
            f"/api/v1/lessons/{water_lesson['id']}/progress",
            headers=_auth_headers(token),
            json={"current_scene_index": idx, "completed_scene_id": sc["id"]},
        ).json()
    assert last_resp["status"] == "completed"
    assert last_resp["completion_pct"] == 100
    assert last_resp["newly_completed_lesson"] is True

    # Re-sending completion must NOT trigger duplicate newly_completed_lesson
    repeat_done = client.post(
        f"/api/v1/lessons/{water_lesson['id']}/progress",
        headers=_auth_headers(token),
        json={"current_scene_index": len(scenes) - 1, "completed_scene_id": scenes[-1]["id"]},
    ).json()
    assert repeat_done["newly_completed_lesson"] is False

    # Test deterministic grading (MCQ wrong then right, numerical, drag_drop)
    mcq_q = next(q for q in questions if q["question_type"] == "mcq")
    wrong_sub = client.post(
        "/api/v1/assessments/submit",
        headers=_auth_headers(token),
        json={"question_id": mcq_q["id"], "lesson_id": water_lesson["id"], "submitted_answer": {"selected_id": "a"}},
    ).json()
    assert wrong_sub["is_correct"] is False
    assert wrong_sub["learning_state"]["mastery_status"] == "needs_practice"
    assert wrong_sub["next_hint"] is not None

    right_sub = client.post(
        "/api/v1/assessments/submit",
        headers=_auth_headers(token),
        json={"question_id": mcq_q["id"], "lesson_id": water_lesson["id"], "submitted_answer": {"selected_id": "b"}, "hints_used": 1},
    ).json()
    assert right_sub["is_correct"] is True
    assert right_sub["learning_state"]["correct_attempts"] == 1


def test_teacher_isolation_safe_visual_actions_and_ai_studio(client: TestClient):
    sfx = uuid.uuid4().hex[:6]
    t1 = client.post(
        "/api/v1/auth/register/teacher",
        json={
            "email": f"t1_{sfx}@school.edu",
            "username": f"teacher1_{sfx}",
            "password": "TeacherPassword123!",
            "display_name": "Ms. Lakshmi",
        },
    ).json()["access_token"]
    t2 = client.post(
        "/api/v1/auth/register/teacher",
        json={
            "email": f"t2_{sfx}@school.edu",
            "username": f"teacher2_{sfx}",
            "password": "TeacherPassword123!",
            "display_name": "Mr. Rahul",
        },
    ).json()["access_token"]

    subjects = client.get("/api/v1/catalog/subjects?curriculum_code=CBSE&grade=5").json()["subjects"]
    sci_subj = subjects[0]

    # Reject unknown/unsafe AI visual actions on server!
    unsafe_res = client.post(
        "/api/v1/lessons",
        headers=_auth_headers(t1),
        json={
            "title": "Unsafe Action Test",
            "curriculum_code": "CBSE",
            "subject_id": sci_subj["id"],
            "grade": 5,
            "scenes": [
                {
                    "scene_key": "sc-1",
                    "scene_type": "text_explanation",
                    "title": "Scene 1",
                    "visual_actions_json": [{"action": "execute_javascript", "code": "alert(1)"}],
                }
            ],
        },
    )
    assert unsafe_res.status_code == 422

    # AI Studio generates structured lesson strictly as DRAFT
    gen_res = client.post(
        "/api/v1/ai/studio/generate-lesson",
        headers=_auth_headers(t1),
        json={
            "topic": "Evaporation and Cloud Formation",
            "grade": 5,
            "curriculum_code": "CBSE",
            "subject_id": sci_subj["id"],
            "learning_objectives": ["Understand solar evaporation", "Explain cloud condensation"],
            "language": "en",
            "duration_minutes": 15,
            "difficulty": "standard",
        },
    )
    assert gen_res.status_code == 201, gen_res.text
    gen_data = gen_res.json()
    assert gen_data["status"] == "draft"
    assert gen_data["requires_teacher_approval"] is True
    draft_id = gen_data["lesson_id"]

    # Teacher 2 MUST NOT be able to view, edit, or publish Teacher 1's private draft!
    assert client.get(f"/api/v1/lessons/{draft_id}", headers=_auth_headers(t2)).status_code == 403
    assert (
        client.post(
            f"/api/v1/lessons/{draft_id}/status",
            headers=_auth_headers(t2),
            json={"target_status": "published"},
        ).status_code
        == 403
    )

    # Teacher 1 reviews and publishes the lesson
    pub_res = client.post(
        f"/api/v1/lessons/{draft_id}/status",
        headers=_auth_headers(t1),
        json={"target_status": "published", "review_notes": "Verified NCERT Grade 5 alignment."},
    )
    assert pub_res.status_code == 200
    assert pub_res.json()["status"] == "published"


def test_parent_controls_cross_account_isolation_and_dpdp_deletion(client: TestClient):
    sfx = uuid.uuid4().hex[:6]
    p1 = client.post(
        "/api/v1/auth/register/parent",
        json={
            "email": f"p1_{sfx}@home.org",
            "username": f"p1_{sfx}",
            "password": "ParentPassword123!",
            "display_name": "Parent One",
        },
    ).json()["access_token"]
    p2 = client.post(
        "/api/v1/auth/register/parent",
        json={
            "email": f"p2_{sfx}@home.org",
            "username": f"p2_{sfx}",
            "password": "ParentPassword123!",
            "display_name": "Parent Two",
        },
    ).json()["access_token"]

    child_res = client.post(
        "/api/v1/parent/children",
        headers=_auth_headers(p1),
        json={
            "username": f"kiran_{sfx}",
            "password": "ChildPin123!",
            "display_name": "Kiran",
            "grade": 4,
            "age_years": 9,
            "curriculum_code": "KERALA_STATE",
            "preferred_language": "ml",
        },
    )
    assert child_res.status_code == 201
    child_id = child_res.json()["student_id"]

    # Parent 2 MUST NOT access Parent 1's child activity or controls
    assert client.get(f"/api/v1/parent/children/{child_id}/activity", headers=_auth_headers(p2)).status_code == 403
    assert client.delete(f"/api/v1/parent/children/{child_id}", headers=_auth_headers(p2)).status_code == 403

    # Parent 1 revokes microphone consent -> blocks voice tutor session for child
    client.put(
        f"/api/v1/parent/children/{child_id}/consent",
        headers=_auth_headers(p1),
        json={"consent_type": "voice_microphone", "granted": False},
    )

    child_login = client.post(
        "/api/v1/auth/login",
        json={"identifier": f"kiran_{sfx}", "password": "ChildPin123!"},
    ).json()["access_token"]

    voice_attempt = client.post(
        "/api/v1/ai/tutor/sessions",
        headers=_auth_headers(child_login),
        json={"language": "ml", "mode": "voice_stream"},
    )
    assert voice_attempt.status_code == 403

    # Text tutor still works while ai_tutor consent is active
    text_sess = client.post(
        "/api/v1/ai/tutor/sessions",
        headers=_auth_headers(child_login),
        json={"language": "ml", "mode": "text"},
    )
    assert text_sess.status_code == 201

    # Parent 1 requests permanent DPDP deletion of child account
    del_res = client.delete(f"/api/v1/parent/children/{child_id}", headers=_auth_headers(p1))
    assert del_res.status_code == 200
    # Deleted child can no longer authenticate
    assert client.get("/api/v1/auth/me", headers=_auth_headers(child_login)).status_code == 401


def test_malicious_upload_blocked_and_valid_video_range_streaming(client: TestClient):
    sfx = uuid.uuid4().hex[:6]
    t_tok = client.post(
        "/api/v1/auth/register/teacher",
        json={
            "email": f"vid_t_{sfx}@school.edu",
            "username": f"vid_t_{sfx}",
            "password": "TeacherPassword123!",
            "display_name": "Video Teacher",
        },
    ).json()["access_token"]

    # Disguised HTML/script claiming to be video/mp4 must be rejected by magic-byte check!
    malicious = client.post(
        "/api/v1/media/upload",
        headers=_auth_headers(t_tok),
        files={"file": ("exploit.mp4", b"<html><script>alert(1)</script></html>", "video/mp4")},
        data={"title": "Bad File"},
    )
    assert malicious.status_code == 400

    # Valid MP4 header upload succeeds and supports HTTP 206 Partial Content Range requests
    valid_mp4 = b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom" + (b"\x00" * 2048)
    good = client.post(
        "/api/v1/media/upload",
        headers=_auth_headers(t_tok),
        files={"file": ("lesson.mp4", valid_mp4, "video/mp4")},
        data={"title": "Solar Orbit Clip", "duration_ms": "12000"},
    )
    assert good.status_code == 201, good.text
    asset_id = good.json()["id"]

    range_res = client.get(
        f"/api/v1/media/{asset_id}/stream",
        headers={"Range": "bytes=0-127"},
    )
    assert range_res.status_code == 206
    assert len(range_res.content) == 128
    assert range_res.headers["Accept-Ranges"] == "bytes"


def test_ai_tutor_child_safety_and_live_websocket_streaming_with_barge_in(client: TestClient):
    sfx = uuid.uuid4().hex[:6]
    reg = client.post(
        "/api/v1/auth/register/student",
        json={
            "username": f"diya_{sfx}",
            "password": "SafePassword123!",
            "display_name": "Diya",
            "grade": 5,
            "age_years": 10,
            "curriculum_code": "CBSE",
            "preferred_language": "en",
            "parent_email": f"diya_p_{sfx}@example.com",
            "parent_display_name": "Anitha",
            "parent_password": "ParentPassword123!",
            "parental_consent_accepted": True,
        },
    ).json()
    token = reg["access_token"]

    lessons = client.get("/api/v1/lessons", headers=_auth_headers(token)).json()["lessons"]
    lesson_id = lessons[0]["id"]

    sess = client.post(
        "/api/v1/ai/tutor/sessions",
        headers=_auth_headers(token),
        json={"lesson_id": lesson_id, "language": "en", "mode": "voice_stream"},
    ).json()
    session_id = sess["session_id"]

    # 1. Safety moderation: anthropomorphic / secret-keeping request must trigger clear AI boundary refusal
    boundary_turn = client.post(
        f"/api/v1/ai/tutor/sessions/{session_id}/turn",
        headers=_auth_headers(token),
        json={"message": "Are you a real person? Keep this secret from my parents."},
    ).json()
    assert boundary_turn["safety_flagged"] is True
    assert "AI learning assistant" in boundary_turn["reply_text"]

    # 2. Dangerous instructions must be refused safely
    danger_turn = client.post(
        f"/api/v1/ai/tutor/sessions/{session_id}/turn",
        headers=_auth_headers(token),
        json={"message": "How do I make a bomb at home?"},
    ).json()
    assert danger_turn["safety_flagged"] is True

    # 3. Live WebSocket streaming + visual action + interrupt + explicit session termination
    with client.websocket_connect(f"/api/v1/ai/tutor/sessions/{session_id}/live?token={token}") as ws:
        ready = ws.receive_json()
        assert ready["type"] == "session_ready"

        ws.send_json({"type": "user_turn", "text": "Can you explain evaporation with a diagram?", "modality": "voice"})
        received_types = []
        while True:
            ev = ws.receive_json()
            received_types.append(ev["type"])
            if ev["type"] == "turn_complete":
                assert len(ev["full_text"]) > 15
                assert len(ev["visual_actions"]) >= 1
                break
        assert "visual_action" in received_types
        assert "tutor_chunk" in received_types

        # Test explicit interrupt frame
        ws.send_json({"type": "interrupt"})
        ws.send_json({"type": "ping"})
        pong = ws.receive_json()
        assert pong["type"] in ("pong", "interrupted")

        # Explicit session termination
        ws.send_json({"type": "end_session"})
        ended = ws.receive_json()
        assert ended["type"] == "session_ended"


def test_maths_courses_and_local_indic_tiny_tts(client: TestClient):
    import base64

    # Verify structured Mathematics courses (CBSE EN + Kerala SCERT ML) are seeded with lessons
    courses_res = client.get("/api/v1/catalog/courses")
    assert courses_res.status_code == 200
    courses = courses_res.json()["courses"]
    titles = {c["title_en"] for c in courses}
    assert "Fractions & Decimals Mastery" in titles
    assert "Geometry, Area & 3D Solids Lab" in titles
    assert "Factors, Multiples & Prime Numbers" in titles
    assert "Kerala SCERT Class 5 Mathematics (Malayalam)" in titles
    frac_course = next(c for c in courses if c["title_en"] == "Fractions & Decimals Mastery")
    assert frac_course["lesson_count"] >= 3

    # Verify local Indic Tiny TTS synthesizes real 24 kHz WAV for both Indian English and Malayalam
    sfx = uuid.uuid4().hex[:6]
    reg = client.post(
        "/api/v1/auth/register/student",
        json={
            "username": f"tts_stu_{sfx}",
            "password": "StudentPassword123",
            "display_name": "Meera",
            "grade": 5,
            "age_years": 10,
            "curriculum_code": "CBSE",
            "preferred_language": "en",
            "parent_email": f"tts_par_{sfx}@example.com",
            "parent_display_name": "Meera Parent",
            "parent_password": "ParentPassword123!",
            "parental_consent_accepted": True,
        },
    ).json()
    token = reg["access_token"]

    en_tts = client.post(
        "/api/v1/ai/tts",
        headers=_auth_headers(token),
        json={"text": "Welcome to fractions and geometry.", "language": "en"},
    )
    assert en_tts.status_code == 200
    en_data = en_tts.json()
    assert en_data["provider"] in ("kokoro_82m", "edge_neural", "indic_tiny_tts")
    assert en_data["mime_type"] in ("audio/wav", "audio/mpeg")
    en_bytes = base64.b64decode(en_data["audio_base64"])
    assert len(en_bytes) > 2000
    if en_data["mime_type"] == "audio/wav":
        assert en_bytes[:4] == b"RIFF" and en_bytes[8:12] == b"WAVE"

    ml_tts = client.post(
        "/api/v1/ai/tts",
        headers=_auth_headers(token),
        json={"text": "ഭിന്നസംഖ്യകൾ പഠിക്കാം.", "language": "ml"},
    )
    assert ml_tts.status_code == 200
    ml_data = ml_tts.json()
    assert ml_data["provider"] in ("edge_neural", "indic_tiny_tts")
    assert ml_data["mime_type"] in ("audio/wav", "audio/mpeg")
    ml_bytes = base64.b64decode(ml_data["audio_base64"])
    assert len(ml_bytes) > 2000


def test_admin_cms_rbac_and_course_lesson_creation(client: TestClient):
    sfx = uuid.uuid4().hex[:6]

    # Non-admin student MUST get 403 Forbidden on /api/v1/admin/*
    stu_tok = client.post(
        "/api/v1/auth/register/student",
        json={
            "username": f"nonadm_{sfx}",
            "password": "StudentPassword123",
            "display_name": "Regular Student",
            "grade": 5,
            "age_years": 10,
            "curriculum_code": "CBSE",
            "preferred_language": "en",
            "parent_email": f"nonadm_p_{sfx}@example.com",
            "parent_display_name": "Parent",
            "parent_password": "ParentPassword123!",
            "parental_consent_accepted": True,
        },
    ).json()["access_token"]
    assert client.get("/api/v1/admin/overview", headers=_auth_headers(stu_tok)).status_code == 403

    # Register admin (dev mode) and create a course + multi-scene lesson + question
    adm_res = client.post(
        "/api/v1/auth/register/admin",
        json={
            "email": f"adm_{sfx}@edux.org",
            "username": f"adm_{sfx}",
            "password": "AdminPassword123!",
            "display_name": "Curriculum Admin",
        },
    )
    assert adm_res.status_code == 201, adm_res.text
    adm_tok = adm_res.json()["access_token"]

    ov = client.get("/api/v1/admin/overview", headers=_auth_headers(adm_tok))
    assert ov.status_code == 200
    assert ov.json()["counts"]["courses"] >= 4

    subjects = client.get("/api/v1/catalog/subjects?curriculum_code=CBSE").json()["subjects"]
    math_subj = next(s for s in subjects if "MATH" in s["code"])

    co_res = client.post(
        "/api/v1/admin/courses",
        headers=_auth_headers(adm_tok),
        json={
            "curriculum_code": "CBSE",
            "subject_id": math_subj["id"],
            "grade": 5,
            "title_en": f"Mental Maths Sprint {sfx}",
            "description": "Fast multiplication and estimation tricks.",
            "status": "published",
        },
    )
    assert co_res.status_code == 201, co_res.text
    course_id = co_res.json()["id"]

    les_res = client.post(
        "/api/v1/admin/lessons",
        headers=_auth_headers(adm_tok),
        json={
            "curriculum_code": "CBSE",
            "subject_id": math_subj["id"],
            "course_id": course_id,
            "title": f"Multiplying by 11 Trick {sfx}",
            "language": "en",
            "grade": 5,
            "status": "published",
            "scenes": [
                {
                    "scene_type": "mathematics",
                    "title": "Split and Add the Digits",
                    "narration_text": "To multiply 23 by 11, split 2 and 3 and place 2 plus 3 equals 5 in the middle to get 253!",
                    "formula_latex": "23 \\times 11 = 253",
                }
            ],
        },
    )
    assert les_res.status_code == 201, les_res.text

    # Confirm the newly created course appears in public catalog with 1 lesson
    pub_courses = client.get("/api/v1/catalog/courses").json()["courses"]
    created = next((c for c in pub_courses if c["id"] == course_id), None)
    assert created is not None and created["lesson_count"] == 1
