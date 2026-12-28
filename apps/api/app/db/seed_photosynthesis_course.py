"""Complete 10-Chapter Photosynthesis Course Seeder & Safe Legacy Course Archiver.

Course: PHOTOSYNTHESIS: THE SECRET LIFE OF PLANTS
Written in clear, warm, easy-to-understand language for young learners (ages 8-12)
while maintaining 100% scientific accuracy grounded in:
  - OpenStax Biology 2e (Chapter 8: Photosynthesis; Chapter 30: Plant Form and Physiology)
  - Biology LibreTexts (Botany & Plant Physiology)
  - Taiz, Zeiger, Moller & Murphy, Plant Physiology and Development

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

PHOTOSYNTHESIS_COURSE_SLUG_MARKER = "photosynthesis-secret-life-of-plants"
PHOTOSYNTHESIS_COURSE_TITLE_EN = "Photosynthesis: The Secret Life of Plants"
PHOTOSYNTHESIS_COURSE_TITLE_ML = "പ്രകാശസംശ്ലേഷണം: സസ്യങ്ങളുടെ രഹസ്യജീവിതം"

BACKUP_DIR = Path(__file__).resolve().parents[4] / "storage" / "backups"

BIOLOGICAL_REFERENCES = [
    "OpenStax Biology 2e — Chapter 8: Photosynthesis",
    "OpenStax Biology 2e — Chapter 30: Plant Form & Water Transport",
    "Biology LibreTexts — Plant Physiology",
    "Taiz & Zeiger — Plant Physiology and Development",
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


def archive_legacy_courses(db: Session, active_course_id: str) -> int:
    _backup_existing_catalog_once(db)
    archived_count = 0

    for co in db.scalars(select(Course)).all():
        if co.id != active_course_id and co.status != "archived":
            co.status = "archived"
            archived_count += 1

    for les in db.scalars(select(Lesson)).all():
        if les.course_id != active_course_id and les.status != "archived":
            les.status = "archived"

    db.flush()
    return archived_count


def _chapter_blueprints() -> List[Dict[str, Any]]:
    return [
        # =====================================================================
        # CHAPTER 01: MEET THE LIVING PLANT
        # =====================================================================
        {
            "order": 1,
            "slug": "photo-ch01-meet-the-living-plant",
            "title": "Chapter 01: Meet the Living Plant",
            "title_ml": "അധ്യായം 01: ജീവനുള്ള സസ്യത്തെ പരിചയപ്പെടാം",
            "summary": "Meet a real green plant! Discover how its roots, stem, leaves, veins, flower, and tiny green cells team up to make food from sunlight.",
            "difficulty": "foundation",
            "estimated_minutes": 12,
            "objectives": [
                "Spot the main parts of a living plant: roots, stem, leaves, leaf veins, and flowers.",
                "See how each plant part helps the plant drink water, catch sunlight, and stay alive.",
                "Zoom into tiny plant cells and green chlorophyll inside every leaf.",
            ],
            "verified_facts": [
                "Roots hold the plant steady in the soil and drink up water and minerals.",
                "The stem holds leaves up toward the sun and carries water and food inside tiny tubes.",
                "Leaves are flat green solar panels with veins that bring in water and carry food out.",
                "Inside leaf cells, tiny green chlorophyll catches sunlight energy.",
                "Flowers use the food made by leaves to grow seeds for new plants.",
            ],
            "scenes": [
                {
                    "scene_key": "ch01_cinematic_opening",
                    "scene_type": "introduction",
                    "title": "Meet a Plant Powered by Sunlight",
                    "learning_objective": "See how every part of a living plant works together like one smart team.",
                    "narration_text": "Say hello to a living green plant soaking up morning sunshine! Plants cannot walk to a kitchen to get lunch. Instead, their roots, stem, leaves, and tiny green cells team up to cook their own food using sunlight, water, and air.",
                    "content": {
                        "immersive_mode": "cinematic_storytelling",
                        "narrative_stage": "opening_hook",
                        "atmosphere": "forest_canopy",
                        "subtitle": "From roots underground to sunlit green leaves—let us discover how a living plant works!",
                        "body_text": "Every part of a plant has an important job: roots drink water from the soil, the stem holds the plant tall and carries liquids, leaves catch sunlight and air, and flowers make seeds.",
                        "textbook_card": {
                            "concept_title": "How a Living Plant Works as a Team",
                            "short_explanation": "A green plant makes its own food from sunlight, water, and air—scientists call food-makers like this autotrophs.",
                            "detailed_explanation": "A plant has two main teams working together. Underground, the roots grip the soil and sip up water and minerals. Above ground, the stem lifts the leaves into bright sunlight so they can catch light and breathe in carbon dioxide from the air.",
                            "terminology": [
                                {"term": "Autotroph", "definition": "A living thing (like a green plant) that makes its own food using sunlight."},
                                {"term": "Leaf Veins", "definition": "Tiny delivery pipes inside a leaf that bring water in and carry sugar out."},
                                {"term": "Chlorophyll", "definition": "The bright green helper inside leaf cells that catches sunlight energy."},
                            ],
                            "key_takeaway": "Every part of a plant—from roots in the dirt to veins in a leaf—helps bring water, air, and sunlight together.",
                            "scale_note": "First we look at the whole plant you can see with your eyes. Next, we will zoom all the way down into tiny cells!",
                            "references": BIOLOGICAL_REFERENCES[:2],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "living-plant", "focus_part": "leaves", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch01_3d_living_plant",
                    "scene_type": "interactive_3d",
                    "title": "Explore the 3D Living Plant",
                    "learning_objective": "Spin the 3D plant, zoom into a leaf, and click each part to learn what it does.",
                    "narration_text": "Try spinning this 3D plant around! Tap the roots in the soil, follow the green stem up, zoom right into a leaf and its veins, and peek inside a magnified plant cell glowing with green chlorophyll.",
                    "content": {
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "discovery",
                        "atmosphere": "forest_canopy",
                        "asset_3d_id": "living-plant",
                        "body_text": "Drag to spin the plant, tap any part to highlight it, or click the eye icon beside any part to hide or show it!",
                        "textbook_card": {
                            "concept_title": "Plant Parts and Their Jobs",
                            "short_explanation": "Roots drink water, stems stand tall and carry liquids, leaves catch sunlight, veins deliver supplies, and flowers grow seeds.",
                            "detailed_explanation": "Notice how the leaves spread out around the stem so they do not block each other's sunlight! Each leaf is thin and wide to catch lots of light. Inside every leaf cell, water fills a storage bubble (vacuole) to keep the leaf perky while green chlorophyll soaks up light.",
                            "terminology": [
                                {"term": "Roots", "definition": "Underground branches that hold the plant in place and drink soil water."},
                                {"term": "Stem", "definition": "The main stalk that lifts leaves toward the sun and holds water pipes."},
                                {"term": "Plant Cell", "definition": "A tiny building block of a plant with a strong wall and green chloroplasts inside."},
                            ],
                            "key_takeaway": "Every shape on a plant has a reason: flat leaves catch more sun, and branching veins reach every tiny cell.",
                            "scale_note": "The floating green plant cell next to the leaf is zoomed in about 500 times so you can see inside it easily.",
                            "references": BIOLOGICAL_REFERENCES[:2],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "living-plant", "focus_part": "leaves", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch01_structure_survival",
                    "scene_type": "diagram",
                    "title": "How Plant Parts Help Each Other",
                    "learning_objective": "See how roots, stem, leaves, and flowers depend on each other to survive.",
                    "narration_text": "Watch how the whole plant shares its work. Roots send water upward, the stem lifts leaves into the sunshine, and leaves make sweet food that feeds even the roots down in the dark soil.",
                    "content": {
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "explanation",
                        "atmosphere": "editorial_parchment",
                        "diagram_id": "plant-parts",
                        "body_text": "Tap each plant part on the diagram to see how it helps the whole plant stay healthy.",
                        "textbook_card": {
                            "concept_title": "Everyone Helps Everyone",
                            "short_explanation": "No part of a plant can live alone—roots need sugar from leaves, and leaves need water from roots.",
                            "detailed_explanation": "Because roots live underground in the dark, they cannot catch sunlight to make food. Leaves send sugar down to feed the roots, and roots send fresh water up to keep the leaves cool and full!",
                            "terminology": [
                                {"term": "Root System", "definition": "All the roots underground that anchor the plant and absorb water."},
                                {"term": "Shoot System", "definition": "Everything above ground—stems, leaves, and flowers."},
                            ],
                            "key_takeaway": "Making plant food takes teamwork between sunny leaves above ground and thirsty roots below ground.",
                            "references": BIOLOGICAL_REFERENCES[:2],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "plant-parts", "title": "Parts of a Flowering Plant", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch01_knowledge_check",
                    "scene_type": "quiz",
                    "title": "Quick Check: Living Plant Parts",
                    "learning_objective": "Check what you learned about plant parts.",
                    "narration_text": "Time for a quick check! Let us see what you discovered about the living plant.",
                    "content": {
                        "immersive_mode": "knowledge_challenge",
                        "narrative_stage": "verification",
                        "atmosphere": "editorial_parchment",
                    },
                },
            ],
            "questions": [
                {
                    "question_type": "mcq",
                    "concept_tag": "plant_anatomy_veins",
                    "difficulty": "foundation",
                    "prompt_text": "What is the main job of the tiny veins you can see running through a green leaf?",
                    "options": [
                        {"id": "a", "label": "Bringing water from the roots to leaf cells and carrying sugar out"},
                        {"id": "b", "label": "Catching sunlight instead of chlorophyll"},
                        {"id": "c", "label": "Pulling air directly out of the underground dirt"},
                        {"id": "d", "label": "Growing flower petals inside the leaf"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think of leaf veins like tiny water pipes and food highways inside the leaf."],
                    "explanation_text": "Leaf veins are tiny tubes (xylem and phloem) that bring fresh water from the roots into the leaf and carry newly made sugars out to the rest of the plant.",
                },
                {
                    "question_type": "mcq",
                    "concept_tag": "chlorophyll_location",
                    "difficulty": "foundation",
                    "prompt_text": "Where inside a green plant do we find chlorophyll that catches sunlight?",
                    "options": [
                        {"id": "a", "label": "Inside tiny chloroplasts in green leaf cells"},
                        {"id": "b", "label": "On underground root hairs in the dark soil"},
                        {"id": "c", "label": "Only on colorful flower petals"},
                        {"id": "d", "label": "Inside empty dry bark"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think about which part of the plant is bright green and loves sunshine!"],
                    "explanation_text": "Chlorophyll sits inside tiny green parts called chloroplasts within leaf cells, where sunlight shines right onto them.",
                },
            ],
        },
        # =====================================================================
        # CHAPTER 02: HOW WATER TRAVELS THROUGH A PLANT
        # =====================================================================
        {
            "order": 2,
            "slug": "photo-ch02-water-transport",
            "title": "Chapter 02: How Water Travels Through a Plant",
            "title_ml": "അധ്യായം 02: സസ്യത്തിലൂടെ ജലം എങ്ങനെ സഞ്ചരിക്കുന്നു",
            "summary": "Follow one drop of water as it climbs from damp soil through fuzzy root hairs, up stem xylem tubes, into leaf veins, and out into the air!",
            "difficulty": "foundation",
            "estimated_minutes": 14,
            "objectives": [
                "Follow water across all 8 stops from soil to the sky.",
                "Understand how fuzzy root hairs soak up water using osmosis.",
                "See how xylem tubes and leaf evaporation (transpiration) pull water upward like a straw.",
            ],
            "verified_facts": [
                "Soil water moves into tiny root hairs by osmosis—water naturally flows from wet soil into thirsty root cells.",
                "Root hairs are super-thin hair-like extensions that give roots huge soaking surface area.",
                "Xylem are hollow water tubes running from roots up the stem and into leaf veins.",
                "Water molecules stick to each other (cohesion) so they move up together like a chain.",
                "When water evaporates out of leaves (transpiration), it gently pulls more water up from the roots.",
            ],
            "scenes": [
                {
                    "scene_key": "ch02_opening",
                    "scene_type": "introduction",
                    "title": "How Does Water Climb Uphill?",
                    "learning_objective": "Discover how plants lift water all the way to their top leaves without a heart or pump.",
                    "narration_text": "Water always falls downward when you pour it—so how does a plant lift water all the way up from the ground to its highest leaves with no heart and no muscles? Let us slice open a plant and watch nature's clever water elevator!",
                    "content": {
                        "immersive_mode": "cinematic_storytelling",
                        "narrative_stage": "opening_hook",
                        "atmosphere": "monsoon_sky",
                        "subtitle": "From wet soil and fuzzy root hairs up hollow xylem tubes to the leaves.",
                        "textbook_card": {
                            "concept_title": "Nature's Giant Drinking Straw",
                            "short_explanation": "Plants pull water up from wet soil through tiny tubes called xylem when water evaporates from their leaves.",
                            "detailed_explanation": "Have you ever sipped juice through a straw? When you suck at the top, juice climbs up from the bottom! In a plant, warm sunlight dries tiny bits of water out of the leaves (transpiration). That gentle pull lifts a whole chain of water right up from the roots!",
                            "terminology": [
                                {"term": "Osmosis", "definition": "Water naturally moving from a wetter place (moist soil) into a thirstier place (inside root hair cells)."},
                                {"term": "Root Hairs", "definition": "Tiny hair-like fingers on roots that soak up water fast."},
                                {"term": "Xylem", "definition": "Hollow plant tubes that carry water strictly upward from roots to leaves."},
                                {"term": "Transpiration", "definition": "Water turning into invisible vapour and floating out of tiny pores in leaves."},
                            ],
                            "key_takeaway": "Leaves pull water upward like a drinking straw—water travels up through xylem from soil to sky!",
                            "scale_note": "The blue beads in our 3D model show the real direction water flows inside the plant—real water molecules are millions of times smaller.",
                            "references": BIOLOGICAL_REFERENCES[:2],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "plant-water-transport", "focus_part": "root_hairs", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch02_3d_cutaway",
                    "scene_type": "interactive_3d",
                    "title": "3D Plant Cutaway: Watch Water Climb!",
                    "learning_objective": "See water moving upward from soil through root hairs, stem xylem, leaf veins, and out as vapour.",
                    "narration_text": "Look inside this 3D cutaway plant. Blue water slips into the fuzzy root hairs, enters the hollow xylem straws in the stem, branches into the leaf veins, and drifts into the air as water vapour.",
                    "content": {
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "demonstration",
                        "atmosphere": "monsoon_sky",
                        "asset_3d_id": "plant-water-transport",
                        "body_text": "Try the camera buttons (Root Hairs, Stem Xylem, Leaf Veins), hide layers with the eye buttons, or slide Transpiration Pull Rate!",
                        "textbook_card": {
                            "concept_title": "Why the Water Chain Never Breaks",
                            "short_explanation": "Water molecules hold hands tightly (cohesion) and hug the xylem walls (adhesion), forming an unbroken column.",
                            "detailed_explanation": "Because water molecules attract each other like tiny magnets, pulling one water molecule out of a leaf gently tugs the next one up behind it—all the way down through the stem to the roots in the soil!",
                            "terminology": [
                                {"term": "Cohesion", "definition": "Water molecules sticking to each other like holding hands in a chain."},
                                {"term": "Adhesion", "definition": "Water molecules gently clinging to the inside walls of xylem tubes."},
                            ],
                            "key_takeaway": "Water always climbs UP in xylem: soil → root hairs → root tissues → stem xylem → leaf veins → leaf cells → transpiration.",
                            "scale_note": "Each glowing blue drop stands for billions of real water molecules moving together.",
                            "references": BIOLOGICAL_REFERENCES[:2],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "plant-water-transport", "focus_part": "xylem", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch02_follow_water_molecule",
                    "scene_type": "diagram",
                    "title": "Ride Along With One Water Molecule (8 Stops)",
                    "learning_objective": "Follow one H₂O molecule across all 8 stops from soil to sky.",
                    "narration_text": "Now let us follow one single water molecule on its eight-stop trip! Tap any numbered stop to see how it enters a root hair by osmosis, rides up the xylem, visits a green leaf cell, and floats away in transpiration.",
                    "content": {
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "student_interaction",
                        "atmosphere": "monsoon_sky",
                        "diagram_id": "water-transport-pathway",
                        "body_text": "Click any of the 8 stations—or press Play Journey—to follow one H₂O molecule from the soil all the way to the air.",
                        "textbook_card": {
                            "concept_title": "All 8 Stops of a Water Molecule",
                            "short_explanation": "1. Soil → 2. Root hairs → 3. Root tissues → 4. Xylem entry → 5. Up the stem → 6. Leaf veins → 7. Leaf cells → 8. Transpiration.",
                            "detailed_explanation": "Once water reaches a leaf cell at Stop 7, a small share goes into chloroplasts to help make food in photosynthesis. Most of it evaporates into the air at Stop 8—which keeps the pull going so fresh water keeps climbing!",
                            "terminology": [
                                {"term": "Water Potential", "definition": "How freely water can move—water always moves from wet soil toward drier air."},
                            ],
                            "key_takeaway": "Evaporation at the top of the leaf is what pulls fresh water up from the ground.",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "water-transport-pathway", "title": "Water Ascent: Soil to Leaf Transpiration", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch02_quiz",
                    "scene_type": "quiz",
                    "title": "Quick Check: How Water Travels",
                    "learning_objective": "Check your understanding of osmosis, root hairs, xylem, and transpiration.",
                    "narration_text": "Let us try two quick questions about how water climbs through a plant!",
                    "content": {
                        "immersive_mode": "knowledge_challenge",
                        "narrative_stage": "verification",
                        "atmosphere": "editorial_parchment",
                    },
                },
            ],
            "questions": [
                {
                    "question_type": "mcq",
                    "concept_tag": "osmosis_root_hairs",
                    "difficulty": "foundation",
                    "prompt_text": "How does water move from wet soil into a plant's tiny root hairs?",
                    "options": [
                        {"id": "a", "label": "By osmosis—water naturally moves into the thirstier root hair cells"},
                        {"id": "b", "label": "By tiny muscles pumping water underground"},
                        {"id": "c", "label": "By sunlight shining under the dirt"},
                        {"id": "d", "label": "By flowers pulling rain down the stem"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Remember the special word for water moving into root hairs across their thin skin."],
                    "explanation_text": "Root hairs have minerals and sugars inside, so water from the moist soil flows right into them naturally by osmosis!",
                },
                {
                    "question_type": "mcq",
                    "concept_tag": "xylem_transpiration_pull",
                    "difficulty": "standard",
                    "prompt_text": "What pulls the water column up through the xylem tubes to the leaves?",
                    "options": [
                        {"id": "a", "label": "Transpiration—water evaporating from leaves pulls cohesive water molecules upward"},
                        {"id": "b", "label": "Gravity pushing water upward"},
                        {"id": "c", "label": "Oxygen bubbles blowing up from the dirt"},
                        {"id": "d", "label": "Waxy leaf skin squeezing the stem"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think about sipping through a drinking straw—what happens at the top of the leaf?"],
                    "explanation_text": "When water evaporates from leaves through transpiration, it pulls the chain of water molecules right up the xylem tubes!",
                },
            ],
        },
        # =====================================================================
        # CHAPTER 03: INSIDE THE LEAF
        # =====================================================================
        {
            "order": 3,
            "slug": "photo-ch03-inside-the-leaf",
            "title": "Chapter 03: Inside the Leaf",
            "title_ml": "അധ്യായം 03: ഇലയുടെ ഉള്ളിലേക്ക്",
            "summary": "Zoom right inside a paper-thin leaf! Slice it open to see all 11 real layers—from its waxy raincoat on top to tiny breathing pores underneath.",
            "difficulty": "standard",
            "estimated_minutes": 15,
            "objectives": [
                "Find all 11 layers inside a leaf: cuticle, upper epidermis, palisade mesophyll, spongy mesophyll, air spaces, vein, xylem, phloem, lower epidermis, guard cells, and stomata.",
                "See why the top skin is clear and why tall palisade cells sit right underneath it.",
                "Understand how spongy air spaces, veins, and stomata let air and water meet inside the leaf.",
            ],
            "verified_facts": [
                "The waxy cuticle is a waterproof raincoat that stops the leaf from drying out.",
                "The upper epidermis is a clear window layer that lets sunlight shine right through.",
                "Palisade mesophyll are tall, tightly packed green cells full of chloroplasts that catch the most light.",
                "Spongy mesophyll has round cells with open air spaces so CO2 gas can float around easily.",
                "Leaf veins have xylem on top (bringing water in) and phloem on bottom (carrying sugar out).",
                "The lower epidermis has tiny pores called stomata controlled by paired guard cells.",
            ],
            "scenes": [
                {
                    "scene_key": "ch03_opening",
                    "scene_type": "introduction",
                    "title": "A Busy City Hidden Inside a Leaf",
                    "learning_objective": "Picture a paper-thin leaf as a layered miniature solar factory.",
                    "narration_text": "Hold a leaf between your fingers—it feels thinner than a sheet of paper! Yet zoom in with a microscope, and it is a busy multi-story building with eleven special layers built to catch light, hold water, and let air move inside.",
                    "content": {
                        "immersive_mode": "cinematic_storytelling",
                        "narrative_stage": "opening_hook",
                        "atmosphere": "forest_canopy",
                        "subtitle": "Let us slice open a leaf and explore all 11 microscopic layers inside!",
                        "textbook_card": {
                            "concept_title": "Why a Leaf Has So Many Layers",
                            "short_explanation": "Even though a leaf is thinner than a fingernail, every layer inside has a special job to help make food.",
                            "detailed_explanation": "Top to bottom, a leaf works like a smart greenhouse: a waxy raincoat seals in water, clear window cells let sunbeams in, tall green palisade cells catch light, spongy rooms let air swirl around, veins deliver water and carry away sugar, and tiny bottom doors let gases in and out!",
                            "terminology": [
                                {"term": "Mesophyll", "definition": "The 'middle of the leaf' where most green food-making cells live."},
                                {"term": "Cuticle", "definition": "A thin, shiny waxy coat on top of the leaf that keeps water from drying out."},
                            ],
                            "key_takeaway": "Because a leaf is super thin, sunlight and carbon dioxide only have to travel a tiny distance to reach green cells.",
                            "scale_note": "A whole leaf cross-section is only about 0.3 millimeters thick—about as thick as three sheets of paper!",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "leaf-cross-section", "focus_part": "palisade_mesophyll", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch03_3d_leaf_section",
                    "scene_type": "interactive_3d",
                    "title": "3D Leaf Cross-Section: Explore All 11 Layers",
                    "learning_objective": "Inspect every real layer inside a 3D slice of a leaf, including xylem on top of phloem inside the vein.",
                    "narration_text": "Look inside this 3D block sliced from a green leaf. On top sits the shiny cuticle and clear upper skin. Right below stand tall palisade cells packed with green chloroplasts. Below them are round spongy cells, open air spaces, a vein with blue xylem above orange phloem, and a stomatal door on the bottom.",
                    "content": {
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "discovery",
                        "atmosphere": "forest_canopy",
                        "asset_3d_id": "leaf-cross-section",
                        "body_text": "Tap any layer to inspect it, click Explode to pull the layers apart, or use the eye icon to hide a layer and peek behind it!",
                        "textbook_card": {
                            "concept_title": "Meeting All 11 Structures Inside a Leaf",
                            "short_explanation": "Cuticle, upper epidermis, palisade mesophyll, spongy mesophyll, air spaces, vein, xylem, phloem, lower epidermis, guard cells, and stomata.",
                            "detailed_explanation": "Look at the round vein on the right: blue xylem tubes sit in the upper half bringing fresh water from the roots, while amber phloem tubes sit in the lower half carrying sweet food back out to the stem!",
                            "terminology": [
                                {"term": "Palisade Mesophyll", "definition": "Tall upright cells right under the top skin—packed with chloroplasts to catch sunlight."},
                                {"term": "Spongy Mesophyll", "definition": "Loosely spaced round cells with big air pockets between them for gas movement."},
                                {"term": "Xylem & Phloem", "definition": "The two delivery pipes inside a vein: xylem brings water in, phloem carries sugar out."},
                            ],
                            "key_takeaway": "Every layer sits in the smartest spot: clear glass on top for sunlight, air doors underneath where it is cooler!",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "leaf-cross-section", "focus_part": "palisade_mesophyll", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch03_histology_hotspots",
                    "scene_type": "diagram",
                    "title": "Slice Open the Leaf: Interactive 11-Part Inspector",
                    "learning_objective": "Slide open the leaf and click every structure to learn its role.",
                    "narration_text": "Use the Cut Open Leaf slider to peel open the leaf yourself! Then tap any of the eleven parts—like the waxy cuticle, palisade cells, xylem, phloem, or guard cells—to light it up and see what it does.",
                    "content": {
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "student_interaction",
                        "atmosphere": "editorial_parchment",
                        "diagram_id": "leaf-cross-section-lab",
                        "body_text": "Move the Cut Open Leaf slider and click any of the 11 labels to highlight that part.",
                        "textbook_card": {
                            "concept_title": "Why Most Pores Sit Under the Leaf",
                            "short_explanation": "The underside of a leaf is cooler and shadier, so keeping stomata underneath saves precious water.",
                            "detailed_explanation": "Sunlight shines straight down on the top of a leaf, making the top warmer. By sealing the top with a waxy cuticle and placing breathing pores (stomata) mostly on the cooler underside, the plant can take in carbon dioxide without drying out too fast!",
                            "terminology": [
                                {"term": "Upper & Lower Epidermis", "definition": "The protective top and bottom skin layers of a leaf."},
                                {"term": "Guard Cells & Stomata", "definition": "Two bean-shaped cells that open and close a tiny breathing hole (stoma)."},
                            ],
                            "key_takeaway": "Sunlight enters from the top, air enters from the bottom, and veins connect to the middle!",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "leaf-cross-section-lab", "title": "Histological Cross-Section of a Dicot Leaf", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch03_quiz",
                    "scene_type": "quiz",
                    "title": "Quick Check: Inside the Leaf",
                    "learning_objective": "Check what you learned about leaf layers.",
                    "narration_text": "Let us check how well you know the hidden layers inside a leaf!",
                    "content": {
                        "immersive_mode": "knowledge_challenge",
                        "narrative_stage": "verification",
                        "atmosphere": "editorial_parchment",
                    },
                },
            ],
            "questions": [
                {
                    "question_type": "mcq",
                    "concept_tag": "palisade_mesophyll_function",
                    "difficulty": "standard",
                    "prompt_text": "Which layer of tall upright cells right below the top skin holds the most chloroplasts to catch sunlight?",
                    "options": [
                        {"id": "a", "label": "Palisade mesophyll"},
                        {"id": "b", "label": "Waxy cuticle"},
                        {"id": "c", "label": "Xylem water pipes"},
                        {"id": "d", "label": "Lower epidermis"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think of the tall green tower cells standing side by side near the top of the leaf."],
                    "explanation_text": "Palisade mesophyll cells stand tall right under the clear upper epidermis and are packed with chloroplasts to catch maximum sunlight!",
                },
                {
                    "question_type": "mcq",
                    "concept_tag": "spongy_air_spaces",
                    "difficulty": "standard",
                    "prompt_text": "Why are there open air spaces between the spongy mesophyll cells?",
                    "options": [
                        {"id": "a", "label": "So carbon dioxide gas can float easily from the stomata to green leaf cells"},
                        {"id": "b", "label": "To store hard rocks inside the leaf"},
                        {"id": "c", "label": "To block sunlight from getting in"},
                        {"id": "d", "label": "To catch rainwater from the sky"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Gases move super fast through open air spaces!"],
                    "explanation_text": "Air spaces inside the spongy layer act like open hallways so CO₂ entering through stomata can quickly reach every green cell.",
                },
            ],
        },
        # =====================================================================
        # CHAPTER 04: THE CHLOROPLAST
        # =====================================================================
        {
            "order": 4,
            "slug": "photo-ch04-the-chloroplast",
            "title": "Chapter 04: The Chloroplast",
            "title_ml": "അധ്യായം 04: ഹരിതകണം (ക്ലോറോപ്ലാസ്റ്റ്)",
            "summary": "Shrink down and fly inside a real 3D chloroplast—see its double wall, stacked pancake-like thylakoids (grana), liquid stroma, and glowing chlorophyll!",
            "difficulty": "standard",
            "estimated_minutes": 13,
            "objectives": [
                "Spot the outer membrane, inner membrane, stroma, thylakoids, grana, thylakoid membrane, and pigments.",
                "Learn the two workspaces inside a chloroplast: thylakoids catch light, and stroma builds sugars.",
                "See how chlorophyll pigments sit on thylakoid membranes to absorb light energy.",
            ],
            "verified_facts": [
                "A chloroplast has two protective skins: an outer membrane and an inner membrane.",
                "The stroma is the warm, enzyme-rich liquid filling the inside of the chloroplast.",
                "Thylakoids are flat green discs stacked like neat piles of coins called grana.",
                "Chlorophyll and other light-catching pigments sit inside the thylakoid membrane.",
                "Stacking thylakoids into grana packs tons of sunlight-catching surface into a tiny space.",
            ],
            "scenes": [
                {
                    "scene_key": "ch04_opening",
                    "scene_type": "introduction",
                    "title": "Inside the Leaf's Tiny Solar Kitchen",
                    "learning_objective": "See that a chloroplast is not a plain green ball—it has detailed rooms inside!",
                    "narration_text": "One single green leaf cell can hold fifty to a hundred chloroplasts! If you shrink down and step inside one, you will see it is not a plain green ball—it has two outer walls, neat stacks of green coin-like discs, and a busy liquid space all around them.",
                    "content": {
                        "immersive_mode": "cinematic_storytelling",
                        "narrative_stage": "opening_hook",
                        "atmosphere": "forest_canopy",
                        "subtitle": "Double walls, coin-like stacks called grana, enzyme-rich stroma, and light-catching chlorophyll.",
                        "textbook_card": {
                            "concept_title": "Two Rooms Inside Every Chloroplast",
                            "short_explanation": "A chloroplast has flat stacked discs (thylakoids) that catch sunlight, surrounded by liquid (stroma) where sugars are built.",
                            "detailed_explanation": "Imagine a mini kitchen with two stations: Station 1 is the tall green stacks of discs called grana (made of thylakoids), where chlorophyll catches light energy. Station 2 is the watery stroma all around the stacks, where enzymes use that energy to build plant food!",
                            "terminology": [
                                {"term": "Thylakoid", "definition": "A flat, coin-shaped green sac inside a chloroplast that holds chlorophyll."},
                                {"term": "Grana", "definition": "Neat vertical stacks of thylakoid discs (one stack is called a granum)."},
                                {"term": "Stroma", "definition": "The clear, enzyme-filled fluid surrounding the grana where sugars are made."},
                            ],
                            "key_takeaway": "Thylakoid stacks catch sunlight; the surrounding stroma builds the sugar!",
                            "scale_note": "A real chloroplast is tiny—about 50 of them lined up would only match the width of one human hair!",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "chloroplast-3d", "focus_part": "grana", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch04_3d_chloroplast",
                    "scene_type": "interactive_3d",
                    "title": "Zoom Inside the 3D Chloroplast",
                    "learning_objective": "Explore all 7 parts of a real cutaway chloroplast and watch light energy hit the pigment spots.",
                    "narration_text": "Fly right inside this open 3D chloroplast! Click the outer and inner walls, peek at the stacks of thylakoids called grana connected by bridges, inspect the stroma fluid, and watch golden light packets land right on the chlorophyll pigments.",
                    "content": {
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "discovery",
                        "atmosphere": "lab_obsidian",
                        "asset_3d_id": "chloroplast-3d",
                        "body_text": "Click 'Zoom Inside Stroma' or 'Pigment Complexes', tap any part, or hide the outer membrane with the eye icon to see better!",
                        "textbook_card": {
                            "concept_title": "Why Thylakoids Stack Like Pancakes",
                            "short_explanation": "Stacking flat thylakoid discs packs a huge amount of chlorophyll into a tiny space so the plant can catch more sun.",
                            "detailed_explanation": "Chlorophyll molecules do not float loosely around. They are tucked right inside the thylakoid membrane! When a tiny packet of sunlight (a photon) hits chlorophyll, it energizes electrons and kick-starts photosynthesis.",
                            "terminology": [
                                {"term": "Outer & Inner Membrane", "definition": "The double wall protecting the chloroplast and controlling what moves in and out."},
                                {"term": "Thylakoid Membrane", "definition": "The skin of each green disc where chlorophyll pigments sit."},
                                {"term": "Photosynthetic Pigments", "definition": "Color molecules like chlorophyll that soak up light energy."},
                            ],
                            "key_takeaway": "More stacked thylakoids = more chlorophyll = more sunlight captured!",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "chloroplast-3d", "focus_part": "photosynthetic_pigments", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch04_quiz",
                    "scene_type": "quiz",
                    "title": "Quick Check: The Chloroplast",
                    "learning_objective": "Verify the roles of grana, thylakoid membranes, and stroma.",
                    "narration_text": "Let us see how well you remember the parts inside a chloroplast!",
                    "content": {
                        "immersive_mode": "knowledge_challenge",
                        "narrative_stage": "verification",
                        "atmosphere": "editorial_parchment",
                    },
                },
            ],
            "questions": [
                {
                    "question_type": "mcq",
                    "concept_tag": "chloroplast_grana_thylakoids",
                    "difficulty": "standard",
                    "prompt_text": "What are the coin-like stacks of flat thylakoid discs inside a chloroplast called?",
                    "options": [
                        {"id": "a", "label": "Grana"},
                        {"id": "b", "label": "Stomata"},
                        {"id": "c", "label": "Xylem tubes"},
                        {"id": "d", "label": "Cuticles"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think of neat stacks of green coins inside the chloroplast—one stack is a granum."],
                    "explanation_text": "Flat thylakoid discs stack up like coins into grana, giving the chloroplast lots of room to hold chlorophyll!",
                },
                {
                    "question_type": "mcq",
                    "concept_tag": "chloroplast_stroma_role",
                    "difficulty": "standard",
                    "prompt_text": "Where inside the chloroplast are the green chlorophyll pigments located?",
                    "options": [
                        {"id": "a", "label": "Inside the thylakoid membrane"},
                        {"id": "b", "label": "Outside the plant in the dirt"},
                        {"id": "c", "label": "Floating in empty leaf air spaces"},
                        {"id": "d", "label": "On top of the waxy cuticle"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Look at the glowing golden spots sitting on the green stacked discs in the 3D chloroplast."],
                    "explanation_text": "Chlorophyll pigments are embedded right inside the thylakoid membrane so they can pass captured light energy straight to the reaction centers.",
                },
            ],
        },
        # =====================================================================
        # CHAPTER 05: HOW PLANTS CAPTURE SUNLIGHT
        # =====================================================================
        {
            "order": 5,
            "slug": "photo-ch05-capturing-sunlight",
            "title": "Chapter 05: How Plants Capture Sunlight",
            "title_ml": "അധ്യായം 05: സസ്യങ്ങൾ സൂര്യപ്രകാശം എങ്ങനെ പിടിച്ചെടുക്കുന്നു",
            "summary": "Shine rainbow colors onto a leaf! See which colors chlorophyll absorbs, which pass through, and why green light bounces back to your eyes.",
            "difficulty": "standard",
            "estimated_minutes": 13,
            "objectives": [
                "Tell the difference between absorbed light, reflected light, and transmitted light.",
                "Explain why green leaves look green to our eyes.",
                "See how chlorophyll a, chlorophyll b, and carotenoids work together to catch blue and red light.",
            ],
            "verified_facts": [
                "White sunlight is actually a mix of rainbow colors from violet and blue to green, yellow, and red.",
                "Chlorophyll strongly absorbs blue and red light to power photosynthesis.",
                "Chlorophyll barely absorbs green light—instead, green light bounces off (reflects) and passes through (transmits).",
                "That bounced green light travels into our eyes, which is why healthy plants look green!",
            ],
            "scenes": [
                {
                    "scene_key": "ch05_opening",
                    "scene_type": "introduction",
                    "title": "The Secret Reason Leaves Are Green!",
                    "learning_objective": "Discover that leaves look green because they bounce green light away, not because they eat it.",
                    "narration_text": "Here is a fun surprise: sunlight looks white, yet it hides every color of the rainbow! When sunlight hits a leaf, chlorophyll drinks up blue and red light—and bounces green light right back to your eyes. That is why leaves look green!",
                    "content": {
                        "immersive_mode": "cinematic_storytelling",
                        "narrative_stage": "opening_hook",
                        "atmosphere": "forest_canopy",
                        "subtitle": "Absorbed, reflected, and transmitted light—let us see how leaves play with rainbow colors!",
                        "textbook_card": {
                            "concept_title": "Why Do Plants Look Green?",
                            "short_explanation": "Chlorophyll soaks up blue and red sunlight for energy, while bouncing green light away to our eyes.",
                            "detailed_explanation": "When a sunbeam hits a leaf, three things happen: (1) Absorbed light gets soaked up by chlorophyll to power food-making; (2) Reflected light bounces off the leaf into your eyes so you see its color; (3) Transmitted light passes straight through the leaf (that is why leaves glow green when the sun shines behind them!).",
                            "terminology": [
                                {"term": "Absorbed Light", "definition": "Light energy soaked up by chlorophyll—mostly blue and red colors."},
                                {"term": "Reflected Light", "definition": "Light that bounces off a leaf into your eyes—mostly green!"},
                                {"term": "Transmitted Light", "definition": "Light that passes right through a thin leaf."},
                            ],
                            "key_takeaway": "Green is the color chlorophyll uses the LEAST—so green bounces back to your eyes!",
                            "scale_note": "The curves in the next lab show real light measurements for Chlorophyll a, Chlorophyll b, and Carotenoids.",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "sunlight-absorption-spectrum", "title": "Photosynthetic Pigment Absorption Spectrum (400–700 nm)", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch05_sunlight_lab",
                    "scene_type": "diagram",
                    "title": "Play With Sunlight Colors on a Leaf!",
                    "learning_objective": "Test Blue, Green, Red, and White light beams and see how chlorophyll reacts.",
                    "narration_text": "Try clicking Blue, Green, and Red light—or slide the color bar yourself! Watch how blue and red beams get soaked right into the leaf, while green light bounces off toward your eyes.",
                    "content": {
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "student_interaction",
                        "atmosphere": "lab_obsidian",
                        "diagram_id": "sunlight-absorption-spectrum",
                        "body_text": "Click White Sunlight, Blue 440 nm, Green 535 nm, or Red 665 nm—or drag the wavelength slider to test every rainbow color!",
                        "textbook_card": {
                            "concept_title": "A Team of Light-Catching Pigments",
                            "short_explanation": "Chlorophyll a, chlorophyll b, and yellow-orange carotenoids team up to grab as many useful colors as possible.",
                            "detailed_explanation": "Chlorophyll a loves violet-blue and deep red light. Chlorophyll b catches slightly different blue and red shades, and carotenoids catch blue-green light and act like sunglasses protecting the leaf! In autumn, when green chlorophyll fades away, those yellow and orange carotenoids show through!",
                            "terminology": [
                                {"term": "Chlorophyll a & b", "definition": "The two main green pigments that absorb blue and red light."},
                                {"term": "Carotenoids", "definition": "Yellow-orange helper pigments that catch extra light and protect the leaf."},
                            ],
                            "key_takeaway": "Blue and red light power photosynthesis best; green light is mostly reflected and transmitted.",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "sunlight-absorption-spectrum", "title": "Photosynthetic Pigment Absorption Spectrum (400–700 nm)", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch05_quiz",
                    "scene_type": "quiz",
                    "title": "Quick Check: Sunlight & Colors",
                    "learning_objective": "Check why leaves look green.",
                    "narration_text": "Quick check! Let us see if you can explain why plants appear green.",
                    "content": {
                        "immersive_mode": "knowledge_challenge",
                        "narrative_stage": "verification",
                        "atmosphere": "editorial_parchment",
                    },
                },
            ],
            "questions": [
                {
                    "question_type": "mcq",
                    "concept_tag": "why_plants_appear_green",
                    "difficulty": "standard",
                    "prompt_text": "Why do healthy plant leaves look green to our eyes in sunlight?",
                    "options": [
                        {"id": "a", "label": "Chlorophyll absorbs blue and red light, and reflects green light back to our eyes"},
                        {"id": "b", "label": "Chlorophyll absorbs only green light and bounces blue and red away"},
                        {"id": "c", "label": "Sunlight only contains the color green"},
                        {"id": "d", "label": "Water inside the stem glows green"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Remember: we see the color of light that bounces OFF an object into our eyes!"],
                    "explanation_text": "Chlorophyll uses blue and red light for energy, so green light bounces off the leaf into your eyes—making plants look green!",
                },
            ],
        },
        # =====================================================================
        # CHAPTER 06: HOW CARBON DIOXIDE ENTERS THE PLANT
        # =====================================================================
        {
            "order": 6,
            "slug": "photo-ch06-stomata-and-co2",
            "title": "Chapter 06: How Carbon Dioxide Enters the Plant",
            "title_ml": "അധ്യായം 06: കാർബൺ ഡൈ ഓക്സൈഡ് സസ്യത്തിലേക്ക് എങ്ങനെ പ്രവേശിക്കുന്നു",
            "summary": "Zoom onto the underside of a leaf to watch tiny breathing doors (stomata) open and close—letting CO₂ in while trying not to lose too much water!",
            "difficulty": "standard",
            "estimated_minutes": 13,
            "objectives": [
                "Spot guard cells and the stomatal pore on the bottom of a leaf.",
                "Watch how filling guard cells with water makes the pore curve open, and losing water closes it.",
                "Understand why opening stomata lets CO₂ in, O₂ out, and a lot of water vapour escape faster.",
            ],
            "verified_facts": [
                "Stomata are tiny pores mostly on the underside of leaves, each framed by two bean-shaped guard cells.",
                "When guard cells fill up with water (turgid), they bend apart and open the pore.",
                "When water runs low, guard cells go soft (flaccid) and close the pore to save water.",
                "Through open stomata, CO2 enters, O2 exits, and water vapour escapes—and water vapour escapes much faster than CO2 enters.",
            ],
            "scenes": [
                {
                    "scene_key": "ch06_opening",
                    "scene_type": "introduction",
                    "title": "Tiny Living Doors Under Every Leaf",
                    "learning_objective": "See how stomata balance breathing in carbon dioxide with saving water.",
                    "narration_text": "Flip a leaf over and zoom way in! Covering the underside are thousands of tiny living doors called stomata. Two bean-shaped guard cells open each door to let carbon dioxide air in—and close it tight when the plant gets too thirsty!",
                    "content": {
                        "immersive_mode": "cinematic_storytelling",
                        "narrative_stage": "opening_hook",
                        "atmosphere": "forest_canopy",
                        "subtitle": "Guard cells, stomatal pores, CO₂ coming in, O₂ leaving, and water vapour escaping.",
                        "textbook_card": {
                            "concept_title": "The Plant's Tricky Trade-Off",
                            "short_explanation": "Open stomata let CO₂ air inside to make food, let O₂ out, and also let lots of water vapour escape.",
                            "detailed_explanation": "Here is the plant's daily puzzle: inside a leaf it is super humid (almost 100% damp), while outside air is much drier and has very little CO₂. So whenever a stoma opens, water vapour rushes out much faster than CO₂ drifts in! That is why plants close their stomata when soil gets dry.",
                            "terminology": [
                                {"term": "Stomata", "definition": "Tiny adjustable pores on a leaf that let gases enter and leave."},
                                {"term": "Guard Cells", "definition": "Two curved gatekeeper cells that open and close each stoma."},
                                {"term": "Turgor", "definition": "Water fullness inside a cell—full guard cells bend open; soft ones close shut!"},
                            ],
                            "key_takeaway": "Stomata do more than one job: they let CO₂ in, release O₂, and control water loss—and gases do not move at the same speed!",
                            "scale_note": "Stomata are microscopic—dozens can fit on the tip of a sharp pencil!",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "stomata-closeup", "focus_part": "guard_cells", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch06_3d_stomata",
                    "scene_type": "interactive_3d",
                    "title": "3D Close-Up: Watch Stomata Open and Close",
                    "learning_objective": "Inspect guard cells, the pore, CO₂ entering, O₂ leaving, and faster H₂O vapour escaping in 3D.",
                    "narration_text": "Watch these two green guard cells gently bend open and pull closer! Notice grey carbon dioxide drifting down inside, green oxygen floating out, and a busy stream of blue water vapour rising out even faster.",
                    "content": {
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "demonstration",
                        "atmosphere": "forest_canopy",
                        "asset_3d_id": "stomata-closeup",
                        "body_text": "Spin around the leaf surface, click any gas stream or guard cell, or hide parts with the eye buttons!",
                        "textbook_card": {
                            "concept_title": "How Guard Cells Open Like Balloons",
                            "short_explanation": "When morning light arrives, guard cells take in water and swell up—their thicker inner wall makes them curve apart!",
                            "detailed_explanation": "Imagine taping a thick strip of tape along one side of a balloon and blowing it up: it bends into a banana shape! Guard cells have a thicker inner wall facing the pore, so when water fills them up, they bow outward and open the doorway.",
                            "terminology": [
                                {"term": "Turgid (Full)", "definition": "Plump with water—guard cells curve apart so the pore opens."},
                                {"term": "Flaccid (Soft)", "definition": "Low on water—guard cells flatten together so the pore closes."},
                            ],
                            "key_takeaway": "Water pressure inside guard cells acts like the hinge that opens and shuts every stoma!",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "stomata-closeup", "focus_part": "stomatal_pore", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch06_stomata_lab",
                    "scene_type": "diagram",
                    "title": "Open & Close the Stomata Yourself!",
                    "learning_objective": "Slide guard cell water fullness up and down to compare CO₂, O₂, and water vapour flow.",
                    "narration_text": "Now you control the guard cells! Slide water fullness up for a sunny watered morning, then slide it down for a dry afternoon—and watch what happens to carbon dioxide, oxygen, and water vapour.",
                    "content": {
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "student_interaction",
                        "atmosphere": "editorial_parchment",
                        "diagram_id": "stomata-gas-exchange",
                        "body_text": "Try Bright Morning, Warm Noon, and Drought / Night—or drag the slider yourself!",
                        "textbook_card": {
                            "concept_title": "Different Gases, Different Speeds",
                            "short_explanation": "Water vapour escapes much faster than CO₂ enters because the inside of the leaf is wet while air has only a tiny bit of CO₂.",
                            "detailed_explanation": "During a hot drought, closing the stomata stops the plant from wilting—even though it has to pause taking in fresh CO₂ until water returns.",
                            "terminology": [
                                {"term": "Gas Exchange", "definition": "CO₂ moving into the leaf while O₂ and water vapour move out."},
                            ],
                            "key_takeaway": "Closing stomata during dry weather saves the plant's life by keeping water inside!",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "stomata-gas-exchange", "title": "Stomatal Aperture, Gas Exchange & Transpiration Trade-Off", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch06_quiz",
                    "scene_type": "quiz",
                    "title": "Quick Check: Stomata & Gases",
                    "learning_objective": "Check understanding of guard cells and unequal gas movement.",
                    "narration_text": "Time for a quick check on how stomata control gases and water!",
                    "content": {
                        "immersive_mode": "knowledge_challenge",
                        "narrative_stage": "verification",
                        "atmosphere": "editorial_parchment",
                    },
                },
            ],
            "questions": [
                {
                    "question_type": "mcq",
                    "concept_tag": "stomata_tradeoff",
                    "difficulty": "standard",
                    "prompt_text": "When stomata open wide on a warm sunny day, what happens to the gases moving through the pore?",
                    "options": [
                        {"id": "a", "label": "CO₂ enters the leaf while O₂ leaves and a much larger amount of water vapour escapes"},
                        {"id": "b", "label": "Only CO₂ goes in and zero water can ever escape"},
                        {"id": "c", "label": "CO₂, O₂, and water vapour all move at the exact same speed"},
                        {"id": "d", "label": "Liquid rain pours inside the leaf through stomata"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Remember our lab: which blue gas rushed out much faster than CO₂ came in?"],
                    "explanation_text": "Open stomata let CO₂ enter and O₂ exit, while much more water vapour escapes out—so plants must carefully open and close them!",
                },
            ],
        },
        # =====================================================================
        # CHAPTER 07: THE TWO MAIN STAGES OF PHOTOSYNTHESIS
        # =====================================================================
        {
            "order": 7,
            "slug": "photo-ch07-two-stages-of-photosynthesis",
            "title": "Chapter 07: The Two Main Stages of Photosynthesis",
            "title_ml": "അധ്യായം 07: പ്രകാശസംശ്ലേഷണത്തിന്റെ രണ്ട് പ്രധാന ഘട്ടങ്ങൾ",
            "summary": "Discover the two big teams inside a chloroplast: Stage A uses sunlight to charge ATP & NADPH and release oxygen; Stage B (the Calvin Cycle) builds sugar blocks called G3P!",
            "difficulty": "challenge",
            "estimated_minutes": 18,
            "objectives": [
                "Follow Stage A (Light-Dependent Reactions) on the thylakoid membrane: PSII, water splitting (O₂), electrons, protons, PSI, NADPH, and spinning ATP synthase.",
                "Follow Stage B (Calvin Cycle) in the stroma: RuBisCO grabs CO₂, makes 3-PGA, turns it into G3P, and recycles RuBP.",
                "Remember clearly: the Calvin cycle makes 3-carbon G3P blocks first—two G3P blocks join together to build one glucose!",
            ],
            "verified_facts": [
                "Stage A (Light-Dependent Reactions) happens on the thylakoid membrane: sunlight splits water (releasing O2) and charges up ATP and NADPH.",
                "At Photosystem II, sunlight excites electrons and splits water (2 H2O -> 4 H+ + 4 e- + O2).",
                "Electrons move along carriers while protons (H+) build up inside and spin ATP synthase to make ATP; Photosystem I helps make NADPH.",
                "Stage B (The Calvin Cycle) happens in the stroma: the enzyme RuBisCO fixes CO2 onto RuBP to make 3-PGA.",
                "ATP and NADPH turn 3-PGA into 3-carbon G3P blocks—one G3P leaves to help build sugars (2 G3P make 1 glucose), while the rest rebuild RuBP!",
            ],
            "scenes": [
                {
                    "scene_key": "ch07_opening",
                    "scene_type": "introduction",
                    "title": "Two Steps That Make Plant Food",
                    "learning_objective": "Understand how Stage A charges energy batteries and Stage B uses them to build sugar blocks.",
                    "narration_text": "Photosynthesis happens in two super-organized steps inside every chloroplast! First, on the thylakoid skin, sunlight splits water, releases fresh oxygen, and charges up tiny energy batteries called ATP and NADPH. Second, in the stroma fluid, the Calvin cycle spends those batteries to snap carbon dioxide into sugar building blocks!",
                    "content": {
                        "immersive_mode": "cinematic_storytelling",
                        "narrative_stage": "opening_hook",
                        "atmosphere": "lab_obsidian",
                        "subtitle": "Stage A: Light Reactions (charge ATP & NADPH + release O₂) → Stage B: Calvin Cycle (build G3P sugar blocks).",
                        "textbook_card": {
                            "concept_title": "Charge First, Build Second!",
                            "short_explanation": "Stage A uses sunlight and water to make oxygen, ATP, and NADPH. Stage B uses ATP and NADPH to turn CO₂ into G3P sugar blocks.",
                            "detailed_explanation": "Think of ATP and NADPH like rechargeable batteries. Sunlight charges them up in Stage A (on the thylakoid membrane). Then Stage B (the Calvin cycle in the stroma) uses their power to build food—and sends the empty batteries (ADP and NADP⁺) right back to be recharged!",
                            "terminology": [
                                {"term": "ATP", "definition": "A tiny rechargeable energy battery used by every living cell."},
                                {"term": "NADPH", "definition": "A helper carrier that brings energized electrons to the Calvin cycle."},
                                {"term": "G3P", "definition": "A 3-carbon sugar building block made by the Calvin cycle—two G3P join to make one 6-carbon glucose!"},
                            ],
                            "key_takeaway": "Stage A charges the energy batteries and releases oxygen; Stage B spends those batteries to build G3P sugar blocks.",
                            "scale_note": "These tiny protein machines are measured in nanometers—we enlarge them so you can watch every electron and proton clearly.",
                            "references": BIOLOGICAL_REFERENCES,
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "thylakoid-reactions", "focus_part": "psii", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch07_3d_thylakoid",
                    "scene_type": "interactive_3d",
                    "title": "Stage A (3D): Inside the Thylakoid Membrane",
                    "learning_objective": "Watch electrons, protons, water splitting, and the spinning ATP synthase wheel in 3D.",
                    "narration_text": "Welcome to the thylakoid membrane! Watch glowing yellow electrons hop from Photosystem II across to Photosystem I to make NADPH, green oxygen bubbles float away from split water, and pink protons spin the orange ATP synthase wheel to charge ATP!",
                    "content": {
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "demonstration",
                        "atmosphere": "lab_obsidian",
                        "asset_3d_id": "thylakoid-reactions",
                        "body_text": "Click PSII, Water-Splitting Complex, PSI, or the spinning ATP Synthase wheel to see each machine in action!",
                        "textbook_card": {
                            "concept_title": "Stage A: Light-Dependent Reactions",
                            "short_explanation": "Sunlight splits water (giving us oxygen to breathe!) and powers machines that charge ATP and NADPH.",
                            "detailed_explanation": "Here is an awesome fact: all the fresh oxygen (O₂) plants release into Earth's air comes from splitting WATER molecules at Photosystem II—not from carbon dioxide! Meanwhile, hydrogen protons pile up inside the thylakoid and rush out through ATP synthase, spinning it like a waterwheel to make ATP.",
                            "terminology": [
                                {"term": "Photosystem II & I", "definition": "Two green light-catching protein stations in the thylakoid membrane."},
                                {"term": "Water Splitting", "definition": "Breaking H₂O apart to supply electrons, H⁺ protons, and O₂ oxygen gas."},
                                {"term": "ATP Synthase", "definition": "A spinning molecular waterwheel powered by protons to make ATP."},
                            ],
                            "key_takeaway": "Water supplies the electrons and oxygen; sunlight powers ATP and NADPH!",
                            "references": BIOLOGICAL_REFERENCES,
                        },
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "thylakoid-reactions", "focus_part": "atp_synthase", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch07_light_reactions_lab",
                    "scene_type": "diagram",
                    "title": "Stage A Step-by-Step: Follow Electrons & Protons",
                    "learning_objective": "Click each of the 5 steps of the light-dependent reactions.",
                    "narration_text": "Let us walk through Stage A one easy step at a time. Tap any step on the right to see how light, water, electrons, and protons team up to make oxygen, ATP, and NADPH.",
                    "content": {
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "student_interaction",
                        "atmosphere": "lab_obsidian",
                        "diagram_id": "light-dependent-reactions",
                        "body_text": "Click steps 1 through 5—or press Animate—to watch the full thylakoid relay.",
                        "textbook_card": {
                            "concept_title": "What Goes In & What Comes Out of Stage A",
                            "short_explanation": "Goes in: Sunlight + Water. Comes out: Oxygen gas (to the air) + ATP & NADPH (to the Calvin cycle).",
                            "detailed_explanation": "Notice that no sugar has been built yet! Stage A's job is capturing solar energy into chemical batteries (ATP and NADPH) so Stage B can build sugars right next door.",
                            "terminology": [
                                {"term": "Proton Gradient", "definition": "A crowd of H⁺ protons packed inside the thylakoid waiting to rush out through ATP synthase."},
                            ],
                            "key_takeaway": "Stage A = Light + Water → Oxygen + ATP + NADPH.",
                            "references": BIOLOGICAL_REFERENCES,
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "light-dependent-reactions", "title": "Stage 1: Light-Dependent Reactions in the Thylakoid Membrane", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch07_calvin_cycle_lab",
                    "scene_type": "diagram",
                    "title": "Stage B Lab: The Calvin Cycle in the Stroma",
                    "learning_objective": "Step through Carbon Fixation (RuBisCO → 3-PGA), Reduction (→ G3P), and RuBP Regeneration.",
                    "narration_text": "Now glide into the stroma fluid for Stage B: the Calvin cycle! First, the helper enzyme RuBisCO grabs carbon dioxide and builds 3-PGA. Next, ATP and NADPH upgrade it into 3-carbon G3P blocks—one G3P leaves to help build glucose and starch, while the rest recycle back into RuBP!",
                    "content": {
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "student_interaction",
                        "atmosphere": "lab_obsidian",
                        "diagram_id": "calvin-cycle-stroma",
                        "body_text": "Click Advance Phase (or tap Phases 1, 2, and 3) to follow every carbon atom around the cycle!",
                        "textbook_card": {
                            "concept_title": "Stage B: The Calvin Cycle Made Simple",
                            "short_explanation": "1. RuBisCO grabs CO₂ to make 3-PGA → 2. ATP & NADPH turn it into G3P (1 G3P exits!) → 3. Remaining G3P rebuilds RuBP.",
                            "detailed_explanation": "Important science truth: the Calvin cycle does NOT pop out a full 6-carbon glucose in one jump! Every 3 CO₂ molecules that enter produce ONE extra 3-carbon building block called G3P. Two G3P blocks (after 6 CO₂ enter) snap together later to build one 6-carbon glucose sugar!",
                            "terminology": [
                                {"term": "RuBisCO", "definition": "A super-busy helper enzyme that grabs CO₂ from the air and attaches it to RuBP."},
                                {"term": "3-PGA", "definition": "The first 3-carbon molecule formed right after RuBisCO grabs CO₂."},
                                {"term": "RuBP", "definition": "The 5-carbon starter molecule that gets rebuilt at the end so the cycle keeps spinning."},
                            ],
                            "key_takeaway": "The Calvin cycle makes 3-carbon G3P blocks—two G3P blocks join to build one glucose!",
                            "scale_note": "Count the carbons: 3 CO₂ (3C) + 3 RuBP (15C) = 18C → 1 G3P (3C) leaves + 5 G3P (15C) rebuild 3 RuBP!",
                            "references": BIOLOGICAL_REFERENCES,
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "calvin-cycle-stroma", "title": "Stage 2: The Calvin Cycle in the Chloroplast Stroma", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch07_quiz",
                    "scene_type": "quiz",
                    "title": "Quick Check: The Two Stages",
                    "learning_objective": "Check where oxygen comes from and what the Calvin cycle exports.",
                    "narration_text": "Let us try two quick questions on the Light Reactions and the Calvin Cycle!",
                    "content": {
                        "immersive_mode": "knowledge_challenge",
                        "narrative_stage": "verification",
                        "atmosphere": "editorial_parchment",
                    },
                },
            ],
            "questions": [
                {
                    "question_type": "mcq",
                    "concept_tag": "oxygen_source_water_splitting",
                    "difficulty": "standard",
                    "prompt_text": "During Stage A (Light-Dependent Reactions), which molecule gets split at Photosystem II to release oxygen (O₂)?",
                    "options": [
                        {"id": "a", "label": "Water (H₂O)"},
                        {"id": "b", "label": "Carbon dioxide (CO₂)"},
                        {"id": "c", "label": "Glucose sugar"},
                        {"id": "d", "label": "RuBP"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think about which liquid molecule breaks apart at the bottom of Photosystem II."],
                    "explanation_text": "Photosystem II splits water (H₂O) to get electrons and releases fresh oxygen (O₂) gas into the air!",
                },
                {
                    "question_type": "mcq",
                    "concept_tag": "calvin_cycle_g3p_product",
                    "difficulty": "challenge",
                    "prompt_text": "What 3-carbon building block leaves the Calvin cycle so the plant can build glucose and other sugars?",
                    "options": [
                        {"id": "a", "label": "G3P—two G3P blocks join together to make one 6-carbon glucose"},
                        {"id": "b", "label": "A complete glucose molecule made in one single step"},
                        {"id": "c", "label": "ATP synthase"},
                        {"id": "d", "label": "Chlorophyll"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Remember: it takes TWO of these 3-carbon blocks to build one 6-carbon glucose!"],
                    "explanation_text": "The Calvin cycle exports 3-carbon G3P blocks. Two G3P blocks combine afterward to build one 6-carbon glucose!",
                },
            ],
        },
        # =====================================================================
        # CHAPTER 08: HOW GLUCOSE IS USED
        # =====================================================================
        {
            "order": 8,
            "slug": "photo-ch08-how-glucose-is-used",
            "title": "Chapter 08: How Glucose Is Used",
            "title_ml": "അധ്യായം 08: ഗ്ലൂക്കോസ് സസ്യം എങ്ങനെ ഉപയോഗിക്കുന്നു",
            "summary": "See the 5 amazing ways plants use their sugar: energy for living, growing bigger, saving starch for later, building tough cellulose walls, and making proteins & oils!",
            "difficulty": "standard",
            "estimated_minutes": 12,
            "objectives": [
                "See why plants use glucose for cellular respiration day and night to stay alive.",
                "Tell the difference between starch (saved lunchbox food) and cellulose (strong cell walls).",
                "Learn how sugars mix with soil minerals to build proteins, oils, and new plant parts.",
            ],
            "verified_facts": [
                "Plants burn glucose in cellular respiration day and night to get energy (ATP) for staying alive.",
                "Phloem carries sugars to growing tips so the plant can grow new leaves, stems, roots, and flowers.",
                "Extra glucose is packed away as insoluble starch in roots, tubers (like potatoes), and seeds.",
                "Glucose links into strong cellulose fibres to build sturdy plant cell walls and wood.",
                "Mixing sugar building blocks with soil minerals (like nitrates) builds proteins, oils, and new chlorophyll.",
            ],
            "scenes": [
                {
                    "scene_key": "ch08_opening",
                    "scene_type": "introduction",
                    "title": "What Does a Plant Do With Its Sugar?",
                    "learning_objective": "See how sugars built from air and sunlight turn into roots, wood, potatoes, and flowers.",
                    "narration_text": "Have you ever wondered where a huge tree gets all its heavy wood from? Not from eating dirt! Almost all of a plant's body is built from the sugars it makes during photosynthesis—turned into energy, strong cell walls, stored starch, and fresh new growth!",
                    "content": {
                        "immersive_mode": "cinematic_storytelling",
                        "narrative_stage": "opening_hook",
                        "atmosphere": "forest_canopy",
                        "subtitle": "Energy, growth, starch storage, tough cellulose walls, and proteins—5 jobs for plant sugar!",
                        "textbook_card": {
                            "concept_title": "Five Smart Uses for Plant Sugar",
                            "short_explanation": "Plants use glucose for living energy (respiration), growing bigger, storing starch, building cellulose walls, and making proteins & oils.",
                            "detailed_explanation": "Many people think only animals breathe and burn food—but plants do too! Every living plant cell burns glucose day and night (cellular respiration) to get energy, especially root cells sitting in the dark soil.",
                            "terminology": [
                                {"term": "Cellular Respiration", "definition": "Breaking down glucose inside cells to release usable energy (ATP) day and night."},
                                {"term": "Starch", "definition": "Extra glucose packed together safely like a plant's pantry (found in potatoes and rice!)."},
                                {"term": "Cellulose", "definition": "Strong chains of glucose that build stiff plant cell walls and crunchy stems."},
                            ],
                            "key_takeaway": "Photosynthesis makes the sugar bricks; the plant turns those bricks into energy, food stores, and its entire body!",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "glucose-metabolic-fate", "title": "How Plants Use Carbohydrates Built from G3P & Glucose", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch08_glucose_fate_lab",
                    "scene_type": "diagram",
                    "title": "Explore All 5 Pathways of Plant Sugar",
                    "learning_objective": "Click each of the 5 sugar pathways to see where it happens and what it builds.",
                    "narration_text": "Click each of the five pathways to see where the plant sends its sugar—powering cells in respiration, building new leaves and roots, packing starch into tubers, weaving cellulose walls, and making proteins and oils.",
                    "content": {
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "student_interaction",
                        "atmosphere": "editorial_parchment",
                        "diagram_id": "glucose-metabolic-fate",
                        "body_text": "Tap each of the 5 colorful pathways on the diagram to see what the plant builds!",
                        "textbook_card": {
                            "concept_title": "Why Pack Extra Sugar Into Starch?",
                            "short_explanation": "Starch does not dissolve in water, so plants can store huge amounts of food without making cells swell up.",
                            "detailed_explanation": "If a cell piled up lots of loose sugar, extra water would rush in by osmosis! By linking glucose into neat, solid starch grains (like in a potato or banana), the plant saves energy safely—and unpacks it at night when the sun goes down.",
                            "terminology": [
                                {"term": "Phloem", "definition": "Living food tubes that carry dissolved sugar from leaves to roots, buds, and fruits."},
                            ],
                            "key_takeaway": "Starch = saved food; Cellulose = strong walls; Respiration = energy 24 hours a day!",
                            "references": BIOLOGICAL_REFERENCES[:3],
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "glucose-metabolic-fate", "title": "How Plants Use Carbohydrates Built from G3P & Glucose", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch08_quiz",
                    "scene_type": "quiz",
                    "title": "Quick Check: How Glucose Is Used",
                    "learning_objective": "Check understanding of cellulose, starch, and plant respiration.",
                    "narration_text": "Let us check what you remember about how plants use their sugar!",
                    "content": {
                        "immersive_mode": "knowledge_challenge",
                        "narrative_stage": "verification",
                        "atmosphere": "editorial_parchment",
                    },
                },
            ],
            "questions": [
                {
                    "question_type": "mcq",
                    "concept_tag": "cellulose_vs_starch",
                    "difficulty": "standard",
                    "prompt_text": "Which strong material made from glucose builds sturdy plant cell walls?",
                    "options": [
                        {"id": "a", "label": "Cellulose"},
                        {"id": "b", "label": "Chlorophyll"},
                        {"id": "c", "label": "Oxygen gas"},
                        {"id": "d", "label": "Carbon dioxide"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Starch is for storing food; this other glucose material builds stiff walls around every plant cell."],
                    "explanation_text": "Cellulose is made of straight glucose chains woven into tough fibres that give plant cell walls their strength!",
                },
                {
                    "question_type": "mcq",
                    "concept_tag": "plant_respiration_night_day",
                    "difficulty": "standard",
                    "prompt_text": "Do green plants perform cellular respiration to get energy from glucose?",
                    "options": [
                        {"id": "a", "label": "Yes—living plant cells respire day and night to stay alive"},
                        {"id": "b", "label": "No—only animals ever do cellular respiration"},
                        {"id": "c", "label": "Only flowers respire, never roots or leaves"},
                        {"id": "d", "label": "Only when it rains outside"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think of underground root cells—they have no sunlight, so they burn glucose for energy!"],
                    "explanation_text": "Every living plant cell burns glucose in cellular respiration 24 hours a day to power growth and stay alive.",
                },
            ],
        },
        # =====================================================================
        # CHAPTER 09: WHAT AFFECTS PHOTOSYNTHESIS?
        # =====================================================================
        {
            "order": 9,
            "slug": "photo-ch09-what-affects-photosynthesis",
            "title": "Chapter 09: What Affects Photosynthesis?",
            "title_ml": "അധ്യായം 09: പ്രകാശസംശ്ലേഷണത്തെ സ്വാധീനിക്കുന്ന ഘടകങ്ങൾ",
            "summary": "Be a plant scientist! Change light, carbon dioxide, water, and temperature in a live greenhouse simulator to discover what speeds up or slows down a plant.",
            "difficulty": "challenge",
            "estimated_minutes": 15,
            "objectives": [
                "Test how light intensity, CO₂ level, water supply, and temperature affect photosynthesis.",
                "Spot the limiting factor—the one missing ingredient holding the plant back.",
                "See why too much heat slows photosynthesis down by hurting plant enzymes.",
            ],
            "verified_facts": [
                "A limiting factor is whichever single ingredient (light, CO2, water, or temperature) is in shortest supply and sets the speed limit.",
                "More light speeds up photosynthesis at first, then flattens out when CO2 or enzymes cannot go faster.",
                "More CO2 helps the Calvin cycle go faster until light or enzyme speed hits its limit.",
                "When water runs low, stomata close to prevent wilting—which blocks CO2 and slows photosynthesis.",
                "Warm temperatures help enzymes work faster up to an ideal zone (~25-30 C), but very high heat damages enzymes and makes the rate drop.",
            ],
            "scenes": [
                {
                    "scene_key": "ch09_opening",
                    "scene_type": "introduction",
                    "title": "Step Into the Plant Greenhouse Lab!",
                    "learning_objective": "Understand limiting factors using an everyday cooking comparison.",
                    "narration_text": "Imagine making sandwiches: if you have a mountain of bread but only two slices of cheese, you can only make two sandwiches! Plants work the exact same way—light, carbon dioxide, water, and temperature all have to be in balance. Whichever one is running low slows the whole plant down!",
                    "content": {
                        "immersive_mode": "cinematic_storytelling",
                        "narrative_stage": "opening_hook",
                        "atmosphere": "monsoon_sky",
                        "subtitle": "Change sunlight, CO₂, soil water, and temperature in our interactive greenhouse!",
                        "textbook_card": {
                            "concept_title": "What Is a Limiting Factor?",
                            "short_explanation": "A limiting factor is the one ingredient in shortest supply that sets the speed limit for photosynthesis.",
                            "detailed_explanation": "Even in blazing bright sunshine, a dry plant slows down because its stomata close to save water. And in a dark room, giving a plant extra CO₂ will not help until you turn the light back on! Scientists call this rule Blackman's Law of Limiting Factors.",
                            "terminology": [
                                {"term": "Limiting Factor", "definition": "The single missing or low condition holding photosynthesis back right now."},
                                {"term": "Optimal Temperature", "definition": "The 'just right' warmth (~25–30 °C for many garden plants) where leaf enzymes work best."},
                                {"term": "Denaturation", "definition": "When extreme heat warps an enzyme's shape so it can no longer do its job."},
                            ],
                            "key_takeaway": "To help a plant photosynthesize faster, you must fix whichever single factor is holding it back!",
                            "scale_note": "Our simulator shows a clear 0–100% relative activity scale based on a typical garden (C3) leaf model so you can see real cause-and-effect patterns.",
                            "references": BIOLOGICAL_REFERENCES,
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "limiting-factors-sim", "title": "Environmental Limiting Factors Interactive Simulation", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch09_limiting_factors_lab",
                    "scene_type": "diagram",
                    "title": "Interactive Greenhouse: Test All 4 Factors!",
                    "learning_objective": "Experiment with Light, CO₂, Water, and Temperature sliders and watch the limiting factor change live.",
                    "narration_text": "Welcome to your plant lab! Slide light, carbon dioxide, water, and temperature up and down—or try presets like Drought Stress and Heat Wave—and watch the oxygen bubbles, curve, and limiting factor update right away!",
                    "content": {
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "student_interaction",
                        "atmosphere": "lab_obsidian",
                        "diagram_id": "limiting-factors-sim",
                        "body_text": "Move the 4 sliders or try the quick presets to see what happens during drought, shade, or a heat wave!",
                        "textbook_card": {
                            "concept_title": "Reading Your Experiment Results",
                            "short_explanation": "Light and CO₂ climb then flatten out; low water closes stomata; temperature rises to a sweet spot then drops in extreme heat.",
                            "detailed_explanation": "Open 'View Scientific Model Assumptions' inside the lab to see how the simulation works: it models a healthy temperate leaf on a 0–100% relative scale rather than guessing fake laboratory numbers.",
                            "terminology": [
                                {"term": "Plateau", "definition": "The flat part of the graph where adding more light stops helping because something else is limiting."},
                            ],
                            "key_takeaway": "Plants love balance—too little light, water, or CO₂ slows them down, and too much heat hurts their enzymes!",
                            "references": BIOLOGICAL_REFERENCES,
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "limiting-factors-sim", "title": "Environmental Limiting Factors Interactive Simulation", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch09_quiz",
                    "scene_type": "quiz",
                    "title": "Quick Check: Limiting Factors",
                    "learning_objective": "Apply limiting factors to real plant situations.",
                    "narration_text": "Test your scientist thinking with two quick greenhouse puzzles!",
                    "content": {
                        "immersive_mode": "knowledge_challenge",
                        "narrative_stage": "verification",
                        "atmosphere": "editorial_parchment",
                    },
                },
            ],
            "questions": [
                {
                    "question_type": "mcq",
                    "concept_tag": "limiting_factor_plateau",
                    "difficulty": "challenge",
                    "prompt_text": "A watered leaf sits in very bright light, and turning the lamp even brighter does not speed up photosynthesis anymore. Why?",
                    "options": [
                        {"id": "a", "label": "Something else—like CO₂ or enzyme speed—has become the limiting factor"},
                        {"id": "b", "label": "Chlorophyll stops working forever whenever light is bright"},
                        {"id": "c", "label": "The leaf stopped needing water"},
                        {"id": "d", "label": "Light is never needed for photosynthesis"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think about the flat line on the graph when the leaf already has plenty of light."],
                    "explanation_text": "Once the leaf has all the light it can use, another ingredient—like carbon dioxide—sets the speed limit!",
                },
                {
                    "question_type": "mcq",
                    "concept_tag": "water_stress_stomata",
                    "difficulty": "standard",
                    "prompt_text": "Why does dry soil slow down photosynthesis so quickly on a sunny day?",
                    "options": [
                        {"id": "a", "label": "Guard cells lose water and close the stomata, blocking CO₂ from entering"},
                        {"id": "b", "label": "The sun stops shining on the leaf"},
                        {"id": "c", "label": "Chlorophyll turns into dirt"},
                        {"id": "d", "label": "Flowers block the roots"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Remember Chapter 06: what do guard cells do when a plant runs low on water?"],
                    "explanation_text": "To keep from drying out, guard cells close the stomata—which also shuts the door on fresh CO₂ gas!",
                },
            ],
        },
        # =====================================================================
        # CHAPTER 10: THE COMPLETE PHOTOSYNTHESIS JOURNEY
        # =====================================================================
        {
            "order": 10,
            "slug": "photo-ch10-complete-journey",
            "title": "Chapter 10: The Complete Photosynthesis Journey",
            "title_ml": "അധ്യായം 10: പ്രകാശസംശ്ലേഷണത്തിന്റെ സമ്പൂർണ്ണ യാത്ര",
            "summary": "Put every single piece together! Watch sunlight, water, roots, xylem, stomata, light reactions, and the Calvin cycle work as one amazing living system.",
            "difficulty": "challenge",
            "estimated_minutes": 15,
            "objectives": [
                "Connect all 8 steps of photosynthesis from sunlight and soil to sugar and oxygen.",
                "Read the complete photosynthesis equation: 6 CO₂ + 6 H₂O + light → C₆H₁₂O₆ + 6 O₂.",
                "See how photosynthesis gives Earth its breathable oxygen and feeds life on our planet.",
            ],
            "verified_facts": [
                "The overall summary equation is 6 CO2 + 6 H2O + light -> C6H12O6 + 6 O2 (built across two stages through G3P).",
                "Sunlight hits leaves, roots and xylem bring up water, and stomata let in CO2.",
                "Light reactions split water to release O2 and charge ATP and NADPH.",
                "The Calvin cycle uses ATP and NADPH to turn CO2 into G3P blocks that build glucose, starch, and cellulose.",
                "Photosynthesis creates the oxygen we breathe and the food energy that starts almost every food chain on Earth!",
            ],
            "scenes": [
                {
                    "scene_key": "ch10_opening",
                    "scene_type": "introduction",
                    "title": "Sun, Soil, and Sky Working as One",
                    "learning_objective": "Connect everything from Chapters 01 to 09 into one clear big picture.",
                    "narration_text": "You have traveled from wet soil around a tiny root hair all the way to electrons zooming inside a chloroplast! Now let us put every piece together and watch the whole living plant work in harmony.",
                    "content": {
                        "immersive_mode": "cinematic_storytelling",
                        "narrative_stage": "opening_hook",
                        "atmosphere": "forest_canopy",
                        "subtitle": "Sunlight → Roots → Xylem → Stomata → Light Reactions → Calvin Cycle → Sugar & Oxygen!",
                        "textbook_card": {
                            "concept_title": "The Complete Photosynthesis Story",
                            "short_explanation": "Plants connect sun, soil, and air to turn light, water, and CO₂ into sugar food and fresh oxygen.",
                            "detailed_explanation": "Remember: 6 CO₂ + 6 H₂O + sunlight → C₆H₁₂O₆ + 6 O₂ is a neat summary of dozens of tiny steps working together—from root osmosis and xylem transport to light reactions and six turns of the Calvin cycle!",
                            "terminology": [
                                {"term": "Primary Producer", "definition": "Green plants and algae that capture sunlight to feed ecosystems on Earth."},
                            ],
                            "key_takeaway": "Every breath of oxygen you take and every fruit or vegetable you eat started with photosynthesis!",
                            "references": BIOLOGICAL_REFERENCES,
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "complete-photosynthesis-journey", "title": "Complete Photosynthesis System: Whole Plant to Molecule", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch10_complete_journey_lab",
                    "scene_type": "diagram",
                    "title": "The Complete 8-Step Photosynthesis Journey",
                    "learning_objective": "Play or click through all 8 connected steps from sunlight to oxygen release.",
                    "narration_text": "Watch all eight steps flow in order: sunlight warms the leaf, roots drink soil water, xylem lifts it up, stomata let carbon dioxide in, light reactions split water and charge batteries, the Calvin cycle builds G3P sugar blocks, the plant grows and stores food, and fresh oxygen floats into the sky!",
                    "content": {
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "demonstration",
                        "atmosphere": "forest_canopy",
                        "diagram_id": "complete-photosynthesis-journey",
                        "body_text": "Press Play Sequence or tap any of the 8 cards to trace the full journey.",
                        "textbook_card": {
                            "concept_title": "Follow Every Atom!",
                            "short_explanation": "Oxygen gas (O₂) comes from water; carbon in sugar comes from CO₂; and sunlight supplies the energy!",
                            "detailed_explanation": "Nothing is ever created from nothing—plants simply rearrange atoms from water and carbon dioxide using solar energy to build living food and release oxygen.",
                            "terminology": [
                                {"term": "Balanced Equation", "definition": "Same number of carbon, hydrogen, and oxygen atoms on both sides of the arrow."},
                            ],
                            "key_takeaway": "Plants are Earth's solar-powered food and oxygen makers!",
                            "references": BIOLOGICAL_REFERENCES,
                        },
                    },
                    "visual_actions": [
                        {"action": "show_diagram", "diagram_id": "complete-photosynthesis-journey", "title": "Complete Photosynthesis System: Whole Plant to Molecule", "visible_layers": []}
                    ],
                },
                {
                    "scene_key": "ch10_equation_formula",
                    "scene_type": "formula",
                    "title": "The Photosynthesis Equation",
                    "learning_objective": "Read the balanced net equation and match each ingredient to its job.",
                    "narration_text": "Here is the famous recipe of photosynthesis written in science symbols: six carbon dioxide plus six water, powered by sunlight and chlorophyll, make one glucose sugar (built from G3P) plus six oxygen molecules!",
                    "content": {
                        "immersive_mode": "mathematical_visualisation",
                        "narrative_stage": "explanation",
                        "atmosphere": "editorial_parchment",
                        "latex": r"6\,\text{CO}_2 + 6\,\text{H}_2\text{O} \xrightarrow{\text{Sunlight, Chlorophyll}} \text{C}_6\text{H}_{12}\text{O}_6 + 6\,\text{O}_2",
                        "steps": [
                            "6 CO₂ enter through tiny stomata under the leaf and join the Calvin cycle.",
                            "6 H₂O climb from roots up xylem tubes; splitting water releases 6 O₂.",
                            "Sunlight caught by chlorophyll charges ATP and NADPH on thylakoid membranes.",
                            "Two 3-carbon G3P blocks join to build 1 glucose (C₆H₁₂O₆) for energy, growth, starch, and cellulose!",
                        ],
                        "textbook_card": {
                            "concept_title": "Reading the Recipe Like a Scientist",
                            "short_explanation": "Six CO₂ + six H₂O + sunlight make one glucose equivalent plus six O₂.",
                            "detailed_explanation": "Water is split in Stage A (thylakoids) and CO₂ is built into G3P in Stage B (stroma), linked together by ATP and NADPH!",
                            "terminology": [
                                {"term": "C₆H₁₂O₆", "definition": "The chemical formula of glucose—6 carbons, 12 hydrogens, and 6 oxygens."},
                            ],
                            "key_takeaway": "Now you know the real step-by-step science hidden inside that one famous line!",
                            "references": BIOLOGICAL_REFERENCES,
                        },
                    },
                    "visual_actions": [
                        {
                            "action": "show_formula",
                            "latex": r"6\,\text{CO}_2 + 6\,\text{H}_2\text{O} \xrightarrow{\text{Sunlight}} \text{C}_6\text{H}_{12}\text{O}_6 + 6\,\text{O}_2",
                            "label": "Balanced Photosynthesis Equation",
                            "steps": [
                                "Stage A (Thylakoid): Water + Light → Oxygen + ATP + NADPH",
                                "Stage B (Stroma): CO₂ + ATP + NADPH → G3P → Sugars",
                            ],
                        }
                    ],
                },
                {
                    "scene_key": "ch10_3d_finale",
                    "scene_type": "interactive_3d",
                    "title": "Look at the Living Plant With New Eyes!",
                    "learning_objective": "Inspect the 3D living plant one last time knowing every secret happening inside it.",
                    "narration_text": "Take one last look at this living green plant. Next time you walk past a tree or touch a leaf, you will know the amazing invisible story happening inside—water climbing, stomata breathing, and chloroplasts catching sunshine!",
                    "content": {
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "conclusion",
                        "atmosphere": "forest_canopy",
                        "asset_3d_id": "living-plant",
                        "body_text": "Spin the living plant one final time, then finish the capstone check!",
                    },
                    "visual_actions": [
                        {"action": "show_3d_scene", "asset_id": "living-plant", "focus_part": "leaves", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "ch10_capstone_quiz",
                    "scene_type": "quiz",
                    "title": "Final Challenge: Complete Photosynthesis",
                    "learning_objective": "Show off everything you mastered across all 10 chapters!",
                    "narration_text": "You made it to the final challenge! Let us celebrate everything you learned about the secret life of plants.",
                    "content": {
                        "immersive_mode": "knowledge_challenge",
                        "narrative_stage": "verification",
                        "atmosphere": "editorial_parchment",
                    },
                },
            ],
            "questions": [
                {
                    "question_type": "mcq",
                    "concept_tag": "complete_system_coupling",
                    "difficulty": "challenge",
                    "prompt_text": "Which two rechargeable energy carriers connect Stage A (Light Reactions) to Stage B (Calvin Cycle)?",
                    "options": [
                        {"id": "a", "label": "ATP and NADPH"},
                        {"id": "b", "label": "Starch and cellulose"},
                        {"id": "c", "label": "Xylem and phloem"},
                        {"id": "d", "label": "Soil and bark"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Remember the two 'batteries' charged by sunlight on the thylakoid membrane!"],
                    "explanation_text": "ATP and NADPH carry energy and electrons from the thylakoid membrane straight to the Calvin cycle in the stroma!",
                },
                {
                    "question_type": "mcq",
                    "concept_tag": "complete_equation_inputs_outputs",
                    "difficulty": "standard",
                    "prompt_text": "How do the three main ingredients of photosynthesis enter a green plant?",
                    "options": [
                        {"id": "a", "label": "Water enters through root hairs & xylem; CO₂ enters through stomata; sunlight shines through the top of the leaf"},
                        {"id": "b", "label": "CO₂ enters through roots; water enters through the waxy top skin"},
                        {"id": "c", "label": "Glucose enters through roots and sunlight comes from soil"},
                        {"id": "d", "label": "Everything enters only through flower petals"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think about Roots (water), Stomata (air), and Top Leaf Skin (sunlight)!"],
                    "explanation_text": "Water climbs up from roots through xylem, CO₂ drifts in through leaf stomata, and sunlight enters through the clear upper leaf skin!",
                },
            ],
        },
    ]


def seed_photosynthesis_course(db: Session) -> Course:
    """Idempotently seed the single flagship 10-chapter Photosynthesis course and archive legacy courses."""
    curr = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE"))
    if not curr:
        curr = Curriculum(
            code="CBSE",
            name_en="Plant Biology Curriculum",
            name_ml="സസ്യ ജീവശാസ്ത്ര പാഠ്യപദ്ധതി",
            description_en="Clear, kid-friendly, scientifically accurate interactive biology.",
            description_ml="ലളിതവും ശാസ്ത്രീയവുമായ ജീവശാസ്ത്ര പഠനം.",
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
            grade=8,
            name_en="Plant Biology",
            name_ml="സസ്യ ജീവശാസ്ത്രം",
            icon_key="sprout",
            color_token="emerald",
        )
        db.add(subj)
        db.flush()

    teacher = db.scalar(select(TeacherProfile))

    course = db.scalar(
        select(Course).where(Course.title_en == PHOTOSYNTHESIS_COURSE_TITLE_EN)
    )
    if not course:
        course = Course(
            author_teacher_id=teacher.id if teacher else None,
            curriculum_id=curr.id,
            subject_id=subj.id,
            grade=8,
            title_en=PHOTOSYNTHESIS_COURSE_TITLE_EN,
            title_ml=PHOTOSYNTHESIS_COURSE_TITLE_ML,
            description=(
                "Explore a real living plant from its roots to inside a leaf with 3D models, "
                "fun animations, hands-on science labs, and a friendly AI teacher."
            ),
            status="published",
        )
        db.add(course)
        db.flush()
    else:
        course.status = "published"
        course.subject_id = subj.id
        course.title_ml = PHOTOSYNTHESIS_COURSE_TITLE_ML
        course.description = (
            "Explore a real living plant from its roots to inside a leaf with 3D models, "
            "fun animations, hands-on science labs, and a friendly AI teacher."
        )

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
                grade=8,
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
                    change_notes="Kid-friendly scientifically accurate 10-chapter Photosynthesis course.",
                )
            )
        else:
            les.course_id = course.id
            les.subject_id = subj.id
            les.chapter_id = ch.id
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

        for s_idx, sc_bp in enumerate(bp["scenes"]):
            skey = sc_bp["scene_key"]
            desired_keys.add(skey)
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
                    content_json=sc_bp.get("content", {}),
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
                sc.content_json = sc_bp.get("content", {})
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
        for q_bp in bp["questions"]:
            ctag = q_bp["concept_tag"]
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

    archive_legacy_courses(db, course.id)
    db.commit()
    return course
