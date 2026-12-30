"""Complete relational schema (27 tables) for EduX."""
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


# 1. Users
class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    email: Mapped[Optional[str]] = mapped_column(String(255), unique=True, index=True, nullable=True)
    username: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(24), index=True, nullable=False)  # student | parent | teacher | admin
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    preferred_language: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    session_version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    __table_args__ = (
        CheckConstraint("role IN ('student', 'parent', 'teacher', 'admin')", name="ck_users_role"),
        CheckConstraint("preferred_language IN ('en', 'ml')", name="ck_users_lang"),
    )

    parent_profile: Mapped[Optional["ParentProfile"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    student_profile: Mapped[Optional["StudentProfile"]] = relationship(
        back_populates="user",
        uselist=False,
        foreign_keys="StudentProfile.user_id",
        cascade="all, delete-orphan",
    )
    teacher_profile: Mapped[Optional["TeacherProfile"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


# 2. Parent Profiles
class ParentProfile(Base):
    __tablename__ = "parent_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    verified_adult: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    default_daily_limit_minutes: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="parent_profile")
    children: Mapped[List["StudentProfile"]] = relationship(back_populates="parent")


# 3. Schools
class School(Base):
    __tablename__ = "schools"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    code: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    state: Mapped[str] = mapped_column(String(80), default="Kerala", nullable=False)
    board_affiliation: Mapped[str] = mapped_column(String(40), default="CBSE", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# 4. Curricula
class Curriculum(Base):
    __tablename__ = "curricula"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    code: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)  # CBSE | KERALA_STATE
    name_en: Mapped[str] = mapped_column(String(160), nullable=False)
    name_ml: Mapped[str] = mapped_column(String(160), nullable=False)
    description_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    description_ml: Mapped[str] = mapped_column(Text, default="", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


# 5. Student Profiles
class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    parent_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("parent_profiles.id", ondelete="SET NULL"), index=True, nullable=True
    )
    curriculum_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("curricula.id", ondelete="SET NULL"), index=True, nullable=True
    )
    grade: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    age_years: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    daily_limit_minutes: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    microphone_allowed: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    ai_tutor_allowed: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    parental_consent_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    low_perf_3d_fallback: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    high_contrast: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    large_text_mode: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    deletion_requested_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint("grade >= 1 AND grade <= 12", name="ck_student_grade"),
        CheckConstraint("age_years >= 6 AND age_years <= 17", name="ck_student_age"),
    )

    user: Mapped["User"] = relationship(back_populates="student_profile", foreign_keys=[user_id])
    parent: Mapped[Optional["ParentProfile"]] = relationship(back_populates="children")
    curriculum: Mapped[Optional["Curriculum"]] = relationship()


# 6. Teacher Profiles
class TeacherProfile(Base):
    __tablename__ = "teacher_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    school_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("schools.id", ondelete="SET NULL"), nullable=True
    )
    specialization: Mapped[str] = mapped_column(String(160), default="Science & Mathematics", nullable=False)
    bio: Mapped[str] = mapped_column(Text, default="", nullable=False)
    is_verified_teacher: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="teacher_profile")


# 7. Classes
class Classroom(Base):
    __tablename__ = "classes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    school_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("schools.id", ondelete="SET NULL"), nullable=True
    )
    teacher_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("teacher_profiles.id", ondelete="CASCADE"), index=True, nullable=False
    )
    curriculum_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("curricula.id", ondelete="RESTRICT"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(140), nullable=False)
    grade: Mapped[int] = mapped_column(Integer, nullable=False)
    academic_year: Mapped[str] = mapped_column(String(20), default="2026-2027", nullable=False)
    invite_code: Mapped[str] = mapped_column(String(24), unique=True, index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# 8. Enrolments
class Enrolment(Base):
    __tablename__ = "enrolments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    class_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("classes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="CASCADE"), index=True, nullable=False
    )
    status: Mapped[str] = mapped_column(String(24), default="active", nullable=False)
    enrolled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    __table_args__ = (UniqueConstraint("class_id", "student_id", name="uq_enrolment_class_student"),)


