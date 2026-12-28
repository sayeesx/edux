"""Verification tests for the single-course Photosynthesis platform transformation."""
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.db.seed_curriculum import seed_initial_catalog
from app.db.session import SessionLocal
from app.main import app
from app.models.entities import Course, Lesson, User
from services.ai_orchestrator.providers import TutorContext, _curriculum_grounded_tutor_turn
from services.curriculum_validator import validate_curriculum_database


def test_single_published_photosynthesis_course_with_10_chapters():
    with SessionLocal() as db:
        seed_initial_catalog(db)
        pub_courses = db.scalars(select(Course).where(Course.status == "published")).all()
        assert len(pub_courses) == 1
        assert pub_courses[0].title_en == "Photosynthesis: The Secret Life of Plants"

        pub_lessons = db.scalars(
            select(Lesson)
            .where(Lesson.status == "published")
            .order_by(Lesson.created_at.asc())
        ).all()
        assert len(pub_lessons) == 10
        assert pub_lessons[0].title.startswith("Chapter 01:")
        assert pub_lessons[9].title.startswith("Chapter 10:")

        # Historical users preserved
        users = db.scalars(select(User)).all()
        assert len(users) >= 1


def test_catalog_api_exposes_only_photosynthesis_and_validates_zero_errors():
    with TestClient(app) as client:
        res = client.get("/api/v1/catalog/courses")
        assert res.status_code == 200
        courses = res.json()["courses"]
        assert len(courses) == 1
        co = courses[0]
        assert co["title_en"] == "Photosynthesis: The Secret Life of Plants"
        assert co["lesson_count"] == 10

        detail = client.get(f"/api/v1/catalog/courses/{co['id']}")
        assert detail.status_code == 200
        assert len(detail.json()["course"]["lessons"]) == 10

    with SessionLocal() as db:
        report = validate_curriculum_database(db, check_glb_files=True)
        assert report["passed"] is True, report["errors"]


def test_all_six_blender_botanical_glbs_are_valid_gltf_binaries():
    models_dir = Path(__file__).resolve().parents[2] / "web" / "public" / "models"
    expected = [
        "living-plant.glb",
        "plant-water-transport.glb",
        "leaf-cross-section.glb",
        "chloroplast-3d.glb",
        "stomata-closeup.glb",
        "thylakoid-reactions.glb",
    ]
    for name in expected:
        p = models_dir / name
        assert p.exists(), f"Missing botanical GLB: {p}"
        data = p.read_bytes()
        assert data[:4] == b"glTF", f"Invalid GLB magic header for {name}"
        assert len(data) > 50_000, f"Unexpectedly small GLB: {name}"


def test_ai_teacher_detects_photosynthesis_misconceptions_and_syncs_3d():
    ctx = TutorContext(
        student_name="Test Explorer",
        grade=8,
        language="en",
        curriculum_code="CBSE",
        subject_name="Plant Biology & Physiology",
        chapter_title="Chapter 07: The Two Main Stages of Photosynthesis",
        lesson_title="Chapter 07: The Two Main Stages of Photosynthesis",
        current_scene_title="Stage B: The Calvin Cycle",
        current_scene_type="diagram",
        learning_objective="Understand G3P production in the Calvin cycle.",
        approved_facts=["The Calvin cycle exports 3-carbon G3P, not glucose directly."],
    )
    resp_green = _curriculum_grounded_tutor_turn("Why do plants absorb green light?", ctx)
    assert "reflect" in resp_green.reply_text.lower()
    assert any(a["action"] == "show_3d_scene" for a in resp_green.visual_actions)

    resp_calvin = _curriculum_grounded_tutor_turn("Does the Calvin cycle make glucose in one step?", ctx)
    assert "g3p" in resp_calvin.reply_text.lower()

    resp_o2 = _curriculum_grounded_tutor_turn("Does oxygen come from CO2?", ctx)
    assert "water" in resp_o2.reply_text.lower()
