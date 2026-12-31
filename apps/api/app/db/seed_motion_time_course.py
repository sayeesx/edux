"""Full 5-Lesson Real-Time HTML Interactive Course Seeder for NCERT Class 7 Physics: Motion and Time.

Built on the exact Toy Joy real-time HTML interactive architecture (NO static MP4 video!)
powered by Lemo-Opuscar's Blueprint & Line-Art Cutaway canvas engines:
  - 13.1 Fast, Slow & How Speed Works (v = d / t)                (6 scenes, 3 quiz questions)
  - 13.2 Clocks Through History: Sundials to Pendulums (REV 1-4) (5 scenes, 3 quiz questions)
  - 13.3 Galileo's Simple Pendulum & Time Period (T = t / n)     (6 scenes, 3 quiz questions)
  - 13.4 Inside a Clock, Speedometer & Odometer (Cutaway!)       (6 scenes, 3 quiz questions)
  - 13.5 Reading & Plotting Distance–Time Graphs Like a Map      (6 scenes, 3 quiz questions)
Total: 5 lessons, 29 interactive scenes, 15 NCERT quiz questions.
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

COURSE_TITLE_EN = "Motion and Time — Blueprint & Cutaway"
COURSE_TITLE_ML = "ചലനവും സമയവും — ബ്ലൂപ്രിന്റ് & കട്ട്‌വേ"


def _build_lessons() -> List[Dict[str, Any]]:
    return [
        # =====================================================================
        # LESSON 13.1 — FAST, SLOW & HOW SPEED WORKS (6 SCENES, 3 MCQS)
        # =====================================================================
        {
            "slug": "motion-time-13-1-fast-slow-speed",
            "title": "13.1 Fast, Slow & How Speed Works (v = d ÷ t)",
            "title_ml": "13.1 വേഗത എങ്ങനെ അളക്കാം (v = d ÷ t)",
            "summary": "Race a walking kid, a bicycle, a school bus, and an express train on our procedural cyanotype Blueprint sheet — learn uniform vs non-uniform motion, the speed formula, and m/s ↔ km/h.",
            "difficulty": "beginner",
            "estimated_minutes": 10,
            "objectives": [
                "Distinguish fast vs slow motion by comparing distance covered in 1 second.",
                "Identify straight-line, circular, and periodic motion in everyday life.",
                "Calculate speed using Speed = Total Distance ÷ Total Time (SI unit: m/s).",
            ],
            "scenes": [
                {
                    "scene_key": "mt-13-1-hook",
                    "scene_type": "introduction",
                    "title": "Morning School Race: Who Is Fastest?",
                    "learning_objective": "Spot why comparing distance alone or time alone is not enough.",
                    "narration_text": (
                        "Picture the morning bell ringing! A walking student, a friend on a bicycle, and a bright yellow school bus all leave the main gate together. "
                        "Five seconds later, the bus is way down the road, the bicycle is halfway, and the walker is just past the corner. "
                        "To compare them fairly, scientists look at one simple number: how many metres each one travels in every single second. That number is called SPEED!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Fast objects cover MORE distance in the same time",
                            "Slow objects take MORE time to cover the same distance",
                            "Speed = Total Distance ÷ Total Time (v = d ÷ t)",
                            "Always check units: m/s for science, km/h for road vehicles!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-1-types",
                    "scene_type": "explanation",
                    "title": "Three Everyday Types of Motion",
                    "learning_objective": "Recognize rectilinear, circular, and periodic motion around us.",
                    "narration_text": (
                        "Not everything moves in a straight line! A marching soldier or a falling apple travels along a straight path — that is straight-line, or rectilinear motion. "
                        "A ceiling fan blade or the tip of a clock hand spins in a circle — circular motion. "
                        "And a playground swing or a pendulum repeats the exact same path over and over — periodic motion!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "concept",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Straight-line (Rectilinear): Car on a straight road, march past",
                            "Circular Motion: Spinning bicycle wheel, ceiling fan, Earth orbiting Sun",
                            "Periodic Motion: Playground swing, simple pendulum, guitar string",
                            "Mixed Motion: A rolling ball goes straight AND spins at the same time!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-1-lab",
                    "scene_type": "interactive_2d",
                    "title": "Blueprint Speed Track Lab (Live Cyanotype)",
                    "learning_objective": "Race real-world movers and drag Distance & Time sliders on a live Blueprint sheet.",
                    "narration_text": (
                        "Welcome to our live Lemo-Opuscar Blueprint drafting sheet! Notice the procedural Prussian-blue paper, zone borders, and glowing drafting nib marking every single second. "
                        "Tap Walking Kid, Bicycle, School Bus, or Express Train — watch the dynamic dimension line measure covered distance live, and wait for the red VERIFIED stamp at the finish! "
                        "Then switch to Custom Formula to drag your own Distance and Time sliders."
                    ),
                    "content": {
                        "diagram_id": "motion-time-speed-lab",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "motion-time-speed-lab",
                            "title": "Blueprint Speed Track — v = d ÷ t",
                            "visible_layers": ["distance", "time", "speed"],
                        }
                    ],
                },
                {
                    "scene_key": "mt-13-1-uniform",
                    "scene_type": "explanation",
                    "title": "Uniform vs Non-Uniform Motion",
                    "learning_objective": "Understand why real traffic rarely keeps a constant speed.",
                    "narration_text": (
                        "Look back at the equal 1-second dots left by our glowing nib. If an object travels the exact same distance in every single second on a straight road, we call it UNIFORM motion. "
                        "When a school bus slows down for a speed breaker, stops at a traffic light, and speeds up again, its speed keeps changing — that is NON-UNIFORM motion!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "example",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Uniform Motion: Equal distances in equal intervals of time",
                            "Non-Uniform Motion: Unequal distances in equal intervals (real traffic!)",
                            "Average Speed = Total Distance ÷ Total Time for the whole trip",
                            "Memory Trick: Constant speed = steady beat like a metronome!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-1-worked",
                    "scene_type": "explanation",
                    "title": "Worked Formula Sheet: m/s ↔ km/h",
                    "learning_objective": "Convert cleanly between scientific SI units and road speeds.",
                    "narration_text": (
                        "Here is the magic conversion number every Class 7 physics detective remembers: 3.6! "
                        "To turn metres per second into kilometres per hour, multiply by 3.6. So 10 m/s becomes 36 km/h, and 20 m/s becomes 72 km/h! "
                        "Let us practice one quick problem: a train travels 240 kilometres in 4 hours. Divide 240 by 4 — its speed is 60 km/h!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "demonstration",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Example 1: 100 m in 20 s → Speed = 100 ÷ 20 = 5 m/s",
                            "Example 2: 240 km in 4 h → Speed = 240 ÷ 4 = 60 km/h",
                            "Convert m/s → km/h: multiply by 3.6  (20 × 3.6 = 72 km/h)",
                            "Convert km/h → m/s: divide by 3.6  (36 ÷ 3.6 = 10 m/s)",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-1-quiz",
                    "scene_type": "quiz",
                    "title": "Speed Detective Challenge",
                    "learning_objective": "Apply v = d ÷ t, units, and motion types.",
                    "narration_text": "Time to earn your Speed Detective stamp! Answer these three quick questions.",
                    "content": {"immersive_mode": "knowledge_challenge", "narrative_stage": "verification"},
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "mt-13-1-q1-calc",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "A student runs 100 metres across the playground in 20 seconds. What is their speed?",
                    "options": [
                        {"id": "a", "label": "2 m/s"},
                        {"id": "b", "label": "5 m/s"},
                        {"id": "c", "label": "20 m/s"},
                        {"id": "d", "label": "2000 m/s"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["Use Speed = Distance ÷ Time → 100 ÷ 20!"],
                    "explanation_text": "Speed = 100 m ÷ 20 s = 5 m/s. They cover 5 metres every single second!",
                },
                {
                    "concept_tag": "mt-13-1-q2-unit",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "What is the basic (SI) unit of speed used in science?",
                    "options": [
                        {"id": "a", "label": "kilometre per minute (km/min)"},
                        {"id": "b", "label": "metre per second (m/s)"},
                        {"id": "c", "label": "second per metre (s/m)"},
                        {"id": "d", "label": "metre × second (m·s)"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["SI unit of distance is metre (m) and time is second (s)."],
                    "explanation_text": "Because distance is in metres and time is in seconds, the basic SI unit of speed is m/s.",
                },
                {
                    "concept_tag": "mt-13-1-q3-type",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "A bus slows down in traffic, stops at a red light, and speeds up again. What kind of motion is this?",
                    "options": [
                        {"id": "a", "label": "Uniform motion"},
                        {"id": "b", "label": "Non-uniform motion"},
                        {"id": "c", "label": "Circular motion"},
                        {"id": "d", "label": "Periodic motion"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["Does the bus cover the same distance every single second?"],
                    "explanation_text": "Whenever speed keeps changing along a trip, the motion is called non-uniform motion!",
                },
            ],
        },

        # =====================================================================
        # LESSON 13.2 — TIMEKEEPING THROUGH HISTORY (5 SCENES, 3 MCQS)
        # =====================================================================
        {
            "slug": "motion-time-13-2-history-of-clocks",
            "title": "13.2 Clocks Through History: Sundials to Pendulums",
            "title_ml": "13.2 സമയത്തിന്റെ ചരിത്രം: സൂര്യഘടികാരം മുതൽ പെൻഡുലം വരെ",
            "summary": "Flip through our Blueprint Revision Sheet (REV 1 → REV 4) with struck-through engineering revisions to discover how humans learned to measure time using repeating events in nature!",
            "difficulty": "beginner",
            "estimated_minutes": 8,
            "objectives": [
                "Explain how nature's repeating events define a day, a month, and a year.",
                "Compare ancient sundials, sandglasses, and water clocks with pendulum clocks.",
                "Recall standard units of time: second, minute, hour, day, month, and year.",
            ],
            "scenes": [
                {
                    "scene_key": "mt-13-2-hook",
                    "scene_type": "introduction",
                    "title": "How Did Kids Tell Time Before Phones?",
                    "learning_objective": "Connect repeating natural cycles to human timekeeping.",
                    "narration_text": (
                        "Imagine waking up two thousand years ago with no wristwatch, no wall clock, and no smartphone! "
                        "How would you know when lunch starts or when a festival arrives? "
                        "Clever ancestors looked at repeating events in nature: one sunrise to the next became a day, one new moon to the next became a month, and one full orbit around the Sun became a year!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "1 Day = sunrise to next sunrise (Earth spins once)",
                            "1 Month = one new moon to the next new moon",
                            "1 Year = time for Earth to complete one orbit around the Sun",
                            "SI unit of time is the SECOND (s): 1 day = 86,400 seconds!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-2-lab",
                    "scene_type": "interactive_2d",
                    "title": "Blueprint Revision Sheet (REV 1 → REV 4)",
                    "learning_objective": "Step through Sundial, Sandglass, Water Clock, and Pendulum revisions.",
                    "narration_text": (
                        "Just like engineers upgrading a design on one blueprint sheet, tap each revision — REV 1 Sundial, REV 2 Sandglass, REV 3 Water Clock, and REV 4 Pendulum! "
                        "Watch the old revision titles get struck through in red ink as each new invention solves the flaw of the last one — until the periodic pendulum wins the APPROVED stamp!"
                    ),
                    "content": {
                        "diagram_id": "motion-time-history-lab",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "motion-time-history-lab",
                            "title": "Blueprint Revision Sheet — Ancient Clocks to Pendulums",
                            "visible_layers": ["sundial", "sandglass", "waterclock", "pendulum"],
                        }
                    ],
                },
                {
                    "scene_key": "mt-13-2-india",
                    "scene_type": "explanation",
                    "title": "Giant Stone Clocks: Jantar Mantar!",
                    "learning_objective": "Appreciate real-world Indian astronomical engineering.",
                    "narration_text": (
                        "Did you know India has some of the world's largest sundials? Built almost three hundred years ago in Jaipur and New Delhi, the Jantar Mantar observatory uses a giant triangular stone wall called a gnomon! "
                        "As the Sun crosses the sky, the sharp edge of the wall's shadow moves across curved marble scales to tell the time accurately to just a few seconds!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "example",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Jantar Mantar (Jaipur & Delhi) holds the world's biggest stone sundial",
                            "Samrat Yantra reads solar time to ~2 seconds accuracy on sunny days",
                            "Limitation: Sundials cannot work at night or during monsoon clouds!",
                            "That is why humanity needed repeating mechanical clocks (pendulums & quartz)",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-2-units",
                    "scene_type": "explanation",
                    "title": "From Microseconds to Centuries",
                    "learning_objective": "Convert between seconds, minutes, hours, and days cleanly.",
                    "narration_text": (
                        "Today's quartz watches use a tiny vibrating crystal instead of a swinging bob — vibrating 32,768 times every single second! "
                        "Whether you measure a 100-metre sprint in seconds, a school period in minutes, or a train trip in hours, every time unit builds cleanly from the second."
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "concept",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "60 seconds = 1 minute   |   60 minutes = 1 hour",
                            "24 hours = 1 day   |   365 days = 1 year",
                            "10 years = 1 decade   |   100 years = 1 century",
                            "Modern quartz watches count tiny crystal vibrations!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-2-quiz",
                    "scene_type": "quiz",
                    "title": "Timekeeper History Check",
                    "learning_objective": "Verify understanding of ancient clocks and standard time units.",
                    "narration_text": "Ready to prove you know how humanity tamed time? Try these three quick questions!",
                    "content": {"immersive_mode": "knowledge_challenge", "narrative_stage": "verification"},
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "mt-13-2-q1-sundial",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "What is the biggest drawback of using a sundial to tell time?",
                    "options": [
                        {"id": "a", "label": "It cannot work at night or on cloudy days"},
                        {"id": "b", "label": "It needs batteries every week"},
                        {"id": "c", "label": "It uses too much water"},
                        {"id": "d", "label": "It shakes too loudly"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think about what creates the moving shadow on a sundial!"],
                    "explanation_text": "A sundial relies on sunlight casting a shadow, so it cannot tell time at night or in heavy clouds.",
                },
                {
                    "concept_tag": "mt-13-2-q2-day",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "How many seconds are there in 10 minutes?",
                    "options": [
                        {"id": "a", "label": "60 seconds"},
                        {"id": "b", "label": "100 seconds"},
                        {"id": "c", "label": "600 seconds"},
                        {"id": "d", "label": "3600 seconds"},
                    ],
                    "correct_answer": {"selected_id": "c"},
                    "hints": ["1 minute = 60 seconds, so multiply 10 × 60!"],
                    "explanation_text": "10 minutes × 60 seconds/minute = 600 seconds!",
                },
                {
                    "concept_tag": "mt-13-2-q3-si",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "What is the basic (SI) unit of time?",
                    "options": [
                        {"id": "a", "label": "Minute"},
                        {"id": "b", "label": "Hour"},
                        {"id": "c", "label": "Second"},
                        {"id": "d", "label": "Day"},
                    ],
                    "correct_answer": {"selected_id": "c"},
                    "hints": ["It is the shortest everyday unit on a stopwatch!"],
                    "explanation_text": "The basic SI unit of time in science is the second (symbol: s).",
                },
            ],
        },

        # =====================================================================
        # LESSON 13.3 — GALILEO'S SIMPLE PENDULUM (6 SCENES, 3 MCQS)
        # =====================================================================
        {
            "slug": "motion-time-13-3-simple-pendulum",
            "title": "13.3 Galileo's Simple Pendulum & Time Period (T = t ÷ n)",
            "title_ml": "13.3 ഗലീലിയോയുടെ പെൻഡുലവും ആവർത്തനകാലവും",
            "summary": "Experiment live on our full cyanotype Blueprint Pendulum sheet — slide String Length, toggle Light vs Heavy Bob, crank Oblique 3D Extrusion depth, and read the live Experiment Log Ledger!",
            "difficulty": "beginner",
            "estimated_minutes": 10,
            "objectives": [
                "Define mean position (O), extreme positions (A, B), and one complete oscillation.",
                "Calculate time period T = Total Time ÷ Number of Oscillations.",
                "Verify Galileo's discovery: string length changes T, bob weight does NOT.",
            ],
            "scenes": [
                {
                    "scene_key": "mt-13-3-hook",
                    "scene_type": "introduction",
                    "title": "Galileo & the Swinging Cathedral Lamp",
                    "learning_objective": "Hear the true story of how periodic swings birthed accurate clocks.",
                    "narration_text": (
                        "Four hundred years ago, a curious teenager named Galileo sat in a quiet cathedral watching a brass lamp gently swing back and forth overhead. "
                        "He had no stopwatch — so he pressed two fingers to his wrist and timed each swing using his own heartbeat! "
                        "To his amazement, every single swing took the exact same number of beats!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Galileo timed a swinging lamp using his steady wrist pulse!",
                            "A simple pendulum = small heavy ball (bob) + light inextensible thread + rigid support",
                            "Even as swings shrink slightly, each swing takes the SAME time",
                            "This amazing constancy made mechanical pendulum clocks possible!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-3-parts",
                    "scene_type": "explanation",
                    "title": "Anatomy of One Complete Oscillation",
                    "learning_objective": "Trace O → A → O → B → O accurately without double-counting.",
                    "narration_text": (
                        "Let us label the three key spots on a pendulum's path. Straight down at rest is the mean position O. "
                        "Pull the bob out to the right — that is extreme position A. Let it go! It rushes through O out to extreme position B on the left, then swings right back to O. "
                        "That full round-trip — O to A, back to O, out to B, and back to O — counts as ONE complete oscillation!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "concept",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Mean Position (O): Resting center straight below the rigid clamp",
                            "Extreme Positions (A & B): Highest turning points on left and right",
                            "1 Complete Oscillation = O → A → O → B → O (or A → B → A)",
                            "Careful! Going only from O → A is just ONE QUARTER of an oscillation!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-3-lab",
                    "scene_type": "interactive_2d",
                    "title": "Blueprint Simple Pendulum Lab (Live Physics)",
                    "learning_objective": "Test string length L, bob mass, and oblique 3D extrusion depth live.",
                    "narration_text": (
                        "Here is our live cyanotype Blueprint Pendulum sheet with numbered part balloons, a live length dimension line, and an oblique 3D extrusion slider! "
                        "Drag String Length longer and watch the swing slow right down. Then click Heavy Bob (200 g) — surprise! Making the bob four times heavier does NOT change the time period at all!"
                    ),
                    "content": {
                        "diagram_id": "motion-time-pendulum-lab",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "motion-time-pendulum-lab",
                            "title": "Blueprint Simple Pendulum — T = t ÷ n",
                            "visible_layers": ["mean-o", "extremes-ab", "time-period"],
                        }
                    ],
                },
                {
                    "scene_key": "mt-13-3-activity",
                    "scene_type": "explanation",
                    "title": "NCERT Activity: Measuring 20 Oscillations",
                    "learning_objective": "Know why scientists time 20 swings instead of just 1.",
                    "narration_text": (
                        "Why does your NCERT textbook ask you to time 20 oscillations instead of just 1? "
                        "Because human thumbs react a tiny bit early or late on a stopwatch! "
                        "If you time 20 full swings and get 40 seconds, divide 40 by 20 — any tiny thumb error shrinks twenty times smaller, giving an accurate time period of 2.0 seconds!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "example",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Timing 1 swing causes big human stopwatch errors!",
                            "Timing 20 swings averages out tiny start/stop reaction mistakes",
                            "Formula: Time Period  T = Total Time (t) ÷ Number of Oscillations (n)",
                            "Textbook Result: 40 s ÷ 20 swings = 2.0 seconds per swing!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-3-worked",
                    "scene_type": "explanation",
                    "title": "Try These 3 Pendulum Math Tricks!",
                    "learning_objective": "Solve T = t ÷ n confidently for any oscillation count.",
                    "narration_text": (
                        "Let us practice three quick examples together. "
                        "First: 10 swings in 15 seconds → 15 divided by 10 equals 1.5 seconds. "
                        "Second: 40 swings in 80 seconds → 80 divided by 40 equals 2.0 seconds. "
                        "And remember the golden rule: only changing the STRING LENGTH changes T — never the bob's weight!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "demonstration",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "10 swings in 15 s  →  T = 15 ÷ 10 = 1.5 s",
                            "40 swings in 80 s  →  T = 80 ÷ 40 = 2.0 s",
                            "Longer thread  →  LARGER time period (slower swing)",
                            "Shorter thread  →  SMALLER time period (faster swing)",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-3-quiz",
                    "scene_type": "quiz",
                    "title": "Pendulum Detective Challenge",
                    "learning_objective": "Verify mastery of oscillation counting and Galileo's law.",
                    "narration_text": "Ready to think like Galileo? Answer these three pendulum questions!",
                    "content": {"immersive_mode": "knowledge_challenge", "narrative_stage": "verification"},
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "mt-13-3-q1-period",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "A simple pendulum completes 20 full oscillations in 40 seconds. What is its time period (T)?",
                    "options": [
                        {"id": "a", "label": "0.5 seconds"},
                        {"id": "b", "label": "2.0 seconds"},
                        {"id": "c", "label": "20 seconds"},
                        {"id": "d", "label": "60 seconds"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["T = Total Time ÷ Number of Oscillations = 40 ÷ 20."],
                    "explanation_text": "Time period T = 40 s ÷ 20 = 2.0 seconds per complete swing!",
                },
                {
                    "concept_tag": "mt-13-3-q2-mass",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "If you swap a light bob for a bob that is 4× heavier (same string length), what happens to the time period?",
                    "options": [
                        {"id": "a", "label": "It swings 4× faster"},
                        {"id": "b", "label": "It swings 4× slower"},
                        {"id": "c", "label": "It stays the exact same!"},
                        {"id": "d", "label": "It stops swinging immediately"},
                    ],
                    "correct_answer": {"selected_id": "c"},
                    "hints": ["Remember what happened in the Blueprint Pendulum Lab when you tapped Heavy Bob!"],
                    "explanation_text": "Galileo's law: time period depends on string length, NOT the mass of the bob!",
                },
                {
                    "concept_tag": "mt-13-3-q3-length",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "To make a pendulum swing FASTER (smaller time period), what should you do?",
                    "options": [
                        {"id": "a", "label": "Make the string shorter"},
                        {"id": "b", "label": "Make the string longer"},
                        {"id": "c", "label": "Paint the bob blue"},
                        {"id": "d", "label": "Make the bob heavier"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Shorter swings have a shorter path to travel!"],
                    "explanation_text": "A shorter string length reduces the time period, making the pendulum swing faster!",
                },
            ],
        },

        # =====================================================================
        # LESSON 13.4 — LINE-ART CUTAWAY: CLOCK, SPEEDOMETER & ODOMETER (6 SCENES)
        # =====================================================================
        {
            "slug": "motion-time-13-4-cutaway-clock-speedometer",
            "title": "13.4 Inside a Clock & Speedometer (Line-Art Cutaway!)",
            "title_ml": "13.4 ക്ലോക്കിനും സ്പീഡോമീറ്ററിനും ഉള്ളിൽ",
            "summary": "Slice open a metal instrument housing in warm-white Line-Art Cutaway style with 3-tier black ink hierarchy, 45° material hatching, vermilion force paths, and a 2.4× circular magnifier over the odometer!",
            "difficulty": "beginner",
            "estimated_minutes": 9,
            "objectives": [
                "Explain how a clockwork escapement converts pendulum swings into steady ticking seconds.",
                "Distinguish a speedometer (instantaneous speed in km/h) from an odometer (total km).",
                "Solve vehicle dashboard reading problems.",
            ],
            "scenes": [
                {
                    "scene_key": "mt-13-4-hook",
                    "scene_type": "introduction",
                    "title": "Slice Open the Case: Hidden Gears Inside!",
                    "learning_objective": "Switch mental gears from Blueprint planning to Line-Art Cutaway inspection.",
                    "narration_text": (
                        "Ever wondered what hides behind the ticking face of a wall clock or the glowing dashboard of a car? "
                        "Now we switch to Lemo-Opuscar's warm-white Line-Art Cutaway plate! "
                        "Think of it like slicing a real machine straight down the middle so you can trace the one bright vermilion path that carries motion from a swinging pendulum all the way to the speedometer needle!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Line-Art Cutaway uses 3 ink weights & 45° hatching to show cut metal walls",
                            "ONE vermilion accent (#FF4D1A) traces the live force/motion path",
                            "Every clock swing releases one gear tooth on the exact beat",
                            "Every vehicle dashboard pairs a Speedometer with an Odometer!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-4-escapement",
                    "scene_type": "explanation",
                    "title": "How a Swinging Bob Makes a 'Tick-Tock'",
                    "learning_objective": "Connect periodic motion to gear teeth advancing one step at a time.",
                    "narration_text": (
                        "A pendulum clock hides a clever fork called an anchor pallet sitting right above a 12-tooth escape wheel. "
                        "Each time the pendulum rocks left — TICK! One tooth escapes and locks again. "
                        "Rocks right — TOCK! The next tooth advances. That steady beat turns simple swings into exact seconds, minutes, and hours!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "concept",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Anchor Pallet rocks smoothly with the pendulum's 2.0 s period",
                            "12-Tooth Escape Wheel jumps forward 1 tooth every 0.5 s beat",
                            "That crisp stop-and-go lock produces the famous 'tick-tock' sound!",
                            "Gears then divide those seconds into minute hands and hour hands",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-4-lab",
                    "scene_type": "interactive_2d",
                    "title": "Line-Art Cutaway Mechanism Lab (Live HTML)",
                    "learning_objective": "Slide the Section A–A blade, rev the throttle, and inspect the 2.4× odometer magnifier.",
                    "narration_text": (
                        "Drag the Section A–A Slice slider from 0% to 100% to saw the metal housing right open! "
                        "Then push the Vehicle Throttle slider up and down: watch the vermilion speedometer needle jump immediately to your speed RIGHT NOW, while the rolling odometer drums slowly count your total kilometres inside the 2.4 times circular magnifier!"
                    ),
                    "content": {
                        "diagram_id": "motion-time-cutaway-lab",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "motion-time-cutaway-lab",
                            "title": "Line-Art Cutaway — Escapement, Speedometer & Odometer",
                            "visible_layers": ["escapement", "speedometer", "odometer"],
                        }
                    ],
                },
                {
                    "scene_key": "mt-13-4-compare",
                    "scene_type": "explanation",
                    "title": "Speedometer vs Odometer: Never Mix Them Up!",
                    "learning_objective": "Differentiate instantaneous speed from cumulative trip distance.",
                    "narration_text": (
                        "Here is the easiest way to remember both dashboard meters forever: "
                        "SPEEDOMETER starts with SPEED — it points at how fast you are going RIGHT NOW in km/h. When the car stops at a red light, it drops to zero! "
                        "ODOMETER counts TOTAL DISTANCE in km — even when you park the car in your garage overnight, the odometer remembers every single kilometre you have ever driven!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "example",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Speedometer → Instantaneous speed right now (drops to 0 when stopped)",
                            "Odometer → Total distance travelled in km (never resets to 0 when stopped!)",
                            "Trip Distance = Final Odometer Reading − Starting Odometer Reading",
                            "Example: 57321 km to 57336 km = 15 km travelled!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-4-worked",
                    "scene_type": "explanation",
                    "title": "NCERT Odometer Trip Puzzle",
                    "learning_objective": "Compute average speed from two odometer readings and clock times.",
                    "narration_text": (
                        "Suppose a car's odometer reads 57,321 km at 8:30 AM and 57,336 km at 8:50 AM. "
                        "Subtract the two readings: the car travelled 15 kilometres in 20 minutes! "
                        "That means 15 km divided by one-third of an hour equals an average speed of 45 km/h!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "demonstration",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Distance = 57,336 km − 57,321 km = 15 km",
                            "Time = 8:50 AM − 8:30 AM = 20 minutes = 1/3 hour",
                            "Average Speed = 15 km ÷ (1/3 h) = 45 km/h",
                            "In m/s: 45 ÷ 3.6 = 12.5 m/s!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-4-quiz",
                    "scene_type": "quiz",
                    "title": "Dashboard Engineer Check",
                    "learning_objective": "Master speedometer, odometer, and km/h ↔ m/s conversion.",
                    "narration_text": "Time to check your dashboard skills! Answer these three quick questions.",
                    "content": {"immersive_mode": "knowledge_challenge", "narrative_stage": "verification"},
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "mt-13-4-q1-odometer",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "Which instrument counts the TOTAL distance a vehicle has driven in kilometres?",
                    "options": [
                        {"id": "a", "label": "Speedometer"},
                        {"id": "b", "label": "Odometer"},
                        {"id": "c", "label": "Thermometer"},
                        {"id": "d", "label": "Compass"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["Remember the rolling number drums inside the 2.4× magnifier!"],
                    "explanation_text": "An odometer measures cumulative distance in km; a speedometer reads current speed in km/h.",
                },
                {
                    "concept_tag": "mt-13-4-q2-convert",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "A bus speedometer points straight at 72 km/h. What is that speed in m/s?",
                    "options": [
                        {"id": "a", "label": "10 m/s"},
                        {"id": "b", "label": "20 m/s"},
                        {"id": "c", "label": "36 m/s"},
                        {"id": "d", "label": "72 m/s"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["Divide km/h by 3.6 → 72 ÷ 3.6!"],
                    "explanation_text": "72 km/h ÷ 3.6 = 20 m/s — every second the bus zooms forward 20 metres!",
                },
                {
                    "concept_tag": "mt-13-4-q3-trip",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "An odometer reads 142 km at the start of a trip and 187 km at the end. How far did the car travel?",
                    "options": [
                        {"id": "a", "label": "45 km"},
                        {"id": "b", "label": "55 km"},
                        {"id": "c", "label": "142 km"},
                        {"id": "d", "label": "329 km"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Subtract start reading from end reading: 187 − 142."],
                    "explanation_text": "187 km − 142 km = 45 km travelled during the trip!",
                },
            ],
        },

        # =====================================================================
        # LESSON 13.5 — DISTANCE–TIME GRAPHS LIKE A MAP (6 SCENES, 3 MCQS)
        # =====================================================================
        {
            "slug": "motion-time-13-5-distance-time-graphs",
            "title": "13.5 Reading & Plotting Distance–Time Graphs",
            "title_ml": "13.5 ദൂര-സമയ ഗ്രാഫ് ഒരു മാപ്പ് പോലെ വായിക്കാം",
            "summary": "Turn kid stories — walking to school, stopping for ice cream, sprinting to the bus, and riding a rollercoaster — into live cyanotype Blueprint graphs, AND click the grid to plot your own journey!",
            "difficulty": "beginner",
            "estimated_minutes": 10,
            "objectives": [
                "Plot time on the horizontal X-axis and distance on the vertical Y-axis.",
                "Recognize straight lines (uniform), steeper slopes (faster), flat lines (rest), and curves (non-uniform).",
                "Build and interpret your own custom Distance–Time graph.",
            ],
            "scenes": [
                {
                    "scene_key": "mt-13-5-hook",
                    "scene_type": "introduction",
                    "title": "Your Whole Journey Drawn in One Line!",
                    "learning_objective": "See a Distance–Time graph as a simple story map.",
                    "narration_text": (
                        "A Distance–Time graph is like a secret comic strip of a trip drawn with just one line! "
                        "Time always ticks across the bottom X-axis, and distance climbs straight up the left Y-axis. "
                        "Once you know four tiny shapes, you can read ANY journey in one glance!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "X-axis (horizontal across bottom) = TIME (s or h)",
                            "Y-axis (vertical up left side) = DISTANCE (m or km)",
                            "Every dot (t, d) tells WHERE you were at THAT exact time",
                            "Connect the dots to reveal the whole motion story!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-5-shapes",
                    "scene_type": "explanation",
                    "title": "The 4 Secret Graph Shapes",
                    "learning_objective": "Memorize uniform, rest, fast, and non-uniform curves effortlessly.",
                    "narration_text": (
                        "Memorize these four shapes like superhero symbols! "
                        "A straight diagonal line means steady uniform speed. "
                        "A completely flat horizontal line means you stopped — maybe for an ice cream — so speed is zero! "
                        "A steeper climb means you are sprinting faster. "
                        "And a bent curve means your speed keeps changing, just like a rollercoaster!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "concept",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Straight Diagonal Line → Uniform Motion (constant speed)",
                            "Flat Horizontal Line → At Rest (stopped, speed = 0)",
                            "Steeper Slope → Faster Speed (more metres every second!)",
                            "Curved Line → Non-Uniform Motion (speeding up or slowing down)",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-5-lab",
                    "scene_type": "interactive_2d",
                    "title": "Blueprint Distance–Time Graph Studio (Plot Your Own!)",
                    "learning_objective": "Compare all 4 NCERT graph stories and click points to build a custom trip.",
                    "narration_text": (
                        "Tap Steady Walk, Ice-Cream Stop, Sprint to Bus, or Rollercoaster — watch the glowing drafting nib trace each exact curve on our cyanotype sheet! "
                        "Tap Compare All 4 to see the full NCERT summary with its red CH. 13 VERIFIED stamp. "
                        "Then tap Plot Your Own and click directly on the grid to build your own speed story!"
                    ),
                    "content": {
                        "diagram_id": "motion-time-graph-lab",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "motion-time-graph-lab",
                            "title": "Blueprint Distance–Time Graph Explorer",
                            "visible_layers": ["uniform", "rest", "non-uniform"],
                        }
                    ],
                },
                {
                    "scene_key": "mt-13-5-slope",
                    "scene_type": "explanation",
                    "title": "Finding Speed From a Slope Triangle",
                    "learning_objective": "Read Δd and Δt straight off a straight-line graph.",
                    "narration_text": (
                        "Pick any two easy dots on a straight line — say (2 s, 20 m) and (4 s, 40 m). "
                        "How much did distance climb? From 20 to 40 is 20 metres! "
                        "How much time passed? From 2 to 4 is 2 seconds! "
                        "Divide rise by run — 20 divided by 2 equals 10 m/s!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "demonstration",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Rise (Δd) = vertical distance climb on the Y-axis",
                            "Run (Δt) = horizontal time step on the X-axis",
                            "Speed = Slope = Rise ÷ Run = Δd ÷ Δt",
                            "Example: (40 − 20) m ÷ (4 − 2) s = 20 ÷ 2 = 10 m/s!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-5-summary",
                    "scene_type": "explanation",
                    "title": "Complete Chapter 13 Blueprint Cheat Sheet",
                    "learning_objective": "Lock in every formula and rule from NCERT Motion & Time.",
                    "narration_text": (
                        "Congratulations — you just completed the entire NCERT Class 7 chapter on Motion and Time! "
                        "Keep these three golden rules pinned in your mind: "
                        "Speed equals Distance divided by Time; Time Period equals Total Time divided by Number of Swings; and on a Distance–Time graph, flat means rest, steeper means faster, and a curve means changing speed!"
                    ),
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "example",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Speed: v = d ÷ t   (SI: m/s  |  1 m/s = 3.6 km/h)",
                            "Pendulum: T = t ÷ n   (depends only on string length L!)",
                            "Meters: Speedometer (km/h right now)  |  Odometer (total km)",
                            "Graph: Straight = Uniform  |  Flat = Rest  |  Curve = Non-Uniform",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "mt-13-5-quiz",
                    "scene_type": "quiz",
                    "title": "Final Graph Master Challenge",
                    "learning_objective": "Verify complete mastery of Distance–Time graphs.",
                    "narration_text": "One last challenge to win your Chapter 13 Master Stamp! Let us go!",
                    "content": {"immersive_mode": "knowledge_challenge", "narrative_stage": "verification"},
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "mt-13-5-q1-rest",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "On a Distance–Time graph, what does a flat horizontal line parallel to the Time axis mean?",
                    "options": [
                        {"id": "a", "label": "The object is moving super fast"},
                        {"id": "b", "label": "The object is stopped (at rest, speed = 0)"},
                        {"id": "c", "label": "The object is curving"},
                        {"id": "d", "label": "Time has stopped"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["Think of the Ice-Cream Stop: time ticks on, distance stays the same!"],
                    "explanation_text": "A horizontal line means distance does not change as time passes — the object is completely at rest!",
                },
                {
                    "concept_tag": "mt-13-5-q2-steep",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "Two straight lines appear on the same Distance–Time graph. Line A is STEEPER than Line B. Who is moving faster?",
                    "options": [
                        {"id": "a", "label": "Object A (steeper slope = faster)"},
                        {"id": "b", "label": "Object B (gentler slope = faster)"},
                        {"id": "c", "label": "Both have the same speed"},
                        {"id": "d", "label": "Neither is moving"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Which line climbs higher in the exact same number of seconds?"],
                    "explanation_text": "A steeper slope means MORE distance covered per second — so Object A is faster!",
                },
                {
                    "concept_tag": "mt-13-5-q3-curve",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "What does a CURVED line on a Distance–Time graph tell you?",
                    "options": [
                        {"id": "a", "label": "The object is at rest"},
                        {"id": "b", "label": "The object moves with constant (uniform) speed"},
                        {"id": "c", "label": "The object's speed is changing (non-uniform motion)"},
                        {"id": "d", "label": "The object is going backwards in time"},
                    ],
                    "correct_answer": {"selected_id": "c"},
                    "hints": ["Remember the Rollercoaster story!"],
                    "explanation_text": "Whenever speed keeps increasing or decreasing, the Distance–Time graph bends into a curve (non-uniform motion).",
                },
            ],
        },
    ]


def seed_motion_time_html_course() -> Dict[str, Any]:
    with SessionLocal() as db:
        curriculum = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE")) or db.scalar(select(Curriculum))
        if curriculum is None:
            raise RuntimeError("CBSE curriculum missing in EduX DB.")

        subject = db.scalar(select(Subject).where(Subject.code == "CBSE-PHY-G7"))
        if subject is None:
            subject = Subject(
                curriculum_id=curriculum.id,
                code="CBSE-PHY-G7",
                grade=7,
                name_en="Physics (NCERT · Class 7)",
                name_ml="ഭൗതികശാസ്ത്രം (ക്ലാസ് 7)",
                icon_key="bi-speedometer2",
                color_token="#18336B",
            )
            db.add(subject)
            db.flush()

        teacher = db.scalar(select(TeacherProfile))

        course = db.scalar(select(Course).where(Course.title_en == COURSE_TITLE_EN))
        desc = (
            "Full 5-lesson interactive NCERT Class 7 Physics course rendered live in HTML using Lemo-Opuscar's "
            "Blueprint & Line-Art Cutaway engines: speed races (v = d ÷ t), ancient clocks revision sheet, "
            "Galileo's pendulum lab, sliced speedometer & clockwork cutaway, and click-to-plot Distance–Time graphs!"
        )
        if course is None:
            course = Course(
                curriculum_id=curriculum.id,
                subject_id=subject.id,
                grade=7,
                title_en=COURSE_TITLE_EN,
                title_ml=COURSE_TITLE_ML,
                description=desc,
                status="published",
            )
            db.add(course)
            db.flush()
        else:
            course.status = "published"
            course.grade = 7
            course.subject_id = subject.id
            course.description = desc

        facts = [
            {"fact": "Speed = Total distance covered ÷ Total time taken; basic SI unit is m/s (1 m/s = 3.6 km/h)."},
            {"fact": "Repeating events in nature (sunrise, moon phase, Earth orbit) inspired sundials, sandglasses, water clocks, and pendulum clocks."},
            {"fact": "One complete oscillation of a simple pendulum runs O → A → O → B → O; Time Period T = t ÷ n."},
            {"fact": "Galileo's Law: a pendulum's time period depends on its string length L, NOT the weight of the bob."},
            {"fact": "Speedometer shows instantaneous speed (km/h); Odometer counts cumulative distance travelled (km)."},
            {"fact": "On a Distance–Time graph: straight = uniform, flat = at rest, steeper = faster, curve = non-uniform."},
        ]
        chapter = db.scalar(select(Chapter).where(Chapter.subject_id == subject.id, Chapter.order_index == 13))
        if chapter is None:
            chapter = Chapter(
                subject_id=subject.id,
                order_index=13,
                title_en="Chapter 13: Motion and Time",
                title_ml="അധ്യായം 13: ചലനവും സമയവും",
                summary_en="Complete 5-lesson Blueprint & Line-Art Cutaway course for Class 7 Motion and Time.",
                summary_ml="ക്ലാസ് 7 ചലനവും സമയവും — പൂർണ്ണ ഇന്ററാക്ടീവ് കോഴ്സ്.",
                approved_facts_json=facts,
            )
            db.add(chapter)
            db.flush()
        else:
            chapter.approved_facts_json = facts

        # Remove superseded lesson slugs so course displays the clean 5-lesson sequence 13.1 -> 13.5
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

        base_ts = datetime.now(timezone.utc) - timedelta(minutes=15)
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
                    grade=7,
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
                        change_notes="Full 5-lesson Lemo-Opuscar Blueprint & Line-Art Cutaway real-time HTML course",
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
    print(json.dumps(seed_motion_time_html_course(), indent=2))