# 9. Subjects
class Subject(Base):
    __tablename__ = "subjects"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    curriculum_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("curricula.id", ondelete="CASCADE"), index=True, nullable=False
    )
    code: Mapped[str] = mapped_column(String(60), index=True, nullable=False)
    grade: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    name_en: Mapped[str] = mapped_column(String(140), nullable=False)
    name_ml: Mapped[str] = mapped_column(String(140), nullable=False)
    icon_key: Mapped[str] = mapped_column(String(40), default="book-open", nullable=False)
    color_token: Mapped[str] = mapped_column(String(40), default="teal", nullable=False)

    __table_args__ = (
        UniqueConstraint("curriculum_id", "code", "grade", name="uq_subject_curr_code_grade"),
    )


# 10. Chapters
class Chapter(Base):
    __tablename__ = "chapters"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    subject_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("subjects.id", ondelete="CASCADE"), index=True, nullable=False
    )
    order_index: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    title_en: Mapped[str] = mapped_column(String(200), nullable=False)
    title_ml: Mapped[str] = mapped_column(String(200), nullable=False)
    summary_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    summary_ml: Mapped[str] = mapped_column(Text, default="", nullable=False)
    approved_facts_json: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)


# 11. Courses
class Course(Base):
    __tablename__ = "courses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    author_teacher_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("teacher_profiles.id", ondelete="SET NULL"), index=True, nullable=True
    )
    curriculum_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("curricula.id", ondelete="CASCADE"), index=True, nullable=False
    )
    subject_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("subjects.id", ondelete="CASCADE"), index=True, nullable=False
    )
    grade: Mapped[int] = mapped_column(Integer, nullable=False)
    title_en: Mapped[str] = mapped_column(String(200), nullable=False)
    title_ml: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="published", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# 12. Lessons
class Lesson(Base):
    __tablename__ = "lessons"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    course_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("courses.id", ondelete="SET NULL"), index=True, nullable=True
    )
    subject_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("subjects.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    chapter_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("chapters.id", ondelete="SET NULL"), index=True, nullable=True
    )
    curriculum_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("curricula.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    author_teacher_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("teacher_profiles.id", ondelete="SET NULL"), index=True, nullable=True
    )
    slug: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    title_ml: Mapped[str] = mapped_column(String(220), default="", nullable=False)
    summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    language: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    grade: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    difficulty: Mapped[str] = mapped_column(String(24), default="standard", nullable=False)
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=15, nullable=False)
    status: Mapped[str] = mapped_column(
        String(24), default="draft", index=True, nullable=False
    )  # draft | in_review | published | unpublished | archived
    is_sample_content: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    current_version_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    learning_objectives_json: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    primary_video_asset_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("media_assets.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


# 13. Lesson Versions
class LessonVersion(Base):
    __tablename__ = "lesson_versions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    lesson_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("lessons.id", ondelete="CASCADE"), index=True, nullable=False
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    language: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    schema_version: Mapped[str] = mapped_column(String(16), default="1.0", nullable=False)
    scenes_snapshot_json: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    generated_by_ai: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    reviewed_by_teacher_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("teacher_profiles.id", ondelete="SET NULL"), nullable=True
    )
    change_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    __table_args__ = (
        UniqueConstraint("lesson_id", "version_number", name="uq_lesson_version_num"),
    )


# 14. Scenes
class Scene(Base):
    __tablename__ = "scenes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    lesson_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("lessons.id", ondelete="CASCADE"), index=True, nullable=False
    )
    version_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, nullable=False)
    scene_key: Mapped[str] = mapped_column(String(80), nullable=False)
    scene_type: Mapped[str] = mapped_column(String(40), nullable=False)
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    learning_objective: Mapped[str] = mapped_column(Text, default="", nullable=False)
    narration_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    content_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    teacher_instructions_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    interactions_json: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    visual_actions_json: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)

    __table_args__ = (
        Index("ix_scenes_lesson_order", "lesson_id", "order_index"),
    )


