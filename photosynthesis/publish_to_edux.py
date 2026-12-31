"""Publish all 10 interactive HTML Photosynthesis lessons (11.1–11.10) into EduX.

Copies:
  photosynthesis/shared -> apps/web/public/interactive/photosynthesis/shared
  photosynthesis/ch01..ch10 (index.html, css, js, audio) -> apps/web/public/interactive/photosynthesis/chXX

Updates:
  Course 'Photosynthesis in Higher Plants' + all 10 'photosynthesis-chXX-*' lessons in edux_dev.db
  so every lesson plays its interactive HTML-as-video classroom with Ms. Asha.
"""
import json
import os
import shutil
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
API_DIR = REPO_ROOT / "apps" / "api"
PHOTO_DIR = REPO_ROOT / "photosynthesis"
PUB_DIR = REPO_ROOT / "apps" / "web" / "public" / "interactive" / "photosynthesis"

os.environ.setdefault("DATABASE_URL", f"sqlite:///{(API_DIR / 'storage_data' / 'edux_dev.db').as_posix()}")

sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(API_DIR))

from sqlalchemy import select
from app.db.session import SessionLocal
from app.models.entities import Course, Lesson, Scene

SLUG_TO_CH = {
    "photosynthesis-ch01-meet-the-living-plant": ("ch01", 8),
    "photosynthesis-ch02-how-water-travels": ("ch02", 8),
    "photosynthesis-ch03-inside-the-leaf": ("ch03", 8),
    "photosynthesis-ch04-the-chloroplast": ("ch04", 8),
    "photosynthesis-ch05-how-plants-capture-sunlight": ("ch05", 7),
    "photosynthesis-ch06-how-co2-enters": ("ch06", 9),
    "photosynthesis-ch07-two-stages": ("ch07", 8),
    "photosynthesis-ch08-how-glucose-is-used": ("ch08", 8),
    "photosynthesis-ch09-what-affects-photosynthesis": ("ch09", 8),
    "photosynthesis-ch10-complete-journey": ("ch10", 8),
}


def sync_static() -> int:
    PUB_DIR.mkdir(parents=True, exist_ok=True)
    dst_shared = PUB_DIR / "shared"
    if dst_shared.exists():
        shutil.rmtree(dst_shared)
    shutil.copytree(PHOTO_DIR / "shared", dst_shared)

    copied = 0
    for ch in [f"ch{i:02d}" for i in range(1, 11)]:
        src = PHOTO_DIR / ch
        dst = PUB_DIR / ch
        if dst.exists():
            shutil.rmtree(dst)
        dst.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src / "index.html", dst / "index.html")
        for sub in ("js", "audio"):
            sdir = src / sub
            if not sdir.exists():
                raise FileNotFoundError(f"Missing {sdir}")
            shutil.copytree(sdir, dst / sub)
        copied += 1
    return copied


def publish() -> dict:
    copied = sync_static()
    updated = []

    with SessionLocal() as db:
        course = db.scalar(select(Course).where(Course.title_en == "Photosynthesis in Higher Plants"))
        if course is not None:
            course.status = "published"
            course.description = (
                "All 10 NCERT Class 11 Photosynthesis lessons rebuilt as interactive HTML-video classrooms with Ms. Asha: "
                "chalkboard drawings synced word-for-word, hands-on experiments, Z-scheme & Calvin cycle labs, Kranz anatomy, and guided hints."
            )

        for slug, (ch, mins) in SLUG_TO_CH.items():
            url = f"/interactive/photosynthesis/{ch}/index.html"
            lesson = db.scalar(select(Lesson).where(Lesson.slug == slug))
            if lesson is None:
                raise RuntimeError(f"Lesson slug not found in DB: {slug}")
            lesson.status = "published"
            lesson.estimated_minutes = mins
            scenes = db.scalars(select(Scene).where(Scene.lesson_id == lesson.id).order_by(Scene.order_index)).all()
            if not scenes:
                db.add(
                    Scene(
                        lesson_id=lesson.id,
                        version_number=1,
                        order_index=0,
                        scene_key=f"{ch}_main",
                        scene_type="explanation",
                        title=lesson.title,
                        learning_objective=lesson.summary,
                        narration_text=lesson.summary,
                        content_json={"interactive_html_url": url},
                        teacher_instructions_json={},
                        interactions_json=[],
                        visual_actions_json=[],
                    )
                )
            else:
                for sc in scenes:
                    cj = dict(sc.content_json or {})
                    cj["interactive_html_url"] = url
                    sc.content_json = cj
            updated.append({"slug": slug, "id": lesson.id, "url": url})

        db.commit()
    return {"copied_chapters": copied, "updated_lessons": len(updated), "lessons": updated}


if __name__ == "__main__":
    print(json.dumps(publish(), indent=2))
