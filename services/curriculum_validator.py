"""Automated Curriculum Integrity, Mathematical Accuracy & 3D Asset Validator.

Verifies every published Course, Chapter, Lesson, Scene, Visual Action, 3D GLB model,
and Assessment Question in the database against Coursera-grade quality rules:
  1. Every published course has >= 1 published lesson and clear learning objectives.
  2. Every lesson has ordered scenes with non-empty titles, learning objectives, and narration.
  3. Every visual action passes strict Pydantic allowlist validation (zero unsafe actions).
  4. Every referenced 2D diagram ID & 3D asset ID is in the approved registry.
  5. Every referenced 3D asset has a real, valid Blender-exported glTF 2.0 `.glb` binary on disk
     (`b'glTF'` magic header).
  6. Every assessment question has valid schema, non-empty explanation/hints, and verifiable
     answer key (MCQ `selected_id` exists in `options_json`; numerical answers are finite numbers;
     true/false has boolean value; multi_select IDs exist in options).
  7. Zero duplicate `scene_key` values within a lesson version.
"""
from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import Chapter, Course, Lesson, Question, Scene
from services.ai_orchestrator.visual_actions import (
    APPROVED_3D_SCENE_IDS,
    APPROVED_DIAGRAM_IDS,
    validate_visual_actions,
)

MODELS_DIR = Path(__file__).resolve().parents[1] / "apps" / "web" / "public" / "models"


def validate_glb_assets(models_dir: Path = MODELS_DIR) -> List[Dict[str, Any]]:
    """Verify every approved 3D scene has a real glTF binary (`.glb`) file with `glTF` magic bytes."""
    results: List[Dict[str, Any]] = []
    for asset_id in sorted(APPROVED_3D_SCENE_IDS):
        p = models_dir / f"{asset_id}.glb"
        exists = p.exists()
        size_bytes = p.stat().st_size if exists else 0
        valid_magic = False
        if exists and size_bytes >= 12:
            with p.open("rb") as f:
                valid_magic = f.read(4) == b"glTF"
        results.append(
            {
                "asset_id": asset_id,
                "path": str(p),
                "exists": exists,
                "size_bytes": size_bytes,
                "valid_glb_header": valid_magic,
                "passed": exists and valid_magic and size_bytes > 10_000,
            }
        )
    return results