# 15. Media Assets
class MediaAsset(Base):
    __tablename__ = "media_assets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    owner_user_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True
    )
    asset_kind: Mapped[str] = mapped_column(
        String(32), index=True, nullable=False
    )  # image | audio | video | diagram_2d | model_3d | caption
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    storage_provider: Mapped[str] = mapped_column(String(24), default="local", nullable=False)
    storage_key: Mapped[str] = mapped_column(String(500), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(120), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    sha256_hash: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    processing_status: Mapped[str] = mapped_column(
        String(24), default="ready", nullable=False
    )  # uploaded | processing | ready | failed
    duration_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_approved_library_asset: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    metadata_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# 16. Video Interactions
class VideoInteraction(Base):
    __tablename__ = "video_interactions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    lesson_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("lessons.id", ondelete="CASCADE"), index=True, nullable=False
    )
    media_asset_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("media_assets.id", ondelete="CASCADE"), index=True, nullable=False
    )
    timestamp_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    duration_ms: Mapped[int] = mapped_column(Integer, default=5000, nullable=False)
    pause_on_trigger: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    interaction_type: Mapped[str] = mapped_column(
        String(40), nullable=False
    )  # hotspot | clickable_object | mcq | drag_drop | annotation | overlay_2d | overlay_3d | chapter_marker
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    payload_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    question_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("questions.id", ondelete="SET NULL"), nullable=True
    )
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    __table_args__ = (Index("ix_video_interactions_lesson_ts", "lesson_id", "timestamp_ms"),)


# 17. Questions
class Question(Base):
    __tablename__ = "questions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    author_teacher_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("teacher_profiles.id", ondelete="SET NULL"), index=True, nullable=True
    )
    subject_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("subjects.id", ondelete="CASCADE"), index=True, nullable=False
    )
    chapter_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("chapters.id", ondelete="SET NULL"), nullable=True
    )
    lesson_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("lessons.id", ondelete="CASCADE"), index=True, nullable=True
    )
    scene_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("scenes.id", ondelete="SET NULL"), index=True, nullable=True
    )
    question_type: Mapped[str] = mapped_column(
        String(40), nullable=False
    )  # mcq | multi_select | true_false | short_answer | numerical | drag_drop | matching | label_diagram | interactive_problem | spoken_answer
    language: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    difficulty: Mapped[str] = mapped_column(String(24), default="standard", nullable=False)
    concept_tag: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    prompt_text: Mapped[str] = mapped_column(Text, nullable=False)
    options_json: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    correct_answer_json: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False)
    hints_json: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    explanation_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    points: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# 18. Assessments
class Assessment(Base):
    __tablename__ = "assessments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    lesson_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("lessons.id", ondelete="CASCADE"), index=True, nullable=True
    )
    class_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("classes.id", ondelete="SET NULL"), index=True, nullable=True
    )
    subject_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("subjects.id", ondelete="CASCADE"), index=True, nullable=False
    )
    author_teacher_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("teacher_profiles.id", ondelete="SET NULL"), index=True, nullable=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    assessment_kind: Mapped[str] = mapped_column(
        String(32), default="lesson_quiz", nullable=False
    )  # scene_check | lesson_quiz | chapter_assessment | video_check
    passing_score_pct: Mapped[int] = mapped_column(Integer, default=70, nullable=False)
    question_ids_json: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# 19. Student Attempts
class StudentAttempt(Base):
    __tablename__ = "student_attempts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="CASCADE"), index=True, nullable=False
    )
    question_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("questions.id", ondelete="CASCADE"), index=True, nullable=False
    )
    assessment_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("assessments.id", ondelete="SET NULL"), index=True, nullable=True
    )
    lesson_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("lessons.id", ondelete="SET NULL"), index=True, nullable=True
    )
    scene_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("scenes.id", ondelete="SET NULL"), nullable=True
    )
    video_interaction_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("video_interactions.id", ondelete="SET NULL"), nullable=True
    )
    submitted_answer_json: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False)
    is_correct: Mapped[bool] = mapped_column(Boolean, nullable=False)
    score_awarded: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    hints_used: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    response_time_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    attempt_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    misconception_note: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    feedback_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# 20. Progress
class Progress(Base):
    __tablename__ = "progress"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="CASCADE"), index=True, nullable=False
    )
    lesson_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("lessons.id", ondelete="CASCADE"), index=True, nullable=False
    )
    lesson_version_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    status: Mapped[str] = mapped_column(
        String(24), default="in_progress", nullable=False
    )  # not_started | in_progress | completed
    current_scene_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    completed_scene_ids_json: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    completed_video_interaction_ids_json: Mapped[List[str]] = mapped_column(
        JSON, default=list, nullable=False
    )
    completion_pct: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    saved_answers_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    time_spent_seconds: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_video_position_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_active_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (UniqueConstraint("student_id", "lesson_id", name="uq_progress_student_lesson"),)


