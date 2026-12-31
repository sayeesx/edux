"""Strict allowlisted Safe AI Visual Action schemas and server-side validator.

No arbitrary JavaScript, HTML, CSS, or unapproved asset identifiers are ever accepted.
"""
from typing import Annotated, Any, Dict, List, Literal, Optional, Tuple, Union

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, ValidationError

APPROVED_DIAGRAM_IDS = frozenset(
    {
        "water-cycle",
        "photosynthesis",
        "human-digestive-system",
        "fraction-bars",
        "number-line",
        "kerala-rivers-map",
        "electric-circuit",
        "plant-parts",
        "food-chain",
        "states-of-matter",
        "function-machine",
        "logic-gates",
        "leaf-cross-section-lab",
        "water-transport-pathway",
        "sunlight-absorption-spectrum",
        "stomata-gas-exchange",
        "light-dependent-reactions",
        "calvin-cycle-stroma",
        "glucose-metabolic-fate",
        "limiting-factors-sim",
        "complete-photosynthesis-journey",
        "ncert-starch-koh-lab",
        "ncert-early-experiments-lab",
        "ncert-chloroplast-alignment-lab",
        "ncert-lhc-photosystems-lab",
        "ncert-c4-kranz-lab",
        "ncert-photorespiration-lab",
        "toy-joy-shapes-craft",
        "toy-joy-rocket-engine",
        "toy-joy-sort-properties",
        "toy-joy-dice-builder",
        "toy-joy-board-game",
        "motion-time-speed-lab",
        "motion-time-history-lab",
        "motion-time-pendulum-lab",
        "motion-time-cutaway-lab",
        "motion-time-graph-lab",
        "mech-kbd-switch-lab",
        "mech-kbd-stems-lab",
        "mech-kbd-matrix-lab",
        "mech-kbd-cutaway-lab",
        "mech-kbd-debounce-lab",
    }
)

APPROVED_3D_SCENE_IDS = frozenset(
    {
        "solar-system",
        "water-cycle-3d",
        "human-heart",
        "plant-cell",
        "geometry-solids",
        "molecule-h2o",
        "simple-lever",
        "earth-layers",
        "function-machine-3d",
        "living-plant",
        "plant-water-transport",
        "leaf-cross-section",
        "chloroplast-3d",
        "stomata-closeup",
        "thylakoid-reactions",
    }
)

PERMITTED_ACTIONS = frozenset(
    {
        "show_diagram",
        "show_formula",
        "draw_shape",
        "highlight_object",
        "move_object",
        "rotate_object",
        "change_parameter",
        "show_3d_scene",
        "animate_process",
        "add_annotation",
        "ask_question",
        "show_hint",
        "check_answer",
        "next_scene",
    }
)


