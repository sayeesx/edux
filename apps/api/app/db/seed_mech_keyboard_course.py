"""Full 5-Lesson Real-Time 3D & Miniature Interactive Course Seeder: How Mechanical Keyboards Work.

Built on EduX's real-time HTML / Three.js stage (NO static MP4 video!) powered by
Lemo-Opuscar's 3D & Miniature engines:
  - 1.1 Inside a Single Switch (Glass Product Render 3D)           (6 scenes, 3 MCQs)
  - 1.2 Linear vs Tactile vs Clicky Stems (Brick Toy Studio)       (5 scenes, 3 MCQs)
  - 1.3 How 108 Keys Share Only 24 Wires (Tilt-Shift Miniature)    (6 scenes, 3 MCQs)
  - 1.4 Acoustic Stack, PCB & Stabilizers (Memphis Diorama)        (6 scenes, 3 MCQs)
  - 1.5 Contact Chatter, Debounce & USB HID in 1 ms (3D Studio)    (6 scenes, 3 MCQs)
Total: 5 lessons, 29 interactive scenes, 15 quizzes.
"""
from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List

API_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT = API_DIR.parent.parent

os.environ.setdefault("DATABASE_URL", f"sqlite:///{(API_DIR / 'storage_data' / 'edux_dev.db').as_posix()}")

sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(API_DIR))

from sqlalchemy import delete, select

from app.db.session import SessionLocal
from app.models.entities import (
    Chapter,
    Course,
    Curriculum,
    DocumentaryProject,
    DocumentaryScene,
    Lesson,
    LessonVersion,
    Question,
    Scene,
    Subject,
    TeacherProfile,
    VideoInteraction,
)

COURSE_TITLE_EN = "How Mechanical Keyboards Work — 3D & Miniature"
COURSE_TITLE_ML = "മെക്കാനിക്കൽ കീബോർഡുകൾ എങ്ങനെ പ്രവർത്തിക്കുന്നു — 3D"


