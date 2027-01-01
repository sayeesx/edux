"""Publish all 5 interactive HTML Motion & Time lessons (13.1–13.5) into EduX.

Copies:
  motion-time-course/shared -> apps/web/public/interactive/motion-time/shared
  motion-time-course/ch01..ch05 (index.html, js, audio) -> apps/web/public/interactive/motion-time/chXX

Updates:
  Course 'Motion and Time — Blueprint & Cutaway' + all 5 'motion-time-13-*' lessons in edux_dev.db
  so every lesson plays inside the Toy Joy unified player with Skip, EN/ML switch, and ElevenLabs Chat Widget.
"""
import json
import os
import shutil
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
API_DIR = REPO_ROOT / "apps" / "api"
SRC_DIR = REPO_ROOT / "motion-time-course"
PUB_DIR = REPO_ROOT / "apps" / "web" / "public" / "interactive" / "motion-time"

os.environ.setdefault("DATABASE_URL", f"sqlite:///{(API_DIR / 'storage_data' / 'edux_dev.db').as_posix()}")

sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(API_DIR))

from sqlalchemy import select
from app.db.session import SessionLocal
from app.models.entities import Course, Lesson, Scene

SLUG_TO_CH = {
    "motion-time-13-1-fast-slow-speed": ("ch01", 8),
    "motion-time-13-2-history-of-clocks": ("ch02", 8),
    "motion-time-13-3-simple-pendulum": ("ch03", 8),
    "motion-time-13-4-cutaway-clock-speedometer": ("ch04", 8),
    "motion-time-13-5-distance-time-graphs": ("ch05", 8),
}


def sync_static() -> int:
    PUB_DIR.mkdir(parents=True, exist_ok=True)
    dst_shared = PUB_DIR / "shared"
    if dst_shared.exists():
        shutil.rmtree(dst_shared)
    shutil.copytree(SRC_DIR / "shared", dst_shared)

    copied = 0
    for ch in [f"ch{i:02d}" for i in range(1, 6)]:
        src = SRC_DIR / ch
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
        course = db.scalar(select(Course).where(Course.title_en.like("Motion and Time%")))
        if course is not None:
            course.status = "published"
            course.description = (
                "All 5 NCERT Class 7 Physics Motion & Time lessons rebuilt as interactive HTML-video classrooms with Ms. Asha: "
                "live race track & sundial labs, swinging pendulum stopwatch, car speedometer/odometer simulator, and Distance–Time graph builder."
            )

        for slug, (ch, mins) in SLUG_TO_CH.items():
            url = f"/interactive/motion-time/{ch}/index.html"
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