class _StrictActionBase(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ShowDiagramAction(_StrictActionBase):
    action: Literal["show_diagram"] = "show_diagram"
    diagram_id: Literal[
        "water-cycle",
        "photosynthesis",
        "human-digestive-system",
        "fraction-bars",
        "number-line",
        "kerala-rivers-map",
        "electric-circuit",
        "plant-parts",
        "food-chain",
        "states-of-matter",
        "function-machine",
        "logic-gates",
        "leaf-cross-section-lab",
        "water-transport-pathway",
        "sunlight-absorption-spectrum",
        "stomata-gas-exchange",
        "light-dependent-reactions",
        "calvin-cycle-stroma",
        "glucose-metabolic-fate",
        "limiting-factors-sim",
        "complete-photosynthesis-journey",
        "ncert-starch-koh-lab",
        "ncert-early-experiments-lab",
        "ncert-chloroplast-alignment-lab",
        "ncert-lhc-photosystems-lab",
        "ncert-c4-kranz-lab",
        "ncert-photorespiration-lab",
        "toy-joy-shapes-craft",
        "toy-joy-rocket-engine",
        "toy-joy-sort-properties",
        "toy-joy-dice-builder",
        "toy-joy-board-game",
        "motion-time-speed-lab",
        "motion-time-history-lab",
        "motion-time-pendulum-lab",
        "motion-time-cutaway-lab",
        "motion-time-graph-lab",
        "mech-kbd-switch-lab",
        "mech-kbd-stems-lab",
        "mech-kbd-matrix-lab",
        "mech-kbd-cutaway-lab",
        "mech-kbd-debounce-lab",
    ]
    title: str = Field(min_length=1, max_length=140)
    visible_layers: List[str] = Field(default_factory=list, max_length=12)


class ShowFormulaAction(_StrictActionBase):
    action: Literal["show_formula"] = "show_formula"
    latex: str = Field(min_length=1, max_length=240)
    label: str = Field(min_length=1, max_length=140)
    steps: List[str] = Field(default_factory=list, max_length=8)


class DrawShapeAction(_StrictActionBase):
    action: Literal["draw_shape"] = "draw_shape"
    shape_id: str = Field(min_length=1, max_length=60, pattern=r"^[a-zA-Z0-9_-]+$")
    shape_kind: Literal["circle", "rectangle", "arrow", "line", "triangle"]
    x: float = Field(ge=0.0, le=1000.0)
    y: float = Field(ge=0.0, le=600.0)
    width: float = Field(default=120.0, ge=4.0, le=800.0)
    height: float = Field(default=80.0, ge=4.0, le=600.0)
    color: Literal["teal", "amber", "emerald", "blue", "rose", "slate"] = "teal"
    label: str = Field(default="", max_length=80)


class HighlightObjectAction(_StrictActionBase):
    action: Literal["highlight_object"] = "highlight_object"
    target_id: str = Field(min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")
    color: Literal["amber", "emerald", "teal", "rose", "blue"] = "amber"
    pulse: bool = True


class MoveObjectAction(_StrictActionBase):
    action: Literal["move_object"] = "move_object"
    target_id: str = Field(min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")
    x: float = Field(ge=-500.0, le=1000.0)
    y: float = Field(ge=-500.0, le=600.0)
    z: float = Field(default=0.0, ge=-50.0, le=50.0)


class RotateObjectAction(_StrictActionBase):
    action: Literal["rotate_object"] = "rotate_object"
    target_id: str = Field(min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")
    rx_deg: float = Field(default=0.0, ge=-360.0, le=360.0)
    ry_deg: float = Field(default=45.0, ge=-360.0, le=360.0)
    rz_deg: float = Field(default=0.0, ge=-360.0, le=360.0)


class ChangeParameterAction(_StrictActionBase):
    action: Literal["change_parameter"] = "change_parameter"
    parameter_key: str = Field(min_length=1, max_length=60, pattern=r"^[a-zA-Z0-9_-]+$")
    value: Union[float, int, str, bool]
    unit: str = Field(default="", max_length=24)


class Show3DSceneAction(_StrictActionBase):
    action: Literal["show_3d_scene"] = "show_3d_scene"
    asset_id: Literal[
        "solar-system",
        "water-cycle-3d",
        "human-heart",
        "plant-cell",
        "geometry-solids",
        "molecule-h2o",
        "simple-lever",
        "earth-layers",
        "function-machine-3d",
        "living-plant",
        "plant-water-transport",
        "leaf-cross-section",
        "chloroplast-3d",
        "stomata-closeup",
        "thylakoid-reactions",
    ]
    focus_part: Optional[str] = Field(default=None, max_length=60)
    hidden_parts: List[str] = Field(default_factory=list, max_length=10)
    show_labels: bool = True


class AnimateProcessAction(_StrictActionBase):
    action: Literal["animate_process"] = "animate_process"
    process_id: str = Field(min_length=1, max_length=60, pattern=r"^[a-zA-Z0-9_-]+$")
    step_index: int = Field(default=0, ge=0, le=20)
    speed: float = Field(default=1.0, ge=0.25, le=3.0)
    playing: bool = True


class AddAnnotationAction(_StrictActionBase):
    action: Literal["add_annotation"] = "add_annotation"
    annotation_id: str = Field(min_length=1, max_length=60, pattern=r"^[a-zA-Z0-9_-]+$")
    text: str = Field(min_length=1, max_length=180)
    x: float = Field(ge=0.0, le=1000.0)
    y: float = Field(ge=0.0, le=600.0)
    anchor_target_id: Optional[str] = Field(default=None, max_length=80)


class AskQuestionAction(_StrictActionBase):
    action: Literal["ask_question"] = "ask_question"
    prompt: str = Field(min_length=3, max_length=300)
    options: List[str] = Field(default_factory=list, max_length=6)
    concept_tag: str = Field(default="general", max_length=80)


class ShowHintAction(_StrictActionBase):
    action: Literal["show_hint"] = "show_hint"
    hint_text: str = Field(min_length=3, max_length=260)
    level: int = Field(default=1, ge=1, le=3)


class CheckAnswerAction(_StrictActionBase):
    action: Literal["check_answer"] = "check_answer"
    is_correct: bool
    feedback: str = Field(min_length=2, max_length=280)


class NextSceneAction(_StrictActionBase):
    action: Literal["next_scene"] = "next_scene"
    reason: str = Field(default="concept_completed", max_length=120)


SafeVisualAction = Annotated[
    Union[
        ShowDiagramAction,
        ShowFormulaAction,
        DrawShapeAction,
        HighlightObjectAction,
        MoveObjectAction,
        RotateObjectAction,
        ChangeParameterAction,
        Show3DSceneAction,
        AnimateProcessAction,
        AddAnnotationAction,
        AskQuestionAction,
        ShowHintAction,
        CheckAnswerAction,
        NextSceneAction,
    ],
    Field(discriminator="action"),
]

_visual_action_adapter = TypeAdapter(SafeVisualAction)


def validate_visual_actions(
    raw_actions: List[Dict[str, Any]],
) -> Tuple[List[Dict[str, Any]], List[str]]:
    """Validate a list of proposed visual actions against the strict allowlist.

    Returns (validated_actions_dicts, rejection_errors).
    Unknown or malformed actions are strictly rejected and logged.
    """
    valid: List[Dict[str, Any]] = []
    errors: List[str] = []

    for idx, item in enumerate(raw_actions[:10]):  # cap actions per turn
        if not isinstance(item, dict):
            errors.append(f"Action[{idx}] is not an object")
            continue
        action_name = item.get("action")
        if action_name not in PERMITTED_ACTIONS:
            errors.append(f"Action[{idx}] '{action_name}' is not in allowlist")
            continue
        try:
            parsed = _visual_action_adapter.validate_python(item)
            valid.append(parsed.model_dump())
        except ValidationError as exc:
            errors.append(f"Action[{idx}] '{action_name}' failed schema validation: {exc.errors()[0]['msg']}")
    return valid, errors
