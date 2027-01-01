"""Publish the bilingual interactive HTML 'Refraction of Light: Lenses' (Kerala SCERT Class 10) lesson into EduX.

Copies static assets into apps/web/public/interactive/kerala-lenses/
and creates/updates the Course, Subject, Chapter, Lesson, and Scenes in edux_dev.db.
"""
import json
import os
import shutil
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
API_DIR = REPO_ROOT / "apps" / "api"
SRC_DIR = REPO_ROOT / "kerala-lenses"
PUB_DIR = REPO_ROOT / "apps" / "web" / "public" / "interactive" / "kerala-lenses"

os.environ.setdefault("DATABASE_URL", f"sqlite:///{(API_DIR / 'storage_data' / 'edux_dev.db').as_posix()}")

sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(API_DIR))

from sqlalchemy import delete, select

from app.db.session import SessionLocal
from app.models.entities import (
    Chapter,
    Course,
    Curriculum,
    Lesson,
    LessonVersion,
    Scene,
    Subject,
    TeacherProfile,
)

COURSE_TITLE_EN = "Refraction of Light: Lenses"
COURSE_TITLE_ML = "പ്രകാശ അപവർത്തനം: ലെൻസുകൾ"
LESSON_SLUG = "kerala-lenses-interactive"
LESSON_TITLE_EN = "Refraction of Light: Lenses (English & മലയാളം)"
LESSON_TITLE_ML = "പ്രകാശ അപവർത്തനം: ലെൻസുകൾ"
INTERACTIVE_URL = "/interactive/kerala-lenses/index.html"


def sync_static() -> int:
    if PUB_DIR.exists():
        shutil.rmtree(PUB_DIR)
    PUB_DIR.mkdir(parents=True, exist_ok=True)

    count = 0
    for fname in ("index.html", "formula-sheet.html"):
        shutil.copy2(SRC_DIR / fname, PUB_DIR / fname)
        count += 1
    for sub in ("css", "fonts", "js", "audio"):
        sdir = SRC_DIR / sub
        if not sdir.exists():
            raise FileNotFoundError(f"Missing {sdir}")
        shutil.copytree(sdir, PUB_DIR / sub)
        count += sum(1 for p in (PUB_DIR / sub).rglob("*") if p.is_file())
    return count


