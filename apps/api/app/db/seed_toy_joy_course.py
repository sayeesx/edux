"""Complete 5-Section NCERT Class 3 Maths Mela — Chapter 2: Toy Joy Course Seeder.

Course: Toy Joy — 3D Shapes & Models (NCERT Maths Mela, Class 3, Chapter 2, Reprint 2026-27)
Pure, warm, child-friendly Class 3 interactive course covering Pages 9–15:
  - 2.1 Meet the 5 Solid Shapes & Animal Crafts (Cube, Cuboid, Cylinder, Cone, Sphere; Faces, Edges, Corners)
  - 2.2 Jaya's Rocket & Devika's Toy Engine (Counting Shapes & Spatial Positions: Between, On Top, Under)
  - 2.3 Construct, Describe & Sort Shapes (Flat vs Curved Faces, Straight vs Curved Edges, Classroom Hunt)
  - 2.4 Clay & Sticks, Dice Secrets & Joining Cubes (Opposite Faces Sum to 7, 3-Cube & 6-Dice Models)
  - 2.5 Toy Joy Board Game & Model Build Order (Real-World Shape Matching & Step-by-Step Building)
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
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

TOY_JOY_COURSE_TITLE_EN = "Toy Joy — 3D Shapes & Models"
TOY_JOY_COURSE_TITLE_ML = "ടോയ് ജോയ് — 3D രൂപങ്ങളും കളിപ്പാട്ടങ്ങളും"
TOY_JOY_LESSON_SLUG_PREFIX = "toy-joy-"


def _build_blueprints() -> List[Dict[str, Any]]:
    return [
        {
            "slug": "toy-joy-2-1-solid-shapes-crafts",
            "title": "2.1 Meet the 5 Solid Shapes & Animal Crafts",
            "title_ml": "2.1 5 3D രൂപങ്ങളും മൃഗങ്ങളുടെ മുഖങ്ങളും",
            "summary": "Explore cubes, cuboids, cylinders, cones, and spheres by turning old boxes and bottles into cute animal crafts, and discover faces, edges, and corners.",
            "difficulty": "beginner",
            "estimated_minutes": 8,
            "objectives": [
                "Name the 5 solid shapes: cube, cuboid, cylinder, cone, and sphere.",
                "Identify faces, edges, and corners on solid boxes and bottles.",
                "Understand that a cube is a special type of cuboid with 6 equal square faces.",
            ],
            "scenes": [
                {
                    "scene_key": "tj-2-1-intro",
                    "scene_type": "introduction",
                    "title": "Welcome to Toy Joy!",
                    "learning_objective": "Spot solid shapes hiding in everyday boxes, bottles, and paper cones.",
                    "narration_text": "Welcome to Toy Joy! Look around your room. Every box, water bottle, party cap, and ball is a 3D solid shape. Today, just like the children in Maths Mela, we will turn cylinders into puppies, cuboids into cats, cubes into pigs, and cones into birds!",
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "atmosphere": "botanical_daylight",
                        "key_points": [
                            "Puppy face on a bottle → Cylinder",
                            "Cat face with long whiskers on a box → Cuboid",
                            "Pig face with narrow eyes on a square box → Cube",
                            "Bird face with a pointed beak → Cone",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "tj-2-1-lab",
                    "scene_type": "interactive_2d",
                    "title": "Interactive Lab: Homepage 3D Shapes & Craft Faces",
                    "learning_objective": "Inspect faces, edges, and corners on all 5 glossy solid shapes.",
                    "narration_text": "Tap each glossy 3D shape from our EduX world! Switch between Craft Faces and the Face and Edge Guide to count flat faces, curved faces, straight or curved edges, and sharp corners.",
                    "content": {
                        "diagram_id": "toy-joy-shapes-craft",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "toy-joy-shapes-craft",
                            "title": "Meet the 5 Solid Shapes & Craft Faces",
                            "visible_layers": ["cube", "cuboid", "cylinder", "cone", "sphere"],
                        }
                    ],
                },
                {
                    "scene_key": "tj-2-1-3d",
                    "scene_type": "interactive_3d",
                    "title": "Spin the Real 3D Solids",
                    "learning_objective": "Turn a 3D cube, cylinder, and cone in space to observe opposite faces.",
                    "narration_text": "Now spin the 3D solids yourself! Notice how the cobalt blue cube has 6 equal flat square faces, the violet cylinder has 2 flat circles and 1 curved side, and the emerald cone meets at one pointed corner.",
                    "content": {
                        "asset_id": "geometry-solids",
                        "asset_3d_id": "geometry-solids",
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "demonstration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_3d_scene",
                            "asset_id": "geometry-solids",
                            "title": "3D Geometric Solids",
                        }
                    ],
                },
                {
                    "scene_key": "tj-2-1-quiz",
                    "scene_type": "quiz",
                    "title": "Quick Shape Check",
                    "learning_objective": "Verify recognition of cube, cone, and cylinder properties.",
                    "narration_text": "Let us check what you spotted! Answer these quick questions about the craft shapes.",
                    "content": {"immersive_mode": "knowledge_challenge", "narrative_stage": "verification"},
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "tj-2-1-q1-bird-cone",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "Which shape did the child use to make a bird face with a pointed beak?",
                    "options": [
                        {"id": "a", "label": "Cone"},
                        {"id": "b", "label": "Cube"},
                        {"id": "c", "label": "Sphere"},
                        {"id": "d", "label": "Cuboid"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think of the shape that has one sharp pointed tip like a beak."],
                    "explanation_text": "A cone has one flat circular base and tapers to a pointed tip — perfect for a bird's beak!",
                },
                {
                    "concept_tag": "tj-2-1-q2-cube-faces",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "How many flat square faces does a cube have?",
                    "options": [
                        {"id": "a", "label": "4"},
                        {"id": "b", "label": "6"},
                        {"id": "c", "label": "8"},
                        {"id": "d", "label": "12"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["Count top, bottom, front, back, left, and right!"],
                    "explanation_text": "A cube has 6 flat square faces, 12 straight edges, and 8 corners.",
                },
            ],
        },
        {
            "slug": "toy-joy-2-2-rocket-and-toy-engine",
            "title": "2.2 Jaya's Rocket & Devika's Toy Engine",
            "title_ml": "2.2 ജയയുടെ റോക്കറ്റും ദേവികയുടെ കളിപ്പാട്ട എഞ്ചിനും",
            "summary": "Count cubes, cuboids, cones, and cylinders in Jaya's rocket and Devika's toy engine, and master position words like between, on top of, and under.",
            "difficulty": "beginner",
            "estimated_minutes": 9,
            "objectives": [
                "Count each type of 3D shape inside a combined toy model.",
                "Use position words: between, on top of, and under.",
                "Remember that a cube is a special type of cuboid.",
            ],
            "scenes": [
                {
                    "scene_key": "tj-2-2-intro",
                    "scene_type": "introduction",
                    "title": "Building Toys from 3D Blocks",
                    "learning_objective": "See how rockets, train engines, and houses are built from simple solid shapes.",
                    "narration_text": "Jaya is building a tall rocket and Devika bought a colorful toy train engine! When we put cubes, cuboids, cones, and cylinders together, we can build almost any toy we imagine.",
                    "content": {
                        "immersive_mode": "animated_explanation",
                        "narrative_stage": "hook",
                        "key_points": [
                            "Position words tell us where each block sits: on top of, under, between.",
                            "Devika's toy engine uses 1 red cylinder, 2 yellow cones, 1 grey cuboid, and 1 blue cube.",
                            "Note: A cube is a special type of cuboid!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "tj-2-2-lab",
                    "scene_type": "interactive_2d",
                    "title": "Interactive Builder: Jaya's Rocket & Devika's Engine",
                    "learning_objective": "Count shapes and check spatial relationships on both models.",
                    "narration_text": "Switch between Jaya's Rocket and Devika's Toy Engine. Tap each shape row to highlight those blocks on the model, then solve the quick spatial check!",
                    "content": {
                        "diagram_id": "toy-joy-rocket-engine",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "toy-joy-rocket-engine",
                            "title": "Jaya's Rocket & Devika's Toy Engine",
                            "visible_layers": ["rocket-cone", "rocket-cubes", "rocket-cyl", "engine-parts"],
                        }
                    ],
                },
                {
                    "scene_key": "tj-2-2-3d",
                    "scene_type": "interactive_3d",
                    "title": "3D Model Blocks: Cube, Cylinder & Cone",
                    "learning_objective": "Inspect the 3D solids used to build Jaya's rocket and Devika's engine.",
                    "narration_text": "Rotate the 3D building blocks! Spot the blue cube, the tall violet cylinder, and the pointed emerald cone — the exact shapes that stack together to form rockets and toy engines.",
                    "content": {
                        "asset_id": "geometry-solids",
                        "asset_3d_id": "geometry-solids",
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "demonstration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_3d_scene",
                            "asset_id": "geometry-solids",
                            "title": "3D Rocket & Engine Building Blocks",
                        }
                    ],
                },
                {
                    "scene_key": "tj-2-2-quiz",
                    "scene_type": "quiz",
                    "title": "Rocket & Engine Count Challenge",
                    "learning_objective": "Answer spatial position and shape counting questions.",
                    "narration_text": "Ready to count like a toy engineer? Answer these questions from Jaya's rocket and Devika's engine!",
                    "content": {"immersive_mode": "knowledge_challenge", "narrative_stage": "verification"},
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "tj-2-2-q1-under-cone",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "In Jaya's rocket, which shape is directly under the pink cone?",
                    "options": [
                        {"id": "a", "label": "Blue cube"},
                        {"id": "b", "label": "Orange cylinder"},
                        {"id": "c", "label": "Red cuboid"},
                        {"id": "d", "label": "Yellow sphere"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Look right below the pointed pink cone at the top of the rocket."],
                    "explanation_text": "The blue cubes sit right under the pink cone and on top of the orange cylinder.",
                },
                {
                    "concept_tag": "tj-2-2-q2-engine-cones",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "How many yellow cones are on Devika's toy engine?",
                    "options": [
                        {"id": "a", "label": "1"},
                        {"id": "b", "label": "2"},
                        {"id": "c", "label": "3"},
                        {"id": "d", "label": "4"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["Look at the chimneys on top of the red cylinder."],
                    "explanation_text": "Devika's toy engine has 2 yellow cones sitting on top of the 1 red cylinder.",
                },
            ],
        },
        {
            "slug": "toy-joy-2-3-sort-and-classify",
            "title": "2.3 Construct, Describe & Sort Shapes",
            "title_ml": "2.3 രൂപങ്ങൾ തരംതിരിക്കലും വിവരിക്കലും",
            "summary": "Play Construct and Describe, hunt for solid shapes in the classroom, and classify shapes by flat faces, curved faces, and straight or curved edges.",
            "difficulty": "beginner",
            "estimated_minutes": 8,
            "objectives": [
                "Classify shapes with no edges, only flat faces, only curved faces, and both flat and curved faces.",
                "Match real classroom objects to cylinders, spheres, cubes, cuboids, and cones.",
            ],
            "scenes": [
                {
                    "scene_key": "tj-2-3-intro",
                    "scene_type": "comparison",
                    "title": "Flat Faces vs. Curved Faces",
                    "learning_objective": "Compare how flat faces stack while curved faces roll.",
                    "narration_text": "Why does a cube sit still while a ball rolls away? Because cubes and cuboids have only flat faces and straight edges, while a sphere has only one smooth curved face and no edges at all!",
                    "content": {
                        "immersive_mode": "animated_explanation",
                        "narrative_stage": "demonstration",
                        "left_title": "Only Flat Faces (Stackers)",
                        "left_points": [
                            "Cube — 6 flat square faces, 12 straight edges",
                            "Cuboid — 6 flat rectangular faces, 12 straight edges",
                        ],
                        "right_title": "Curved Faces (Rollers)",
                        "right_points": [
                            "Sphere — only 1 curved face, 0 edges, 0 corners",
                            "Cylinder & Cone — both flat circular faces and a curved face",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "tj-2-3-lab",
                    "scene_type": "interactive_2d",
                    "title": "Shape Detective: Sort by Faces & Edges",
                    "learning_objective": "Filter the 5 glossy homepage shapes by face and edge properties.",
                    "narration_text": "Be a Shape Detective! Tap each rule button — No edges, Only flat faces, Only curved face, or Both flat and curved faces — and watch the matching shapes light up.",
                    "content": {
                        "diagram_id": "toy-joy-sort-properties",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "toy-joy-sort-properties",
                            "title": "Sort Shapes by Faces & Edges",
                            "visible_layers": ["only-flat", "flat-and-curved", "only-curved"],
                        }
                    ],
                },
                {
                    "scene_key": "tj-2-3-3d",
                    "scene_type": "interactive_3d",
                    "title": "3D Inspection: Flat Faces vs Curved Sides",
                    "learning_objective": "Spin the 3D cube, cylinder, and cone to compare flat faces and curved surfaces.",
                    "narration_text": "Spin these 3D shapes around! Feel the difference between the cube's 6 flat faces and the smooth curved side wrapping around the cylinder and cone.",
                    "content": {
                        "asset_id": "geometry-solids",
                        "asset_3d_id": "geometry-solids",
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "demonstration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_3d_scene",
                            "asset_id": "geometry-solids",
                            "title": "3D Flat vs Curved Faces",
                        }
                    ],
                },
                {
                    "scene_key": "tj-2-3-quiz",
                    "scene_type": "quiz",
                    "title": "Shape Detective Quiz",
                    "learning_objective": "Name shapes from their face and edge clues.",
                    "narration_text": "Solve these riddles from Maths Mela Page 12!",
                    "content": {"immersive_mode": "knowledge_challenge", "narrative_stage": "verification"},
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "tj-2-3-q1-no-edges",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "Which 3D shape has NO edges and only a curved face?",
                    "options": [
                        {"id": "a", "label": "Sphere"},
                        {"id": "b", "label": "Cube"},
                        {"id": "c", "label": "Cone"},
                        {"id": "d", "label": "Cylinder"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Think of a smooth round ball or orange."],
                    "explanation_text": "A sphere has 1 smooth curved face, 0 flat faces, 0 edges, and 0 corners.",
                },
                {
                    "concept_tag": "tj-2-3-q2-both-faces",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "Which pair of shapes have BOTH flat and curved faces?",
                    "options": [
                        {"id": "a", "label": "Cylinder and Cone"},
                        {"id": "b", "label": "Cube and Cuboid"},
                        {"id": "c", "label": "Sphere and Cube"},
                        {"id": "d", "label": "Cuboid and Sphere"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["They can both stand flat on a circle and roll on their curved side!"],
                    "explanation_text": "A cylinder has 2 flat faces + 1 curved face, and a cone has 1 flat face + 1 curved face.",
                },
            ],
        },
        {
            "slug": "toy-joy-2-4-dice-and-joining-cubes",
            "title": "2.4 Clay & Sticks, Dice Secrets & Joining Cubes",
            "title_ml": "2.4 കളിമണ്ണും കമ്പുകളും, ഡൈസ് രഹസ്യവും ക്യൂബുകളും",
            "summary": "Build cube skeletons with clay and sticks, crack the opposite-face secret of a die (sum = 7), and join 3 cubes or 6 dice into new shapes.",
            "difficulty": "beginner",
            "estimated_minutes": 9,
            "objectives": [
                "Discover that opposite faces of a standard die always add up to 7.",
                "Know that a cube skeleton needs 8 clay corners and 12 stick edges.",
                "Combine 3 cubes or 6 dice to make cuboids, towers, and L-shapes.",
            ],
            "scenes": [
                {
                    "scene_key": "tj-2-4-intro",
                    "scene_type": "introduction",
                    "title": "Secret of the Die & Joining Cubes",
                    "learning_objective": "Spot the number pattern on opposite faces of a die.",
                    "narration_text": "Pick up any standard die with dots 1 to 6! Look at the face opposite 1 — it is 6. Opposite 2 is 5. Opposite 3 is 4. Every opposite pair adds up to 7! And when you join cubes together, you can build long cuboids and tall towers.",
                    "content": {
                        "immersive_mode": "animated_explanation",
                        "narrative_stage": "hook",
                        "key_points": [
                            "1 is opposite 6 → 1 + 6 = 7",
                            "2 is opposite 5 → 2 + 5 = 7",
                            "3 is opposite 4 → 3 + 4 = 7",
                            "Join 3 cubes in a row → makes a Cuboid!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "tj-2-4-lab",
                    "scene_type": "interactive_2d",
                    "title": "Interactive Lab: Die Opposite Faces & Cube Builder",
                    "learning_objective": "Test opposite faces on a die and build 3-cube & 6-dice models.",
                    "narration_text": "Tap any number from 1 to 6 on the die to flip to its opposite face! Then switch between joining 3 cubes into a cuboid or L-shape, and arranging 6 dice into a 2 by 3 cuboid.",
                    "content": {
                        "diagram_id": "toy-joy-dice-builder",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "exploration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "toy-joy-dice-builder",
                            "title": "Dice Opposite Faces & Cube Builder",
                            "visible_layers": ["die-opposite", "clay-sticks", "join-cubes"],
                        }
                    ],
                },
                {
                    "scene_key": "tj-2-4-3d",
                    "scene_type": "interactive_3d",
                    "title": "3D Cube Faces, Edges & Corners",
                    "learning_objective": "Turn the 3D cube to inspect opposite faces, 12 edges, and 8 corners.",
                    "narration_text": "Turn the 3D blue cube around! Count its 6 flat square faces — just like a real die where opposite faces always add up to 7!",
                    "content": {
                        "asset_id": "geometry-solids",
                        "asset_3d_id": "geometry-solids",
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "demonstration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_3d_scene",
                            "asset_id": "geometry-solids",
                            "title": "3D Cube Opposite Faces",
                        }
                    ],
                },
                {
                    "scene_key": "tj-2-4-quiz",
                    "scene_type": "quiz",
                    "title": "Dice & Cube Builder Quiz",
                    "learning_objective": "Apply the opposite-face rule and cube joining concepts.",
                    "narration_text": "Can you crack the die code and cube puzzle?",
                    "content": {"immersive_mode": "knowledge_challenge", "narrative_stage": "verification"},
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "tj-2-4-q1-die-opposite-2",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "On a standard die, what number is on the face opposite number 2?",
                    "options": [
                        {"id": "a", "label": "4"},
                        {"id": "b", "label": "5"},
                        {"id": "c", "label": "6"},
                        {"id": "d", "label": "3"},
                    ],
                    "correct_answer": {"selected_id": "b"},
                    "hints": ["Opposite faces on a die always add up to 7. What is 7 − 2?"],
                    "explanation_text": "2 + 5 = 7, so 5 is always on the face opposite 2!",
                },
                {
                    "concept_tag": "tj-2-4-q2-join-3-cubes",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "If you join 3 identical cubes side by side in a straight row, what shape do you get?",
                    "options": [
                        {"id": "a", "label": "Cuboid"},
                        {"id": "b", "label": "Sphere"},
                        {"id": "c", "label": "Cone"},
                        {"id": "d", "label": "Cylinder"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["The sides stay flat and straight, and it becomes longer like a brick!"],
                    "explanation_text": "Joining 3 cubes in a straight line creates a longer 3D box called a cuboid.",
                },
            ],
        },
        {
            "slug": "toy-joy-2-5-board-game-and-model-order",
            "title": "2.5 Toy Joy Board Game & Model Build Order",
            "title_ml": "2.5 ടോയ് ജോയ് ബോർഡ് ഗെയിം",
            "summary": "Play the Toy Joy shape board game from Maths Mela Pages 12–13 and practice building multi-layer block models from bottom to top.",
            "difficulty": "beginner",
            "estimated_minutes": 8,
            "objectives": [
                "Match real-world objects (globe, drum, party cap, book, die) to their 3D shapes.",
                "Describe the step-by-step order to build a multi-layer model from bottom to top.",
            ],
            "scenes": [
                {
                    "scene_key": "tj-2-5-intro",
                    "scene_type": "introduction",
                    "title": "Let Us Play: The Toy Joy Board Game!",
                    "learning_objective": "Understand the rules of the shape die game and bottom-to-top building.",
                    "narration_text": "Time to play the Toy Joy border game! Roll the die: 1 moves you to a Cylinder, 2 to a Sphere, 3 to a Cone, 4 to a Cube, 5 to a Cuboid, and 6 jumps 2 steps forward. Race all the way to Finish!",
                    "content": {
                        "immersive_mode": "cinematic_story",
                        "narrative_stage": "hook",
                        "key_points": [
                            "Globe & Orange → Sphere · Drum & Bottle → Cylinder",
                            "Party Cap & Carrot → Cone · Book & Pencil Box → Cuboid",
                            "Always build models from the bottom base up to the top!",
                        ],
                    },
                    "visual_actions": [],
                },
                {
                    "scene_key": "tj-2-5-lab",
                    "scene_type": "interactive_2d",
                    "title": "Playable Toy Joy Board Game",
                    "learning_objective": "Roll the shape die and identify each real-world object's solid shape.",
                    "narration_text": "Click Roll Die to move your marker along the Toy Joy track! Watch which everyday object matches the shape you rolled.",
                    "content": {
                        "diagram_id": "toy-joy-board-game",
                        "immersive_mode": "interactive_diagram",
                        "narrative_stage": "challenge",
                    },
                    "visual_actions": [
                        {
                            "action": "show_diagram",
                            "diagram_id": "toy-joy-board-game",
                            "title": "Toy Joy Shape Board Game",
                            "visible_layers": ["roll-die", "match-real", "model-order"],
                        }
                    ],
                },
                {
                    "scene_key": "tj-2-5-3d",
                    "scene_type": "interactive_3d",
                    "title": "3D Toy Joy Solids Showcase",
                    "learning_objective": "Review all 3D solid shapes in motion before the final mastery check.",
                    "narration_text": "Before your final puzzle, take one more spin around our real 3D cube, cylinder, and cone — notice how each shape matches real-world toys around your home!",
                    "content": {
                        "asset_id": "geometry-solids",
                        "asset_3d_id": "geometry-solids",
                        "immersive_mode": "3d_exploration",
                        "narrative_stage": "demonstration",
                    },
                    "visual_actions": [
                        {
                            "action": "show_3d_scene",
                            "asset_id": "geometry-solids",
                            "title": "3D Toy Joy Solids Showcase",
                        }
                    ],
                },
                {
                    "scene_key": "tj-2-5-quiz",
                    "scene_type": "quiz",
                    "title": "Final Toy Joy Mastery Check",
                    "learning_objective": "Match real-world objects and model construction order.",
                    "narration_text": "Finish Chapter 2 strong with these two final Toy Joy puzzles!",
                    "content": {"immersive_mode": "knowledge_challenge", "narrative_stage": "verification"},
                    "visual_actions": [],
                },
            ],
            "questions": [
                {
                    "concept_tag": "tj-2-5-q1-drum-shape",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "In the Toy Joy board game, if you roll 1 (Cylinder), which picture matches?",
                    "options": [
                        {"id": "a", "label": "Drum"},
                        {"id": "b", "label": "Globe"},
                        {"id": "c", "label": "Party Cap"},
                        {"id": "d", "label": "Book"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["A drum has two flat circular ends and a curved middle."],
                    "explanation_text": "A drum is shaped like a cylinder! A globe is a sphere, a party cap is a cone, and a book is a cuboid.",
                },
                {
                    "concept_tag": "tj-2-5-q2-model-order",
                    "question_type": "mcq",
                    "difficulty": "beginner",
                    "prompt_text": "When building a two-floor bridge model with cuboids, cylinders, and cones on top, which pieces must you place FIRST?",
                    "options": [
                        {"id": "a", "label": "The bottom base cuboids"},
                        {"id": "b", "label": "The pointed cones on top"},
                        {"id": "c", "label": "The upper roof plank"},
                        {"id": "d", "label": "The top decorations"},
                    ],
                    "correct_answer": {"selected_id": "a"},
                    "hints": ["Gravity pulls blocks down — start from the ground!"],
                    "explanation_text": "Always build from bottom to top: base cuboids first, then cylinders, then the top plank, and finally the 4 cones on top.",
                },
            ],
        },
    ]


def seed_toy_joy_course(db: Session) -> Course:
    """Idempotently seed NCERT Class 3 Maths Mela — Chapter 2: Toy Joy."""
    cbse = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE"))
    if not cbse:
        cbse = Curriculum(
            code="CBSE",
            name_en="CBSE (NCERT)",
            name_ml="സിബിഎസ്ഇ (NCERT)",
            description_en="Central Board of Secondary Education — NCERT Curriculum",
            description_ml="സെൻട്രൽ ബോർഡ് ഓഫ് സെക്കൻഡറി എഡ്യൂക്കേഷൻ",
            is_active=True,
        )
        db.add(cbse)
        db.flush()

    subj = db.scalar(
        select(Subject).where(
            Subject.curriculum_id == cbse.id,
            Subject.code == "CBSE-MATH-G3",
        )
    )
    if not subj:
        subj = Subject(
            curriculum_id=cbse.id,
            code="CBSE-MATH-G3",
            grade=3,
            name_en="Mathematics (Maths Mela · Class 3)",
            name_ml="ഗണിതം (ക്ലാസ് 3)",
            icon_key="shapes",
            color_token="#2563EB",
        )
        db.add(subj)
        db.flush()

    ch = db.scalar(
        select(Chapter).where(
            Chapter.subject_id == subj.id,
            Chapter.title_en == "Chapter 2: Toy Joy",
        )
    )
    if not ch:
        ch = Chapter(
            subject_id=subj.id,
            order_index=2,
            title_en="Chapter 2: Toy Joy",
            title_ml="അധ്യായം 2: ടോയ് ജോയ്",
            summary_en="Explore 3D solid shapes (cube, cuboid, cylinder, cone, sphere), faces, edges, corners, dice patterns, and building toys.",
            summary_ml="3D രൂപങ്ങൾ, മുഖങ്ങൾ, അരികുകൾ, കോണുകൾ, ഡൈസ് പാറ്റേണുകൾ എന്നിവ പഠിക്കാം.",
            approved_facts_json=[
                {"fact": "A cube has 6 flat square faces, 12 straight edges, and 8 corners, and is a special type of cuboid."},
                {"fact": "A cylinder has 2 flat circular faces, 1 curved face, 2 curved edges, and 0 corners."},
                {"fact": "A cone has 1 flat circular face, 1 curved face, 1 curved edge, and 1 pointed corner."},
                {"fact": "A sphere has 1 curved face, 0 flat faces, 0 edges, and 0 corners."},
                {"fact": "Opposite faces on a standard 1–6 die always add up to 7 (1↔6, 2↔5, 3↔4)."},
            ],
        )
        db.add(ch)
        db.flush()

    course = db.scalar(
        select(Course).where(
            Course.curriculum_id == cbse.id,
            Course.title_en == TOY_JOY_COURSE_TITLE_EN,
        )
    )
    if not course:
        course = Course(
            curriculum_id=cbse.id,
            subject_id=subj.id,
            grade=3,
            title_en=TOY_JOY_COURSE_TITLE_EN,
            title_ml=TOY_JOY_COURSE_TITLE_ML,
            description=(
                "NCERT Maths Mela Class 3, Chapter 2 (Reprint 2026-27): Play with glossy 3D cubes, cuboids, "
                "cylinders, cones, and spheres — build Jaya's rocket, count Devika's toy engine, crack the die "
                "opposite-face secret, and race through the Toy Joy board game."
            ),
            status="published",
        )
        db.add(course)
        db.flush()
    else:
        course.status = "published"
        course.grade = 3
        course.subject_id = subj.id

    teacher = db.scalar(select(TeacherProfile).limit(1))
    blueprints = _build_blueprints()
    base_ts = datetime(2026, 2, 1, 9, 0, 0, tzinfo=timezone.utc)

    for order_idx, bp in enumerate(blueprints, start=1):
        les = db.scalar(select(Lesson).where(Lesson.slug == bp["slug"]))
        if not les:
            les = Lesson(
                course_id=course.id,
                subject_id=subj.id,
                chapter_id=ch.id,
                curriculum_id=cbse.id,
                author_teacher_id=teacher.id if teacher else None,
                slug=bp["slug"],
                title=bp["title"],
                title_ml=bp["title_ml"],
                summary=bp["summary"],
                language="en",
                grade=3,
                difficulty=bp["difficulty"],
                estimated_minutes=bp["estimated_minutes"],
                learning_objectives_json=bp["objectives"],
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
                    change_notes="NCERT Maths Mela Class 3 Chapter 2: Toy Joy (5 interactive sections).",
                )
            )
        else:
            les.course_id = course.id
            les.subject_id = subj.id
            les.chapter_id = ch.id
            les.grade = 3
            les.language = "en"
            les.title = bp["title"]
            les.title_ml = bp["title_ml"]
            les.summary = bp["summary"]
            les.learning_objectives_json = bp["objectives"]
            les.difficulty = bp["difficulty"]
            les.estimated_minutes = bp["estimated_minutes"]
            les.status = "published"
            les.is_sample_content = False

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

    db.commit()
    return course