# 21. Learning State (Deterministic mastery per concept)
class LearningState(Base):
    __tablename__ = "learning_states"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="CASCADE"), index=True, nullable=False
    )
    subject_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("subjects.id", ondelete="CASCADE"), index=True, nullable=False
    )
    concept_tag: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    mastery_status: Mapped[str] = mapped_column(
        String(32), default="unassessed", nullable=False
    )  # unassessed | needs_practice | developing | proficient | mastered
    correct_attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    incorrect_attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    hints_used_total: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    repeated_mistakes_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    consecutive_correct: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    evidence_accuracy_pct: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    last_assessed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        UniqueConstraint("student_id", "subject_id", "concept_tag", name="uq_learning_state_concept"),
    )


# 22. Tutor Sessions
class TutorSession(Base):
    __tablename__ = "tutor_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="CASCADE"), index=True, nullable=False
    )
    lesson_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("lessons.id", ondelete="SET NULL"), index=True, nullable=True
    )
    current_scene_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    language: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    mode: Mapped[str] = mapped_column(String(24), default="text", nullable=False)  # text | voice_stream
    status: Mapped[str] = mapped_column(String(24), default="active", nullable=False)  # active | ended
    difficulty_level: Mapped[str] = mapped_column(String(24), default="standard", nullable=False)
    turn_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_tokens_used: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


# 23. Tutor Messages
class TutorMessage(Base):
    __tablename__ = "tutor_messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    session_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tutor_sessions.id", ondelete="CASCADE"), index=True, nullable=False
    )
    sender: Mapped[str] = mapped_column(String(16), nullable=False)  # student | tutor | system
    modality: Mapped[str] = mapped_column(String(16), default="text", nullable=False)  # text | voice
    content_text: Mapped[str] = mapped_column(Text, nullable=False)
    visual_actions_json: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    safety_flagged: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    refusal_reason: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    provider_used: Mapped[str] = mapped_column(String(48), default="", nullable=False)
    latency_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# 24. AI Usage
class AIUsage(Base):
    __tablename__ = "ai_usage"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    student_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="SET NULL"), index=True, nullable=True
    )
    feature: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    provider: Mapped[str] = mapped_column(String(48), nullable=False)
    model_name: Mapped[str] = mapped_column(String(80), nullable=False)
    prompt_tokens: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    completion_tokens: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    estimated_cost_usd: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    duration_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="ok", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# 25. Consent Records (DPDP Act parental consent tracking)
class ConsentRecord(Base):
    __tablename__ = "consent_records"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    parent_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("parent_profiles.id", ondelete="CASCADE"), index=True, nullable=False
    )
    student_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("student_profiles.id", ondelete="CASCADE"), index=True, nullable=False
    )
    consent_type: Mapped[str] = mapped_column(
        String(40), nullable=False
    )  # account_creation | ai_tutor | voice_microphone | progress_analytics
    granted: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    policy_version: Mapped[str] = mapped_column(String(24), default="2026.1-DPDP", nullable=False)
    verification_method: Mapped[str] = mapped_column(
        String(40), default="authenticated_parent_declaration", nullable=False
    )
    ip_hash: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    __table_args__ = (
        UniqueConstraint("parent_id", "student_id", "consent_type", name="uq_consent_parent_child_type"),
    )


# 26. Notifications
class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    recipient_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    category: Mapped[str] = mapped_column(String(40), default="system", nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    action_url: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# 27. Audit Logs
class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    actor_user_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True
    )
    actor_role: Mapped[str] = mapped_column(String(24), default="anonymous", nullable=False)
    action: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    target_type: Mapped[str] = mapped_column(String(60), default="", nullable=False)
    target_id: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    metadata_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    ip_hash: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# 28. Documentary Projects (FERN-Inspired AI Educational Documentary Production Engine)
