"""Deterministic server-side grading for all 10 question types and evidence-based mastery computation."""
from typing import Any, Dict, List, Tuple

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import LearningState, Question, StudentAttempt, utcnow


def _norm_str(val: Any) -> str:
    return " ".join(str(val or "").strip().lower().split())


def grade_question_submission(
    question: Question,
    submitted: Dict[str, Any],
    hints_used: int = 0,
) -> Tuple[bool, float, str, str]:
    """Return (is_correct, score_awarded, feedback_text, misconception_note)."""
    qtype = question.question_type
    expected = question.correct_answer_json or {}
    is_correct = False
    misconception = ""

    if qtype == "mcq":
        sub_val = _norm_str(submitted.get("selected_id") or submitted.get("value"))
        exp_val = _norm_str(expected.get("selected_id") or expected.get("value"))
        is_correct = bool(sub_val and sub_val == exp_val)
        if not is_correct:
            misconception = expected.get("misconceptions", {}).get(sub_val, "distractor_selected")

    elif qtype == "multi_select":
        sub_list = sorted({_norm_str(x) for x in (submitted.get("selected_ids") or []) if x})
        exp_list = sorted({_norm_str(x) for x in (expected.get("selected_ids") or []) if x})
        is_correct = bool(exp_list and sub_list == exp_list)
        if not is_correct:
            misconception = "incomplete_or_extra_selections"

    elif qtype == "true_false":
        sub_bool = submitted.get("value")
        if isinstance(sub_bool, str):
            sub_bool = sub_bool.strip().lower() in ("true", "1", "yes")
        exp_bool = bool(expected.get("value"))
        is_correct = sub_bool is exp_bool

    elif qtype in ("short_answer", "spoken_answer"):
        sub_text = _norm_str(submitted.get("text") or submitted.get("transcript") or submitted.get("value"))
        accepted: List[str] = [_norm_str(a) for a in (expected.get("accepted_answers") or [])]
        keywords: List[str] = [_norm_str(k) for k in (expected.get("required_keywords") or [])]
        if accepted and sub_text in accepted:
            is_correct = True
        elif keywords and all(kw in sub_text for kw in keywords):
            is_correct = True
        elif expected.get("value") and _norm_str(expected.get("value")) == sub_text:
            is_correct = True
        else:
            misconception = "missing_key_concept_terms"

    elif qtype == "numerical":
        try:
            sub_num = float(submitted.get("value"))
            exp_num = float(expected.get("value"))
            tolerance = float(expected.get("tolerance", 0.01))
            is_correct = abs(sub_num - exp_num) <= tolerance
            if not is_correct:
                misconception = "numerical_calculation_error"
        except (TypeError, ValueError):
            is_correct = False
            misconception = "non_numeric_input"

    elif qtype == "drag_drop":
        # Supports ordered sequence ["evaporation", "condensation", ...] or zone mapping {"item1": "zoneA"}
        if "ordered_ids" in expected:
            sub_ord = [str(x) for x in (submitted.get("ordered_ids") or [])]
            exp_ord = [str(x) for x in expected["ordered_ids"]]
            is_correct = sub_ord == exp_ord
        else:
            sub_map = {str(k): str(v) for k, v in (submitted.get("placements") or {}).items()}
            exp_map = {str(k): str(v) for k, v in (expected.get("placements") or {}).items()}
            is_correct = bool(exp_map and sub_map == exp_map)
        if not is_correct:
            misconception = "sequence_or_category_mismatch"

    elif qtype in ("matching", "label_diagram"):
        sub_pairs = {str(k): _norm_str(v) for k, v in (submitted.get("pairs") or {}).items()}
        exp_pairs = {str(k): _norm_str(v) for k, v in (expected.get("pairs") or {}).items()}
        is_correct = bool(exp_pairs and sub_pairs == exp_pairs)
        if not is_correct:
            misconception = "diagram_or_pair_mislabeling"

    elif qtype == "interactive_problem":
        sub_state = submitted.get("target_state") or {}
        exp_state = expected.get("target_state") or {}
        is_correct = bool(exp_state) and all(
            str(sub_state.get(k)) == str(v) for k, v in exp_state.items()
        )
        if not is_correct:
            misconception = "simulation_goal_not_reached"

    hint_penalty_factor = max(0.5, 1.0 - 0.15 * min(hints_used, 3))
    score = round(question.points * hint_penalty_factor, 2) if is_correct else 0.0

    if is_correct:
        feedback = question.explanation_text or "Correct! You applied the concept accurately."
    else:
        first_hint = (question.hints_json[0] if question.hints_json else "")
        base_msg = "Not quite right yet. Check your reasoning carefully."
        feedback = f"{base_msg} Hint: {first_hint}".strip() if first_hint else (
            question.explanation_text or base_msg
        )

    return is_correct, score, feedback, misconception


def compute_deterministic_mastery_status(
    correct_attempts: int,
    incorrect_attempts: int,
    consecutive_correct: int,
    hints_used_total: int,
) -> Tuple[str, float]:
    """Evidence-only mastery rubric. Never set arbitrarily by an LLM."""
    total = correct_attempts + incorrect_attempts
    if total == 0:
        return "unassessed", 0.0
    accuracy = round((correct_attempts / total) * 100.0, 1)

    if correct_attempts >= 3 and accuracy >= 80.0 and consecutive_correct >= 2 and hints_used_total <= total:
        return "mastered", accuracy
    if correct_attempts >= 2 and accuracy >= 70.0:
        return "proficient", accuracy
    if accuracy >= 40.0:
        return "developing", accuracy
    return "needs_practice", accuracy


def update_student_learning_state(
    db: Session,
    *,
    student_id: str,
    subject_id: str,
    concept_tag: str,
    is_correct: bool,
    hints_used: int,
) -> LearningState:
    state = db.scalar(
        select(LearningState).where(
            LearningState.student_id == student_id,
            LearningState.subject_id == subject_id,
            LearningState.concept_tag == concept_tag,
        )
    )
    if not state:
        state = LearningState(
            student_id=student_id,
            subject_id=subject_id,
            concept_tag=concept_tag,
        )
        db.add(state)
        db.flush()

    if is_correct:
        state.correct_attempts += 1
        state.consecutive_correct += 1
    else:
        state.incorrect_attempts += 1
        if state.consecutive_correct == 0 and state.incorrect_attempts >= 2:
            state.repeated_mistakes_count += 1
        state.consecutive_correct = 0

    state.hints_used_total += hints_used
    status_label, acc = compute_deterministic_mastery_status(
        state.correct_attempts,
        state.incorrect_attempts,
        state.consecutive_correct,
        state.hints_used_total,
    )
    state.mastery_status = status_label
    state.evidence_accuracy_pct = acc
    state.last_assessed_at = utcnow()
    return state
