"""Adaptive Pedagogical Teaching Engine powered by Bayesian Knowledge Tracing (BKT).

Computes a student's real-time concept mastery probability P(L), diagnoses active
misconceptions from recent graded attempts, classifies their Zone of Proximal Development
(ZPD), and outputs an exact pedagogical strategy + scaffolding directive for the AI Teacher.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional


@dataclass
class ConceptObservation:
    concept_tag: str
    mastery_status: str
    correct_attempts: int
    incorrect_attempts: int
    consecutive_correct: int
    repeated_mistakes_count: int
    hints_used_total: int
    evidence_accuracy_pct: float


@dataclass
class AttemptObservation:
    concept_tag: str
    is_correct: bool
    misconception_note: str = ""
    hints_used: int = 0
    response_time_ms: int = 0


@dataclass
class AdaptiveTeachingPlan:
    mastery_probability: float  # 0.0 to 1.0 (BKT posterior P(L))
    mastery_pct: int  # 0 to 100
    zpd_band: str  # "remediate" | "scaffold" | "challenge" | "extend"
    pedagogy_strategy: str  # "worked_example" | "concrete_analogy" | "visual_decompose" | "socratic_probe" | "transfer_challenge"
    recommended_difficulty: str  # "foundation" | "standard" | "challenge"
    strategy_label: str
    teaching_directive: str
    active_misconceptions: List[str] = field(default_factory=list)
    weak_concepts: List[str] = field(default_factory=list)
    strong_concepts: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "mastery_probability": self.mastery_probability,
            "mastery_pct": self.mastery_pct,
            "zpd_band": self.zpd_band,
            "pedagogy_strategy": self.pedagogy_strategy,
            "recommended_difficulty": self.recommended_difficulty,
            "strategy_label": self.strategy_label,
            "teaching_directive": self.teaching_directive,
            "active_misconceptions": self.active_misconceptions,
            "weak_concepts": self.weak_concepts,
            "strong_concepts": self.strong_concepts,
        }


def update_bkt_mastery(
    prior: float,
    is_correct: bool,
    *,
    p_transit: float = 0.18,
    p_slip: float = 0.10,
    p_guess: float = 0.22,
) -> float:
    """Single-step Bayesian Knowledge Tracing posterior update P(L_t | obs)."""
    p = max(0.02, min(0.98, prior))
    if is_correct:
        num = p * (1.0 - p_slip)
        den = num + (1.0 - p) * p_guess
    else:
        num = p * p_slip
        den = num + (1.0 - p) * (1.0 - p_guess)
    posterior = num / max(den, 1e-9)
    updated = posterior + (1.0 - posterior) * p_transit
    return round(max(0.02, min(0.99, updated)), 4)


def compute_adaptive_teaching_plan(
    learning_states: List[ConceptObservation],
    recent_attempts: List[AttemptObservation],
    *,
    intent_hint: Optional[str] = None,
    p_init: float = 0.28,
) -> AdaptiveTeachingPlan:
    """Compute evidence-based BKT mastery, misconception targets, and adaptive teacher strategy."""
    # Start from historical evidence across concept states
    p_mastery = p_init
    weak_concepts: List[str] = []
    strong_concepts: List[str] = []
    max_repeated_mistakes = 0
    max_consecutive_correct = 0

    for st in learning_states:
        max_repeated_mistakes = max(max_repeated_mistakes, st.repeated_mistakes_count)
        max_consecutive_correct = max(max_consecutive_correct, st.consecutive_correct)
        if st.mastery_status in ("needs_practice", "developing"):
            weak_concepts.append(st.concept_tag)
        elif st.mastery_status in ("proficient", "mastered"):
            strong_concepts.append(st.concept_tag)

    # Replay recent graded attempts in chronological order through BKT
    chronological = list(reversed(recent_attempts))
    for att in chronological:
        p_mastery = update_bkt_mastery(p_mastery, att.is_correct)
        # Heavy hint dependence dampens mastery slightly so teacher keeps scaffolding
        if att.is_correct and att.hints_used >= 2:
            p_mastery = max(0.15, round(p_mastery - 0.06, 4))

    # Blend with stored evidence accuracy when no recent attempts in window
    if not chronological and learning_states:
        avg_acc = sum(s.evidence_accuracy_pct for s in learning_states) / len(learning_states)
        p_mastery = round(max(0.12, min(0.95, avg_acc / 100.0)), 4)

    active_misconceptions: List[str] = []
    for att in recent_attempts:
        note = (att.misconception_note or "").strip()
        if not att.is_correct and note and note not in active_misconceptions:
            active_misconceptions.append(note.replace("_", " "))
        if len(active_misconceptions) >= 3:
            break

    # Zone of Proximal Development & Pedagogical Strategy Selection
    if intent_hint == "simplify" or p_mastery < 0.35 or max_repeated_mistakes >= 2:
        zpd = "remediate"
        diff = "foundation"
        if active_misconceptions:
            strategy = "worked_example"
            label = "Guided Worked Example"
            directive = (
                f"Learner is struggling (BKT mastery {int(p_mastery * 100)}%) with misconception: "
                f"'{active_misconceptions[0]}'. Immediately show a concrete step-by-step worked example "
                "using an everyday analogy and a visual diagram/formula before asking a tiny confidence-building check."
            )
        else:
            strategy = "concrete_analogy"
            label = "Concrete Everyday Analogy"
            directive = (
                f"Learner is building foundations (BKT mastery {int(p_mastery * 100)}%). "
                "Simplify terminology, ground the idea in one vivid everyday Indian analogy, "
                "and trigger a visual diagram or parameter change to make it tangible."
            )
    elif intent_hint == "hint" or p_mastery < 0.65:
        zpd = "scaffold"
        diff = "standard"
        strategy = "visual_decompose"
        label = "Visual Scaffolding"
        directive = (
            f"Learner is developing mastery (BKT {int(p_mastery * 100)}%). "
            "Break the concept into 2 bite-sized visual steps, highlight the key object on the canvas, "
            "and nudge the learner to complete the final step themselves without giving away the answer."
        )
    elif p_mastery < 0.85:
        zpd = "challenge"
        diff = "standard"
        strategy = "socratic_probe"
        label = "Socratic Deepening"
        directive = (
            f"Learner shows solid grasp (BKT {int(p_mastery * 100)}%). "
            "Ask a 'why' or 'what happens if we change X?' Socratic reasoning question and encourage "
            "testing their prediction on the interactive 2D/3D model."
        )
    else:
        zpd = "extend"
        diff = "challenge"
        strategy = "transfer_challenge"
        label = "Transfer & Synthesis Challenge"
        directive = (
            f"Learner has high mastery (BKT {int(p_mastery * 100)}%, streak {max_consecutive_correct}). "
            "Praise their precision briefly and pose a rich real-world transfer or reverse-engineering challenge "
            "connecting this concept to another STEM domain."
        )

    return AdaptiveTeachingPlan(
        mastery_probability=round(p_mastery, 3),
        mastery_pct=int(round(p_mastery * 100)),
        zpd_band=zpd,
        pedagogy_strategy=strategy,
        recommended_difficulty=diff,
        strategy_label=label,
        teaching_directive=directive,
        active_misconceptions=active_misconceptions,
        weak_concepts=weak_concepts[:4],
        strong_concepts=strong_concepts[:4],
    )