class DocumentaryProject(Base):
    __tablename__ = "documentary_projects"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    lesson_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("lessons.id", ondelete="SET NULL"), index=True, nullable=True
    )
    course_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("courses.id", ondelete="SET NULL"), index=True, nullable=True
    )
    owner_user_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True
    )
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    subject_name: Mapped[str] = mapped_column(String(140), default="Science", nullable=False)
    topic: Mapped[str] = mapped_column(String(240), nullable=False)
    curriculum_code: Mapped[str] = mapped_column(String(40), default="CBSE", nullable=False)
    grade: Mapped[int] = mapped_column(Integer, default=11, nullable=False)
    language: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    voice_id: Mapped[str] = mapped_column(String(80), default="af_heart", nullable=False)
    visual_style: Mapped[str] = mapped_column(String(60), default="editorial_documentary", nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), default="draft", index=True, nullable=False
    )  # draft | queued | running | review_ready | published | failed
    current_stage: Mapped[str] = mapped_column(String(40), default="research", nullable=False)
    stage_progress_json: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    objectives_json: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    research_dossier_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    narrative_arc_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    storyboard_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    qc_report_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    final_video_asset_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("media_assets.id", ondelete="SET NULL"), nullable=True
    )
    poster_storage_key: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    vtt_storage_key: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    total_duration_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    scientific_review_approved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    scientific_review_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    last_error: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    scenes: Mapped[List["DocumentaryScene"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="DocumentaryScene.order_index"
    )
    jobs: Mapped[List["DocumentaryRenderJob"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )


# 29. Documentary Scenes
class DocumentaryScene(Base):
    __tablename__ = "documentary_scenes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    project_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("documentary_projects.id", ondelete="CASCADE"), index=True, nullable=False
    )
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    scene_key: Mapped[str] = mapped_column(String(80), nullable=False)
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    narrative_role: Mapped[str] = mapped_column(String(48), default="mechanism", nullable=False)
    visual_format: Mapped[str] = mapped_column(String(48), default="motion_graphics", nullable=False)
    narration_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    narration_language: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    voice_id: Mapped[str] = mapped_column(String(80), default="af_heart", nullable=False)
    speech_speed: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    visual_direction: Mapped[str] = mapped_column(Text, default="", nullable=False)
    animation_instructions: Mapped[str] = mapped_column(Text, default="", nullable=False)
    sound_design_instructions: Mapped[str] = mapped_column(Text, default="", nullable=False)
    on_screen_text_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    asset_config_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    knowledge_check_json: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSON, nullable=True)
    textbook_note_json: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    start_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    duration_ms: Mapped[int] = mapped_column(Integer, default=8000, nullable=False)
    transition_type: Mapped[str] = mapped_column(String(40), default="cut_the_curve", nullable=False)
    transition_ms: Mapped[int] = mapped_column(Integer, default=450, nullable=False)
    audio_storage_key: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    audio_mime_type: Mapped[str] = mapped_column(String(60), default="", nullable=False)
    audio_duration_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    word_timings_json: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    video_clip_storage_key: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    preview_frame_storage_key: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    render_status: Mapped[str] = mapped_column(String(24), default="pending", nullable=False)
    render_error: Mapped[str] = mapped_column(Text, default="", nullable=False)
    render_engine_used: Mapped[str] = mapped_column(String(60), default="", nullable=False)
    scientific_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    scientific_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    project: Mapped["DocumentaryProject"] = relationship(back_populates="scenes")

    __table_args__ = (Index("ix_doc_scenes_project_order", "project_id", "order_index"),)


# 30. Documentary Render Jobs
class DocumentaryRenderJob(Base):
    __tablename__ = "documentary_render_jobs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    project_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("documentary_projects.id", ondelete="CASCADE"), index=True, nullable=False
    )
    target_scene_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    job_kind: Mapped[str] = mapped_column(
        String(32), default="full_pipeline", nullable=False
    )  # full_pipeline | regenerate_scene | recomposite_only
    status: Mapped[str] = mapped_column(
        String(24), default="queued", index=True, nullable=False
    )  # queued | running | succeeded | failed
    current_stage: Mapped[str] = mapped_column(String(40), default="research", nullable=False)
    logs_json: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    error_message: Mapped[str] = mapped_column(Text, default="", nullable=False)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    finished_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    project: Mapped["DocumentaryProject"] = relationship(back_populates="jobs")