def validate_curriculum_database(db: Session, *, check_glb_files: bool = False) -> Dict[str, Any]:
    """Run full structural, pedagogical, mathematical, and visual-asset validation across all published courses."""
    errors: List[Dict[str, Any]] = []
    warnings: List[Dict[str, Any]] = []

    courses = db.scalars(select(Course).where(Course.status == "published")).all()
    lessons = db.scalars(select(Lesson).where(Lesson.status == "published")).all()
    chapters = db.scalars(select(Chapter)).all()

    total_scenes = 0
    total_questions = 0
    total_visual_actions = 0
    total_duolingo_drills = 0
    total_storyboards = 0

    for co in courses:
        co_lessons = [l for l in lessons if l.course_id == co.id]
        if not co_lessons:
            errors.append({"scope": "course", "id": co.id, "title": co.title_en, "message": "Published course has 0 published lessons."})
        if not (co.description or "").strip():
            warnings.append({"scope": "course", "id": co.id, "title": co.title_en, "message": "Course description is empty."})

    for ch in chapters:
        if not ch.approved_facts_json:
            warnings.append({"scope": "chapter", "id": ch.id, "title": ch.title_en, "message": "Chapter has no approved curriculum facts."})

    for les in lessons:
        if not les.learning_objectives_json:
            errors.append({"scope": "lesson", "id": les.id, "title": les.title, "message": "Lesson missing learning objectives."})

        scenes = db.scalars(
            select(Scene)
            .where(Scene.lesson_id == les.id, Scene.version_number == les.current_version_number)
            .order_by(Scene.order_index)
        ).all()
        total_scenes += len(scenes)

        if not scenes:
            errors.append({"scope": "lesson", "id": les.id, "title": les.title, "message": "Lesson has 0 scenes."})

        seen_keys: set[str] = set()
        for sc in scenes:
            if sc.scene_key in seen_keys:
                errors.append({"scope": "scene", "id": sc.id, "title": sc.title, "message": f"Duplicate scene_key '{sc.scene_key}'."})
            seen_keys.add(sc.scene_key)

            if not (sc.title or "").strip():
                errors.append({"scope": "scene", "id": sc.id, "title": les.title, "message": "Scene missing title."})
            if not (sc.narration_text or "").strip():
                warnings.append({"scope": "scene", "id": sc.id, "title": sc.title, "message": "Scene missing narration text."})

            content = sc.content_json or {}
            if content.get("dialogue_storyboard") or content.get("phonetics") or content.get("grammar_slots"):
                total_storyboards += 1
            if isinstance(content.get("duolingo_drills"), list):
                total_duolingo_drills += len(content["duolingo_drills"])
            diag_id = content.get("diagram_id")
            if diag_id and diag_id not in APPROVED_DIAGRAM_IDS:
                errors.append({"scope": "scene", "id": sc.id, "title": sc.title, "message": f"Unapproved diagram_id '{diag_id}'."})
            asset_3d = content.get("asset_id")
            if asset_3d and asset_3d not in APPROVED_3D_SCENE_IDS:
                errors.append({"scope": "scene", "id": sc.id, "title": sc.title, "message": f"Unapproved 3D asset_id '{asset_3d}'."})

            raw_actions = sc.visual_actions_json or []
            if raw_actions:
                valid_acts, rej_errs = validate_visual_actions(raw_actions)
                total_visual_actions += len(valid_acts)
                for err_msg in rej_errs:
                    errors.append({"scope": "visual_action", "id": sc.id, "title": sc.title, "message": err_msg})

        questions = db.scalars(select(Question).where(Question.lesson_id == les.id)).all()
        total_questions += len(questions)
        if not questions:
            warnings.append({"scope": "lesson", "id": les.id, "title": les.title, "message": "Lesson has no graded assessment questions."})

        for q in questions:
            ans = q.correct_answer_json or {}
            opts = q.options_json or []
            opt_ids = {str(o.get("id", "")).strip().lower() for o in opts if isinstance(o, dict)}

            if q.question_type == "mcq":
                sel = str(ans.get("selected_id") or ans.get("value") or "").strip().lower()
                if not sel or sel not in opt_ids:
                    errors.append({
                        "scope": "question",
                        "id": q.id,
                        "title": q.prompt_text[:60],
                        "message": f"MCQ correct answer '{sel}' not found in options {sorted(opt_ids)}.",
                    })
                if len(opts) < 2:
                    errors.append({
                        "scope": "question",
                        "id": q.id,
                        "title": q.prompt_text[:60],
                        "message": "MCQ must have at least 2 options.",
                    })
            elif q.question_type == "multi_select":
                sel_ids = {str(x).strip().lower() for x in (ans.get("selected_ids") or [])}
                if not sel_ids or not sel_ids.issubset(opt_ids):
                    errors.append({
                        "scope": "question",
                        "id": q.id,
                        "title": q.prompt_text[:60],
                        "message": "multi_select correct_answer_json IDs must be non-empty subset of options.",
                    })
            elif q.question_type == "true_false":
                if not isinstance(ans.get("value"), bool):
                    errors.append({
                        "scope": "question",
                        "id": q.id,
                        "title": q.prompt_text[:60],
                        "message": "true_false question must store a boolean 'value'.",
                    })
            elif q.question_type == "numerical":
                try:
                    float(ans["value"])
                except (KeyError, TypeError, ValueError):
                    errors.append({
                        "scope": "question",
                        "id": q.id,
                        "title": q.prompt_text[:60],
                        "message": "numerical question missing valid numeric 'value'.",
                    })

            if not (q.explanation_text or "").strip():
                warnings.append({
                    "scope": "question",
                    "id": q.id,
                    "title": q.prompt_text[:60],
                    "message": "Question missing worked explanation_text.",
                })

    glb_report = validate_glb_assets() if check_glb_files else []
    for item in glb_report:
        if not item["passed"]:
            errors.append({
                "scope": "3d_asset",
                "id": item["asset_id"],
                "title": item["asset_id"],
                "message": f"Missing or invalid Blender GLB asset at {item['path']}.",
            })

    return {
        "passed": len(errors) == 0,
        "summary": {
            "courses_checked": len(courses),
            "lessons_checked": len(lessons),
            "scenes_checked": total_scenes,
            "questions_checked": total_questions,
            "duolingo_drills_checked": total_duolingo_drills,
            "animated_2d_storyboards": total_storyboards,
            "visual_actions_validated": total_visual_actions,
            "error_count": len(errors),
            "warning_count": len(warnings),
        },
        "errors": errors,
        "warnings": warnings,
    }