def _build_lessons() -> List[Dict[str, Any]]:
    return [
        # =====================================================================
        # LESSON 1.1 — INSIDE A SINGLE SWITCH (GLASS PRODUCT RENDER 3D)
        # =====================================================================
        {
            "slug": "mech-kbd-1-inside-the-switch",
            "title": "1.1 Inside a Single Switch: 4 mm of Mechanical Magic",
            "title_ml": "1.1 ഒരു സ്വിച്ചിനുള്ളിൽ: 4 മില്ലിമീറ്റർ യാത്ര",
            "summary": "Orbit a strip-lit Glass Product 3D mechanical switch: explode its polycarbonate shell, watch the helical spring compress, and trigger the gold crosspoint leaf at 2.0 mm.",
            "difficulty": "beginner",
            "estimated_minutes": 9,
            "objectives": [
                "Name the 5 core parts inside every MX-style mechanical switch.",
                "Distinguish pre-travel actuation (2.0 mm) from bottom-out total travel (4.0 mm).",
                "Explain why gold crosspoint contact blades register keystrokes cleanly.",
            ],
            "scenes": [
                {
                    "scene_key": "mk-1-1-hook",
                    "scene_type": "introduction",
                    "title": "Why Doesn't Every Keyboard Feel Like Mush?",
                    "learning_objective": "Contrast membrane rubber domes with individual spring-loaded mechanical switches.",
                    "narration_text": (
                        "Look at a full mechanical keyboard sitting on our desk! "
                        "Now grab a switch puller, zoom closely onto the letter 'A' key, and lift its entire crystal-clear switch straight out of its hot-swap socket. "
                        "Inside hides a miniature precision machine: a sliding cross-stem, a 24K gold coil spring, and copper contact leaves that snap closed just 2 millimetres down!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Every key has its own independent mechanical switch",
                            "Pre-travel actuation happens mid-air at 2.0 mm before bottoming out",
                            "Gold-plated crosspoint leaf blades close the electrical loop cleanly",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-1-1-parts",
                    "scene_type": "explanation",
                    "title": "Exploded View: Five Miniature Parts Working in Sync",
                    "learning_objective": "Identify the keycap, housing shells, cross stem, helical coil spring, and metal contact leaf.",
                    "narration_text": (
                        "Let us float the switch apart on a 40-degree axis like a glass museum piece! "
                        "On top sits the keycap, locked onto the cross-shaped plus mount of the stem. Inside the clear top shell and dark bottom base sit a steel helical spring and a bent copper contact leaf. "
                        "When they snap shut, every part aligns down to tenths of a millimetre!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "concept",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "1. Keycap + (+) Cross Stem Mount: transfers your finger force",
                            "2. Top & Bottom Housing: guides the slider with minimal wobble",
                            "3. Coil Spring: pushes the key right back up (~45–65 gf)",
                            "4. Contact Leaf + SMD LED Light Guide: electrical circuit & glow",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-1-1-lab",
                    "scene_type": "interactive_2d",
                    "title": "Glass Switch Studio 3D (Drag, Explode & Actuate!)",
                    "learning_objective": "Interact with the Three.js 3D switch in real time to observe actuation at 2.0 mm.",
                    "narration_text": (
                        "Your turn in the 3D Glass Product studio! Drag anywhere on the switch to orbit around it, hold the keycap down or scrub the travel slider from 0 to 4 millimetres, and toggle Exploded Cutaway or X-Ray mode. "
                        "Watch the caustic light ring flash on the gloss floor the exact instant the gold leaf closes at 2.0 millimetres!"
                    ),
                    "content": {
                        "diagram_id": "mech-kbd-switch-lab",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "mech-kbd-switch-lab",
                            "title": "Glass Switch Studio — 4.0 mm Cutaway",
                            "visible_layers": ["stem", "spring", "leaf"],
                        }
                    ],
                },
                {
                    "scene_key": "mk-1-1-actuation",
                    "scene_type": "explanation",
                    "title": "Actuation vs Bottoming Out (Pre-Travel Magic)",
                    "learning_objective": "Understand why you don't have to slam keys all the way to type faster.",
                    "narration_text": (
                        "Zoom inside in X-Ray mode! Notice the stem legs sliding past the springy contact leaf. "
                        "Before you even touch the bottom of the housing at 4.0 millimetres, the circuit already closes halfway down at 2.0 millimetres! "
                        "That lets touch-typists type faster with softer fingers instead of pounding a plastic floor."
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "application",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "0.0 mm -> Resting height (contact leaf pushed open by stem leg)",
                            "2.0 mm -> Actuation Point (leaf springs shut -> key sent!)",
                            "4.0 mm -> Bottom Out (stem hits bottom housing floor)",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-1-1-quiz",
                    "scene_type": "quiz",
                    "title": "Checkpoint: Inside the 3D Switch",
                    "learning_objective": "Check understanding of switch parts, coil spring, and 2.0 mm actuation.",
                    "narration_text": "Quick check in the studio! Three short questions about what happens inside that 4-millimetre keystroke.",
                    "content": {"immersive_mode": "quiz", "narrative_stage": "checkpoint"},
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-1-1-recap",
                    "scene_type": "revision",
                    "title": "Studio Recap: One Tiny Machine Per Key",
                    "learning_objective": "Review the exploded switch anatomy before comparing switch personalities.",
                    "narration_text": "Every mechanical key is an independent 3D machine: keycap, cross-stem, helical spring, contact leaf, and protective housings.",
                    "content": {
                        "key_points": [
                            "Each key owns a complete mechanical switch—no shared mushy rubber sheet.",
                            "Helical coil spring force (measured in gf) resets the stem smoothly.",
                            "Gold crosspoint leaf closes at ~2.0 mm pre-travel before the 4.0 mm bottom-out.",
                        ],
                    },
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "switch_actuation",
                    "question_type": "mcq",
                    "difficulty": "easy",
                    "prompt_text": "In a standard 4.0 mm MX-style mechanical switch, where does the electrical contact usually close (actuate)?",
                    "options": [
                        {"id": "a", "label": "Only if you smash the key all the way down to 4.0 mm"},
                        {"id": "b", "label": "Halfway down around 2.0 mm of pre-travel"},
                        {"id": "c", "label": "When you pull the keycap off"},
                        {"id": "d", "label": "Inside the monitor instead of the switch"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["Think about our X-Ray 3D studio view: did the LED pulse before 4.0 mm?"],
                    "explanation_text": "Mechanical switches close their gold contact leaf mid-travel (typically ~2.0 mm), so a keystroke registers before bottoming out at 4.0 mm.",
                },
                {
                    "concept_tag": "switch_spring",
                    "question_type": "mcq",
                    "difficulty": "easy",
                    "prompt_text": "Which metal part inside the switch pushes the keycap back up when you lift your finger?",
                    "options": [
                        {"id": "a", "label": "The helical coil spring"},
                        {"id": "b", "label": "The polycarbonate top housing"},
                        {"id": "c", "label": "The plastic keycap dish"},
                        {"id": "d", "label": "The USB aviator cable"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["What coiled component compressed underneath the stem?"],
                    "explanation_text": "The steel/gold helical coil spring stores elastic potential energy during compression and returns the stem smoothly to rest.",
                },
                {
                    "concept_tag": "switch_cross_mount",
                    "question_type": "mcq",
                    "difficulty": "medium",
                    "prompt_text": "Why are mechanical switch contacts tipped with crossed gold (Au) wedges?",
                    "options": [
                        {"id": "a", "label": "Because gold never oxidizes/rusts, keeping electrical contact crisp for 50M+ presses"},
                        {"id": "b", "label": "To make the keyboard heavier on a desk"},
                        {"id": "c", "label": "To light up without any electricity"},
                        {"id": "d", "label": "To glue the keycap permanently onto the stem"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Copper tarnishes over time; what precious metal stays conductive for decades?"],
                    "explanation_text": "Crossed gold-alloy contact points resist corrosion and minimize contact resistance across tens of millions of actuations.",
                },
            ],
        },
        # =====================================================================
        # LESSON 1.2 — LINEAR VS TACTILE VS CLICKY (BRICK TOY BENCH)
        # =====================================================================
        {
            "slug": "mech-kbd-2-linear-tactile-clicky",
            "title": "1.2 Linear vs Tactile vs Clicky Stems (Brick Toy Bench)",
            "title_ml": "1.2 ലിനിയർ, ടാക്റ്റൈൽ, ക്ലിക്കി സ്റ്റെമ്മുകൾ",
            "summary": "Step onto our sunny wooden desk with Brick-Toy ABS switch models: discover how tiny stem leg bumps and a sliding click-jacket create three completely different feels.",
            "difficulty": "beginner",
            "estimated_minutes": 9,
            "objectives": [
                "Distinguish Linear, Tactile, and Clicky switches by feel and sound.",
                "Explain how stem leg contour & secondary click-jackets alter force curves.",
                "Read a Force (gf) vs Travel (mm) graph accurately.",
            ],
            "scenes": [
                {
                    "scene_key": "mk-2-1-hook",
                    "scene_type": "introduction",
                    "title": "Three Brick-Toy Switches on a Sunny Oak Desk",
                    "learning_objective": "Meet the three classic mechanical switch families side-by-side.",
                    "narration_text": (
                        "Welcome to our miniature Brick Toy workbench! Three glossy ABS switches snap onto our grey studded plate at 12 frames a second. "
                        "Notice their bright colour-coded stems: Coral Red is Linear, Amber Gold is Tactile, and Cobalt Blue is Clicky. "
                        "Even though their springs look nearly identical, pressing each one feels and sounds totally different!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Red Linear: smooth top-to-bottom glide, zero bump",
                            "Amber Tactile: quiet finger bump at actuation (~2.0 mm)",
                            "Blue Clicky: audible snap from a floating secondary click-jacket",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-2-1-stems",
                    "scene_type": "explanation",
                    "title": "Secret Inside the Stem Legs & Click Jacket",
                    "learning_objective": "See how tiny plastic cam bumps create tactile resistance and clicks.",
                    "narration_text": (
                        "Pop the brick shells off to inspect the stem legs! "
                        "A Linear stem has perfectly straight flat legs so resistance climbs smoothly like compressing a pure spring. "
                        "A Tactile stem adds a tiny curved hill—or cam—on the legs that pushes past the leaf with a gentle finger bump. "
                        "And a Clicky stem wears a loose white jacket that drops downward with a crisp acoustic snap right at actuation!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "concept",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Straight Leg Rail -> Linear (smooth force line)",
                            "Contoured Cam Bump -> Tactile (peak on force curve before drop)",
                            "Two-Piece Click Jacket -> Clicky (sharp double click sound + sharp drop)",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-2-1-lab",
                    "scene_type": "interactive_2d",
                    "title": "Brick Toy Bench: Press, Listen & Plot Force Curves!",
                    "learning_objective": "Compare live 3D switch travel, force-travel curve peaks, and switch sounds.",
                    "narration_text": (
                        "Tap each colorful miniature switch on our studio bench to hear its real acoustic signature and watch the live Force-versus-Travel graph! "
                        "Drag the travel slider slowly over 1.5 to 2.2 millimetres to feel how Tactile and Clicky curves spike right before the leaf closes!"
                    ),
                    "content": {
                        "diagram_id": "mech-kbd-stems-lab",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "mech-kbd-stems-lab",
                            "title": "Brick Toy Stems & Force Curves",
                            "visible_layers": ["linear", "tactile", "clicky"],
                        }
                    ],
                },
                {
                    "scene_key": "mk-2-1-compare",
                    "scene_type": "comparison",
                    "title": "Choosing Your Switch Personality",
                    "learning_objective": "Compare feel, sound level, stem mechanism, and ideal uses.",
                    "narration_text": "No switch is objectively 'best'—it depends whether you love silky fast gaming taps, quiet tactile precision, or snappy typewriter clicks!",
                    "content": {
                        "columns": ["Switch Type", "Stem Mechanism", "Feel & Noise", "Best Known For"],
                        "rows": [
                            ["Linear (Red)", "Straight slider rails", "Silky smooth · Quiet", "Fast double-tapping & gaming"],
                            ["Tactile (Brown/Amber)", "Curved cam bump", "Gentle bump · Quiet-Mid", "Long writing & coding sessions"],
                            ["Clicky (Blue)", "Split sliding click jacket", "Crisp snap · Loud!", "Typewriter feedback fans"],
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-2-1-quiz",
                    "scene_type": "quiz",
                    "title": "Checkpoint: Stem Personalities",
                    "learning_objective": "Verify understanding of stem shapes, click jackets, and force-travel curves.",
                    "narration_text": "Time to test your Brick Bench instincts! Three quick questions about how stem legs shape a keystroke.",
                    "content": {"immersive_mode": "quiz", "narrative_stage": "checkpoint"},
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "switch_types",
                    "question_type": "mcq",
                    "difficulty": "easy",
                    "prompt_text": "Which switch family gives you a smooth keystroke from top to bottom with zero mid-stroke bump or click?",
                    "options": [
                        {"id": "a", "label": "Linear switch"},
                        {"id": "b", "label": "Tactile switch"},
                        {"id": "c", "label": "Clicky switch"},
                        {"id": "d", "label": "Buckling spring switch"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think of a straight line with no hills on the force graph!"],
                    "explanation_text": "Linear stems use straight rails so force rises steadily with spring compression, without any tactile bump or click.",
                },
                {
                    "concept_tag": "click_jacket",
                    "question_type": "mcq",
                    "difficulty": "medium",
                    "prompt_text": "What extra sliding piece inside a classic Blue Clicky switch slams downward to make its crisp loud 'click'?",
                    "options": [
                        {"id": "a", "label": "A two-piece sliding click-jacket collar"},
                        {"id": "b", "label": "A miniature magnetic bell inside the PCB"},
                        {"id": "c", "label": "Two screws in the spacebar"},
                        {"id": "d", "label": "A silicone foam pad"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Remember the white floating collar on the Cobalt Blue switch!"],
                    "explanation_text": "As the main stem moves down, the secondary white click-jacket releases and snaps down sharply against the bottom housing floor.",
                },
                {
                    "concept_tag": "force_curve",
                    "question_type": "mcq",
                    "difficulty": "medium",
                    "prompt_text": "On a Force (gf) vs Travel (mm) graph, what does a sharp peak followed by a dip around 1.5–2.0 mm indicate?",
                    "options": [
                        {"id": "a", "label": "The stem's tactile bump or click event passing the contact leaf"},
                        {"id": "b", "label": "A broken spring that snapped in half"},
                        {"id": "c", "label": "USB polling dropping to zero"},
                        {"id": "d", "label": "An unpressed resting keycap"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Why would force briefly climb higher right before the switch actuates?"],
                    "explanation_text": "Overcoming the raised bump cam requires a brief extra burst of force (~55–60 gf), followed by a crisp dip once the cam slips past.",
                },
            ],
        },
        # =====================================================================
        # LESSON 1.3 — MATRIX & DIODES (TILT-SHIFT MINIATURE CITY)
        # =====================================================================
        {
            "slug": "mech-kbd-3-matrix-and-diodes",
            "title": "1.3 How 108 Keys Share Only 24 Wires (Tilt-Shift City)",
            "title_ml": "1.3 കീബോർഡ് മാട്രിക്സും ഡയോഡുകളും",
            "summary": "Fly high above a sunlit Tilt-Shift miniature keyboard grid: watch row-column scanning pulses replace 108 wires with 24, and trigger & cure Matrix Ghosting using 1N4148 diodes.",
            "difficulty": "intermediate",
            "estimated_minutes": 10,
            "objectives": [
                "Calculate why a Row × Column matrix saves dozens of microcontroller pins.",
                "Trace row-by-row electrical scanning pulses on a keyboard PCB.",
                "Explain how one-way diodes prevent matrix ghosting and unlock N-Key Rollover (NKRO).",
            ],
            "scenes": [
                {
                    "scene_key": "mk-3-1-hook",
                    "scene_type": "introduction",
                    "title": "A Miniature Keycap City Seen Through a Tilt-Shift Lens",
                    "learning_objective": "Notice how keys form an organized Row × Column coordinate city grid.",
                    "narration_text": (
                        "Rise high above a sunny tabletop miniature! Through a sharp Tilt-Shift lens strip, our keyboard looks like a bustling tiny town arranged into neat avenues and streets. "
                        "If every key needed its own dedicated wire straight to the brain chip, a full 108-key keyboard would require 109 wires! "
                        "Instead, engineers turn keys into city street addresses—using only 6 Rows plus 18 Columns, just 24 pins total!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Direct wiring: 108 keys would waste 108+ microcontroller pins",
                            "Matrix grid: 6 Rows × 18 Columns = 108 addresses with only 6 + 18 = 24 wires!",
                            "Scanning: MCU energizes Row 0, reads all Columns, then Row 1, thousands of times/sec",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-3-1-matrix",
                    "scene_type": "explanation",
                    "title": "Row Scanning Pulses & The 1N4148 One-Way Diode Valve",
                    "learning_objective": "Understand why backward current leaks happen without diodes (Ghosting).",
                    "narration_text": (
                        "Lift the keycaps cleanly off our miniature town! Underneath, copper Row tracks cross amber Column tracks like tiny elevated highways, and a tiny orange glass diode sits next to every key. "
                        "Why? When you hold three corners of a rectangle at once—say Q, W, and A—electricity can sneak backward around the loop and falsely pretend S is pressed too! "
                        "Each diode acts as a one-way electrical turnstile so current NEVER leaks backward!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "concept",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Without diodes: holding 3 corners of a rectangle creates a fake 4th 'Ghost Key'",
                            "One-way 1N4148 Diode: current passes forward only (Switch -> Row/Col)",
                            "With diodes per key: true NKRO (N-Key Rollover) works everywhere",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-3-1-lab",
                    "scene_type": "interactive_2d",
                    "title": "Tilt-Shift Matrix & Ghosting Simulator (Interactive 4x4)",
                    "learning_objective": "Trigger a real matrix ghost key live on a 3D 4x4 miniature grid, then cure it with diodes.",
                    "narration_text": (
                        "Experiment on our 4-by-4 miniature Tilt-Shift matrix! Notice Q, W, and A are already held down in an L-shape—causing a phantom Ghost key on S! "
                        "Now click 'Diodes ON' and watch the tiny orange valves block backward current cleanly. You can also slide the sharp Tilt-Shift focal strip up and down!"
                    ),
                    "content": {
                        "diagram_id": "mech-kbd-matrix-lab",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "mech-kbd-matrix-lab",
                            "title": "Tilt-Shift Matrix & Diodes Lab",
                            "visible_layers": ["rows-cols", "diode", "nkro"],
                        }
                    ],
                },
                {
                    "scene_key": "mk-3-1-compare",
                    "scene_type": "comparison",
                    "title": "2-Key Rollover vs N-Key Rollover (NKRO)",
                    "learning_objective": "Compare cheap membrane matrices against diode-protected mechanical PCBs.",
                    "narration_text": "Compare how basic office keyboards handle simultaneous keys against full diode-protected NKRO boards.",
                    "content": {
                        "columns": ["Feature", "Cheap Office Matrix (No Diodes)", "Mechanical NKRO Matrix (With Diodes)"],
                        "rows": [
                            ["Components per Key", "Simple trace overlap", "1 Switch + 1 One-Way Diode"],
                            ["Holding 3+ Keys", "Can ghost or block keys (2KRO/6KRO)", "Unlimited simultaneous keys (NKRO)"],
                            ["Fast Gaming Combos", "Risk of Shift+W+Space drop", "Every keypress reads accurately"],
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-3-1-quiz",
                    "scene_type": "quiz",
                    "title": "Checkpoint: Matrix Coordinates & Diodes",
                    "learning_objective": "Check understanding of pin count savings and ghost prevention.",
                    "narration_text": "Three quick matrix puzzles—calculate pin counts and stop backward ghost current!",
                    "content": {"immersive_mode": "quiz", "narrative_stage": "checkpoint"},
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-3-1-recap",
                    "scene_type": "revision",
                    "title": "City Recap: Rows, Columns & One-Way Traffic",
                    "learning_objective": "Consolidate matrix scanning concepts.",
                    "narration_text": "A keyboard matrix turns 108 independent keys into clean (Row, Column) street coordinates protected by tiny one-way diodes.",
                    "content": {
                        "key_points": [
                            "An R × C grid addresses up to R × C keys using only R + C MCU pins.",
                            "The microcontroller scans row-by-row thousands of times per second.",
                            "Every key's 1N4148 diode blocks reverse sneak paths -> zero ghosting (NKRO).",
                        ],
                    },
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "matrix_pins",
                    "question_type": "mcq",
                    "difficulty": "easy",
                    "prompt_text": "How many keys can a matrix of 4 Rows and 4 Columns read using only 4 + 4 = 8 microcontroller wires?",
                    "options": [
                        {"id": "a", "label": "8 keys"},
                        {"id": "b", "label": "16 keys (4 × 4)"},
                        {"id": "c", "label": "2 keys"},
                        {"id": "d", "label": "64 keys"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["Multiply Rows × Columns just like our interactive 4x4 grid!"],
                    "explanation_text": "Each intersection of one Row wire and one Column wire holds one key: 4 × 4 = 16 unique key addresses using just 8 MCU pins.",
                },
                {
                    "concept_tag": "matrix_ghosting",
                    "question_type": "mcq",
                    "difficulty": "medium",
                    "prompt_text": "What electrical bug happens when you hold three corners of a keyboard matrix rectangle that has NO diodes?",
                    "options": [
                        {"id": "a", "label": "Matrix Ghosting—current sneaks backward and triggers the 4th unpressed key"},
                        {"id": "b", "label": "The springs unwind permanently"},
                        {"id": "c", "label": "The keycaps melt"},
                        {"id": "d", "label": "Only the Spacebar turns purple"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Remember Q + W + A creating a phantom signal on S!"],
                    "explanation_text": "Without diodes, holding 3 keys forming a rectangle allows current to loop backward across an unpressed 4th switch position (ghosting).",
                },
                {
                    "concept_tag": "diode_role",
                    "question_type": "mcq",
                    "difficulty": "medium",
                    "prompt_text": "What job does the tiny orange-and-black 1N4148 diode soldered beside each switch perform?",
                    "options": [
                        {"id": "a", "label": "It lets electrical current flow in one direction only—enabling NKRO"},
                        {"id": "b", "label": "It lubricates the plastic stem rails"},
                        {"id": "c", "label": "It acts as a tiny speaker for clicky sound"},
                        {"id": "d", "label": "It amplifies spring force by 2x"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think of a one-way traffic valve on the circuit board!"],
                    "explanation_text": "Diodes block reverse current loops so every pressed key reads independently regardless of how many keys are held together (NKRO).",
                },
            ],
        },
        # =====================================================================
        # LESSON 1.4 — ACOUSTIC STACK & STABILIZERS (MEMPHIS DIORAMA CUTAWAY)
        # =====================================================================
        {
            "slug": "mech-kbd-4-gasket-stack-and-stabilizers",
            "title": "1.4 Acoustic Stack, PCB & Stabilizers (Memphis Cutaway)",
            "title_ml": "1.4 അക്കോസ്റ്റിക് ലെയറുകളും സ്റ്റെബിലൈസറും",
            "summary": "Slice open a vibrant Memphis Diorama miniature keyboard! Inspect all 7 acoustic layers from CNC case to Poron foam, and test how Spacebar stabilizer bars prevent tilt rattle.",
            "difficulty": "intermediate",
            "estimated_minutes": 10,
            "objectives": [
                "List the acoustic & structural layers inside a custom mechanical keyboard.",
                "Explain how plate material and Poron foam tune Clack vs deep Thock sound.",
                "Demonstrate how a bent torsion stabilizer wire balances wide keys like the Spacebar.",
            ],
            "scenes": [
                {
                    "scene_key": "mk-4-1-hook",
                    "scene_type": "introduction",
                    "title": "Why Does a Keyboard Sound Like Raindrops or Marbles?",
                    "learning_objective": "Discover that keyboard acoustics come from an entire resonating chamber—not just switches.",
                    "narration_text": (
                        "Step into our warm Memphis Diorama workshop! Look closely at that thick inked frame: a custom mechanical keyboard is basically a tiny acoustic drum made of seven carefully tuned layers! "
                        "Today we slice the case clean down the middle so you can see hatched cross-sections of foam, fiberglass PCB, plate, and keycaps—plus the hidden steel wire keeping long keys steady!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Keyboard cases act like acoustic guitar bodies that amplify or damp vibrations",
                            "Poron foam & IXPE switch pads absorb hollow metallic ring",
                            "Gasket strips float the plate softly instead of rigid metal screws",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-4-1-layers",
                    "scene_type": "explanation",
                    "title": "The 7-Layer Sandwich + Spacebar Torsion Bar",
                    "learning_objective": "Identify each layer in order and trace how stabilizer wires prevent uneven Spacebar tilt.",
                    "narration_text": (
                        "Watch the diorama layers float vertically in section view! "
                        "Starting at the bottom: heavy CNC aluminum case, soft Poron case foam, our Hot-Swap PCB studded with tool-free sockets, thin IXPE switch pad, plate foam, the slotted switch plate, and thick double-shot PBT keycaps on top. "
                        "And hidden beneath the giant 6.25u Spacebar sits a bent chrome steel stabilizer wire linking left and right ends so even an off-center thumb tap drops straight!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "concept",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Hot-Swap Sockets: tiny copper clips let you change switches with zero soldering!",
                            "Polycarbonate (flexible, deep 'Thock') vs Aluminum/Brass Plate (stiff, bright 'Clack')",
                            "Stabilizer Wire: couples left & right housings on Enter, Shift, Backspace & Spacebar",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-4-1-lab",
                    "scene_type": "interactive_2d",
                    "title": "Memphis Diorama Cutaway & Stabilizer Rig (Try Removing the Wire!)",
                    "learning_objective": "Slice layers open, compare PC Thock vs Aluminum Clack sounds, and test Spacebar edge taps.",
                    "narration_text": (
                        "Play with the live Memphis Diorama cutaway! Drag the layer separation slider to inspect every hatched cross-section, compare deep Polycarbonate Thock against crisp Aluminum Clack, and then REMOVE the Spacebar stabilizer bar and tap Left vs Right edge—watch the giant keycap tip sideways!"
                    ),
                    "content": {
                        "diagram_id": "mech-kbd-cutaway-lab",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "mech-kbd-cutaway-lab",
                            "title": "Memphis Diorama Cutaway & Stabilizer Lab",
                            "visible_layers": ["gasket", "pcb", "stabilizer"],
                        }
                    ],
                },
                {
                    "scene_key": "mk-4-1-table",
                    "scene_type": "table",
                    "title": "Acoustic Tuning Cheat Sheet",
                    "learning_objective": "Match materials to typing feel and acoustic pitch.",
                    "narration_text": "Builders mix and match plate materials, foam layers, and keycap plastics like acoustic instruments.",
                    "content": {
                        "columns": ["Part", "Soft / Deep ('Thock')", "Crisp / Bright ('Clack')"],
                        "rows": [
                            ["Mounting Style", "Silicone Gasket Strips (cushioned)", "Top / Tray Mount Screwed Rigidly"],
                            ["Switch Plate", "Polycarbonate (PC) or POM Plastic", "Anodized Aluminum or Solid Brass"],
                            ["Case & Plate Foams", "Poron Case Foam + IXPE Switch Pad", "Empty Hollow Case (Resonant)"],
                            ["Keycap Plastic", "Thick 1.6 mm PBT (Matte & deep)", "Thinner Glossy ABS (High pop)"],
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-4-1-quiz",
                    "scene_type": "quiz",
                    "title": "Checkpoint: Acoustic Layers & Stabilizers",
                    "learning_objective": "Verify understanding of stabilizers, hot-swap sockets, and gasket foams.",
                    "narration_text": "Three quick questions about what makes wide keys stay level and how layers tune keyboard acoustics.",
                    "content": {"immersive_mode": "quiz", "narrative_stage": "checkpoint"},
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-4-1-recap",
                    "scene_type": "revision",
                    "title": "Diorama Recap: Tuned Like an Acoustic Instrument",
                    "learning_objective": "Review the 7-layer stack and torsion stabilizer bar.",
                    "narration_text": "Between foam cushioning, flexible gasket plates, hot-swap PCB sockets, and steel stabilizer wires, every layer shapes the sound and feel.",
                    "content": {
                        "key_points": [
                            "Poron foam & IXPE switch pads filter out sharp high-pitched case ping.",
                            "Hot-swap PCB sockets let builders plug switches in and out without soldering irons.",
                            "Stabilizer torsion wires transfer thumb force evenly across wide 2u–6.25u keycaps.",
                        ],
                    },
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "stabilizers",
                    "question_type": "mcq",
                    "difficulty": "easy",
                    "prompt_text": "Why do long keys like the 6.25u Spacebar, Enter, and Shift use a bent steel stabilizer bar underneath?",
                    "options": [
                        {"id": "a", "label": "So tapping the left or right edge pulls both ends straight down without tilting or binding"},
                        {"id": "b", "label": "To power the RGB LED strips wirelessly"},
                        {"id": "c", "label": "To make the Spacebar weigh 2 kilograms"},
                        {"id": "d", "label": "To disable the key during gaming"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Remember what happened when we removed the stabilizer bar and tapped Tap Left!"],
                    "explanation_text": "Only one switch sits under the Spacebar's center; the metal stabilizer torsion bar mechanically links left and right ends so the key drops level from any angle.",
                },
                {
                    "concept_tag": "hotswap_pcb",
                    "question_type": "mcq",
                    "difficulty": "easy",
                    "prompt_text": "What advantage does a 'Hot-Swap PCB' give keyboard builders?",
                    "options": [
                        {"id": "a", "label": "Tool-free spring clips let you pull out and swap switches without a soldering iron"},
                        {"id": "b", "label": "It heats up keycaps in winter"},
                        {"id": "c", "label": "It shrinks 4 mm switches into 0.5 mm"},
                        {"id": "d", "label": "It removes the need for a USB cable or battery"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think about upgrading from Linear to Tactile switches in 5 minutes!"],
                    "explanation_text": "Hot-swap sockets hold the switch's two metal pins using tiny spring-loaded metal contacts soldered on the back of the PCB.",
                },
                {
                    "concept_tag": "acoustics_thock",
                    "question_type": "mcq",
                    "difficulty": "medium",
                    "prompt_text": "Which combination pushes a mechanical keyboard toward a deeper, cushioned 'thock' sound?",
                    "options": [
                        {"id": "a", "label": "Polycarbonate (PC) plate + gasket mounts + Poron/IXPE foams + thick PBT caps"},
                        {"id": "b", "label": "Hollow metal case + zero foam + ultra-stiff brass plate"},
                        {"id": "c", "label": "Removing all keycaps and typing straight on switches"},
                        {"id": "d", "label": "Increasing USB polling to 8000 Hz"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Soft flexible plastics and porous foams absorb sharp high-frequency ring!"],
                    "explanation_text": "Softer gasket mounting, flexible PC plates, Poron acoustic foams, and thicker PBT keycaps damp high frequencies and emphasize deep low-mid resonance.",
                },
            ],
        },
        # =====================================================================
        # LESSON 1.5 — DEBOUNCE & USB HID IN 1 MS (DUAL 3D STUDIO)
        # =====================================================================
        {
            "slug": "mech-kbd-5-debounce-usb-hid",
            "title": "1.5 From Contact Chatter to USB HID in 1 Millisecond",
            "title_ml": "1.5 കോണ്ടാക്റ്റ് ബൗൺസ്, ഡീബൗൺസ് & USB HID",
            "summary": "Zoom inside the bouncing gold leaf on a microsecond oscilloscope: see how MCU firmware filters 3 ms spring chatter cleanly and fires an 8-byte USB HID key packet at 1000 Hz.",
            "difficulty": "intermediate",
            "estimated_minutes": 9,
            "objectives": [
                "Explain mechanical contact bounce (chatter) and why firmware debounce is required.",
                "Describe how a keyboard MCU translates (Row, Col) into standard USB HID scan codes like 0x04 ('A').",
                "Compute polling interval T = 1 ÷ f for 125 Hz, 1000 Hz, and 8000 Hz keyboards.",
            ],
            "scenes": [
                {
                    "scene_key": "mk-5-1-hook",
                    "scene_type": "introduction",
                    "title": "Micro-Bounce: One Physical Tap, Five Tiny Electrical Flickers!",
                    "learning_objective": "See high-speed metallic leaf bounce in slow motion.",
                    "narration_text": (
                        "Zoom all the way inside our transparent Glass Studio switch on the oscilloscope! "
                        "Even though your finger only pressed ONCE, two springy brass contact blades physically slam together and bounce microscopic fractions of a millimetre apart 4 or 5 times over 3 milliseconds! "
                        "Without smart firmware inside the keyboard's microcontroller, typing 'HELLO' would print 'HHHHEELLLLOOOO'!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Physical metal contacts ring/chatter briefly for 1–5 ms upon collision",
                            "Raw voltage flickers rapidly 0 -> 1 -> 0 -> 1 before settling steady",
                            "Firmware 'Debounce' ignores chatter for ~5 ms so one press = one letter",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-5-1-hid",
                    "scene_type": "explanation",
                    "title": "Row/Col -> Keymap -> USB HID Scan Code (0x04) at 1000 Hz",
                    "learning_objective": "Follow the complete digital trip from MCU chip to operating system.",
                    "narration_text": (
                        "Watch the obsidian microcontroller chip beside our switch spring into action! "
                        "Once the 5-millisecond debounce filter confirms a clean keystroke at Row 1, Column 0, the MCU looks up its QMK/VIA keymap, grabs USB HID Usage ID 0x04—which stands for the letter 'A'—and packs it into an 8-byte report packet. "
                        "At 1000 Hz USB polling, your computer asks the keyboard for fresh packets every single millisecond!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "concept",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Step 1: Matrix scan reads (Row, Col) address cleanly",
                            "Step 2: MCU looks up universal USB HID key code (0x04 = A, 0x2C = Space)",
                            "Step 3: 8-byte HID packet carries [Modifiers, Reserved, up to 6+ Key Codes]",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-5-1-lab",
                    "scene_type": "interactive_2d",
                    "title": "Oscilloscope Lab: Tune Debounce vs Chatter Live!",
                    "learning_objective": "Experiment with spring chatter duration, debounce filter timing, and USB polling frequency.",
                    "narration_text": (
                        "Take control of the keyboard firmware oscilloscope! Slide Spring Metal Chatter above Firmware Debounce (for example, 6 ms chatter with 2 ms debounce) and tap 'PRESS KEY A'—watch double-typing bugs appear on the monitor! "
                        "Then raise Debounce above Chatter to fix the bug cleanly, and test 125 Hz versus 1000 Hz polling intervals!"
                    ),
                    "content": {
                        "diagram_id": "mech-kbd-debounce-lab",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "mech-kbd-debounce-lab",
                            "title": "Contact Chatter, Debounce & USB HID",
                            "visible_layers": ["chatter", "debounce", "hid"],
                        }
                    ],
                },
                {
                    "scene_key": "mk-5-1-formula",
                    "scene_type": "formula",
                    "title": "USB Polling Latency Formula: T = 1 ÷ f",
                    "learning_objective": "Calculate report interval in milliseconds from USB polling frequency in Hertz.",
                    "narration_text": "Polling interval equals one second divided by polling frequency in Hertz—turning 1000 Hz directly into 1 millisecond.",
                    "content": {
                        "latex": r"T_{\text{poll}} = \frac{1000\text{ ms}}{f_{\text{Hz}}}",
                        "steps": [
                            "125 Hz standard office mouse/keyboard: 1000 ÷ 125 = 8.0 ms maximum wait",
                            "1000 Hz modern gaming mechanical board: 1000 ÷ 1000 = 1.0 ms report interval",
                            "8000 Hz esports USB HS polling: 1000 ÷ 8000 = 0.125 ms report interval",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-5-1-quiz",
                    "scene_type": "quiz",
                    "title": "Final Checkpoint: Bounce, Debounce & HID",
                    "learning_objective": "Assess understanding of contact bounce, debounce filters, and USB HID scan codes.",
                    "narration_text": "Three final hardware questions to wrap up our complete journey from finger press to glowing pixel!",
                    "content": {"immersive_mode": "quiz", "narrative_stage": "checkpoint"},
                    "visual_actions": [],
                },
                {
                    "scene_key": "mk-5-1-recap",
                    "scene_type": "revision",
                    "title": "Course Finale: The Complete 5-Millisecond Journey!",
                    "learning_objective": "Synthesize all 5 modules from mechanical stem travel to USB HID packet.",
                    "narration_text": "From a 2-millimetre cross-stem drop, through one-way matrix diodes and tuned foam layers, to a debounced 1-millisecond USB HID packet—now you know every secret inside a mechanical keyboard!",
                    "content": {
                        "key_points": [
                            "Module 1: Cross-stem + coil spring + gold leaf actuate mid-stroke (2.0 / 4.0 mm).",
                            "Module 2: Straight vs cam vs click-jacket stems sculpt Linear, Tactile, Clicky feel.",
                            "Module 3: Row × Col matrices + 1N4148 diodes enable ghost-free NKRO.",
                            "Module 4: 7-layer acoustic stack + torsion stabilizers create tuned feel & flat long keys.",
                            "Module 5: MCU debounce cleans leaf chatter before firing USB HID packets at 1000 Hz.",
                        ],
                    },
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "contact_debounce",
                    "question_type": "mcq",
                    "difficulty": "easy",
                    "prompt_text": "If a switch's firmware debounce is accidentally set TOO LOW (say 1 ms) on a noisy spring bouncing for 5 ms, what bug will you notice while typing?",
                    "options": [
                        {"id": "a", "label": "Double-typing / 'key chatter'—pressing 'E' once prints 'EE' or 'EEE'"},
                        {"id": "b", "label": "The monitor reverses all colors"},
                        {"id": "c", "label": "The keycap pops out of the housing"},
                        {"id": "d", "label": "USB polling drops to 1 Hz"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think about our Oscilloscope Lab when Spring Chatter was greater than Debounce!"],
                    "explanation_text": "If debounce ends while the metal leaf is still physically bouncing, the MCU misreads the leftover bounce spikes as extra key taps (key chatter).",
                },
                {
                    "concept_tag": "usb_polling",
                    "question_type": "mcq",
                    "difficulty": "medium",
                    "prompt_text": "Using T = 1000 ms ÷ f, how often does a 1000 Hz mechanical keyboard send fresh USB HID reports to the computer?",
                    "options": [
                        {"id": "a", "label": "Every 10 milliseconds"},
                        {"id": "b", "label": "Every 1 millisecond (1000 times per second)"},
                        {"id": "c", "label": "Every 8 milliseconds"},
                        {"id": "d", "label": "Once per second"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["Divide 1000 milliseconds by 1000 Hz!"],
                    "explanation_text": "1000 ms ÷ 1000 Hz = 1.0 ms—eight times faster reporting than legacy 125 Hz (8.0 ms) USB keyboards.",
                },
                {
                    "concept_tag": "usb_hid_codes",
                    "question_type": "mcq",
                    "difficulty": "medium",
                    "prompt_text": "Why does a keyboard send universal USB HID Usage IDs (like 0x04) instead of plain ASCII letters?",
                    "options": [
                        {"id": "a", "label": "So the OS layout maps physical key positions cleanly across QWERTY, AZERTY, Dvorak, and international languages"},
                        {"id": "b", "label": "Because switches can only send hexadecimal numbers electrically"},
                        {"id": "c", "label": "To save wire thickness inside the coiled cable"},
                        {"id": "d", "label": "To disable Shift and Ctrl keys"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["What happens when two people with French AZERTY and US QWERTY plug in?"],
                    "explanation_text": "USB HID scan codes represent physical switch positions; the operating system translates 0x04 into 'a', 'q', or any local character based on active language settings.",
                },
            ],
        },
    ]


def seed_mech_keyboard_course() -> Dict[str, Any]:
    with SessionLocal() as db:
        curriculum = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE")) or db.scalar(select(Curriculum))
        if curriculum is None:
            raise RuntimeError("Curriculum missing in EduX DB.")

        subject = db.scalar(select(Subject).where(Subject.code == "EDUX-HW-3D"))
        if subject is None:
            subject = Subject(
                curriculum_id=curriculum.id,
                code="EDUX-HW-3D",
                grade=8,
                name_en="Hardware Engineering · 3D & Miniature",
                name_ml="ഹാർഡ്‌വെയർ എഞ്ചിനീയറിംഗ്",
                icon_key="bi-keyboard",
                color_token="#0F172A",
            )
            db.add(subject)
            db.flush()

        teacher = db.scalar(select(TeacherProfile))

        course = db.scalar(select(Course).where(Course.title_en == COURSE_TITLE_EN))
        desc = (
            "Full 5-lesson real-time Three.js 3D & Miniature interactive course powered by Lemo-Opuscar's "
            "Glass Product Render, Brick Toy Studio, Tilt-Shift Miniature, and Memphis Diorama Cutaway engines: "
            "4 mm switch mechanics, Linear/Tactile/Clicky stem cams, 108-key matrix + NKRO diodes, 7-layer acoustics + stabilizers, and MCU debounce to USB HID!"
        )
        if course is None:
            course = Course(
                curriculum_id=curriculum.id,
                subject_id=subject.id,
                grade=8,
                title_en=COURSE_TITLE_EN,
                title_ml=COURSE_TITLE_ML,
                description=desc,
                status="published",
            )
            db.add(course)
            db.flush()
        else:
            course.status = "published"
            course.grade = 8
            course.subject_id = subject.id
            course.description = desc

        facts = [
            {"fact": "Standard MX mechanical switches actuate mid-stroke (~2.0 mm pre-travel) before reaching 4.0 mm total travel."},
            {"fact": "Linear stems use straight slider rails; Tactile stems add a cam bump; Clicky stems release a sliding click-jacket."},
            {"fact": "An R × C key matrix addresses up to R × C keys with just R + C microcontroller pins; 1N4148 diodes stop backward ghosting."},
            {"fact": "Stabilizer torsion wires mechanically couple left and right housings on long keys like the 6.25u Spacebar."},
            {"fact": "Firmware debounce (~5 ms) filters metallic contact chatter before packing USB HID scan codes at up to 1000–8000 Hz."},
        ]
        chapter = db.scalar(select(Chapter).where(Chapter.subject_id == subject.id, Chapter.order_index == 1))
        if chapter is None:
            chapter = Chapter(
                subject_id=subject.id,
                order_index=1,
                title_en="Module 1: Mechanical Keyboard Architecture in 3D",
                title_ml="മൊഡ്യൂൾ 1: മെക്കാനിക്കൽ കീബോർഡ് 3D പഠനം",
                summary_en="Interactive 3D & Miniature course covering switches, matrix circuits, acoustics, and USB HID firmware.",
                summary_ml="മെക്കാനിക്കൽ കീബോർഡ് 3D ഇന്ററാക്ടീവ് കോഴ്സ്.",
                approved_facts_json=facts,
            )
            db.add(chapter)
            db.flush()
        else:
            chapter.approved_facts_json = facts

        keep_slugs = {spec["slug"] for spec in _build_lessons()}
        existing_lessons = db.scalars(select(Lesson).where(Lesson.course_id == course.id)).all()
        for old_les in existing_lessons:
            if old_les.slug not in keep_slugs:
                for p in db.scalars(select(DocumentaryProject).where(DocumentaryProject.lesson_id == old_les.id)).all():
                    db.execute(delete(DocumentaryScene).where(DocumentaryScene.project_id == p.id))
                    db.delete(p)
                db.execute(delete(VideoInteraction).where(VideoInteraction.lesson_id == old_les.id))
                db.execute(delete(Question).where(Question.lesson_id == old_les.id))
                db.execute(delete(Scene).where(Scene.lesson_id == old_les.id))
                db.execute(delete(LessonVersion).where(LessonVersion.lesson_id == old_les.id))
                db.delete(old_les)
        db.flush()

        base_ts = datetime.now(timezone.utc) - timedelta(minutes=5)
        lesson_ids = []
        total_scenes = 0
        total_questions = 0

        for idx, spec in enumerate(_build_lessons()):
            lesson = db.scalar(select(Lesson).where(Lesson.slug == spec["slug"]))
            if lesson is None:
                lesson = Lesson(
                    course_id=course.id,
                    subject_id=subject.id,
                    chapter_id=chapter.id,
                    curriculum_id=curriculum.id,
                    author_teacher_id=teacher.id if teacher else None,
                    slug=spec["slug"],
                    title=spec["title"],
                    title_ml=spec["title_ml"],
                    summary=spec["summary"],
                    language="en",
                    grade=8,
                    difficulty=spec["difficulty"],
                    estimated_minutes=spec["estimated_minutes"],
                    status="published",
                    is_sample_content=False,
                    learning_objectives_json=spec["objectives"],
                    primary_video_asset_id=None,
                )
                lesson.created_at = base_ts + timedelta(seconds=idx * 10)
                db.add(lesson)
                db.flush()
            else:
                lesson.course_id = course.id
                lesson.subject_id = subject.id
                lesson.chapter_id = chapter.id
                lesson.title = spec["title"]
                lesson.title_ml = spec["title_ml"]
                lesson.summary = spec["summary"]
                lesson.estimated_minutes = spec["estimated_minutes"]
                lesson.status = "published"
                lesson.primary_video_asset_id = None
                lesson.learning_objectives_json = spec["objectives"]
                lesson.created_at = base_ts + timedelta(seconds=idx * 10)

            lv = db.scalar(select(LessonVersion).where(LessonVersion.lesson_id == lesson.id))
            if lv is None:
                db.add(
                    LessonVersion(
                        lesson_id=lesson.id,
                        version_number=1,
                        title=spec["title"],
                        language="en",
                        change_notes="Full 5-lesson Lemo-Opuscar 3D & Miniature real-time interactive course",
                    )
                )
                db.flush()

            db.execute(delete(Scene).where(Scene.lesson_id == lesson.id))
            quiz_scene_id = None
            for s_idx, sc in enumerate(spec["scenes"]):
                sc_row = Scene(
                    lesson_id=lesson.id,
                    version_number=1,
                    order_index=s_idx,
                    scene_key=sc["scene_key"],
                    scene_type=sc["scene_type"],
                    title=sc["title"],
                    learning_objective=sc["learning_objective"],
                    narration_text=sc["narration_text"],
                    content_json=sc["content"],
                    teacher_instructions_json={},
                    interactions_json=[],
                    visual_actions_json=sc["visual_actions"],
                )
                db.add(sc_row)
                db.flush()
                if sc["scene_type"] == "quiz":
                    quiz_scene_id = sc_row.id
                total_scenes += 1

            db.execute(delete(Question).where(Question.lesson_id == lesson.id))
            for q in spec["questions"]:
                db.add(
                    Question(
                        author_teacher_id=teacher.id if teacher else None,
                        subject_id=subject.id,
                        chapter_id=chapter.id,
                        lesson_id=lesson.id,
                        scene_id=quiz_scene_id,
                        concept_tag=q["concept_tag"],
                        question_type=q["question_type"],
                        difficulty=q["difficulty"],
                        prompt_text=q["prompt_text"],
                        options_json=q["options"],
                        correct_answer_json=q["correct_answer"],
                        hints_json=q["hints"],
                        explanation_text=q["explanation_text"],
                    )
                )
                total_questions += 1

            lesson_ids.append({
                "id": lesson.id,
                "slug": lesson.slug,
                "title": lesson.title,
                "scenes": len(spec["scenes"]),
                "questions": len(spec["questions"]),
            })

        db.commit()
        return {
            "course_id": course.id,
            "course_title": course.title_en,
            "lesson_count": len(lesson_ids),
            "total_scenes": total_scenes,
            "total_questions": total_questions,
            "lessons": lesson_ids,
        }


if __name__ == "__main__":
    print(json.dumps(seed_mech_keyboard_course(), indent=2))
