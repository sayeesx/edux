"""Publish the interactive HTML 'Why does the Moon change shape?' lesson into EduX Courses.
Run with apps/api/.venv Python:
  $env:PYTHONPATH="c:\\Users\\erebs\\Desktop\\Projects\\edux"
  $env:DATABASE_URL="sqlite:///./storage_data/edux_dev.db"
  apps/api/.venv/Scripts/python.exe moon-phases/publish_to_edux.py
"""
import json
import os
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
API_DIR = REPO_ROOT / "apps" / "api"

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

COURSE_TITLE = "Why does the Moon change shape?"
LESSON_SLUG = "moon-phases-interactive"
LESSON_TITLE = "Why does the Moon change shape? (Interactive Lesson)"
INTERACTIVE_URL = "/interactive/moon-phases/index.html"


def publish() -> dict:
    objectives = [
        "Explain why the Moon makes no light of its own and reflects sunlight.",
        "Show that half of the Moon is always lit by the Sun while its appearance depends on our viewing angle from Earth.",
        "Rule out the Earth's shadow misconception and distinguish Moon phases from a lunar eclipse.",
        "Identify waxing, waning, crescent, first/last quarter, gibbous, new Moon, and full Moon (D -> O -> C).",
    ]

    chapters_spec = [
        ("puzzle", "A puzzle in the sky", "Have you noticed the Moon looks different on different nights? Make your first guess like a scientist."),
        ("torch", "The ball and the torch", "Drag a torch around a ball to discover that half is always lit."),
        ("orbit", "Where are you looking from?", "Steer the Moon around Earth and watch what changes in the sky window."),
        ("shadow", "Testing the shadow idea", "Test whether Earth's shadow makes the phases, and explain it to Riya."),
        ("names", "Names for the shapes", "Waxing, waning, the D-O-C memory trick, and ordering the phases."),
        ("quiz", "Show what you know", "Three quick questions with hints to check your understanding."),
        ("mission", "Your mission", "Look at the Moon on three nights this week and fill out your printable Moon diary."),
    ]

    with SessionLocal() as db:
        curriculum = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE")) or db.scalar(select(Curriculum))
        if curriculum is None:
            raise RuntimeError("No Curriculum found in EduX database.")

        subject = db.scalar(select(Subject).where(Subject.code == "CBSE-SCI-G6"))
        if subject is None:
            subject = Subject(
                curriculum_id=curriculum.id,
                code="CBSE-SCI-G6",
                grade=6,
                name_en="Science · Earth & Space (Class 5–6)",
                name_ml="ശാസ്ത്രം · ഭൂമിയും ബഹിരാകാശവും",
                icon_key="bi-moon-stars",
                color_token="#27457A",
            )
            db.add(subject)
            db.flush()

        teacher = db.scalar(select(TeacherProfile))

        course = db.scalar(select(Course).where(Course.title_en == COURSE_TITLE))
        if course is None:
            course = Course(
                curriculum_id=curriculum.id,
                subject_id=subject.id,
                grade=6,
                title_en=COURSE_TITLE,
                title_ml="ചന്ദ്രന്റെ ആകൃതി മാറുന്നത് എന്തുകൊണ്ട്?",
                description=(
                    "An interactive HTML-video lesson with Ms. Asha for ages 9–12. "
                    "Drag a torch, steer the Moon around Earth, test the shadow idea, and answer guided questions with real hints."
                ),
                status="published",
            )
            db.add(course)
            db.flush()
        else:
            course.status = "published"
            course.subject_id = subject.id
            course.grade = 6

        facts = [
            {"fact": "The Moon does not emit its own light; we see sunlight reflected from its surface."},
            {"fact": "Half of the Moon is always illuminated by the Sun."},
            {"fact": "Phases happen because of the changing angle between the Sun, Moon, and Earth—not Earth's shadow."},
            {"fact": "Lunar eclipses happen only rarely when the Moon passes directly through Earth's shadow during a full Moon."},
        ]
        chapter = db.scalar(select(Chapter).where(Chapter.subject_id == subject.id, Chapter.order_index == 1))
        if chapter is None:
            chapter = Chapter(
                subject_id=subject.id,
                order_index=1,
                title_en="Sky Series · Phases of the Moon",
                title_ml="ചന്ദ്രകലകൾ",
                summary_en="Interactive exploration of reflected sunlight, Moon orbit, Earth's shadow test, and waxing/waning names.",
                summary_ml="പ്രകാശ പ്രതിഫലനം, ചന്ദ്രന്റെ ഭ്രമണം, ചന്ദ്രകലകൾ.",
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
                title=LESSON_TITLE,
                title_ml="ചന്ദ്രന്റെ ആകൃതി മാറുന്നത് എന്തുകൊണ്ട്?",
                summary=(
                    "A 6-minute interactive HTML video lesson where Ms. Asha draws in chalk, pauses for your guesses, "
                    "lets you drag a torch and orbit the Moon, and guides you with hints instead of giving answers away."
                ),
                language="en",
                grade=6,
                difficulty="standard",
                estimated_minutes=6,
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
            lesson.title = LESSON_TITLE
            lesson.status = "published"
            lesson.learning_objectives_json = objectives

        lv = db.scalar(select(LessonVersion).where(LessonVersion.lesson_id == lesson.id))
        if lv is None:
            db.add(
                LessonVersion(
                    lesson_id=lesson.id,
                    version_number=1,
                    title=LESSON_TITLE,
                    language="en",
                    change_notes="Interactive HTML-video lesson with Kokoro narration and Whisper word timings.",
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
            "course_id": course.id,
            "lesson_id": lesson.id,
            "interactive_url": INTERACTIVE_URL,
        }


if __name__ == "__main__":
    print(json.dumps(publish(), indent=2))