def publish() -> dict:
    copied = sync_static()

    objectives = [
        "Distinguish converging (convex) and diverging (concave) lenses and locate optic centre O, focus F, and 2F.",
        "Trace the three standard ray rules to predict real, inverted, virtual, erect, magnified, and diminished images.",
        "Apply the New Cartesian sign convention, lens formula (1/v - 1/u = 1/f), and magnification (m = v/u = h'/h) to SSLC problems.",
        "Calculate lens power in dioptres (P = 1/f in metres) and identify convex (+D) vs concave (-D) prescriptions.",
    ]

    chapters_spec = [
        ("hook", "A closer look", "Why do letters look bigger through a magnifying glass?"),
        ("shapes", "Two shapes of lens", "Convex (converging) vs concave (diverging) lenses."),
        ("ray_diagram", "Reading a ray diagram", "Optic centre O, focus F, 2F, and the principal axis."),
        ("image_lab", "How a convex lens forms images", "Move the object across positions and watch the rays form real and virtual images."),
        ("formula", "The lens formula", "New Cartesian sign convention, worked SSLC numerical, and magnification."),
        ("power", "Power and magnification", "Dioptre (P = 1/f in metres), convex positive power, concave negative power."),
        ("practice", "Exam practice", "Three SSLC-style questions with spoken teacher hints."),
        ("summary", "Exam essentials", "Key takeaways and printable bilingual formula sheet."),
    ]

    with SessionLocal() as db:
        curriculum = db.scalar(select(Curriculum).where(Curriculum.code == "KERALA_STATE"))
        if curriculum is None:
            curriculum = Curriculum(
                code="KERALA_STATE",
                name_en="Kerala State (SCERT)",
                name_ml="കേരള സ്റ്റേറ്റ് (SCERT)",
                description_en="Kerala State Council of Educational Research and Training curriculum.",
                description_ml="കേരള സ്റ്റേറ്റ് കൗൺസിൽ ഓഫ് എജ്യൂക്കേഷണൽ റിസർച്ച് ആൻഡ് ട്രെയിനിംഗ് പാഠ്യപദ്ധതി.",
                is_active=True,
            )
            db.add(curriculum)
            db.flush()

        subject = db.scalar(select(Subject).where(Subject.code == "SCERT-PHY-G10"))
        if subject is None:
            subject = Subject(
                curriculum_id=curriculum.id,
                code="SCERT-PHY-G10",
                grade=10,
                name_en="Physics (Kerala SCERT · Class 10)",
                name_ml="ഭൗതികശാസ്ത്രം (കേരള SCERT · ക്ലാസ് 10)",
                icon_key="bi-eyeglasses",
                color_token="#0B1F3A",
            )
            db.add(subject)
            db.flush()

        teacher = db.scalar(select(TeacherProfile))

        course = db.scalar(select(Course).where(Course.title_en == COURSE_TITLE_EN))
        desc = (
            "Kerala SCERT Class 10 SSLC Physics in English and മലയാളം: interactive ray-diagram lab, "
            "convex & concave lenses, New Cartesian sign convention, lens formula, power in dioptres, and printable bilingual formula sheet."
        )
        if course is None:
            course = Course(
                curriculum_id=curriculum.id,
                subject_id=subject.id,
                grade=10,
                title_en=COURSE_TITLE_EN,
                title_ml=COURSE_TITLE_ML,
                description=desc,
                status="published",
            )
            db.add(course)
            db.flush()
        else:
            course.curriculum_id = curriculum.id
            course.subject_id = subject.id
            course.grade = 10
            course.title_ml = COURSE_TITLE_ML
            course.description = desc
            course.status = "published"

        facts = [
            {"fact": "Lens formula: 1/v - 1/u = 1/f (all distances measured from optic centre O)."},
            {"fact": "Magnification: m = v/u = h'/h (negative m means real & inverted; positive m means virtual & erect)."},
            {"fact": "Power of a lens: P = 1/f (with f in metres); SI unit is dioptre (D)."},
            {"fact": "Convex lens has positive focal length (+f) and positive power (+D); concave lens has negative focal length (-f) and negative power (-D)."},
        ]
        chapter = db.scalar(select(Chapter).where(Chapter.subject_id == subject.id, Chapter.order_index == 5))
        if chapter is None:
            chapter = Chapter(
                subject_id=subject.id,
                order_index=5,
                title_en="Chapter 5: Refraction of Light (Lenses)",
                title_ml="അധ്യായം 5: പ്രകാശത്തിന്റെ അപവർത്തനം (ലെൻസുകൾ)",
                summary_en="Convex and concave lenses, ray diagrams, lens formula, magnification, and power in dioptres.",
                summary_ml="ഉത്തലവും അവതലവുമായ ലെൻസുകൾ, രശ്മിചിത്രങ്ങൾ, ലെൻസ് സൂത്രം, ആവർധനം, പവർ.",
                approved_facts_json=facts,
            )
            db.add(chapter)
            db.flush()
        else:
            chapter.approved_facts_json = facts

        lesson = db.scalar(select(Lesson).where(Lesson.slug == LESSON_SLUG))
        if lesson is None:
            lesson = Lesson(
                course_id=course.id,
                subject_id=subject.id,
                chapter_id=chapter.id,
                curriculum_id=curriculum.id,
                author_teacher_id=teacher.id if teacher else None,
                slug=LESSON_SLUG,
                title=LESSON_TITLE_EN,
                title_ml=LESSON_TITLE_ML,
                summary=(
                    "A 10-minute bilingual (English & Malayalam) interactive HTML-video SSLC Physics lesson: "
                    "live ray-diagram lab, sign convention, worked numericals, dioptre power, and printable formula sheet."
                ),
                language="en",
                grade=10,
                difficulty="standard",
                estimated_minutes=10,
                status="published",
                is_sample_content=False,
                learning_objectives_json=objectives,
            )
            db.add(lesson)
            db.flush()
        else:
            lesson.course_id = course.id
            lesson.subject_id = subject.id
            lesson.chapter_id = chapter.id
            lesson.curriculum_id = curriculum.id
            lesson.title = LESSON_TITLE_EN
            lesson.title_ml = LESSON_TITLE_ML
            lesson.estimated_minutes = 10
            lesson.status = "published"
            lesson.learning_objectives_json = objectives

        lv = db.scalar(select(LessonVersion).where(LessonVersion.lesson_id == lesson.id))
        if lv is None:
            db.add(
                LessonVersion(
                    lesson_id=lesson.id,
                    version_number=1,
                    title=LESSON_TITLE_EN,
                    language="en",
                    change_notes="Bilingual English + Malayalam SCERT Class 10 Lenses interactive lesson.",
                )
            )
            db.flush()

        db.execute(delete(Scene).where(Scene.lesson_id == lesson.id))
        for idx, (key, title, narration) in enumerate(chapters_spec):
            db.add(
                Scene(
                    lesson_id=lesson.id,
                    version_number=1,
                    order_index=idx,
                    scene_key=key,
                    scene_type="explanation",
                    title=title,
                    learning_objective=narration,
                    narration_text=narration,
                    content_json={
                        "interactive_html_url": INTERACTIVE_URL,
                        "chapter_key": key,
                    },
                    teacher_instructions_json={},
                    interactions_json=[],
                    visual_actions_json=[],
                )
            )

        db.commit()
        return {
            "copied_files": copied,
            "course_id": course.id,
            "lesson_id": lesson.id,
            "interactive_url": INTERACTIVE_URL,
        }


if __name__ == "__main__":
    print(json.dumps(publish(), indent=2))
