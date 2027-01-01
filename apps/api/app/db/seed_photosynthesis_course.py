"""Complete 10-Section NCERT Chapter 11 Photosynthesis Course Seeder & Legacy Archiver.

Course: Photosynthesis in Higher Plants (NCERT Unit 4: Plant Physiology — Chapter 11, Reprint 2026-27)
Pure English, scientifically exact, interactive animated course covering Sections 11.1 through 11.10,
Melvin Calvin's C14 discovery, Figures 11.1 through 11.10, Table 11.1, and NCERT Exercises 1-9.

Safety guarantees:
  - Creates a JSON backup snapshot of existing catalog rows in `storage/backups/` before archiving.
  - Archives legacy courses/lessons (`status = "archived"`) without deleting any User,
    StudentProfile, Progress, StudentAttempt, LearningState, ConsentRecord, or TutorSession rows.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
from typing import Any, Dict, List

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import (
    Chapter,
    Course,
    Curriculum,
    Lesson,
    LessonVersion,
    Question,
    Scene,
    Subject,
    TeacherProfile,
)

PHOTOSYNTHESIS_COURSE_SLUG_MARKER = "photosynthesis-in-higher-plants"
PHOTOSYNTHESIS_COURSE_TITLE_EN = "Photosynthesis in Higher Plants"
PHOTOSYNTHESIS_COURSE_TITLE_ML = "Photosynthesis in Higher Plants"

BACKUP_DIR = Path(__file__).resolve().parents[4] / "storage" / "backups"

BIOLOGICAL_REFERENCES = [
    "NCERT Class XI Biology — Unit 4: Plant Physiology, Chapter 11: Photosynthesis in Higher Plants (Reprint 2026-27)",
    "Melvin Calvin & J.A. Bassham — Carbon-14 Pathway of Carbon Assimilation (Nobel Prize in Chemistry, 1961)",
    "F.F. Blackman (1905) — Optima and Limiting Factors in Plant Physiology",
]


def _backup_existing_catalog_once(db: Session) -> Path:
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    backup_path = BACKUP_DIR / "pre_photosynthesis_catalog_backup.json"
    if backup_path.exists():
        return backup_path

    courses = db.scalars(select(Course)).all()
    lessons = db.scalars(select(Lesson)).all()
    snapshot = {
        "created_at": datetime.now(timezone.utc).isoformat(),
        "note": "Non-destructive pre-transformation snapshot of EduX catalog before archiving legacy courses.",
        "courses": [
            {
                "id": c.id,
                "title_en": c.title_en,
                "title_ml": c.title_ml,
                "grade": c.grade,
                "status": c.status,
                "description": c.description,
            }
            for c in courses
        ],
        "lessons": [
            {
                "id": l.id,
                "slug": l.slug,
                "course_id": l.course_id,
                "title": l.title,
                "status": l.status,
                "language": l.language,
                "grade": l.grade,
            }
            for l in lessons
        ],
    }
    backup_path.write_text(json.dumps(snapshot, indent=2, ensure_ascii=False), encoding="utf-8")
    return backup_path


def archive_legacy_courses(
    db: Session,
    active_course_id: str,
    active_lesson_slugs: set[str] | None = None,
) -> int:
    _backup_existing_catalog_once(db)
    archived_count = 0

    for co in db.scalars(select(Course)).all():
        title_l = (co.title_en or "").lower()
        is_preserved = (
            co.id == active_course_id
            or "toy joy" in title_l
            or "digestion" in title_l
            or "motion and time" in title_l
            or "mechanical keyboard" in title_l
            or "moon" in title_l
            or "lens" in title_l
            or "refraction" in title_l
        )
        if not is_preserved and co.status != "archived":
            co.status = "archived"
            archived_count += 1

    for les in db.scalars(select(Lesson)).all():
        slug_l = les.slug or ""
        if (
            slug_l.startswith("toy-joy-")
            or slug_l.startswith("human-digestion-")
            or slug_l.startswith("motion-time-")
            or slug_l.startswith("mech-kbd-")
            or slug_l.startswith("moon-")
            or slug_l.startswith("kerala-lenses-")
        ):
            continue
        is_legacy_course = les.course_id != active_course_id
        is_stale_slug = bool(active_lesson_slugs is not None and slug_l not in active_lesson_slugs)
        if (is_legacy_course or is_stale_slug) and les.status != "archived":
            les.status = "archived"

    db.flush()
    return archived_count


def _tb(
    concept_title: str,
    short_explanation: str,
    detailed_explanation: str,
    terminology: List[Dict[str, str]],
    key_takeaway: str,
    scale_note: str | None = None,
) -> Dict[str, Any]:
    card: Dict[str, Any] = {
        "concept_title": concept_title,
        "short_explanation": short_explanation,
        "detailed_explanation": detailed_explanation,
        "terminology": terminology,
        "key_takeaway": key_takeaway,
        "references": BIOLOGICAL_REFERENCES,
    }
    if scale_note:
        card["scale_note"] = scale_note
    return card


def _mcq(
    tag: str,
    prompt: str,
    options: List[Dict[str, str]],
    correct_id: str,
    hint: str,
    explanation: str,
    difficulty: str = "medium",
) -> Dict[str, Any]:
    return {
        "concept_tag": tag,
        "question_type": "mcq",
        "difficulty": difficulty,
        "prompt_text": prompt,
        "options": options,
        "correct_answer": {"selected_id": correct_id},
        "hints": [hint],
        "explanation_text": explanation,
    }


def _chapter_blueprints() -> List[Dict[str, Any]]:
    return [
        # =====================================================================
        # SECTION 11.1: WHAT DO WE KNOW?
        # =====================================================================
        {
            "order": 1,
            "slug": "photosynthesis-ch01-meet-the-living-plant",
            "title": "11.1 What Do We Know?",
            "title_ml": "11.1 What Do We Know?",
            "summary": (
                "Discover why green plants are autotrophs, why photosynthesis is the basis of all food and "
                "oxygen on Earth, and prove chlorophyll, light, and CO2 are essential through classic starch tests."
            ),
            "difficulty": "beginner",
            "estimated_minutes": 12,
            "objectives": [
                "Distinguish autotrophs from heterotrophs and explain why all life depends on sunlight.",
                "Verify through the variegated leaf, black-paper, and half-leaf KOH starch tests that chlorophyll, light, and CO2 are required.",
                "Inspect the living flowering plant in 3D to see how roots, stem, and green leaves support photosynthesis.",
            ],
            "verified_facts": [
                "Green plants are autotrophs that carry out photosynthesis—a physico-chemical process using light energy to synthesise organic compounds.",
                "Photosynthesis is the primary source of all food on Earth and releases oxygen into the atmosphere.",
                "Variegated leaf and black-paper starch tests prove photosynthesis occurs only in green parts in the presence of light.",
                "In the half-leaf KOH experiment, KOH-soaked cotton absorbs CO2 inside the tube; only the exposed half tests positive for starch.",
            ],
            "scenes": [
                {
                    "scene_key": "ch01-opening",
                    "scene_type": "introduction",
                    "title": "How Green Plants Make Food & Oxygen",
                    "learning_objective": "Understand in simple terms how plants use sunlight, water, and CO2 to make food and release oxygen.",
                    "narration_text": (
                        "Have you ever wondered how a tall green tree grows without ever eating a meal? "
                        "Unlike animals, green plants make their own food right inside their leaves using a process called photosynthesis. "
                        "They take in three simple ingredients — sunlight from the sky, water from the soil, and carbon dioxide from the air — "
                        "to build sugar for energy and release the fresh oxygen that keeps all living things breathing."
                    ),
                    "content": {
                        "atmosphere": "forest_canopy",
                        "headline": "How Plants Turn Sunlight into Food",
                        "sub": "Sunlight + Water + Carbon Dioxide → Sugar (Food) + Fresh Oxygen.",
                        "textbook_card": _tb(
                            "Autotrophs & The Physico-Chemical Process",
                            "Green plants synthesise organic food from sunlight, water, and CO2—sustaining all heterotrophs and releasing atmospheric oxygen.",
                            "Biology studies life at two levels: organismic ecology and cellular physiology. In Unit 4 (Plant Physiology), we examine photosynthesis at cellular and molecular depth inside flowering plants. Every living form on Earth ultimately traces its energy back to sunlight trapped by chlorophyll.",
                            [
                                {"term": "Autotrophs", "definition": "Green plants that synthesise their own organic food through photosynthesis."},
                                {"term": "Heterotrophs", "definition": "Animals and other organisms that depend on green plants for food."},
                                {"term": "Photosynthesis", "definition": "A physico-chemical process using light energy to drive synthesis of organic compounds."},
                            ],
                            "Photosynthesis is the primary source of all food on Earth and releases the oxygen we breathe.",
                        ),
                    },
                },
                {
                    "scene_key": "ch01-3d-plant",
                    "scene_type": "interactive_3d",
                    "title": "The Living Flowering Plant in 3D",
                    "learning_objective": "Observe how roots, stem, leaf veins, and green chlorophyll tissues collaborate.",
                    "narration_text": (
                        "Watch this living flowering plant rotate in three dimensions. Underground roots anchor the plant "
                        "and absorb water and minerals, the stem supports leaves toward incoming sunlight, and green "
                        "leaf blades packed with chlorophyll carry out photosynthesis. Drag to inspect any part or hide "
                        "layers with the eye icon."
                    ),
                    "content": {
                        "scene_3d_id": "living-plant",
                        "textbook_card": _tb(
                            "Organism-to-Cell Organisation",
                            "Roots supply water and minerals, stems position leaves into sunlight, and green chlorophyll-rich cells fix CO2.",
                            "Photosynthesis primarily happens in green leaves, though any green part of the plant containing chloroplasts can photosynthesise. Notice how broad, thin leaf blades and branching vascular veins maximise both light interception and gas exchange.",
                            [
                                {"term": "Chlorophyll", "definition": "The primary green pigment inside leaf chloroplasts that absorbs light energy."},
                                {"term": "Leaf Veins", "definition": "Vascular bundles delivering water via xylem and exporting sugars via phloem."},
                            ],
                            "Plant anatomy is engineered from root to leaf to bring light, water, and CO2 together.",
                            scale_note="The inset cell next to the leaf is magnified ~500x to reveal internal green chloroplasts.",
                        ),
                    },
                    "visual_actions": [{"action": "show_3d_scene", "asset_id": "living-plant", "focus_part": None, "hidden_parts": [], "show_labels": True}],
                },
                {
                    "scene_key": "ch01-starch-koh-lab",
                    "scene_type": "diagram",
                    "title": "Variegated Leaf, Black Paper & Half-Leaf KOH Tests",
                    "learning_objective": "Test experimentally that chlorophyll, sunlight, and CO2 are all required for starch formation.",
                    "narration_text": (
                        "Before exploring molecular pathways, verify what classic school experiments prove. Switch between "
                        "the variegated leaf, the black-paper mask, and the half-leaf potassium hydroxide test tube. "
                        "Run the iodine starch test to see why only green, sunlit regions exposed to carbon dioxide turn blue-black."
                    ),
                    "content": {
                        "diagram_id": "ncert-starch-koh-lab",
                        "textbook_card": _tb(
                            "Experimental Proof of Essential Requirements",
                            "Iodine starch tests prove chlorophyll, light, and CO2 are all essential for photosynthesis.",
                            "When a variegated leaf or a leaf partially masked with black paper is exposed to light and tested with iodine, starch forms only in the exposed green areas. In the half-leaf experiment, enclosing one half inside a bottle with KOH-soaked cotton removes CO2—so only the half exposed to open air tests positive for starch.",
                            [
                                {"term": "Variegated Leaf", "definition": "A leaf having both green (chlorophyll-bearing) and white/yellow (chlorophyll-free) patches."},
                                {"term": "KOH (Potassium Hydroxide)", "definition": "Chemical soaked into cotton inside the test tube to absorb CO2 from the enclosed air."},
                                {"term": "Starch Test (Iodine)", "definition": "Turns blue-black where starch has formed and remains yellow-brown where starch is absent."},
                            ],
                            "Remove any one of chlorophyll, light, or CO2 and starch synthesis stops immediately.",
                        ),
                    },
                    "visual_actions": [{"action": "show_diagram", "diagram_id": "ncert-starch-koh-lab", "title": "Starch & KOH Lab"}],
                },
                {
                    "scene_key": "ch01-quiz",
                    "scene_type": "quiz",
                    "title": "Check: Section 11.1 Foundations",
                    "learning_objective": "Confirm understanding of the half-leaf KOH and variegated leaf experiments.",
                    "narration_text": "Let us verify what you observed in the classic variegated leaf and half-leaf KOH starch experiments.",
                    "content": {
                        "textbook_card": _tb(
                            "Section 11.1 Quick Check",
                            "Verify what each classic starch experiment demonstrates.",
                            "Remember: KOH absorbs CO2, black paper blocks light, and variegated white regions lack chlorophyll.",
                            [],
                            "Starch forms strictly where chlorophyll, light, and CO2 are all present simultaneously.",
                        ),
                    },
                },
            ],
            "questions": [
                _mcq(
                    "ncert_11_1_koh",
                    "In the half-leaf experiment, why does the portion of the leaf enclosed inside the test tube with KOH-soaked cotton test negative for starch?",
                    [
                        {"id": "a", "label": "KOH absorbs CO2 inside the tube, depriving that half of carbon dioxide"},
                        {"id": "b", "label": "KOH destroys all chlorophyll pigments inside the leaf"},
                        {"id": "c", "label": "Glass test tubes block all red and blue wavelengths of sunlight"},
                        {"id": "d", "label": "Starch dissolves automatically inside closed glass bottles"},
                    ],
                    "a",
                    "Think about what gas potassium hydroxide (KOH) removes from the air inside the test tube.",
                    "KOH-soaked cotton absorbs CO2 inside the tube. Without CO2, photosynthesis cannot produce starch in the enclosed portion.",
                ),
                _mcq(
                    "ncert_11_1_variegated",
                    "When a sunlit variegated leaf is tested with iodine, where does the blue-black starch colour appear?",
                    [
                        {"id": "a", "label": "Only in the green chlorophyll-containing regions"},
                        {"id": "b", "label": "Only in the white non-green regions"},
                        {"id": "c", "label": "Equally across both green and white regions"},
                        {"id": "d", "label": "Only inside the petiole stalk"},
                    ],
                    "a",
                    "Which pigment is present in the green patches but missing in the pale patches?",
                    "Photosynthesis occurs only in green parts containing chlorophyll in the presence of light.",
                ),
            ],
        },

        # =====================================================================
        # SECTION 11.2: EARLY EXPERIMENTS
        # =====================================================================
        {
            "order": 2,
            "slug": "photosynthesis-ch02-how-water-travels",
            "title": "11.2 Early Experiments",
            "title_ml": "11.2 Early Experiments",
            "summary": (
                "Re-run the landmark experiments of Priestley (1770), Ingenhousz (1779), Julius von Sachs (1854), "
                "T.W. Engelmann (1882), and Cornelius van Niel (1931) that revealed how plants release O2 from H2O."
            ),
            "difficulty": "beginner",
            "estimated_minutes": 14,
            "objectives": [
                "Explain Joseph Priestley's bell jar experiment (Figure 11.1) with a burning candle, mouse, and mint plant.",
                "Describe Jan Ingenhousz's sunlight bubble test and Julius von Sachs's discovery of glucose/starch in chloroplasts.",
                "Explain T.W. Engelmann's prism experiment on Cladophora and Cornelius van Niel's proof that O2 comes from H2O.",
            ],
            "verified_facts": [
                "Joseph Priestley (1770) showed a mint plant restores air damaged by a burning candle or breathing mouse; he discovered oxygen in 1774.",
                "Jan Ingenhousz proved sunlight is essential and only green plant parts release O2 bubbles in bright light.",
                "Julius von Sachs (1854) proved green plants produce glucose in chloroplasts and usually store it as starch.",
                "T.W. Engelmann split light with a prism onto Cladophora; aerobic bacteria clustered in blue and red light, yielding the first action spectrum.",
                "Cornelius van Niel studied purple and green sulphur bacteria (using H2S) and inferred that O2 evolved by green plants comes from H2O, not CO2.",
                "Balanced overall equation: 6 CO2 + 12 H2O --Light--> C6H12O6 + 6 H2O + 6 O2.",
            ],
            "scenes": [
                {
                    "scene_key": "ch02-opening",
                    "scene_type": "introduction",
                    "title": "Five Experiments That Unlocked Photosynthesis",
                    "learning_objective": "Trace how simple experiments gradually uncovered the complete equation of photosynthesis.",
                    "narration_text": (
                        "Our modern equation for photosynthesis did not appear overnight. Over nearly two centuries, "
                        "five remarkable scientists—Joseph Priestley, Jan Ingenhousz, Julius von Sachs, T.W. Engelmann, "
                        "and Cornelius van Niel—each uncovered one crucial piece of the puzzle using candles, bell jars, "
                        "aquatic shoots, a glass prism, and sulphur bacteria."
                    ),
                    "content": {
                        "atmosphere": "monsoon_sky",
                        "headline": "Early Experiments",
                        "sub": "Section 11.2 — From Priestley's 1770 bell jar to van Niel's balanced equation.",
                        "textbook_card": _tb(
                            "From Bell Jars to the Balanced Equation",
                            "Five classic experiments revealed air restoration, sunlight, starch in chloroplasts, blue/red action peaks, and water as the oxygen source.",
                            "By the mid-19th century, scientists wrote CO2 + H2O -> [CH2O] + O2. Cornelius van Niel's study of purple and green sulphur bacteria (2H2A + CO2 -> 2A + CH2O + H2O) revealed that hydrogen from water reduces CO2 and that evolved O2 originates entirely from H2O—giving the true equation 6CO2 + 12H2O -> C6H12O6 + 6H2O + 6O2.",
                            [
                                {"term": "Action Spectrum", "definition": "Graph showing the rate of photosynthesis across visible wavelengths—first observed by Engelmann using aerobic bacteria."},
                                {"term": "Hydrogen Donor", "definition": "H2O in green plants (oxidised to O2) vs. H2S in purple and green sulphur bacteria (oxidised to sulphur/sulphate)."},
                            ],
                            "The oxygen released during photosynthesis comes from water (H2O), proven later using radioisotopes.",
                        ),
                    },
                },
                {
                    "scene_key": "ch02-early-lab",
                    "scene_type": "diagram",
                    "title": "Interactive Lab: Priestley, Ingenhousz, Engelmann & van Niel",
                    "learning_objective": "Simulate Figure 11.1 Priestley's bell jar, Ingenhousz's aquatic bubbles, and Engelmann's prism.",
                    "narration_text": (
                        "Step inside the historical laboratory! First, place or remove the mint plant inside Priestley's "
                        "bell jar and watch the candle flame and mouse respond. Next, switch to Ingenhousz's aquatic "
                        "plant in sunlight versus darkness, then examine Engelmann's prism spectrum on Cladophora and "
                        "van Niel's H2O versus H2S comparison."
                    ),
                    "content": {
                        "diagram_id": "ncert-early-experiments-lab",
                        "textbook_card": _tb(
                            "Figure 11.1 & Landmark Discoveries",
                            "Interact with Priestley's bell jar, Ingenhousz's bubbles, Engelmann's bacteria clusters, and van Niel's equation.",
                            "Why are 12 molecules of H2O written as substrate in 6CO2 + 12H2O -> C6H12O6 + 6H2O + 6O2? Because all 6 O2 molecules (12 oxygen atoms) evolved into the air come exclusively from the 12 water molecules split during the light reaction, while 6 new water molecules form during carbohydrate synthesis.",
                            [
                                {"term": "Joseph Priestley (1770)", "definition": "Showed mint plants restore air fouled by burning candles or breathing mice; discovered O2 in 1774."},
                                {"term": "Jan Ingenhousz (1779)", "definition": "Showed sunlight is essential and only green parts release O2 bubbles."},
                                {"term": "Julius von Sachs (1854)", "definition": "Proved glucose is made in green chloroplasts and stored as starch."},
                                {"term": "T.W. Engelmann (1843-1909)", "definition": "Used a prism, Cladophora, and aerobic bacteria to map blue and red O2-evolution peaks."},
                            ],
                            "6 CO2 + 12 H2O --Light--> C6H12O6 + 6 H2O + 6 O2 is a multistep process where O2 comes from H2O.",
                        ),
                    },
                    "visual_actions": [{"action": "show_diagram", "diagram_id": "ncert-early-experiments-lab", "title": "Early Experiments Lab"}],
                },
                {
                    "scene_key": "ch02-3d-water",
                    "scene_type": "interactive_3d",
                    "title": "3D Water Delivery to Green Leaves",
                    "learning_objective": "Visualise how higher plants supply the 12 H2O substrate molecules from soil to leaf.",
                    "narration_text": (
                        "Because water is the hydrogen donor that splits to release oxygen, higher plants must lift "
                        "continuous water columns from soil through root hairs and xylem vessels straight up into leaf "
                        "veins. Observe this auto-rotating cutaway specimen."
                    ),
                    "content": {
                        "scene_3d_id": "plant-water-transport",
                        "textbook_card": _tb(
                            "Supplying Water to the Photosynthetic Machinery",
                            "Root hairs absorb soil water by osmosis and xylem transports it upward to leaf mesophyll cells.",
                            "Continuous transpiration from leaves pulls water upward through xylem vessels, ensuring mesophyll chloroplasts stay hydrated and supplied with H2O for photolysis.",
                            [
                                {"term": "Xylem Vessels", "definition": "Hollow vascular conduits transporting water and minerals from roots to leaves."},
                                {"term": "Photolysis of Water", "definition": "Light-driven splitting of H2O releasing electrons, protons, and O2 gas."},
                            ],
                            "Every molecule of atmospheric O2 released by a leaf starts as liquid water absorbed by the roots.",
                        ),
                    },
                    "visual_actions": [{"action": "show_3d_scene", "asset_id": "plant-water-transport", "focus_part": None, "hidden_parts": [], "show_labels": True}],
                },
                {
                    "scene_key": "ch02-quiz",
                    "scene_type": "quiz",
                    "title": "Check: Section 11.2 Early Experiments",
                    "learning_objective": "Check mastery of Priestley, Engelmann, and van Niel's conclusions.",
                    "narration_text": "Test your grasp of what Engelmann and Cornelius van Niel proved about photosynthesis.",
                    "content": {
                        "textbook_card": _tb(
                            "Section 11.2 Quick Check",
                            "Connect each scientist to their breakthrough observation.",
                            "Priestley -> air restoration; Ingenhousz -> sunlight & green parts; Sachs -> glucose/starch; Engelmann -> blue/red action spectrum; van Niel -> O2 comes from H2O.",
                            [],
                            "Oxygen evolved in photosynthesis comes from splitting H2O, not from CO2.",
                        ),
                    },
                },
            ],
            "questions": [
                _mcq(
                    "ncert_11_2_vanniel",
                    "Based on his studies of purple and green sulphur bacteria (which use H2S instead of H2O), what milestone conclusion did Cornelius van Niel make about green plants?",
                    [
                        {"id": "a", "label": "The O2 released by green plants comes from H2O, not from CO2"},
                        {"id": "b", "label": "Green plants release sulphur instead of oxygen in dim light"},
                        {"id": "c", "label": "Oxygen is formed directly by splitting carbon dioxide"},
                        {"id": "d", "label": "Plants do not require water to make carbohydrates"},
                    ],
                    "a",
                    "When H2S is the hydrogen donor, sulphur is released instead of O2. What replaces H2S in green plants?",
                    "Because sulphur bacteria oxidised H2S to sulphur/sulphate without releasing O2, van Niel inferred that green plants oxidise H2O to O2—later confirmed using radioisotopes.",
                ),
                _mcq(
                    "ncert_11_2_engelmann",
                    "In T.W. Engelmann's prism experiment with Cladophora and aerobic bacteria, where did the bacteria accumulate most densely?",
                    [
                        {"id": "a", "label": "In the green and yellow regions of the spectrum"},
                        {"id": "b", "label": "Mainly in the blue and red regions of the split spectrum"},
                        {"id": "c", "label": "Only in complete darkness away from the prism"},
                        {"id": "d", "label": "Uniformly across every wavelength with no peaks"},
                    ],
                    "b",
                    "Aerobic bacteria gather wherever the green alga releases the most O2.",
                    "Bacteria clustered densely in the blue and red light regions where chlorophyll absorbs maximally and evolves the most oxygen—forming the first action spectrum.",
                ),
            ],
        },

        # =====================================================================
        # SECTION 11.3: WHERE DOES PHOTOSYNTHESIS TAKE PLACE?
        # =====================================================================
        {
            "order": 3,
            "slug": "photosynthesis-ch03-inside-the-leaf",
            "title": "11.3 Where Does Photosynthesis Take Place?",
            "title_ml": "11.3 Where Does Photosynthesis Take Place?",
            "summary": (
                "Explore leaf mesophyll cells, see how chloroplasts align parallel or perpendicular to light, "
                "and inspect the 3D chloroplast ultrastructure (Figure 11.2) showing clear division of labour."
            ),
            "difficulty": "beginner",
            "estimated_minutes": 15,
            "objectives": [
                "Inspect a 3D dicot leaf cross-section showing mesophyll cells packed with chloroplasts.",
                "Explain when chloroplasts align parallel versus perpendicular to mesophyll cell walls.",
                "Identify all 8 structures of NCERT Figure 11.2 inside the 3D chloroplast and distinguish light reactions from carbon reactions.",
            ],
            "verified_facts": [
                "Photosynthesis occurs mainly in green leaves (and other green plant parts) inside mesophyll cell chloroplasts.",
                "Chloroplasts align parallel to cell walls in low/moderate light for maximum absorption, and perpendicular along side walls in intense light to prevent photodamage.",
                "NCERT Figure 11.2 chloroplast parts: outer membrane, inner membrane, stromal lamella, grana, stroma, ribosomes, starch granule, and lipid droplet.",
                "Division of labour: the membrane system (grana & stromal lamellae) traps light and makes ATP & NADPH (light reactions); the stroma runs enzymatic carbon reactions synthesising sugar & starch.",
                "Calling carbon reactions 'dark reactions' is only a convention—they do not require darkness and depend on light-reaction products (ATP & NADPH).",
            ],
            "scenes": [
                {
                    "scene_key": "ch03-opening",
                    "scene_type": "introduction",
                    "title": "Inside Green Leaves & Mesophyll Chloroplasts",
                    "learning_objective": "Understand the division of labour inside the chloroplast.",
                    "narration_text": (
                        "Where does photosynthesis actually take place? Inside the mesophyll cells of green leaves, "
                        "dozens of chloroplasts line up along the cell walls to capture the optimum amount of sunlight. "
                        "Within every chloroplast there is a clear division of labour: the membrane system runs light "
                        "reactions, while the surrounding stroma fluid runs carbon reactions to build sugars."
                    ),
                    "content": {
                        "atmosphere": "forest_canopy",
                        "headline": "Where Does Photosynthesis Take Place?",
                        "sub": "Section 11.3 — Mesophyll alignment, Figure 11.2 chloroplast ultrastructure, and division of labour.",
                        "textbook_card": _tb(
                            "Division of Labour Within the Chloroplast",
                            "Grana and stromal lamellae trap light to make ATP and NADPH; the stroma matrix uses them to synthesise sugars and starch.",
                            "Although carbon reactions in the stroma are not directly driven by photons, they depend completely on ATP and NADPH produced by the membrane light reactions. Calling them 'dark reactions' is purely a historical convention—it must never be misunderstood to mean they happen in the dark.",
                            [
                                {"term": "Light Reactions", "definition": "Directly light-driven photochemical reactions in thylakoid membranes generating ATP, NADPH, and O2."},
                                {"term": "Carbon (Dark) Reactions", "definition": "Enzymatic biosynthetic reactions in the stroma using ATP and NADPH to fix CO2 into sugar and starch."},
                                {"term": "Mesophyll Cells", "definition": "Chloroplast-rich photosynthetic tissue inside leaves."},
                            ],
                            "Membranes trap light and make ATP + NADPH; the stroma synthesises sugar and starch.",
                        ),
                    },
                },
                {
                    "scene_key": "ch03-3d-chloroplast",
                    "scene_type": "interactive_3d",
                    "title": "3D Chloroplast Ultrastructure (Figure 11.2)",
                    "learning_objective": "Inspect outer/inner membranes, grana, stromal lamellae, stroma, ribosomes, starch granules, and lipid droplets.",
                    "narration_text": (
                        "Watch this hyperrealistic 3D cutaway of a chloroplast matching NCERT Figure 11.2. Notice the "
                        "double outer and inner membrane envelope, stacked disc-like grana connected by flat stromal "
                        "lamellae, and the stroma matrix holding ribosomes, white starch granules, and golden lipid "
                        "droplets. Click any structure or hide the outer membranes with the eye icon."
                    ),
                    "content": {
                        "scene_3d_id": "chloroplast-3d",
                        "textbook_card": _tb(
                            "Figure 11.2 — Section of a Chloroplast",
                            "A double-membrane organelle housing a stacked thylakoid membrane system suspended in enzyme-rich stroma.",
                            "Hide the outer and inner membranes using the eye toggle to inspect the internal grana stacks, stromal lamellae bridges, 70S ribosomes, starch granules, and lipid droplets.",
                            [
                                {"term": "Grana", "definition": "Stacks of thylakoid membranes where both PS II and PS I trap light energy."},
                                {"term": "Stromal Lamellae", "definition": "Flat membrane bridges joining grana across the stroma."},
                                {"term": "Stroma", "definition": "Aqueous matrix containing Calvin cycle enzymes, ribosomes, starch granules, and lipid droplets."},
                            ],
                            "The chloroplast separates photochemical energy capture (membranes) from sugar synthesis (stroma).",
                        ),
                    },
                    "visual_actions": [{"action": "show_3d_scene", "asset_id": "chloroplast-3d", "focus_part": None, "hidden_parts": [], "show_labels": True}],
                },
                {
                    "scene_key": "ch03-alignment-lab",
                    "scene_type": "diagram",
                    "title": "Interactive Lab: Chloroplast Alignment & Division of Labour",
                    "learning_objective": "Test how chloroplasts re-orient along mesophyll cell walls as light intensity changes.",
                    "narration_text": (
                        "Drag the incident sunlight slider from low light to intense noon sun and watch the chloroplasts "
                        "reposition inside the mesophyll cell. In dim light, they align flat and parallel to capture "
                        "every photon; in blinding sunlight, they move perpendicular along the side walls to protect "
                        "chlorophyll from photodamage."
                    ),
                    "content": {
                        "diagram_id": "ncert-chloroplast-alignment-lab",
                        "textbook_card": _tb(
                            "Mesophyll Chloroplast Orientation",
                            "Parallel alignment maximises light absorption in weak light; perpendicular alignment shields against excessive light.",
                            "NCERT asks: 'When will chloroplasts align with their flat surfaces parallel to the walls, and when perpendicular to incident light?' Under weak/moderate light they spread parallel along upper and lower walls; under intense light they line up perpendicularly along vertical side walls.",
                            [
                                {"term": "Parallel Alignment", "definition": "Flat surface facing incoming weak light for maximum absorption."},
                                {"term": "Perpendicular Alignment", "definition": "Edge-on alignment along side walls in intense sunlight to prevent photo-oxidation."},
                            ],
                            "Chloroplasts actively reposition along mesophyll walls to receive optimum—not excessive—light.",
                        ),
                    },
                    "visual_actions": [{"action": "show_diagram", "diagram_id": "ncert-chloroplast-alignment-lab", "title": "Chloroplast Alignment Lab"}],
                },
                {
                    "scene_key": "ch03-3d-leaf",
                    "scene_type": "interactive_3d",
                    "title": "3D Dicot Leaf Tissue Cross-Section",
                    "learning_objective": "Locate mesophyll cells, vascular veins, and stomata inside the living leaf.",
                    "narration_text": (
                        "Step back to the whole leaf tissue block in 3D. Below the waxy cuticle and transparent upper "
                        "epidermis sit vertical palisade mesophyll cells and airy spongy mesophyll cells surrounding "
                        "the central vein."
                    ),
                    "content": {
                        "scene_3d_id": "leaf-cross-section",
                        "textbook_card": _tb(
                            "Leaf Architecture Supporting Chloroplasts",
                            "Transparent epidermis transmits sunlight directly to chloroplast-dense mesophyll layers.",
                            "Air spaces in the spongy mesophyll connect lower stomatal pores to every photosynthetic cell, while xylem delivers water and phloem exports sucrose.",
                            [
                                {"term": "Palisade Mesophyll", "definition": "Upper columnar cells densely packed with chloroplasts."},
                                {"term": "Spongy Mesophyll", "definition": "Loosely arranged cells creating internal CO2 diffusion air spaces."},
                            ],
                            "Every tissue layer in a leaf cooperates to deliver sunlight, water, and CO2 to chloroplasts.",
                        ),
                    },
                    "visual_actions": [{"action": "show_3d_scene", "asset_id": "leaf-cross-section", "focus_part": None, "hidden_parts": [], "show_labels": True}],
                },
                {
                    "scene_key": "ch03-quiz",
                    "scene_type": "quiz",
                    "title": "Check: Section 11.3 Chloroplast Structure",
                    "learning_objective": "Verify light-reaction vs stroma division of labour and chloroplast alignment.",
                    "narration_text": "Check your understanding of chloroplast division of labour and why 'dark reaction' is a misnomer.",
                    "content": {
                        "textbook_card": _tb(
                            "Section 11.3 Quick Check",
                            "Distinguish the roles of grana membranes and the stroma matrix.",
                            "Membrane system -> light trapping, ATP & NADPH synthesis. Stroma -> enzymatic sugar/starch synthesis.",
                            [],
                            "Carbon reactions happen in the stroma and depend on light-reaction ATP and NADPH.",
                        ),
                    },
                },
            ],
            "questions": [
                _mcq(
                    "ncert_11_3_division",
                    "Within a chloroplast, where are ATP and NADPH synthesised, and where are enzymatic reactions that build sugar and starch located?",
                    [
                        {"id": "a", "label": "ATP & NADPH in the membrane system (grana/lamellae); sugar synthesis in the stroma"},
                        {"id": "b", "label": "ATP & NADPH in the stroma; sugar synthesis inside the outer membrane"},
                        {"id": "c", "label": "Both processes occur strictly inside the lipid droplets"},
                        {"id": "d", "label": "Both processes occur exclusively on the outer epidermis"},
                    ],
                    "a",
                    "Recall the clear division of labour described in NCERT Section 11.3.",
                    "The membrane system (grana and stromal lamellae) traps light and synthesises ATP and NADPH, while enzymatic reactions in the stroma synthesise sugar and starch.",
                ),
                _mcq(
                    "ncert_11_3_dark_misnomer",
                    "Why should 'dark reactions' (carbon reactions) NOT be taken to mean that they occur only in darkness?",
                    [
                        {"id": "a", "label": "Because they depend directly on ATP and NADPH produced by light reactions"},
                        {"id": "b", "label": "Because stroma enzymes are destroyed if the leaf enters darkness"},
                        {"id": "c", "label": "Because CO2 enters leaves exclusively at midnight"},
                        {"id": "d", "label": "Because dark reactions directly absorb 680 nm photons"},
                    ],
                    "a",
                    "What happens to sugar synthesis shortly after light is switched off?",
                    "Carbon reactions are not directly photon-driven, but they rapidly stop once light-generated ATP and NADPH run out.",
                ),
            ],
        },

        # =====================================================================
        # SECTION 11.4: HOW MANY TYPES OF PIGMENTS ARE INVOLVED?
        # =====================================================================
        {
            "order": 4,
            "slug": "photosynthesis-ch04-the-chloroplast",
            "title": "11.4 Pigments in Photosynthesis",
            "title_ml": "11.4 Pigments in Photosynthesis",
            "summary": (
                "Separate the four leaf pigments by paper chromatography (Chlorophyll a, Chlorophyll b, "
                "Xanthophylls, and Carotenoids) and compare absorption vs. action spectra (Figures 11.3a, b, c)."
            ),
            "difficulty": "intermediate",
            "estimated_minutes": 13,
            "objectives": [
                "Name the four leaf pigments separated by paper chromatography and their exact chromatogram colours.",
                "Interpret NCERT Figures 11.3a, 11.3b, and 11.3c to explain why Chlorophyll a is the chief pigment.",
                "Explain the dual role of accessory pigments: widening absorption range and protecting Chlorophyll a from photo-oxidation.",
            ],
            "verified_facts": [
                "Paper chromatography reveals four leaf pigments: Chlorophyll a (bright or blue-green), Chlorophyll b (yellow-green), Xanthophylls (yellow), and Carotenoids (yellow to yellow-orange).",
                "Chlorophyll a is the most abundant plant pigment in the world and the chief pigment associated with photosynthesis.",
                "Maximum absorption by Chlorophyll a and maximum rate of photosynthesis (action spectrum) both peak in the blue and red regions.",
                "Because action and Chlorophyll a absorption spectra do not overlap 1-to-1, accessory pigments (Chl b, xanthophylls, carotenoids) absorb additional wavelengths and transfer energy to Chl a.",
                "Accessory pigments also shield Chlorophyll a from photo-oxidation.",
            ],
            "scenes": [
                {
                    "scene_key": "ch04-opening",
                    "scene_type": "introduction",
                    "title": "Four Pigments Behind Every Shade of Green",
                    "learning_objective": "Identify the four photosynthetic pigments separated by paper chromatography.",
                    "narration_text": (
                        "Have you ever wondered why leaves show so many shades of green—even on the same plant? "
                        "Paper chromatography reveals that leaf colour is not due to a single pigment, but four: "
                        "bright blue-green Chlorophyll a, yellow-green Chlorophyll b, yellow xanthophylls, and "
                        "yellow-orange carotenoids."
                    ),
                    "content": {
                        "atmosphere": "forest_canopy",
                        "headline": "Photosynthetic Pigments",
                        "sub": "Section 11.4 — Paper chromatography & Figures 11.3a, 11.3b, and 11.3c.",
                        "textbook_card": _tb(
                            "Paper Chromatography of Leaf Pigments",
                            "Leaves contain four pigment classes: Chlorophyll a (chief pigment) plus three accessory pigments.",
                            "Pigments are molecules that absorb light at specific visible wavelengths (VIBGYOR, 400-700 nm). Chlorophyll a is the chief reaction pigment, while Chlorophyll b, xanthophylls, and carotenoids act as accessory pigments transferring captured energy to Chlorophyll a and protecting it from photo-oxidation.",
                            [
                                {"term": "Chlorophyll a", "definition": "Bright or blue-green in chromatograms; the chief photosynthetic pigment."},
                                {"term": "Chlorophyll b", "definition": "Yellow-green accessory pigment broadening light capture."},
                                {"term": "Xanthophylls", "definition": "Yellow accessory pigments aiding energy transfer and photoprotection."},
                                {"term": "Carotenoids", "definition": "Yellow to yellow-orange accessory pigments shielding Chl a from photo-oxidation."},
                            ],
                            "Accessory pigments widen the usable sunlight spectrum and protect Chlorophyll a from photo-oxidation.",
                        ),
                    },
                },
                {
                    "scene_key": "ch04-spectra-lab",
                    "scene_type": "diagram",
                    "title": "Interactive Lab: Absorption vs. Action Spectrum (Fig. 11.3)",
                    "learning_objective": "Compare Chlorophyll a, Chlorophyll b, and Carotenoid absorption against photosynthetic rate.",
                    "narration_text": (
                        "Explore NCERT Figures 11.3a, b, and c interactively. Sweep the wavelength slider from 400 to "
                        "700 nanometres. Notice the twin absorption peaks in the blue and red regions, the low absorption "
                        "trough in green light around 535 nanometres, and why photosynthesis continues across intermediate "
                        "wavelengths thanks to accessory pigments."
                    ),
                    "content": {
                        "diagram_id": "sunlight-absorption-spectrum",
                        "textbook_card": _tb(
                            "Figures 11.3a, 11.3b & 11.3c Explained",
                            "Maximum photosynthesis matches Chlorophyll a absorption peaks in blue and red light, broadened by accessory pigments.",
                            "Figure 11.3c superimposes the action spectrum of photosynthesis on Chlorophyll a's absorption spectrum. They match closely in blue and red—confirming Chl a as chief pigment—yet there is no complete 1-to-1 overlap because Chl b, xanthophylls, and carotenoids harvest additional wavelengths.",
                            [
                                {"term": "Absorption Spectrum", "definition": "Graph of how strongly each pigment absorbs light across 400-700 nm (Fig. 11.3a)."},
                                {"term": "Action Spectrum", "definition": "Graph of photosynthesis rate (measured by O2 release) across wavelengths (Fig. 11.3b)."},
                                {"term": "Photo-oxidation", "definition": "Light-induced oxidative damage to chlorophyll prevented by carotenoid accessory pigments."},
                            ],
                            "Blue and red light drive peak photosynthesis; green light is largely reflected and transmitted.",
                        ),
                    },
                    "visual_actions": [{"action": "show_diagram", "diagram_id": "sunlight-absorption-spectrum", "title": "Absorption & Action Spectra"}],
                },
                {
                    "scene_key": "ch04-quiz",
                    "scene_type": "quiz",
                    "title": "Check: Section 11.4 Photosynthetic Pigments",
                    "learning_objective": "Apply NCERT Exercise 5 on Chlorophyll a vs accessory pigments.",
                    "narration_text": "Now answer NCERT's thought experiment comparing Chlorophyll a and accessory pigments.",
                    "content": {
                        "textbook_card": _tb(
                            "Section 11.4 Quick Check",
                            "Verify the unique role of Chlorophyll a versus accessory pigments.",
                            "NCERT Exercise 5 asks: could a plant with abundant Chlorophyll b but zero Chlorophyll a carry out photosynthesis? No—only Chl a forms the reaction centre!",
                            [],
                            "Chlorophyll a is irreplaceable as the chief reaction centre; accessory pigments boost efficiency and photoprotection.",
                        ),
                    },
                },
            ],
            "questions": [
                _mcq(
                    "ncert_11_4_ex5",
                    "NCERT Exercise 5: Suppose a plant had high concentrations of Chlorophyll b but completely lacked Chlorophyll a. Would it carry out photosynthesis?",
                    [
                        {"id": "a", "label": "No—Chlorophyll a is the chief pigment forming the reaction centre; accessory pigments only transfer energy to it"},
                        {"id": "b", "label": "Yes—Chlorophyll b directly splits water without Chlorophyll a"},
                        {"id": "c", "label": "Yes—Carotenoids can replace Chlorophyll a as the reaction centre"},
                        {"id": "d", "label": "Yes, but only in green light at 540 nm"},
                    ],
                    "a",
                    "Which single pigment forms the actual reaction centre in both PS I and PS II?",
                    "Photosynthesis requires Chlorophyll a at the reaction centre. Chlorophyll b, xanthophylls, and carotenoids are accessory pigments that capture extra wavelengths and protect Chl a from photo-oxidation.",
                ),
                _mcq(
                    "ncert_11_4_chrom",
                    "In a paper chromatogram of leaf pigments, what colours identify Chlorophyll a and Chlorophyll b respectively?",
                    [
                        {"id": "a", "label": "Chlorophyll a: bright or blue-green; Chlorophyll b: yellow-green"},
                        {"id": "b", "label": "Chlorophyll a: yellow-orange; Chlorophyll b: bright red"},
                        {"id": "c", "label": "Chlorophyll a: pure yellow; Chlorophyll b: blue-violet"},
                        {"id": "d", "label": "Both pigments appear identical dark brown"},
                    ],
                    "a",
                    "Recall the four chromatogram band colours in Section 11.4.",
                    "Paper chromatography separates Chlorophyll a (bright/blue-green), Chlorophyll b (yellow-green), xanthophylls (yellow), and carotenoids (yellow to yellow-orange).",
                ),
            ],
        },

        # =====================================================================
        # SECTION 11.5: WHAT IS LIGHT REACTION?
        # =====================================================================
        {
            "order": 5,
            "slug": "photosynthesis-ch05-how-plants-capture-sunlight",
            "title": "11.5 What Is Light Reaction?",
            "title_ml": "11.5 What Is Light Reaction?",
            "summary": (
                "Discover the photochemical phase: Light Harvesting Complexes (antennae, Figure 11.4), "
                "and the distinct Chlorophyll a reaction centres P680 (PS II) and P700 (PS I)."
            ),
            "difficulty": "intermediate",
            "estimated_minutes": 12,
            "objectives": [
                "List the four core events of the photochemical light reaction.",
                "Explain how the Light Harvesting Complex (LHC / antennae) funnels photon energy into the reaction centre (Figure 11.4).",
                "Contrast Photosystem II (P680) and Photosystem I (P700), including why they are numbered by discovery order.",
            ],
            "verified_facts": [
                "Light reactions (photochemical phase) include light absorption, water splitting, oxygen release, and formation of high-energy ATP and NADPH.",
                "Pigments are organised into two discrete Light Harvesting Complexes (LHC) inside Photosystem I (PS I) and Photosystem II (PS II).",
                "PS I and PS II are named in the sequence of their discovery, NOT the sequence in which they function during the light reaction.",
                "Each LHC has hundreds of protein-bound pigment molecules forming antennae around a single Chlorophyll a reaction centre.",
                "PS I reaction centre Chlorophyll a peaks at 700 nm (P700); PS II reaction centre peaks at 680 nm (P680).",
            ],
            "scenes": [
                {
                    "scene_key": "ch05-opening",
                    "scene_type": "introduction",
                    "title": "The Photochemical Phase & Two Photosystems",
                    "learning_objective": "Understand the four outputs of light reactions and how PS II and PS I are organised.",
                    "narration_text": (
                        "The light reaction—also called the photochemical phase—does four essential jobs: absorbing "
                        "light, splitting water, releasing oxygen, and forming high-energy ATP and NADPH. To capture "
                        "photons efficiently, thylakoid membranes organise hundreds of pigment molecules into two "
                        "discrete Light Harvesting Complexes: Photosystem I and Photosystem II."
                    ),
                    "content": {
                        "atmosphere": "sunlit_meadow",
                        "headline": "What Is Light Reaction?",
                        "sub": "Section 11.5 — Light Harvesting Complexes (Figure 11.4), P680, and P700.",
                        "textbook_card": _tb(
                            "Photosystems I & II and Their Antennae",
                            "Hundreds of antenna pigments harvest light and pass excitation energy to one central Chlorophyll a reaction centre.",
                            "Note an important naming fact: PS I and PS II are numbered in the order scientists discovered them—NOT the order they operate! In non-cyclic electron flow, PS II (P680) acts first and PS I (P700) acts second.",
                            [
                                {"term": "LHC (Antennae)", "definition": "Hundreds of protein-bound pigment molecules absorbing varied wavelengths to boost efficiency."},
                                {"term": "Reaction Centre", "definition": "The single Chlorophyll a molecule at each photosystem's core that launches excited electrons."},
                                {"term": "P680 (PS II)", "definition": "Photosystem II reaction centre Chlorophyll a with absorption maximum at 680 nm."},
                                {"term": "P700 (PS I)", "definition": "Photosystem I reaction centre Chlorophyll a with absorption peak at 700 nm."},
                            ],
                            "Antennae capture diverse wavelengths; the single Chl a reaction centre (P680 or P700) converts light into excited electrons.",
                        ),
                    },
                },
                {
                    "scene_key": "ch05-lhc-lab",
                    "scene_type": "diagram",
                    "title": "Interactive Animation: Light Harvesting Complex (Figure 11.4)",
                    "learning_objective": "Observe photons striking antenna pigments, resonance transfer to P680/P700, and electron ejection.",
                    "narration_text": (
                        "Watch NCERT Figure 11.4 in live motion. Fire a photon onto the antenna pigments and follow the "
                        "energy hopping from molecule to molecule until it hits the central Chlorophyll a reaction centre—"
                        "boosting an excited electron straight up to the primary electron acceptor. Toggle between PS II "
                        "P680 and PS I P700."
                    ),
                    "content": {
                        "diagram_id": "ncert-lhc-photosystems-lab",
                        "textbook_card": _tb(
                            "Figure 11.4 — The Light Harvesting Complex",
                            "Photon -> Antenna Pigment Molecules -> Single Chl a Reaction Centre -> Primary Electron Acceptor.",
                            "Because each LHC bundles hundreds of pigment molecules with proteins, the photosystem captures far more incoming light energy than a lone chlorophyll molecule ever could.",
                            [
                                {"term": "Primary Acceptor", "definition": "The specialised electron-accepting molecule positioned directly above the reaction centre."},
                                {"term": "Excitation", "definition": "Light energy boosts an electron in P680 or P700 into a higher-energy orbital."},
                            ],
                            "PS II peaks at 680 nm (P680); PS I peaks at 700 nm (P700).",
                        ),
                    },
                    "visual_actions": [{"action": "show_diagram", "diagram_id": "ncert-lhc-photosystems-lab", "title": "LHC Antenna Lab"}],
                },
                {
                    "scene_key": "ch05-quiz",
                    "scene_type": "quiz",
                    "title": "Check: Section 11.5 Light Harvesting Complexes",
                    "learning_objective": "Verify P680 vs P700 peaks and the discovery-order naming rule.",
                    "narration_text": "Check your knowledge of Photosystem I, Photosystem II, and the Light Harvesting Complex.",
                    "content": {
                        "textbook_card": _tb(
                            "Section 11.5 Quick Check",
                            "Match each photosystem to its exact reaction centre absorption peak.",
                            "PS I -> P700 (700 nm); PS II -> P680 (680 nm). Named by discovery sequence, not functional sequence.",
                            [],
                            "Each photosystem's reaction centre is a single Chlorophyll a molecule.",
                        ),
                    },
                },
            ],
            "questions": [
                _mcq(
                    "ncert_11_5_peaks",
                    "Which reaction centre absorption peaks correctly match Photosystem I (PS I) and Photosystem II (PS II)?",
                    [
                        {"id": "a", "label": "PS I has P700 (700 nm); PS II has P680 (680 nm)"},
                        {"id": "b", "label": "PS I has P680 (680 nm); PS II has P700 (700 nm)"},
                        {"id": "c", "label": "Both PS I and PS II absorb maximally at 550 nm green light"},
                        {"id": "d", "label": "PS I uses Chlorophyll b as its reaction centre; PS II uses xanthophyll"},
                    ],
                    "a",
                    "Remember: PS I was discovered first (P700) and PS II second (P680).",
                    "In PS I, the single reaction centre Chlorophyll a peaks at 700 nm (P700), while in PS II it peaks at 680 nm (P680).",
                ),
            ],
        },

        # =====================================================================
        # SECTION 11.6: THE ELECTRON TRANSPORT, PHOTOPHOSPHORYLATION & CHEMIOSMOSIS
        # =====================================================================
        {
            "order": 6,
            "slug": "photosynthesis-ch06-how-co2-enters",
            "title": "11.6 Electron Transport & Chemiosmosis",
            "title_ml": "11.6 Electron Transport & Chemiosmosis",
            "summary": (
                "Follow the Z-scheme (Fig. 11.5), water splitting at PS II, cyclic (Fig. 11.6) vs. non-cyclic "
                "photophosphorylation, and chemiosmotic ATP synthesis via CF0-CF1 ATP synthase (Fig. 11.7)."
            ),
            "difficulty": "intermediate",
            "estimated_minutes": 18,
            "objectives": [
                "Trace uphill and downhill redox electron transport in the Z-scheme from PS II to NADP+ (Figure 11.5).",
                "Write the water-splitting reaction (2H2O -> 4H+ + O2 + 4e-) on the inner lumen side of PS II.",
                "Compare non-cyclic photophosphorylation (grana: ATP + NADPH) with cyclic photophosphorylation (stroma lamellae: ATP only, Figure 11.6).",
                "Explain the three causes of the lumen proton gradient and how CF0-CF1 ATP synthase builds ATP (Figure 11.7).",
            ],
            "verified_facts": [
                "Z-scheme: PS II (P680) excites electrons uphill to an acceptor -> downhill through cytochromes ETS to PS I (P700) -> excited uphill to acceptor -> downhill to NADP+ forming NADPH + H+.",
                "Splitting of water on the inner (lumen) side of PS II: 2 H2O -> 4 H+ + O2 + 4 e-, replacing electrons lost from PS II.",
                "Non-cyclic photophosphorylation uses both PS II and PS I in grana to synthesise both ATP and NADPH + H+.",
                "Cyclic photophosphorylation occurs in stroma lamellae (which lack PS II and NADP reductase) or at wavelengths >680 nm, cycling electrons in PS I to make ATP only.",
                "Chemiosmotic Hypothesis (Fig. 11.7): Lumen H+ increases due to (a) water splitting in lumen, (b) H-carrier (plastoquinone) pumping H+ from stroma to lumen, and (c) NADP reductase consuming stroma H+.",
                "Protons diffuse from lumen back to stroma through the transmembrane CF0 channel of ATP synthase, triggering a conformational change in CF1 that catalyses ATP synthesis.",
            ],
            "scenes": [
                {
                    "scene_key": "ch06-opening",
                    "scene_type": "introduction",
                    "title": "The Z-Scheme, Photophosphorylation & Proton Gradient",
                    "learning_objective": "Connect electron transport, water splitting, and chemiosmotic ATP synthesis.",
                    "narration_text": (
                        "When P680 in Photosystem II absorbs 680 nanometre red light, excited electrons jump uphill to "
                        "an acceptor, glide downhill along cytochromes to Photosystem I, leap uphill again at 700 "
                        "nanometres, and finally reduce NADP plus to NADPH. Plotted on a redox potential scale, this "
                        "path traces the famous Z-scheme—while simultaneously pumping protons into the thylakoid lumen "
                        "to spin ATP synthase."
                    ),
                    "content": {
                        "atmosphere": "sunlit_meadow",
                        "headline": "Electron Transport & Chemiosmosis",
                        "sub": "Section 11.6 — Z-Scheme (Fig. 11.5), Cyclic Flow (Fig. 11.6), and CF0-CF1 ATP Synthase (Fig. 11.7).",
                        "textbook_card": _tb(
                            "Z-Scheme, Splitting of Water & Chemiosmosis",
                            "Light excites electrons through PS II and PS I, splits water in the lumen, builds a proton gradient, and drives CF0-CF1 ATP synthase.",
                            "Three simultaneous actions create a high proton concentration (low pH) inside the thylakoid lumen compared to the stroma: (a) water splitting releases H+ inside the lumen, (b) plastoquinone carries H+ from stroma into the lumen, and (c) stroma-side NADP reductase consumes stroma H+ to form NADPH + H+. Breakdown of this gradient through CF0-CF1 ATP synthase produces ATP.",
                            [
                                {"term": "Z-Scheme (Fig. 11.5)", "definition": "Characteristic Z-shaped electron flow path on a redox potential scale from PS II to NADP+."},
                                {"term": "Cyclic Photophosphorylation", "definition": "PS I-only electron loop in stroma lamellae (lacking PS II & NADP reductase) making only ATP."},
                                {"term": "CF0-CF1 ATP Synthase", "definition": "CF0 forms the transmembrane proton channel; CF1 protrudes into the stroma and synthesises ATP."},
                            ],
                            "Chemiosmosis requires four things: a membrane, a proton pump, a proton gradient, and ATP synthase.",
                        ),
                    },
                },
                {
                    "scene_key": "ch06-3d-thylakoid",
                    "scene_type": "interactive_3d",
                    "title": "3D Thylakoid Membrane & Rotating ATP Synthase",
                    "learning_objective": "Inspect PS II, water-splitting complex, Cyt b6f, PS I, FNR, and rotating CF0-CF1 ATP synthase in 3D.",
                    "narration_text": (
                        "Explore this hyperrealistic auto-rotating 3D model of the thylakoid phospholipid bilayer. "
                        "Watch electrons stream from Photosystem II through Cytochrome b6f to Photosystem I, oxygen "
                        "bubbles drift off the lumen water-splitting complex, and protons rush through the rotating "
                        "CF0-CF1 ATP synthase turbine into the stroma."
                    ),
                    "content": {
                        "scene_3d_id": "thylakoid-reactions",
                        "textbook_card": _tb(
                            "Figure 11.7 — 3D Molecular Machinery",
                            "Embedded protein complexes span the thylakoid membrane separating stroma (low H+) from lumen (high H+).",
                            "Notice the orientation: the water-splitting complex sits on the inner lumen side of PS II, while NADP reductase (FNR) and the CF1 catalytic head of ATP synthase face outward into the stroma so ATP and NADPH are released right where the Calvin cycle needs them.",
                            [
                                {"term": "Water Splitting", "definition": "2 H2O -> 4 H+ + O2 + 4 e- on the inner lumen side of PS II."},
                                {"term": "Thylakoid Lumen", "definition": "Interior space where H+ ions accumulate (measurable drop in pH)."},
                            ],
                            "Unlike mitochondria (where H+ accumulates in the intermembrane space), chloroplasts accumulate H+ inside the thylakoid lumen.",
                        ),
                    },
                    "visual_actions": [{"action": "show_3d_scene", "asset_id": "thylakoid-reactions", "focus_part": None, "hidden_parts": [], "show_labels": True}],
                },
                {
                    "scene_key": "ch06-light-lab",
                    "scene_type": "diagram",
                    "title": "Interactive Lab: Z-Scheme, Cyclic Flow & Chemiosmosis",
                    "learning_objective": "Step interactively through every phase of the light-dependent membrane reactions.",
                    "narration_text": (
                        "Step through the five molecular stages inside the thylakoid membrane—from 680 nanometre photon "
                        "excitation and water photolysis through Cytochrome b6f proton pumping, PS I NADPH production, "
                        "and chemiosmotic ATP synthesis."
                    ),
                    "content": {
                        "diagram_id": "light-dependent-reactions",
                        "textbook_card": _tb(
                            "Cyclic vs. Non-Cyclic Photophosphorylation",
                            "Grana membranes carry out non-cyclic flow (ATP + NADPH + O2); stroma lamellae perform cyclic flow (ATP only).",
                            "Why do plants need cyclic photophosphorylation? Because the Calvin cycle consumes 3 ATP for every 2 NADPH per CO2 fixed—cyclic electron flow around PS I tops up the extra ATP required.",
                            [
                                {"term": "Non-Cyclic Flow", "definition": "PS II + PS I in series; splits water; produces ATP, NADPH + H+, and O2."},
                                {"term": "Cyclic Flow (Fig. 11.6)", "definition": "PS I only (>680 nm, stroma lamellae); no water splitting, no O2, no NADPH—produces ATP only."},
                            ],
                            "Stroma lamellae lack both PS II and NADP reductase, so electron flow there is strictly cyclic.",
                        ),
                    },
                    "visual_actions": [{"action": "show_diagram", "diagram_id": "light-dependent-reactions", "title": "Light Reactions Lab"}],
                },
                {
                    "scene_key": "ch06-quiz",
                    "scene_type": "quiz",
                    "title": "Check: Section 11.6 Electron Transport & Chemiosmosis",
                    "learning_objective": "Test understanding of cyclic photophosphorylation and the chemiosmotic proton gradient.",
                    "narration_text": "Check your mastery of cyclic vs. non-cyclic photophosphorylation and chemiosmosis.",
                    "content": {
                        "textbook_card": _tb(
                            "Section 11.6 Quick Check",
                            "Verify where protons accumulate and what cyclic photophosphorylation produces.",
                            "Protons accumulate inside the thylakoid lumen; CF0 conducts H+ back to the stroma; CF1 synthesises ATP.",
                            [],
                            "Cyclic flow makes only ATP; non-cyclic Z-scheme flow makes both ATP and NADPH + H+ plus O2.",
                        ),
                    },
                },
            ],
            "questions": [
                _mcq(
                    "ncert_11_6_cyclic",
                    "Why does cyclic photophosphorylation in the stroma lamellae produce ONLY ATP and neither O2 nor NADPH + H+?",
                    [
                        {"id": "a", "label": "Stroma lamellae membranes lack both PS II and NADP reductase enzyme"},
                        {"id": "b", "label": "Stroma lamellae lack Chlorophyll a completely"},
                        {"id": "c", "label": "Stroma lamellae have no ATP synthase or electron transport chain"},
                        {"id": "d", "label": "Cyclic flow occurs only in complete darkness without photons"},
                    ],
                    "a",
                    "Check NCERT Section 11.6.2: which two complexes are absent from stroma lamellae membranes?",
                    "Stroma lamellae contain PS I and the electron transport chain but lack PS II (no water splitting/O2) and lack NADP reductase (no NADPH), so excited electrons cycle back to PS I making only ATP.",
                ),
                _mcq(
                    "ncert_11_6_chemiosmosis",
                    "During chemiosmosis in chloroplasts (Figure 11.7), where do protons (H+) accumulate to lower pH, and which enzyme subunit forms their transmembrane diffusion channel?",
                    [
                        {"id": "a", "label": "Inside the thylakoid lumen; protons exit via the CF0 channel of ATP synthase"},
                        {"id": "b", "label": "In the outer stroma; protons enter the lumen through RuBisCO"},
                        {"id": "c", "label": "Inside the vacuole; protons cross via guard cells"},
                        {"id": "d", "label": "Between the outer and inner envelope membranes; protons exit via PEPcase"},
                    ],
                    "a",
                    "Compare chloroplasts (lumen) to mitochondria (intermembrane space), and recall CF0 vs CF1.",
                    "Protons accumulate inside the thylakoid lumen (lowering lumen pH) and diffuse back into the stroma through the transmembrane CF0 channel, activating CF1 to synthesise ATP.",
                ),
            ],
        },

        # =====================================================================
        # SECTION 11.7: WHERE ARE THE ATP AND NADPH USED? (CALVIN CYCLE)
        # =====================================================================
        {
            "order": 7,
            "slug": "photosynthesis-ch07-two-stages",
            "title": "11.7 The Calvin Cycle (Using ATP & NADPH)",
            "title_ml": "11.7 The Calvin Cycle (Using ATP & NADPH)",
            "summary": (
                "Follow Melvin Calvin's Nobel Prize C14 discovery, the 5-carbon acceptor RuBP, the three stages "
                "of the Calvin cycle (Fig. 11.8), and the exact 18 ATP + 12 NADPH glucose ledger."
            ),
            "difficulty": "intermediate",
            "estimated_minutes": 16,
            "objectives": [
                "Describe how Melvin Calvin used radioactive 14C to identify 3-phosphoglyceric acid (3-PGA) and map the biosynthetic pathway.",
                "Explain why the primary CO2 acceptor turned out to be the 5-carbon ketose sugar RuBP rather than a 2-carbon compound.",
                "Walk through the three stages of Figure 11.8: Carboxylation (RuBisCO), Reduction (2 ATP + 2 NADPH), and Regeneration (1 ATP).",
                "Verify the 6-turn glucose balance: 6 CO2 + 18 ATP + 12 NADPH -> 1 Glucose + 18 ADP + 12 NADP+.",
            ],
            "verified_facts": [
                "Melvin Calvin (1911-1997, Nobel Prize 1961) used radioactive 14C in algal photosynthesis to prove the first stable CO2 fixation product in C3 plants is 3-phosphoglyceric acid (3-PGA, 3C).",
                "In C4 plants the first stable CO2 fixation product is 4-carbon oxaloacetic acid (OAA), yet the Calvin cycle occurs in ALL photosynthetic plants (both C3 and C4).",
                "The primary CO2 acceptor is unexpectedly a 5-carbon ketose sugar: ribulose-1,5-bisphosphate (RuBP).",
                "Three stages of the Calvin cycle (Fig. 11.8): (1) Carboxylation by RuBisCO forming 2 x 3-PGA, (2) Reduction using 2 ATP + 2 NADPH per CO2 to make triose phosphate (G3P), (3) Regeneration of RuBP using 1 ATP per CO2.",
                "Per CO2 fixed: 3 ATP and 2 NADPH are consumed. Making 1 molecule of glucose requires 6 turns: 6 CO2 + 18 ATP + 12 NADPH -> 1 Glucose + 18 ADP + 12 NADP+.",
            ],
            "scenes": [
                {
                    "scene_key": "ch07-opening",
                    "scene_type": "introduction",
                    "title": "Melvin Calvin & The Biosynthetic Phase",
                    "learning_objective": "Understand Melvin Calvin's C14 discovery and the 5-carbon RuBP acceptor.",
                    "narration_text": (
                        "Just after World War II, chemist Melvin Calvin put radioactive Carbon-14 to peaceful scientific "
                        "use—tracing how green algae convert carbon dioxide into sugar, work that earned him the 1961 "
                        "Nobel Prize. Scientists spent years searching for a 2-carbon CO2 acceptor before discovering "
                        "that CO2 actually binds to a 5-carbon ketose sugar called RuBP, splitting immediately into "
                        "two 3-carbon molecules of 3-PGA."
                    ),
                    "content": {
                        "atmosphere": "forest_canopy",
                        "headline": "The Calvin Cycle",
                        "sub": "Section 11.7 — Carboxylation, Reduction, and Regeneration in the stroma (Figure 11.8).",
                        "textbook_card": _tb(
                            "Melvin Calvin's C14 Discovery & Primary Acceptor RuBP",
                            "The Calvin pathway operates in ALL photosynthetic plants—both C3 and C4—using ATP and NADPH in the stroma.",
                            "When CO2 enters the stroma, RuBP carboxylase-oxygenase (RuBisCO) joins 1 CO2 (1C) to 1 RuBP (5C), forming two 3-carbon 3-PGA molecules. Every turn requires 3 ATP and 2 NADPH, so 6 full turns fix 6 CO2 into one 6-carbon glucose equivalent via triose phosphate (G3P).",
                            [
                                {"term": "Melvin Calvin (1961 Nobel)", "definition": "Mapped the carbon assimilation cycle using radioactive 14C in green algae."},
                                {"term": "RuBP (5C)", "definition": "Ribulose-1,5-bisphosphate—the 5-carbon ketose sugar primary CO2 acceptor."},
                                {"term": "RuBisCO", "definition": "RuBP carboxylase-oxygenase—catalyses carboxylation of RuBP to two 3-PGA molecules."},
                                {"term": "3-PGA (3C)", "definition": "3-phosphoglyceric acid—the first stable product of CO2 fixation in C3 plants."},
                            ],
                            "6 turns of the Calvin cycle take in 6 CO2, 18 ATP, and 12 NADPH to output 1 Glucose, 18 ADP, and 12 NADP+.",
                        ),
                    },
                },
                {
                    "scene_key": "ch07-calvin-lab",
                    "scene_type": "diagram",
                    "title": "Interactive Lab: Figure 11.8 — Three Stages of the Calvin Cycle",
                    "learning_objective": "Step through Carboxylation, Reduction, and Regeneration and inspect the 6-turn ATP/NADPH ledger.",
                    "narration_text": (
                        "Step through NCERT Figure 11.8 stage by stage. First, RuBisCO fixes carbon dioxide onto RuBP "
                        "during carboxylation. Second, ATP and NADPH drive reduction to form triose phosphate—exporting "
                        "G3P to build sucrose and starch. Third, one more ATP per CO2 regenerates RuBP so the cycle "
                        "runs uninterrupted."
                    ),
                    "content": {
                        "diagram_id": "calvin-cycle-stroma",
                        "textbook_card": _tb(
                            "Figure 11.8 — Carboxylation · Reduction · Regeneration",
                            "Per CO2 fixed: 2 ATP + 2 NADPH in Reduction, plus 1 ATP in Regeneration = 3 ATP & 2 NADPH total.",
                            "NCERT Input/Output Table for 1 Glucose (6 turns): IN = 6 CO2, 18 ATP, 12 NADPH. OUT = 1 Glucose (built from 2 exported 3C triose-phosphate G3P molecules), 18 ADP, 12 NADP+. Notice the cycle exports 3-carbon G3P rather than popping out 6-carbon glucose in a single step!",
                            [
                                {"term": "1. Carboxylation", "definition": "Crucial fixation step: RuBP (5C) + CO2 -> 2 x 3-PGA (3C) catalysed by RuBisCO."},
                                {"term": "2. Reduction", "definition": "Uses 2 ATP + 2 NADPH per CO2 to reduce 3-PGA to triose phosphate (G3P)."},
                                {"term": "3. Regeneration", "definition": "Uses 1 ATP per CO2 to phosphorylate and reform RuBP so CO2 fixation continues."},
                            ],
                            "Because each CO2 needs 3 ATP vs 2 NADPH, cyclic photophosphorylation supplies the extra ATP.",
                        ),
                    },
                    "visual_actions": [{"action": "show_diagram", "diagram_id": "calvin-cycle-stroma", "title": "Calvin Cycle Fig 11.8"}],
                },
                {
                    "scene_key": "ch07-quiz",
                    "scene_type": "quiz",
                    "title": "Check: Section 11.7 The Calvin Cycle",
                    "learning_objective": "Verify the 5C RuBP acceptor and the 18 ATP / 12 NADPH tally for 1 glucose.",
                    "narration_text": "Verify the exact carbon count and ATP/NADPH budget of the Calvin cycle.",
                    "content": {
                        "textbook_card": _tb(
                            "Section 11.7 Quick Check",
                            "Count carbons and energy carriers across 6 turns of the Calvin cycle.",
                            "1 CO2 -> 3 ATP + 2 NADPH. Multiply by 6 turns for 1 glucose -> 18 ATP + 12 NADPH.",
                            [],
                            "RuBP is a 5-carbon ketose sugar; 6 turns consume 18 ATP and 12 NADPH.",
                        ),
                    },
                },
            ],
            "questions": [
                _mcq(
                    "ncert_11_7_ledger",
                    "How many molecules of ATP and NADPH are required across 6 turns of the Calvin cycle to synthesise ONE molecule of glucose?",
                    [
                        {"id": "a", "label": "18 ATP and 12 NADPH"},
                        {"id": "b", "label": "6 ATP and 6 NADPH"},
                        {"id": "c", "label": "12 ATP and 18 NADPH"},
                        {"id": "d", "label": "3 ATP and 2 NADPH"},
                    ],
                    "a",
                    "Each single CO2 fixed requires 3 ATP and 2 NADPH. Multiply by 6 CO2 molecules!",
                    "For every CO2 molecule fixed, 3 ATP (2 in reduction + 1 in regeneration) and 2 NADPH are used. Over 6 turns, that equals 18 ATP and 12 NADPH.",
                ),
                _mcq(
                    "ncert_11_7_acceptor",
                    "What is the primary CO2 acceptor in the Calvin cycle, and how many carbon atoms does it contain?",
                    [
                        {"id": "a", "label": "Ribulose-1,5-bisphosphate (RuBP) — a 5-carbon ketose sugar"},
                        {"id": "b", "label": "A 2-carbon compound that joins CO2 to make 3-PGA"},
                        {"id": "c", "label": "3-phosphoglyceric acid (3-PGA) — a 3-carbon acid"},
                        {"id": "d", "label": "Glucose — a 6-carbon hexose sugar"},
                    ],
                    "a",
                    "Scientists expected a 2-carbon acceptor, but the real acceptor splits into TWO 3-carbon 3-PGA molecules.",
                    "5-carbon RuBP + 1-carbon CO2 produces an unstable 6-carbon intermediate that immediately yields two 3-carbon 3-PGA molecules.",
                ),
            ],
        },

        # =====================================================================
        # SECTION 11.8: THE C4 PATHWAY (HATCH & SLACK)
        # =====================================================================
        {
            "order": 8,
            "slug": "photosynthesis-ch08-how-glucose-is-used",
            "title": "11.8 The C4 Pathway & Kranz Anatomy",
            "title_ml": "11.8 The C4 Pathway & Kranz Anatomy",
            "summary": (
                "Discover how dry tropical plants like maize and sorghum use Kranz wreath bundle sheath anatomy "
                "and the Hatch & Slack Pathway (Figure 11.9) to concentrate CO2 for high biomass productivity."
            ),
            "difficulty": "intermediate",
            "estimated_minutes": 14,
            "objectives": [
                "Describe Kranz ('wreath') leaf anatomy: thick gas-tight bundle sheath cells rich in chloroplasts with no intercellular spaces.",
                "Trace all four stages of the Hatch & Slack Pathway (Figure 11.9) across mesophyll and bundle sheath cells.",
                "Contrast enzyme localisation: mesophyll cells have PEPcase (lack RuBisCO), whereas bundle sheath cells have RuBisCO (lack PEPcase).",
            ],
            "verified_facts": [
                "C4 plants (e.g., maize, sorghum) are adapted to dry tropical regions: they tolerate higher temperatures, respond to high light, lack photorespiration, and produce greater biomass.",
                "Kranz ('wreath') anatomy consists of several layers of large bundle sheath cells around vascular bundles with abundant chloroplasts, thick walls impervious to gas exchange, and no intercellular spaces.",
                "In mesophyll cells (which lack RuBisCO), 3-carbon PEP fixes CO2 via PEP carboxylase (PEPcase) to form 4-carbon oxaloacetic acid (OAA), then malic/aspartic acid.",
                "C4 acids travel via plasmodesmata to bundle sheath cells (which are rich in RuBisCO and lack PEPcase), where decarboxylation releases CO2 into the Calvin cycle.",
                "The remaining 3-carbon acid returns to mesophyll cells to regenerate PEP, completing the Hatch & Slack cycle.",
            ],
            "scenes": [
                {
                    "scene_key": "ch08-opening",
                    "scene_type": "introduction",
                    "title": "Dry Tropical Specialists & Kranz Anatomy",
                    "learning_objective": "Understand why C4 leaves build a wreath of thick-walled bundle sheath cells.",
                    "narration_text": (
                        "Plants adapted to hot, dry tropical regions—such as maize and sorghum—evolved a remarkable "
                        "two-cell turbocharger called the C4 or Hatch and Slack pathway. Under a microscope, you can "
                        "spot a C4 leaf instantly by its Kranz anatomy: a wreath of large, thick-walled bundle sheath "
                        "cells packed tightly with chloroplasts around every leaf vein."
                    ),
                    "content": {
                        "atmosphere": "sunlit_meadow",
                        "headline": "The C4 Pathway & Kranz Anatomy",
                        "sub": "Section 11.8 — Hatch & Slack Pathway (Figure 11.9) in maize and sorghum.",
                        "textbook_card": _tb(
                            "Kranz Anatomy & Two-Cell Cooperation",
                            "C4 plants initially fix CO2 into 4-carbon OAA in mesophyll cells, then run the Calvin cycle inside gas-tight bundle sheath cells.",
                            "Even though only the bundle sheath cells carry out the Calvin cycle in C4 leaves (NCERT Exercise 3), C4 plants achieve higher productivity because they actively pump and trap high concentrations of CO2 around RuBisCO, completely preventing wasteful photorespiration.",
                            [
                                {"term": "Kranz Anatomy", "definition": "'Wreath' arrangement of thick-walled, gas-tight bundle sheath cells around vascular bundles with no intercellular spaces."},
                                {"term": "PEP (3C) & PEPcase", "definition": "3-carbon phosphoenol pyruvate and enzyme PEP carboxylase in mesophyll cells (which lack RuBisCO)."},
                                {"term": "OAA (4C)", "definition": "Oxaloacetic acid—the first stable 4-carbon product formed in C4 mesophyll cells."},
                            ],
                            "The Calvin cycle is common to BOTH C3 and C4 plants—in C4 plants it simply runs inside bundle sheath cells.",
                        ),
                    },
                },
                {
                    "scene_key": "ch08-c4-lab",
                    "scene_type": "diagram",
                    "title": "Interactive Animation: Hatch & Slack Pathway (Figure 11.9)",
                    "learning_objective": "Follow C4 acids down plasmodesmata into bundle sheath cells and C3 return to regenerate PEP.",
                    "narration_text": (
                        "Watch NCERT Figure 11.9 come alive! In the upper mesophyll cell, PEPcase fixes atmospheric "
                        "carbon dioxide onto 3-carbon PEP to build a 4-carbon acid. Follow that C4 acid streaming "
                        "through plasmodesmata into the thick-walled bundle sheath cell, where decarboxylation floods "
                        "the Calvin cycle with CO2 while the 3-carbon acid shuttles back up to rebuild PEP."
                    ),
                    "content": {
                        "diagram_id": "ncert-c4-kranz-lab",
                        "textbook_card": _tb(
                            "Figure 11.9 — Hatch & Slack Cycle Step-by-Step",
                            "1. Mesophyll Fixation (PEPcase) -> 2. Plasmodesmata Transport -> 3. Bundle Sheath Decarboxylation & Calvin Cycle (RuBisCO) -> 4. PEP Regeneration.",
                            "Remember the strict enzyme split: Mesophyll cells have PEPcase and LACK RuBisCO. Bundle sheath cells are rich in RuBisCO and LACK PEPcase.",
                            [
                                {"term": "Plasmodesmata", "definition": "Microscopic cytoplasmic bridges shuttling C4 malic/aspartic acid inward and C3 acid outward."},
                                {"term": "Decarboxylation", "definition": "Breakdown of C4 acid inside bundle sheath cells releasing concentrated CO2 + a 3-carbon acid."},
                            ],
                            "NCERT Exercise 2: You identify a C4 plant internally by inspecting a leaf vertical section for Kranz bundle sheath anatomy.",
                        ),
                    },
                    "visual_actions": [{"action": "show_diagram", "diagram_id": "ncert-c4-kranz-lab", "title": "Hatch & Slack Lab Fig 11.9"}],
                },
                {
                    "scene_key": "ch08-quiz",
                    "scene_type": "quiz",
                    "title": "Check: Section 11.8 The C4 Pathway",
                    "learning_objective": "Verify Kranz anatomy, PEPcase vs RuBisCO location, and NCERT Exercise 2.",
                    "narration_text": "Check your mastery of Kranz anatomy and enzyme localisation in C4 plants.",
                    "content": {
                        "textbook_card": _tb(
                            "Section 11.8 Quick Check",
                            "Match each enzyme and cycle to the exact C4 leaf cell type.",
                            "Mesophyll = PEPcase + initial C4 fixation. Bundle sheath = RuBisCO + Calvin cycle.",
                            [],
                            "Kranz bundle sheath cells are thick-walled, gas-impervious, chloroplast-rich, and lack intercellular spaces.",
                        ),
                    },
                },
            ],
            "questions": [
                _mcq(
                    "ncert_11_8_enzymes",
                    "In a C4 plant such as maize, where are PEPcase and RuBisCO located respectively?",
                    [
                        {"id": "a", "label": "PEPcase in mesophyll cells (lacking RuBisCO); RuBisCO in bundle sheath cells (lacking PEPcase)"},
                        {"id": "b", "label": "RuBisCO in mesophyll cells; PEPcase in bundle sheath cells"},
                        {"id": "c", "label": "Both enzymes work exclusively inside guard cells"},
                        {"id": "d", "label": "C4 plants do not possess RuBisCO or the Calvin cycle"},
                    ],
                    "a",
                    "Trace Figure 11.9: initial fixation happens in the upper mesophyll cell and the Calvin cycle in the lower bundle sheath cell.",
                    "In C4 plants, mesophyll cells contain PEPcase (no RuBisCO) to make C4 acids, while bundle sheath cells contain RuBisCO (no PEPcase) to run the Calvin cycle.",
                ),
                _mcq(
                    "ncert_11_8_kranz",
                    "NCERT Exercise 2: By inspecting which internal leaf structure under a microscope can you distinguish a C4 plant from a C3 plant?",
                    [
                        {"id": "a", "label": "Kranz anatomy — wreath-like layers of large, thick-walled, chloroplast-rich bundle sheath cells around vascular bundles"},
                        {"id": "b", "label": "Presence of a waxy upper cuticle"},
                        {"id": "c", "label": "Presence of green chlorophyll a inside chloroplasts"},
                        {"id": "d", "label": "Presence of xylem vessels inside leaf veins"},
                    ],
                    "a",
                    "Both C3 and C4 leaves have cuticles, xylem, and chlorophyll a. What unique wreath of cells surrounds C4 veins?",
                    "Vertical leaf sections reveal Kranz ('wreath') anatomy—large, gas-impervious bundle sheath cells tightly ringing the vascular bundles—exclusively in C4 plants.",
                ),
            ],
        },

        # =====================================================================
        # SECTION 11.9: PHOTORESPIRATION & C3 VS C4 COMPARISON
        # =====================================================================
        {
            "order": 9,
            "slug": "photosynthesis-ch09-what-affects-photosynthesis",
            "title": "11.9 Photorespiration & C3 vs C4 Plants",
            "title_ml": "11.9 Photorespiration & C3 vs C4 Plants",
            "summary": (
                "Understand RuBisCO's competitive binding to CO2 and O2, why photorespiration wastes ATP and "
                "releases CO2 in C3 plants, why C4 plants avoid it, and master NCERT Table 11.1."
            ),
            "difficulty": "intermediate",
            "estimated_minutes": 14,
            "objectives": [
                "Explain why RuBisCO's active site binds competitively to both CO2 and O2 depending on their relative concentration.",
                "Describe the wasteful photorespiratory pathway in C3 plants (1 PGA + 1 phosphoglycolate, CO2 released, ATP used, no sugar/ATP/NADPH made).",
                "Explain why C4 plants suppress RuBisCO oxygenase activity and complete NCERT Table 11.1.",
            ],
            "verified_facts": [
                "RuBisCO is the most abundant enzyme in the world; its active site binds competitively to both CO2 and O2, though affinity for CO2 is much higher when CO2:O2 is nearly equal.",
                "In C3 plants, when O2 binds RuBisCO, RuBP forms one 3-carbon phosphoglycerate (PGA) and one 2-carbon phosphoglycolate—initiating photorespiration.",
                "Photorespiration produces NO sugars, NO ATP, and NO NADPH; instead it releases CO2 while utilising ATP.",
                "C4 plants avoid photorespiration by breaking down C4 acids inside bundle sheath cells to raise intracellular CO2 at the RuBisCO active site, ensuring carboxylase activity.",
                "NCERT Table 11.1 temperature optima: C3 plants 20-25 C vs C4 plants 30-40 C.",
            ],
            "scenes": [
                {
                    "scene_key": "ch09-opening",
                    "scene_type": "introduction",
                    "title": "RuBisCO's Dual Nature & The Cost of Photorespiration",
                    "learning_objective": "Understand why photorespiration reduces C3 yields but does not occur in C4 plants.",
                    "narration_text": (
                        "RuBisCO is the most abundant enzyme on Earth, yet it has a surprising quirk built into its name: "
                        "RuBP carboxylase-oxygenase. Its active site can bind both carbon dioxide and oxygen competitively. "
                        "When oxygen wins in a C3 plant, photorespiration begins—releasing CO2, spending ATP, and making "
                        "zero sugar."
                    ),
                    "content": {
                        "atmosphere": "sunlit_meadow",
                        "headline": "Photorespiration",
                        "sub": "Section 11.9 — Competitive binding at RuBisCO & NCERT Table 11.1 (C3 vs C4).",
                        "textbook_card": _tb(
                            "Carboxylase vs. Oxygenase Activity of RuBisCO",
                            "Relative CO2:O2 concentration decides whether RuBisCO runs productive carboxylation or wasteful photorespiration.",
                            "In C3 plants, O2 binding splits RuBP into one 3-carbon PGA and one 2-carbon phosphoglycolate. Photorespiration makes neither sugar nor ATP nor NADPH—instead it loses fixed CO2 while consuming ATP. In C4 plants, bundle sheath decarboxylation keeps CO2 concentrated right at RuBisCO, minimising oxygenase activity.",
                            [
                                {"term": "Photorespiration", "definition": "Wasteful oxygenation pathway in C3 plants forming phosphoglycolate (2C), releasing CO2, and consuming ATP without making sugar."},
                                {"term": "Competitive Binding", "definition": "CO2 and O2 compete for the exact same active site on RuBisCO; whichever has favourable relative concentration wins."},
                            ],
                            "NCERT Exercise 4: C4 plants carry out far more carboxylation because bundle sheath C4 breakdown keeps intracellular CO2 high at RuBisCO.",
                        ),
                    },
                },
                {
                    "scene_key": "ch09-photoresp-lab",
                    "scene_type": "diagram",
                    "title": "Interactive Lab: RuBisCO Competition & NCERT Table 11.1",
                    "learning_objective": "Test how O2:CO2 stress affects C3 vs C4 plants and inspect every row of NCERT Table 11.1.",
                    "narration_text": (
                        "Toggle between a C3 plant and a C4 plant and raise the O2-to-CO2 stress slider. Watch C3 "
                        "RuBisCO divert into wasteful phosphoglycolate photorespiration while C4 RuBisCO stays locked "
                        "on carboxylation! Then open the NCERT Table 11.1 tab to compare C3 and C4 plants side by side."
                    ),
                    "content": {
                        "diagram_id": "ncert-photorespiration-lab",
                        "textbook_card": _tb(
                            "NCERT Table 11.1 — C3 vs C4 Mastery",
                            "Compare cell types, primary acceptors (RuBP 5C vs PEP 3C), first products (3-PGA 3C vs OAA 4C), photorespiration, and temperature optima.",
                            "Key contrasts from Table 11.1: C3 fixes CO2 in 1 cell type (mesophyll), primary acceptor RuBP (5C), first product PGA (3C), high photorespiration at high light/low CO2, optimum 20-25 C. C4 uses 2 cell types (mesophyll + bundle sheath), primary acceptor PEP (3C), first product OAA (4C), negligible photorespiration, optimum 30-40 C.",
                            [
                                {"term": "Phosphoglycolate (2C)", "definition": "Two-carbon product formed alongside 3-PGA when O2 binds RuBisCO."},
                                {"term": "Temperature Optimum", "definition": "C3 plants peak around 20-25 C; tropical C4 plants thrive at 30-40 C."},
                            ],
                            "Eliminating photorespiration is why C4 crops deliver superior yields in hot, bright climates.",
                        ),
                    },
                    "visual_actions": [{"action": "show_diagram", "diagram_id": "ncert-photorespiration-lab", "title": "Photorespiration & Table 11.1"}],
                },
                {
                    "scene_key": "ch09-quiz",
                    "scene_type": "quiz",
                    "title": "Check: Section 11.9 Photorespiration",
                    "learning_objective": "Verify the products of photorespiration and why C4 suppresses it.",
                    "narration_text": "Verify what happens during photorespiration in C3 plants versus C4 plants.",
                    "content": {
                        "textbook_card": _tb(
                            "Section 11.9 Quick Check",
                            "Distinguish productive carboxylation from wasteful photorespiration.",
                            "Photorespiration makes NO sugar, NO ATP, NO NADPH—it consumes ATP and releases CO2.",
                            [],
                            "C4 decarboxylation floods bundle sheath RuBisCO with CO2 so oxygenation cannot compete.",
                        ),
                    },
                },
            ],
            "questions": [
                _mcq(
                    "ncert_11_9_photoresp",
                    "In C3 plants, what happens when O2 binds to RuBisCO instead of CO2 during photorespiration?",
                    [
                        {"id": "a", "label": "RuBP forms one PGA and one 2-carbon phosphoglycolate; CO2 is released, ATP is consumed, and no sugar or NADPH is made"},
                        {"id": "b", "label": "Extra glucose and extra ATP are synthesised faster than normal"},
                        {"id": "c", "label": "RuBP converts directly into 4-carbon oxaloacetic acid (OAA)"},
                        {"id": "d", "label": "Water splitting accelerates to double oxygen production"},
                    ],
                    "a",
                    "Review Section 11.9: does photorespiration generate sugar, ATP, or NADPH?",
                    "Photorespiration produces one phosphoglycerate and one 2-carbon phosphoglycolate, yields neither sugar nor ATP nor NADPH, and wastes ATP while releasing CO2.",
                ),
                _mcq(
                    "ncert_11_9_ex4",
                    "NCERT Exercise 4: Why does RuBisCO carry out predominantly carboxylation (not oxygenation) in C4 plants?",
                    [
                        {"id": "a", "label": "Decarboxylation of C4 acids inside bundle sheath cells maintains a very high CO2 concentration at the RuBisCO active site"},
                        {"id": "b", "label": "C4 RuBisCO has lost its binding site for both gases"},
                        {"id": "c", "label": "C4 plants grow strictly underwater where no oxygen exists"},
                        {"id": "d", "label": "PEPcase destroys all O2 molecules inside the mesophyll"},
                    ],
                    "a",
                    "Remember RuBisCO binding is competitive—it depends on the local CO2:O2 ratio.",
                    "Breaking down C4 acids in gas-tight bundle sheath cells elevates intracellular CO2 around RuBisCO, ensuring carboxylase activity dominates.",
                ),
            ],
        },

        # =====================================================================
        # SECTION 11.10: FACTORS AFFECTING PHOTOSYNTHESIS
        # =====================================================================
        {
            "order": 10,
            "slug": "photosynthesis-ch10-complete-journey",
            "title": "11.10 Factors Affecting Photosynthesis",
            "title_ml": "11.10 Factors Affecting Photosynthesis",
            "summary": (
                "Apply Blackman's (1905) Law of Limiting Factors across Light (Fig. 11.10 A-E, 10% saturation), "
                "CO2 Concentration (360 vs >450 uL/L), Temperature, and Water Stress—plus 3D stomatal control."
            ),
            "difficulty": "intermediate",
            "estimated_minutes": 16,
            "objectives": [
                "State Blackman's (1905) Law of Limiting Factors and distinguish internal plant factors from external environmental factors.",
                "Interpret NCERT Figure 11.10 regions A, B, C, D, and E (NCERT Exercise 8) and note light saturation at 10% of full sunlight.",
                "Contrast CO2 saturation in C4 (~360 uL/L) vs C3 (>450 uL/L) plants and explain greenhouse CO2 enrichment for tomatoes and bell peppers.",
                "Explain how temperature controls enzymatic carbon reactions and how water stress closes stomata and wilts leaves.",
            ],
            "verified_facts": [
                "Internal factors: number, size, age, orientation of leaves, mesophyll cells, chloroplasts, internal CO2, and chlorophyll amount.",
                "External factors: sunlight, temperature, CO2 concentration, and water availability.",
                "Blackman's (1905) Law of Limiting Factors: If a chemical process is affected by more than one factor, its rate is determined by the factor nearest to its minimal value.",
                "Figure 11.10 (Light): Linear increase at low light (region A, light is limiting); saturates at ~10% of full sunlight (point D / plateau C where another factor limits); extreme light breaks down chlorophyll.",
                "CO2 is the major limiting factor (atmosphere ~0.03-0.04%). C4 saturates at ~360 uL/L, whereas C3 responds beyond 450 uL/L (used in CO2-enriched greenhouses for tomatoes and bell peppers).",
                "Dark reactions are enzymatic and temperature-controlled (C4 higher optimum than C3; tropical > temperate). Water stress acts mainly indirectly by closing stomata (cutting CO2) and wilting leaves.",
            ],
            "scenes": [
                {
                    "scene_key": "ch10-opening",
                    "scene_type": "introduction",
                    "title": "Blackman's Law of Limiting Factors",
                    "learning_objective": "Understand how internal and external factors interact to set photosynthetic rate.",
                    "narration_text": (
                        "In nature, sunlight, carbon dioxide, temperature, and water all act on a leaf at the exact "
                        "same moment. In 1905, F.F. Blackman formulated the Law of Limiting Factors: when several "
                        "factors influence a biochemical process, its rate is governed by whichever factor sits nearest "
                        "to its minimal value—changing that factor directly changes the rate."
                    ),
                    "content": {
                        "atmosphere": "sunlit_meadow",
                        "headline": "Factors Affecting Photosynthesis",
                        "sub": "Section 11.10 — Blackman's Law, Figure 11.10 Light Curve, CO2, Temperature & Water.",
                        "textbook_card": _tb(
                            "Blackman's (1905) Law of Limiting Factors",
                            "When multiple factors affect photosynthesis, the rate is limited by the single factor nearest its minimum value.",
                            "Even a bright, CO2-rich leaf cannot photosynthesise if temperature is near freezing; warm it to its optimum and the rate climbs immediately. Internal factors (leaf age, size, orientation, chlorophyll) reflect genetics and growth, while external factors are light, CO2, temperature, and water.",
                            [
                                {"term": "Light Saturation (10%)", "definition": "Photosynthesis reaches light saturation at just 10% of full sunlight, so light rarely limits outdoor plants except in shade."},
                                {"term": "CO2 Major Limiting Factor", "definition": "Atmospheric CO2 is only 0.03-0.04%. C4 saturates near 360 uL/L; C3 responds past 450 uL/L."},
                                {"term": "Water Stress Effect", "definition": "Acts mainly indirectly by closing stomata (reducing CO2 entry) and causing leaves to wilt (reducing surface area)."},
                            ],
                            "Greenhouse growers enrich air with CO2 to boost yields of C3 crops such as tomatoes and bell peppers.",
                        ),
                    },
                },
                {
                    "scene_key": "ch10-limiting-lab",
                    "scene_type": "diagram",
                    "title": "Interactive Simulator: Blackman's Law & Figure 11.10 Curve",
                    "learning_objective": "Adjust Light, CO2, Water, and Temperature simultaneously and observe plateau shifts.",
                    "narration_text": (
                        "Take control of the four external factors—Light Intensity, CO2 Concentration, Water Availability, "
                        "and Temperature. Watch the live light-response curve rise linearly at low light and flatten into "
                        "a plateau once another factor becomes limiting, just as shown in NCERT Figure 11.10."
                    ),
                    "content": {
                        "diagram_id": "limiting-factors-sim",
                        "textbook_card": _tb(
                            "NCERT Figure 11.10 & Exercise 8 Analysis",
                            "Region A: light is limiting (linear rise). Point D: light saturation intensity. Region C/E: maximum rate capped by another limiting factor such as CO2 or temperature.",
                            "Notice how raising light intensity past point D does not raise photosynthesis until you raise the limiting factor (e.g., CO2 or water). And pushing temperature too high denatures enzymatic carbon reactions!",
                            [
                                {"term": "Region A (Fig. 11.10)", "definition": "Low light intensities showing a linear relationship where light is the limiting factor."},
                                {"term": "Point D & Plateau C", "definition": "D is light saturation (~10% full sun); along C, another factor (CO2/temperature) caps the rate."},
                            ],
                            "Extreme incident light beyond saturation causes chlorophyll breakdown and lowers photosynthesis.",
                        ),
                    },
                    "visual_actions": [{"action": "show_diagram", "diagram_id": "limiting-factors-sim", "title": "Blackman Limiting Factors Lab"}],
                },
                {
                    "scene_key": "ch10-3d-stomata",
                    "scene_type": "interactive_3d",
                    "title": "3D Guard Cells & Stomatal Water-CO2 Tradeoff",
                    "learning_objective": "Visualise how water stress closes stomata and restricts CO2 entry.",
                    "narration_text": (
                        "Finally, examine this auto-rotating 3D stomatal pore on the lower epidermis. Water stress "
                        "causes guard cells to lose turgor and close the pore—saving water vapour while immediately "
                        "choking off the CO2 supply needed by the Calvin cycle."
                    ),
                    "content": {
                        "scene_3d_id": "stomata-closeup",
                        "textbook_card": _tb(
                            "Section 11.10.4 — How Water Limits Photosynthesis",
                            "Water affects photosynthesis primarily through stomatal closure and leaf wilting rather than solely as a light-reaction reactant.",
                            "Because CO2 enters and water vapour exits through the exact same stomatal pores, drought stress forces guard cells shut—cutting CO2 availability while wilted leaves lose surface area and metabolic activity.",
                            [
                                {"term": "Guard Cells", "definition": "Paired epidermal cells that open the stomatal pore when turgid and close it under water stress."},
                                {"term": "Stomatal Closure", "definition": "Protective drought response that conserves water but limits CO2 diffusion into the leaf."},
                            ],
                            "Water stress reduces photosynthesis indirectly via stomatal closure and reduced wilted leaf area.",
                        ),
                    },
                    "visual_actions": [{"action": "show_3d_scene", "asset_id": "stomata-closeup", "focus_part": None, "hidden_parts": [], "show_labels": True}],
                },
                {
                    "scene_key": "ch10-quiz",
                    "scene_type": "quiz",
                    "title": "Check: Section 11.10 & NCERT Exercises",
                    "learning_objective": "Verify NCERT Exercise 8 (Figure 11.10) and CO2 saturation in C3 vs C4 crops.",
                    "narration_text": "Complete the final chapter check grounded directly in NCERT Section 11.10 and Exercise 8.",
                    "content": {
                        "textbook_card": _tb(
                            "Chapter 11 Final Mastery Check",
                            "Apply Blackman's Law, Figure 11.10, and C3 vs C4 CO2 saturation.",
                            "You have completed all 10 sections of NCERT Class XI Chapter 11: Photosynthesis in Higher Plants!",
                            [],
                            "CO2 is the major limiting factor; C3 greenhouse crops like tomatoes and bell peppers thrive under CO2 enrichment.",
                        ),
                    },
                },
            ],
            "questions": [
                _mcq(
                    "ncert_11_10_co2",
                    "At high light intensity, how do C4 and C3 plants differ in their CO2 saturation point, and which crops benefit from CO2-enriched greenhouses?",
                    [
                        {"id": "a", "label": "C4 saturates near 360 uL/L while C3 saturates only beyond 450 uL/L; C3 greenhouse crops like tomatoes and bell peppers gain higher yields"},
                        {"id": "b", "label": "C3 saturates at 100 uL/L while C4 requires 2000 uL/L"},
                        {"id": "c", "label": "Neither C3 nor C4 responds to CO2 changes at high light"},
                        {"id": "d", "label": "Atmospheric CO2 is 21% so CO2 is never a limiting factor"},
                    ],
                    "a",
                    "Check Section 11.10.2: atmospheric CO2 is 0.03-0.04% (300-400 uL/L). Which group still responds above 450 uL/L?",
                    "C4 plants saturate near 360 uL/L, whereas C3 plants keep responding past 450 uL/L—making current atmospheric CO2 limiting for C3 crops like greenhouse tomatoes and bell peppers.",
                ),
                _mcq(
                    "ncert_11_10_ex8",
                    "NCERT Exercise 8 (Figure 11.10): On the light-intensity vs. photosynthesis graph, at which region is light intensity the limiting factor, and at what percentage of full sunlight does light saturation occur?",
                    [
                        {"id": "a", "label": "Region A (steep linear rise); light saturation occurs at about 10% of full sunlight"},
                        {"id": "b", "label": "Region C (flat plateau); light saturation occurs only at 100% desert noon sun"},
                        {"id": "c", "label": "Light is never limiting in any region of Figure 11.10"},
                        {"id": "d", "label": "Region A is limited by soil minerals; saturation occurs at 95% sunlight"},
                    ],
                    "a",
                    "Look at Figure 11.10: where does increasing light intensity directly increase the rate linearly?",
                    "In Region A (low light intensities), rate rises linearly with light intensity so light is limiting; light saturation (point D) occurs at just 10% of full sunlight.",
                ),
            ],
        },
    ]


def seed_photosynthesis_course(db: Session) -> Course:
    """Create or update the single published NCERT Chapter 11 Photosynthesis course and archive legacy courses."""
    curr = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE"))
    if not curr:
        curr = Curriculum(
            code="CBSE",
            name_en="CBSE (NCERT)",
            name_ml="സിബിഎസ്ഇ (NCERT)",
            description_en="Central Board of Secondary Education — NCERT Curriculum",
            description_ml="സെൻട്രൽ ബോർഡ് ഓഫ് സെക്കൻഡറി എഡ്യൂക്കേഷൻ",
            is_active=True,
        )
        db.add(curr)
        db.flush()

    subj = db.scalar(
        select(Subject).where(
            Subject.curriculum_id == curr.id,
            Subject.code == "BIO-PHOTO-10",
        )
    )
    if not subj:
        subj = Subject(
            curriculum_id=curr.id,
            code="BIO-PHOTO-10",
            grade=11,
            name_en="Plant Physiology",
            name_ml="Plant Physiology",
            icon_key="sprout",
            color_token="emerald",
        )
        db.add(subj)
        db.flush()
    else:
        subj.grade = 11
        subj.name_en = "Plant Physiology"
        subj.name_ml = "Plant Physiology"

    teacher = db.scalar(select(TeacherProfile))

    course = db.scalar(select(Course).where(Course.subject_id == subj.id))
    if not course:
        course = db.scalar(select(Course).where(Course.title_en == PHOTOSYNTHESIS_COURSE_TITLE_EN))

    course_desc = (
        "All 10 NCERT Class 11 Photosynthesis lessons rebuilt as interactive HTML-video classrooms with Ms. Asha: "
        "chalkboard drawings synced word-for-word, hands-on experiments, Z-scheme & Calvin cycle labs, Kranz anatomy, and guided hints."
    )
    if not course:
        course = Course(
            author_teacher_id=teacher.id if teacher else None,
            curriculum_id=curr.id,
            subject_id=subj.id,
            grade=11,
            title_en=PHOTOSYNTHESIS_COURSE_TITLE_EN,
            title_ml=PHOTOSYNTHESIS_COURSE_TITLE_ML,
            description=course_desc,
            status="published",
        )
        db.add(course)
        db.flush()
    else:
        course.status = "published"
        course.subject_id = subj.id
        course.grade = 11
        course.title_en = PHOTOSYNTHESIS_COURSE_TITLE_EN
        course.title_ml = PHOTOSYNTHESIS_COURSE_TITLE_ML
        course.description = course_desc

    base_ts = datetime(2026, 1, 1, 8, 0, 0, tzinfo=timezone.utc)
    blueprints = _chapter_blueprints()

    for bp in blueprints:
        order_idx = bp["order"]
        ch = db.scalar(
            select(Chapter).where(
                Chapter.subject_id == subj.id,
                Chapter.order_index == order_idx,
            )
        )
        if not ch:
            ch = Chapter(
                subject_id=subj.id,
                order_index=order_idx,
                title_en=bp["title"],
                title_ml=bp["title_ml"],
                summary_en=bp["summary"],
                summary_ml=bp["summary"],
                approved_facts_json=[{"fact": f} for f in bp["verified_facts"]],
            )
            db.add(ch)
            db.flush()
        else:
            ch.title_en = bp["title"]
            ch.title_ml = bp["title_ml"]
            ch.summary_en = bp["summary"]
            ch.summary_ml = bp["summary"]
            ch.approved_facts_json = [{"fact": f} for f in bp["verified_facts"]]

        les = db.scalar(select(Lesson).where(Lesson.slug == bp["slug"]))
        if not les:
            les = Lesson(
                slug=bp["slug"],
                author_teacher_id=teacher.id if teacher else None,
                curriculum_id=curr.id,
                subject_id=subj.id,
                chapter_id=ch.id,
                course_id=course.id,
                language="en",
                grade=11,
                title=bp["title"],
                title_ml=bp["title_ml"],
                summary=bp["summary"],
                learning_objectives_json=bp["objectives"],
                difficulty=bp["difficulty"],
                estimated_minutes=bp["estimated_minutes"],
                status="published",
                is_sample_content=False,
                current_version_number=1,
                created_at=base_ts + timedelta(minutes=order_idx * 10),
                updated_at=base_ts + timedelta(minutes=order_idx * 10),
            )
            db.add(les)
            db.flush()
            db.add(
                LessonVersion(
                    lesson_id=les.id,
                    version_number=1,
                    title=bp["title"],
                    language="en",
                    change_notes="NCERT Unit 4 Chapter 11: Photosynthesis in Higher Plants (10 interactive sections).",
                )
            )
        else:
            les.course_id = course.id
            les.subject_id = subj.id
            les.chapter_id = ch.id
            les.grade = 11
            les.language = "en"
            les.title = bp["title"]
            les.title_ml = bp["title_ml"]
            les.summary = bp["summary"]
            les.learning_objectives_json = bp["objectives"]
            les.difficulty = bp["difficulty"]
            les.estimated_minutes = bp["estimated_minutes"]
            les.status = "published"
            les.is_sample_content = False
            les.created_at = base_ts + timedelta(minutes=order_idx * 10)
            les.updated_at = base_ts + timedelta(minutes=order_idx * 10)

        existing_scenes = {
            s.scene_key: s
            for s in db.scalars(
                select(Scene).where(
                    Scene.lesson_id == les.id,
                    Scene.version_number == les.current_version_number,
                )
            ).all()
        }
        desired_keys = set()
        quiz_scene_id = None

        interactive_url = f"/interactive/photosynthesis/ch{order_idx:02d}/index.html"
        for s_idx, sc_bp in enumerate(bp["scenes"]):
            skey = sc_bp["scene_key"]
            desired_keys.add(skey)
            scene_content = {**sc_bp.get("content", {}), "interactive_html_url": interactive_url}
            sc = existing_scenes.get(skey)
            if not sc:
                sc = Scene(
                    lesson_id=les.id,
                    version_number=les.current_version_number,
                    order_index=s_idx,
                    scene_key=skey,
                    scene_type=sc_bp["scene_type"],
                    title=sc_bp["title"],
                    learning_objective=sc_bp["learning_objective"],
                    narration_text=sc_bp["narration_text"],
                    content_json=scene_content,
                    teacher_instructions_json=sc_bp.get("teacher_instructions", {}),
                    interactions_json=sc_bp.get("interactions", []),
                    visual_actions_json=sc_bp.get("visual_actions", []),
                )
                db.add(sc)
                db.flush()
            else:
                sc.order_index = s_idx
                sc.scene_type = sc_bp["scene_type"]
                sc.title = sc_bp["title"]
                sc.learning_objective = sc_bp["learning_objective"]
                sc.narration_text = sc_bp["narration_text"]
                sc.content_json = scene_content
                sc.visual_actions_json = sc_bp.get("visual_actions", [])
            if sc.scene_type == "quiz":
                quiz_scene_id = sc.id

        for old_key, old_sc in existing_scenes.items():
            if old_key not in desired_keys:
                db.delete(old_sc)

        existing_qs = {
            q.concept_tag: q
            for q in db.scalars(select(Question).where(Question.lesson_id == les.id)).all()
        }
        desired_tags = set()
        for q_bp in bp["questions"]:
            ctag = q_bp["concept_tag"]
            desired_tags.add(ctag)
            q_row = existing_qs.get(ctag)
            if not q_row:
                db.add(
                    Question(
                        author_teacher_id=teacher.id if teacher else None,
                        subject_id=subj.id,
                        chapter_id=ch.id,
                        lesson_id=les.id,
                        scene_id=quiz_scene_id,
                        question_type=q_bp["question_type"],
                        language="en",
                        difficulty=q_bp["difficulty"],
                        concept_tag=ctag,
                        prompt_text=q_bp["prompt_text"],
                        options_json=q_bp["options"],
                        correct_answer_json=q_bp["correct_answer"],
                        hints_json=q_bp["hints"],
                        explanation_text=q_bp["explanation_text"],
                        points=10,
                    )
                )
            else:
                q_row.scene_id = quiz_scene_id
                q_row.prompt_text = q_bp["prompt_text"]
                q_row.options_json = q_bp["options"]
                q_row.correct_answer_json = q_bp["correct_answer"]
                q_row.hints_json = q_bp["hints"]
                q_row.explanation_text = q_bp["explanation_text"]

        for old_tag, old_q in existing_qs.items():
            if old_tag not in desired_tags:
                db.delete(old_q)

    active_slugs = {bp["slug"] for bp in blueprints}
    archive_legacy_courses(db, course.id, active_lesson_slugs=active_slugs)
    db.commit()
    return course
