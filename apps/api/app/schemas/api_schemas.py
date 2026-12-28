"""Strict Pydantic v2 request/response contracts across all EduX modules."""
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

LanguageCode = Literal["en", "ml"]
SceneTypeLiteral = Literal[
    "introduction",
    "text_explanation",
    "audio_explanation",
    "image",
    "video",
    "interactive_video",
    "diagram",
    "flowchart",
    "comparison",
    "timeline",
    "table",
    "formula",
    "mathematics",
    "quiz",
    "drag_and_drop",
    "interactive_2d",
    "interactive_3d",
    "simulation",
    "revision",
    "assessment",
]

QuestionTypeLiteral = Literal[
    "mcq",
    "multi_select",
    "true_false",
    "short_answer",
    "numerical",
    "drag_drop",
    "matching",
    "label_diagram",
    "interactive_problem",
    "spoken_answer",
]

VideoInteractionTypeLiteral = Literal[
    "hotspot",
    "clickable_object",
    "mcq",
    "drag_drop",
    "annotation",
    "overlay_2d",
    "overlay_3d",
    "chapter_marker",
]


class StrictInput(BaseModel):
    model_config = ConfigDict(extra="forbid")


# --- Auth & Profiles ---
class RegisterParentRequest(StrictInput):
    email: EmailStr
    username: str = Field(min_length=3, max_length=60, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=2, max_length=100)
    preferred_language: LanguageCode = "en"


class RegisterTeacherRequest(StrictInput):
    email: EmailStr
    username: str = Field(min_length=3, max_length=60, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=2, max_length=100)
    specialization: str = Field(default="Science & Mathematics", min_length=2, max_length=140)
    preferred_language: LanguageCode = "en"


class RegisterStudentWithConsentRequest(StrictInput):
    """Child registration requiring parent guardian email & explicit parental consent declaration."""
    username: str = Field(min_length=3, max_length=60, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=6, max_length=128)
    display_name: str = Field(min_length=2, max_length=80)
    grade: int = Field(ge=1, le=12, default=5)
    age_years: int = Field(ge=5, le=18, default=10)
    curriculum_code: Literal["CBSE", "KERALA_STATE"] = "CBSE"
    preferred_language: LanguageCode = "en"
    parent_email: EmailStr
    parent_display_name: str = Field(min_length=2, max_length=100)
    parent_password: str = Field(min_length=8, max_length=128)
    parental_consent_accepted: bool


class LoginRequest(StrictInput):
    identifier: str = Field(min_length=2, max_length=255)  # username or email
    password: str = Field(min_length=4, max_length=128)


class UpdatePreferencesRequest(StrictInput):
    preferred_language: Optional[LanguageCode] = None
    curriculum_code: Optional[Literal["CBSE", "KERALA_STATE"]] = None
    grade: Optional[int] = Field(default=None, ge=1, le=12)
    low_perf_3d_fallback: Optional[bool] = None
    high_contrast: Optional[bool] = None
    large_text_mode: Optional[bool] = None


# --- Parent Child Management & DPDP Privacy ---
class CreateChildByParentRequest(StrictInput):
    username: str = Field(min_length=3, max_length=60, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=6, max_length=128)
    display_name: str = Field(min_length=2, max_length=80)
    grade: int = Field(ge=1, le=12, default=5)
    age_years: int = Field(ge=5, le=18, default=10)
    curriculum_code: Literal["CBSE", "KERALA_STATE"] = "CBSE"
    preferred_language: LanguageCode = "en"
    daily_limit_minutes: int = Field(default=60, ge=15, le=240)
    microphone_allowed: bool = True
    ai_tutor_allowed: bool = True
    consent_granted: bool = True


class UpdateChildControlsRequest(StrictInput):
    preferred_language: Optional[LanguageCode] = None
    grade: Optional[int] = Field(default=None, ge=1, le=12)
    curriculum_code: Optional[Literal["CBSE", "KERALA_STATE"]] = None
    daily_limit_minutes: Optional[int] = Field(default=None, ge=15, le=240)
    microphone_allowed: Optional[bool] = None
    ai_tutor_allowed: Optional[bool] = None
    low_perf_3d_fallback: Optional[bool] = None
    high_contrast: Optional[bool] = None


class UpdateConsentRequest(StrictInput):
    consent_type: Literal["account_creation", "ai_tutor", "voice_microphone", "progress_analytics"]
    granted: bool


# --- Courses, Classes, Lessons & Scenes ---
class CreateCourseRequest(StrictInput):
    curriculum_code: Literal["CBSE", "KERALA_STATE"]
    subject_id: str
    grade: int = Field(ge=1, le=12)
    title_en: str = Field(min_length=3, max_length=200)
    title_ml: str = Field(default="", max_length=200)
    description: str = Field(default="", max_length=1500)


class CreateClassRequest(StrictInput):
    curriculum_code: Literal["CBSE", "KERALA_STATE"]
    name: str = Field(min_length=2, max_length=140)
    grade: int = Field(ge=1, le=12)


class EnrolClassRequest(StrictInput):
    invite_code: str = Field(min_length=4, max_length=24)


