"""Pydantic schemas for the FERN-inspired Educational Documentary Production Engine."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field

DocumentaryFormatLiteral = Literal[
    "blender_3d",
    "motion_graphics",
    "animated_typography",
    "scientific_diagram",
    "interactive_simulation",
    "map_timeline",
    "historical_reconstruction",
    "documentary_plate",
    "data_visualisation",
]

TransitionLiteral = Literal[
    "cut_the_curve",
    "zoom_through",
    "shutter_cut",
    "dissolve",
]

LanguageLiteral = Literal["en", "ml"]


class CreateDocumentaryProjectRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    lesson_id: Optional[str] = None
    course_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=240)
    subject_name: str = Field(default="Biology", min_length=2, max_length=140)
    topic: str = Field(min_length=3, max_length=240)
    curriculum_code: str = Field(default="CBSE", max_length=40)
    grade: int = Field(default=11, ge=1, le=12)
    language: LanguageLiteral = "en"
    voice_id: str = Field(default="af_heart", max_length=80)
    auto_generate_script: bool = True
    start_render: bool = False


class UpdateDocumentarySceneRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Optional[str] = Field(default=None, min_length=2, max_length=220)
    narrative_role: Optional[str] = Field(default=None, max_length=48)
    visual_format: Optional[DocumentaryFormatLiteral] = None
    narration_text: Optional[str] = Field(default=None, max_length=2000)
    narration_language: Optional[LanguageLiteral] = None
    voice_id: Optional[str] = Field(default=None, max_length=80)
    speech_speed: Optional[float] = Field(default=None, ge=0.75, le=1.35)
    visual_direction: Optional[str] = Field(default=None, max_length=2000)
    animation_instructions: Optional[str] = Field(default=None, max_length=2000)
    sound_design_instructions: Optional[str] = Field(default=None, max_length=1000)
    on_screen_text_json: Optional[Dict[str, Any]] = None
    asset_config_json: Optional[Dict[str, Any]] = None
    knowledge_check_json: Optional[Dict[str, Any]] = None
    textbook_note_json: Optional[Dict[str, Any]] = None
    duration_ms: Optional[int] = Field(default=None, ge=2500, le=90000)
    transition_type: Optional[TransitionLiteral] = None
    transition_ms: Optional[int] = Field(default=None, ge=150, le=1500)
    scientific_verified: Optional[bool] = None
    scientific_notes: Optional[str] = Field(default=None, max_length=1000)


class ReorderDocumentaryScenesRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scene_ids: List[str] = Field(min_length=1)


class ReviewDocumentaryAccuracyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scientific_review_approved: bool
    scientific_review_notes: str = Field(default="", max_length=2000)


class TriggerRenderRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    width: int = Field(default=1280, ge=640, le=1920)
    height: int = Field(default=720, ge=360, le=1080)
    fps: int = Field(default=24, ge=15, le=60)
    use_blender_3d: bool = True
    force_rerender_all: bool = False