class ScenePayload(StrictInput):
    scene_key: str = Field(min_length=2, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")
    scene_type: SceneTypeLiteral
    title: str = Field(min_length=1, max_length=220)
    learning_objective: str = Field(default="", max_length=500)
    narration_text: str = Field(default="", max_length=4000)
    content_json: Dict[str, Any] = Field(default_factory=dict)
    teacher_instructions_json: Dict[str, Any] = Field(default_factory=dict)
    interactions_json: List[Dict[str, Any]] = Field(default_factory=list)
    visual_actions_json: List[Dict[str, Any]] = Field(default_factory=list)


class QuestionPayload(StrictInput):
    question_type: QuestionTypeLiteral
    concept_tag: str = Field(min_length=2, max_length=100)
    prompt_text: str = Field(min_length=3, max_length=1500)
    difficulty: Literal["foundation", "standard", "challenge"] = "standard"
    language: LanguageCode = "en"
    options_json: List[Dict[str, Any]] = Field(default_factory=list)
    correct_answer_json: Dict[str, Any]
    hints_json: List[str] = Field(default_factory=list, max_length=5)
    explanation_text: str = Field(default="", max_length=1500)
    points: int = Field(default=10, ge=1, le=100)
    scene_key: Optional[str] = None


class CreateOrUpdateLessonRequest(StrictInput):
    title: str = Field(min_length=3, max_length=220)
    title_ml: str = Field(default="", max_length=220)
    summary: str = Field(default="", max_length=2000)
    curriculum_code: Literal["CBSE", "KERALA_STATE"]
    subject_id: str
    chapter_id: Optional[str] = None
    course_id: Optional[str] = None
    language: LanguageCode = "en"
    grade: int = Field(ge=1, le=12, default=5)
    difficulty: Literal["foundation", "standard", "challenge"] = "standard"
    estimated_minutes: int = Field(default=15, ge=3, le=120)
    learning_objectives: List[str] = Field(default_factory=list, max_length=10)
    primary_video_asset_id: Optional[str] = None
    scenes: List[ScenePayload] = Field(min_length=1, max_length=30)
    questions: List[QuestionPayload] = Field(default_factory=list, max_length=40)
    change_notes: str = Field(default="Teacher edit", max_length=500)


class LessonStatusTransitionRequest(StrictInput):
    target_status: Literal["draft", "in_review", "published", "unpublished", "archived"]
    review_notes: str = Field(default="", max_length=500)


# --- Progress & Assessments ---
class ProgressSyncRequest(StrictInput):
    current_scene_index: int = Field(ge=0, le=100)
    completed_scene_id: Optional[str] = None
    completed_video_interaction_id: Optional[str] = None
    saved_answers_patch: Dict[str, Any] = Field(default_factory=dict)
    time_spent_delta_seconds: int = Field(default=0, ge=0, le=600)
    last_video_position_ms: Optional[int] = Field(default=None, ge=0)


class SubmitAnswerRequest(StrictInput):
    question_id: str
    lesson_id: Optional[str] = None
    scene_id: Optional[str] = None
    assessment_id: Optional[str] = None
    video_interaction_id: Optional[str] = None
    submitted_answer: Dict[str, Any]
    hints_used: int = Field(default=0, ge=0, le=10)
    response_time_ms: int = Field(default=0, ge=0, le=600000)


class CreateAssessmentRequest(StrictInput):
    subject_id: str
    lesson_id: Optional[str] = None
    class_id: Optional[str] = None
    title: str = Field(min_length=3, max_length=200)
    assessment_kind: Literal["scene_check", "lesson_quiz", "chapter_assessment", "video_check"] = "lesson_quiz"
    passing_score_pct: int = Field(default=70, ge=10, le=100)
    questions: List[QuestionPayload] = Field(min_length=1, max_length=30)


# --- Interactive Video Authoring ---
class VideoInteractionInput(StrictInput):
    id: Optional[str] = None
    timestamp_ms: int = Field(ge=0, le=14400000)
    duration_ms: int = Field(default=5000, ge=500, le=120000)
    pause_on_trigger: bool = True
    interaction_type: VideoInteractionTypeLiteral
    title: str = Field(min_length=1, max_length=200)
    payload_json: Dict[str, Any] = Field(default_factory=dict)
    question: Optional[QuestionPayload] = None


class SaveVideoTimelineRequest(StrictInput):
    media_asset_id: str
    interactions: List[VideoInteractionInput] = Field(max_length=100)


# --- AI Lesson Generation Studio ---
class GenerateLessonRequest(StrictInput):
    topic: str = Field(min_length=3, max_length=180)
    grade: int = Field(ge=1, le=12, default=5)
    curriculum_code: Literal["CBSE", "KERALA_STATE"] = "CBSE"
    subject_id: str
    chapter_id: Optional[str] = None
    learning_objectives: List[str] = Field(min_length=1, max_length=6)
    language: LanguageCode = "en"
    duration_minutes: int = Field(default=15, ge=5, le=60)
    difficulty: Literal["foundation", "standard", "challenge"] = "standard"


# --- AI Tutor ---
class StartTutorSessionRequest(StrictInput):
    lesson_id: Optional[str] = None
    current_scene_id: Optional[str] = None
    language: LanguageCode = "en"
    mode: Literal["text", "voice_stream"] = "text"


class TutorTurnRequest(StrictInput):
    message: str = Field(min_length=1, max_length=1500)
    modality: Literal["text", "voice"] = "text"
    current_scene_id: Optional[str] = None
    intent_hint: Optional[Literal["ask", "simplify", "another_example", "hint", "answer"]] = None


class SynthesizeSpeechRequest(StrictInput):
    text: str = Field(min_length=2, max_length=1200)
    language: LanguageCode = "en"
    voice: Optional[str] = Field(default=None, max_length=64)
    speed: float = Field(default=1.0, ge=0.75, le=1.4)


class RegisterAdminRequest(StrictInput):
    email: EmailStr
    username: str = Field(min_length=3, max_length=48, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=2, max_length=100)
    admin_invite_code: str = Field(default="", max_length=128)
    preferred_language: LanguageCode = "en"


CurriculumCode = Literal["CBSE", "KERALA_STATE"]


class AdminCreateSubjectRequest(StrictInput):
    curriculum_code: CurriculumCode
    code: str = Field(min_length=2, max_length=40)
    grade: int = Field(ge=1, le=12)
    name_en: str = Field(min_length=2, max_length=140)
    name_ml: str = Field(default="", max_length=140)
    icon_key: str = Field(default="book-open", max_length=40)
    color_token: str = Field(default="amber", max_length=40)


class AdminCreateChapterRequest(StrictInput):
    subject_id: str
    order_index: int = Field(default=1, ge=1, le=100)
    title_en: str = Field(min_length=2, max_length=200)
    title_ml: str = Field(default="", max_length=200)
    summary_en: str = Field(default="", max_length=1000)
    summary_ml: str = Field(default="", max_length=1000)
    approved_facts: List[str] = Field(default_factory=list, max_length=30)


class AdminCourseUpsertRequest(StrictInput):
    curriculum_code: CurriculumCode
    subject_id: str
    grade: int = Field(ge=1, le=12)
    title_en: str = Field(min_length=3, max_length=200)
    title_ml: str = Field(default="", max_length=200)
    description: str = Field(default="", max_length=2000)
    status: Literal["draft", "published", "archived"] = "published"


class AdminSceneInput(StrictInput):
    scene_type: str = Field(default="introduction", max_length=40)
    title: str = Field(min_length=2, max_length=200)
    learning_objective: str = Field(default="", max_length=500)
    narration_text: str = Field(default="", max_length=3000)
    body_text: str = Field(default="", max_length=3000)
    formula_latex: str = Field(default="", max_length=500)
    diagram_id: Optional[str] = None
    asset_3d_id: Optional[str] = None
    key_terms: List[Dict[str, str]] = Field(default_factory=list, max_length=12)


class AdminCreateLessonRequest(StrictInput):
    curriculum_code: CurriculumCode
    subject_id: str
    course_id: Optional[str] = None
    chapter_id: Optional[str] = None
    title: str = Field(min_length=3, max_length=220)
    title_ml: str = Field(default="", max_length=220)
    summary: str = Field(default="", max_length=2000)
    language: LanguageCode = "en"
    grade: int = Field(ge=1, le=12)
    difficulty: Literal["foundation", "standard", "challenge"] = "standard"
    estimated_minutes: int = Field(default=12, ge=3, le=120)
    status: Literal["draft", "published", "archived"] = "published"
    learning_objectives: List[str] = Field(default_factory=list, max_length=12)
    scenes: List[AdminSceneInput] = Field(min_length=1, max_length=25)


class AdminPatchLessonRequest(StrictInput):
    course_id: Optional[str] = None
    status: Optional[Literal["draft", "published", "archived"]] = None
    title: Optional[str] = Field(default=None, min_length=3, max_length=220)
    title_ml: Optional[str] = Field(default=None, max_length=220)
    summary: Optional[str] = Field(default=None, max_length=2000)


class AdminCreateQuestionRequest(StrictInput):
    subject_id: str
    lesson_id: Optional[str] = None
    scene_id: Optional[str] = None
    question_type: Literal["mcq", "true_false", "numerical", "short_answer"] = "mcq"
    language: LanguageCode = "en"
    difficulty: Literal["foundation", "standard", "challenge"] = "standard"
    concept_tag: str = Field(min_length=2, max_length=80)
    prompt_text: str = Field(min_length=4, max_length=1000)
    options: List[Dict[str, Any]] = Field(default_factory=list)
    correct_answer: Dict[str, Any]
    hints: List[str] = Field(default_factory=list, max_length=5)
    explanation_text: str = Field(default="", max_length=1000)
    points: int = Field(default=10, ge=1, le=100)


class AdminToggleUserActiveRequest(StrictInput):
    is_active: bool


class TranslateNarrationRequest(StrictInput):
    texts: List[str] = Field(min_length=1, max_length=40)
    target_language: LanguageCode
