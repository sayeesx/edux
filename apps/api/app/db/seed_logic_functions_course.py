"""Idempotent Coursera-grade Logic, Functions & Algorithmic Thinking course seeder.

Provides verified mathematical definitions, input-output function machines, Boolean logic
truth tables, pattern-to-rule derivations, interactive 2D labs, Blender 3D animated
Function Machine (`function-machine-3d.glb`), and mathematically verified server-graded assessments.
"""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.seed_maths_courses import (
    _create_lesson_if_missing,
    _get_or_create_chapter,
    _get_or_create_course,
)
from app.models.entities import Curriculum, Subject


def seed_logic_functions_course(db: Session) -> None:
    cbse = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE"))
    if not cbse:
        return
    cbse_math_5 = db.scalar(select(Subject).where(Subject.code == "CBSE-MATH-5"))
    if not cbse_math_5:
        return

    ch_logic_fn = _get_or_create_chapter(
        db,
        subject_id=cbse_math_5.id,
        order_index=4,
        title_en="Logic, Functions & Algorithmic Thinking",
        title_ml="യുക്തി, ഫംഗ്ഷനുകൾ & പാറ്റേൺ ചിന്ത",
        summary_en="Input-output function machines f(x), domain and range, Boolean logic gates (AND, OR, NOT), truth tables, and discovering linear pattern rules.",
        summary_ml="ഫംഗ്ഷൻ മെഷീനുകൾ f(x), ബൂളിയൻ ലോജിക് (AND, OR, NOT), സംഖ്യാപാറ്റേൺ നിയമങ്ങൾ.",
        approved_facts=[
            {"fact": "A mathematical function assigns every valid input x (domain) to exactly ONE deterministic output f(x) (range)."},
            {"fact": "In a linear function f(x) = 2x + 3, multiplying the input x by 2 and adding 3 always yields a single unique output (for example, f(4) = 2×4 + 3 = 11 and f(7) = 2×7 + 3 = 17)."},
            {"fact": "In Boolean logic, AND returns True only when BOTH inputs are True; OR returns True when AT LEAST ONE input is True; NOT flips True to False and False to True."},
            {"fact": "An arithmetic sequence grows by a constant step difference d, allowing any nth term to be predicted by a function rule such as a(n) = 3n + 1."},
        ],
    )

    course_logic = _get_or_create_course(
        db,
        curriculum_id=cbse.id,
        subject_id=cbse_math_5.id,
        grade=5,
        title_en="Logic, Functions & Algorithmic Thinking",
        title_ml="യുക്തി, ഫംഗ്ഷനുകൾ & അൽഗോരിതം ചിന്ത",
        description=(
            "A rigorous, visual foundation in mathematical functions f(x), Boolean logic gates "
            "(AND, OR, NOT), truth tables, and pattern rules—featuring an interactive Function Machine "
            "lab, animated Blender 3D machinery, and step-by-step verified proofs."
        ),
    )

    # Lesson 1: Function Machines f(x) = 2x + 3
    _create_lesson_if_missing(
        db,
        slug="cbse-g5-function-machines",
        course_id=course_logic.id,
        subject_id=cbse_math_5.id,
        chapter_id=ch_logic_fn.id,
        curriculum_id=cbse.id,
        title="Function Machines: Inputs, Rules & Outputs f(x)",
        title_ml="ഫംഗ്ഷൻ മെഷീനുകൾ: ഇൻപുട്ട്, നിയമം, ഔട്ട്പുട്ട് f(x)",
        summary="Master how a function maps every input x to exactly one output f(x) using live interactive labs and a 3D Blender Function Machine.",
        language="en",
        grade=5,
        difficulty="standard",
        estimated_minutes=14,
        learning_objectives=[
            "Define a function as a deterministic rule that maps each input x to exactly one unique output f(x)",
            "Evaluate linear functions like f(x) = 2x + 3 accurately by substituting input values",
            "Distinguish valid functions from ambiguous relations using input-output tables",
        ],
        scenes_spec=[
            {
                "scene_key": "fn-intro",
                "scene_type": "introduction",
                "title": "What Makes a Rule a True Function?",
                "learning_objective": "Understand why every input in a function produces exactly one reliable output.",
                "narration_text": (
                    "Imagine pressing button number 4 on a smart vending machine. Every single time you press 4, "
                    "it reliably drops the exact same snack—never two random snacks at once! In mathematics and "
                    "computer science, a reliable input-to-output rule like this is called a function, written f of x."
                ),
                "content_json": {
                    "headline": "Every Input Has Exactly One Output",
                    "body": (
                        "A function is a precise mathematical machine. You feed an input value x from the domain, "
                        "the machine applies one clear rule, and it always delivers one predictable output f(x) in the range."
                    ),
                    "key_terms": [
                        {"term": "Domain (Input x)", "meaning": "The set of valid numbers you feed into the function."},
                        {"term": "Rule f(x)", "meaning": "The exact formula transforming x into the output."},
                        {"term": "Range (Output)", "meaning": "The unique resulting value produced by the rule."},
                    ],
                },
                "visual_actions_json": [
                    {
                        "action": "show_diagram",
                        "diagram_id": "function-machine",
                        "title": "Function Machine: Input → Rule → Output",
                        "visible_layers": [],
                    }
                ],
            },
            {
                "scene_key": "fn-interactive-lab",
                "scene_type": "diagram",
                "title": "Interactive Function Machine Lab",
                "learning_objective": "Test multiple inputs x in f(x) = 2x + 3 and verify deterministic outputs.",
                "narration_text": (
                    "Watch our live Function Machine apply the rule f of x equals 2x plus 3. "
                    "When x equals 4, first we multiply 2 times 4 to get 8, then we add 3 to get 11. "
                    "Try sliding or changing x to see how every input builds a clean input-output table."
                ),
                "content_json": {
                    "headline": "Live Evaluation of f(x) = 2x + 3",
                    "body": "Test inputs x = 0, 1, 4, and 7. Notice how increasing x by 1 always increases f(x) by exactly 2!",
                    "diagram_id": "function-machine",
                },
                "visual_actions_json": [
                    {
                        "action": "show_diagram",
                        "diagram_id": "function-machine",
                        "title": "Live Function Machine f(x) = 2x + 3",
                        "visible_layers": [],
                    },
                    {
                        "action": "change_parameter",
                        "parameter_key": "input_x",
                        "value": 4,
                        "unit": "",
                    },
                ],
            },
            {
                "scene_key": "fn-formula-proof",
                "scene_type": "mathematics",
                "title": "Step-by-Step Algebraic Substitution",
                "learning_objective": "Apply order of operations (multiply before add) when evaluating f(x).",
                "narration_text": (
                    "Let us evaluate f of 7 using step-by-step substitution. Replace x with 7 inside f of x equals 2x plus 3. "
                    "By order of operations, multiply 2 times 7 first to get 14. Then add 3 to reach 17. "
                    "So f of 7 equals 17—verified every single time!"
                ),
                "content_json": {
                    "headline": "Evaluating f(7) for f(x) = 2x + 3",
                    "body": "Always substitute x inside parentheses and follow BODMAS/PEMDAS: multiply first, then add.",
                    "formula_latex": r"f(x) = 2x + 3 \implies f(7) = 2(7) + 3 = 14 + 3 = 17",
                    "steps": [
                        r"f(x) = 2x + 3",
                        r"f(7) = 2 \times 7 + 3",
                        r"f(7) = 14 + 3 = 17",
                    ],
                },
                "visual_actions_json": [
                    {
                        "action": "show_formula",
                        "latex": r"f(7) = 2(7) + 3 = 14 + 3 = 17",
                        "label": "Verified Linear Function Substitution",
                        "steps": [
                            "1. Start with the rule f(x) = 2x + 3",
                            "2. Substitute x = 7 → 2(7) + 3",
                            "3. Multiply first: 2 × 7 = 14",
                            "4. Add 3: 14 + 3 = 17",
                        ],
                    }
                ],
            },
            {
                "scene_key": "fn-3d-machine",
                "scene_type": "interactive_3d",
                "title": "3D Blender Studio: Inside the Function Machine",
                "learning_objective": "Inspect the input hopper, meshed transform gears, and output chute in interactive 3D.",
                "narration_text": (
                    "Now rotate this 3D Blender Function Machine! Watch the blue input orb drop into the hopper, "
                    "pass through the interlocking brass and teal logic gears inside the glass core, and emerge as a "
                    "golden output orb. Click any part—or press Explode—to inspect its role!"
                ),
                "content_json": {
                    "headline": "Explore the 3D Animated Function Machine",
                    "body": "Drag to orbit, scroll to zoom, and tap the Input Hopper, Rule Core, Logic Gears, or Output Chute.",
                    "asset_id": "function-machine-3d",
                },
                "visual_actions_json": [
                    {
                        "action": "show_3d_scene",
                        "asset_id": "function-machine-3d",
                        "focus_part": "transform_core",
                        "hidden_parts": [],
                        "show_labels": True,
                    }
                ],
            },
            {
                "scene_key": "fn-quiz",
                "scene_type": "quiz",
                "title": "Verified Mastery Check: Functions",
                "learning_objective": "Demonstrate accurate evaluation and conceptual mastery of functions.",
                "narration_text": (
                    "Time for your verified mastery check! Apply the function rule carefully using order of operations, "
                    "and check whether every input maps to one unique output."
                ),
                "content_json": {
                    "headline": "Check Your Understanding",
                    "body": "Solve each problem step-by-step to earn mastery credit.",
                },
                "visual_actions_json": [],
            },
        ],
        questions_spec=[
            {
                "scene_key": "fn-quiz",
                "question_type": "numerical",
                "concept_tag": "linear_function_evaluation",
                "prompt_text": "If the function rule is f(x) = 2x + 3, what is the exact value of f(7)?",
                "difficulty": "standard",
                "options_json": [],
                "correct_answer_json": {"value": 17, "tolerance": 0.001},
                "hints_json": [
                    "First multiply 2 times 7, then add 3 to that product.",
                    "2 × 7 = 14. Now compute 14 + 3.",
                ],
                "explanation_text": "Substituting x = 7 gives f(7) = 2(7) + 3 = 14 + 3 = 17.",
                "points": 15,
            },
            {
                "scene_key": "fn-quiz",
                "question_type": "mcq",
                "concept_tag": "function_definition_uniqueness",
                "prompt_text": "Which statement is ALWAYS true for every mathematical function f(x)?",
                "difficulty": "standard",
                "options_json": [
                    {"id": "a", "label": "Each valid input x produces exactly ONE unique output f(x)"},
                    {"id": "b", "label": "One input x can produce two different random outputs at the same time"},
                    {"id": "c", "label": "A function can only add numbers and never multiply"},
                ],
                "correct_answer_json": {
                    "selected_id": "a",
                    "misconceptions": {
                        "b": "confused_function_with_non_functional_relation",
                        "c": "restricted_operations_misconception",
                    },
                },
                "hints_json": ["Think of the vending machine analogy: pressing button 4 must give one predictable result."],
                "explanation_text": "By definition, a function maps each input in its domain to exactly one output in its range.",
                "points": 10,
            },
            {
                "scene_key": "fn-quiz",
                "question_type": "numerical",
                "concept_tag": "linear_function_zero_input",
                "prompt_text": "For f(x) = 2x + 3, what is the output when the input is x = 0?",
                "difficulty": "foundation",
                "options_json": [],
                "correct_answer_json": {"value": 3, "tolerance": 0.001},
                "hints_json": ["Anything multiplied by 0 equals 0, so 2 × 0 = 0."],
                "explanation_text": "f(0) = 2(0) + 3 = 0 + 3 = 3.",
                "points": 10,
            },
        ],
    )

    # Lesson 2: Boolean Logic Gates (AND, OR, NOT & Truth Tables)
    _create_lesson_if_missing(
        db,
        slug="cbse-g5-boolean-logic-gates",
        course_id=course_logic.id,
        subject_id=cbse_math_5.id,
        chapter_id=ch_logic_fn.id,
        curriculum_id=cbse.id,
        title="Boolean Logic: AND, OR, NOT & Truth Tables",
        title_ml="ബൂളിയൻ ലോജിക്: AND, OR, NOT & സത്യപ്പട്ടികകൾ",
        summary="Build rigorous logical reasoning with interactive AND, OR, and NOT gates, live truth tables, and everyday safety-switch circuits.",
        language="en",
        grade=5,
        difficulty="standard",
        estimated_minutes=14,
        learning_objectives=[
            "Evaluate compound Boolean expressions using AND, OR, and NOT operators",
            "Construct and verify complete 4-row truth tables for two binary inputs",
            "Model real-world decision rules (alarms, locks, smart lights) with logic gates",
        ],
        scenes_spec=[
            {
                "scene_key": "lg-intro",
                "scene_type": "introduction",
                "title": "How Computers Think Using True and False",
                "learning_objective": "Recognize binary truth values (True = 1, False = 0) as the foundation of logic.",
                "narration_text": (
                    "Every robot, tablet, and spacecraft makes millions of decisions every second using just two values: "
                    "True and False, written as 1 and 0. Named after mathematician George Boole, Boolean logic combines "
                    "True and False inputs using three fundamental gates: AND, OR, and NOT."
                ),
                "content_json": {
                    "headline": "The Three Pillars of Boolean Logic",
                    "body": (
                        "AND is strict—BOTH switches must be ON. OR is generous—AT LEAST ONE switch must be ON. "
                        "NOT is an inverter—it flips ON to OFF and OFF to ON."
                    ),
                    "key_terms": [
                        {"term": "AND Gate (A ∧ B)", "meaning": "Output is True ONLY when both A and B are True."},
                        {"term": "OR Gate (A ∨ B)", "meaning": "Output is True when A, B, or both are True."},
                        {"term": "NOT Gate (¬A)", "meaning": "Flips True to False and False to True."},
                    ],
                },
                "visual_actions_json": [
                    {
                        "action": "show_diagram",
                        "diagram_id": "logic-gates",
                        "title": "Boolean Logic Gates (AND, OR, NOT)",
                        "visible_layers": [],
                    }
                ],
            },
            {
                "scene_key": "lg-interactive-lab",
                "scene_type": "diagram",
                "title": "Interactive Logic Gate & Truth Table Lab",
                "learning_objective": "Toggle inputs A and B and verify all four truth-table combinations live.",
                "narration_text": (
                    "Experiment with the live Logic Gate Lab! Flip Switch A and Switch B between True and False, "
                    "and switch between AND, OR, and NOT gates. Notice how the active row lights up in the truth table "
                    "the instant you flip a switch!"
                ),
                "content_json": {
                    "headline": "Flip Switches & Watch the Truth Table React",
                    "body": "Compare all 4 input combinations (0,0), (0,1), (1,0), and (1,1) for AND and OR gates.",
                    "diagram_id": "logic-gates",
                },
                "visual_actions_json": [
                    {
                        "action": "show_diagram",
                        "diagram_id": "logic-gates",
                        "title": "Interactive Truth Table Lab",
                        "visible_layers": [],
                    }
                ],
            },
            {
                "scene_key": "lg-formula-laws",
                "scene_type": "mathematics",
                "title": "Formal Logic Notation & Verification",
                "learning_objective": "Read standard mathematical symbols for AND, OR, and NOT.",
                "narration_text": (
                    "Mathematicians write AND with an upward chevron, OR with a downward V, and NOT with a negation bar. "
                    "Remember: True AND False is always False, while True OR False is always True."
                ),
                "content_json": {
                    "headline": "Standard Logic Identities",
                    "body": "Master these three exact evaluation rules used in both mathematics and programming.",
                    "formula_latex": r"(1 \land 0) = 0, \quad (1 \lor 0) = 1, \quad \neg(0) = 1",
                    "steps": [
                        r"\text{AND: } 1 \land 1 = 1,\; \text{all other pairs} = 0",
                        r"\text{OR: } 0 \lor 0 = 0,\; \text{all other pairs} = 1",
                        r"\text{NOT: } \neg 1 = 0,\; \neg 0 = 1",
                    ],
                },
                "visual_actions_json": [
                    {
                        "action": "show_formula",
                        "latex": r"(1 \land 0) = 0, \quad (1 \lor 0) = 1, \quad \neg(0) = 1",
                        "label": "Boolean Logic Identities",
                        "steps": [
                            "AND returns 1 only if both inputs are 1",
                            "OR returns 1 if at least one input is 1",
                            "NOT inverts 1 to 0 and 0 to 1",
                        ],
                    }
                ],
            },
            {
                "scene_key": "lg-quiz",
                "scene_type": "quiz",
                "title": "Verified Mastery Check: Boolean Logic",
                "learning_objective": "Accurately evaluate AND, OR, and NOT expressions.",
                "narration_text": "Let us verify your logic skills! Evaluate each Boolean expression carefully.",
                "content_json": {
                    "headline": "Logic Gate Mastery Assessment",
                    "body": "Check each truth condition before selecting your answer.",
                },
                "visual_actions_json": [],
            },
        ],
        questions_spec=[
            {
                "scene_key": "lg-quiz",
                "question_type": "mcq",
                "concept_tag": "boolean_and_gate",
                "prompt_text": "What is the exact output of (True AND False)?",
                "difficulty": "foundation",
                "options_json": [
                    {"id": "a", "label": "False (0), because AND requires BOTH inputs to be True"},
                    {"id": "b", "label": "True (1), because one input is True"},
                    {"id": "c", "label": "Both True and False at the same time"},
                ],
                "correct_answer_json": {
                    "selected_id": "a",
                    "misconceptions": {"b": "confused_and_with_or"},
                },
                "hints_json": ["An AND lock needs BOTH keys turned at once."],
                "explanation_text": "AND evaluates to True only when both inputs are True; therefore True AND False = False.",
                "points": 10,
            },
            {
                "scene_key": "lg-quiz",
                "question_type": "true_false",
                "concept_tag": "boolean_not_or_combined",
                "prompt_text": "True or False: Evaluating (False OR (NOT False)) produces True.",
                "difficulty": "standard",
                "options_json": [
                    {"id": "true", "label": "True"},
                    {"id": "false", "label": "False"},
                ],
                "correct_answer_json": {"value": True},
                "hints_json": ["Evaluate inside the parentheses first: NOT False becomes True."],
                "explanation_text": "NOT False = True, and False OR True = True!",
                "points": 15,
            },
        ],
    )

    # Lesson 3: Patterns, Sequences & Discovering Hidden Rules
    _create_lesson_if_missing(
        db,
        slug="cbse-g5-patterns-and-rules",
        course_id=course_logic.id,
        subject_id=cbse_math_5.id,
        chapter_id=ch_logic_fn.id,
        curriculum_id=cbse.id,
        title="Patterns, Sequences & Discovering Hidden Rules",
        title_ml="സംഖ്യാപാറ്റേണുകളും മറഞ്ഞിരിക്കുന്ന നിയമങ്ങളും",
        summary="Discover linear pattern formulas from number sequences and predict any future term instantly using function rules.",
        language="en",
        grade=5,
        difficulty="challenge",
        estimated_minutes=12,
        learning_objectives=[
            "Identify the constant step difference in an arithmetic number pattern",
            "Derive the closed-form function rule a(n) = d·n + c from a sequence table",
            "Predict high-index terms without listing every previous number",
        ],
        scenes_spec=[
            {
                "scene_key": "pat-intro",
                "scene_type": "introduction",
                "title": "From Number Patterns to Function Formulas",
                "learning_objective": "Connect arithmetic sequences directly to linear function machines.",
                "narration_text": (
                    "Look at the sequence 4, 7, 10, 13, 16. Each step grows by plus 3! "
                    "Instead of counting all the way to the 100th number, we can write a function rule: "
                    "a of n equals 3n plus 1. Let us check: for n equals 1, 3 times 1 plus 1 is 4. For n equals 2, 3 times 2 plus 1 is 7!"
                ),
                "content_json": {
                    "headline": "Turn Any Pattern Into a Prediction Formula",
                    "body": "When a sequence increases by +3 every step, multiply position n by 3 and adjust by the starting offset (+1).",
                    "formula_latex": r"a(n) = 3n + 1 \implies 4, 7, 10, 13, 16, \dots",
                },
                "visual_actions_json": [
                    {
                        "action": "show_formula",
                        "latex": r"a(n) = 3n + 1 \implies a(6) = 3(6) + 1 = 19",
                        "label": "Arithmetic Sequence Function Rule",
                        "steps": [
                            "Step difference d = 7 - 4 = 3",
                            "Test 3n: 3, 6, 9, 12 (each is 1 less than 4, 7, 10, 13)",
                            "Add 1: a(n) = 3n + 1",
                        ],
                    }
                ],
            },
            {
                "scene_key": "pat-3d",
                "scene_type": "interactive_3d",
                "title": "3D Rule Engine: Predicting the 6th Term",
                "learning_objective": "Visualize feeding position n into the 3D Function Machine to emit term a(n).",
                "narration_text": (
                    "Feed position n equals 6 into our 3D Function Machine set to 3n plus 1. "
                    "The gears multiply 3 by 6 to get 18, add 1, and release 19 at the output chute!"
                ),
                "content_json": {
                    "headline": "Position n → Term a(n) in 3D",
                    "body": "Inspect how the same function machine powers sequence prediction.",
                    "asset_id": "function-machine-3d",
                },
                "visual_actions_json": [
                    {
                        "action": "show_3d_scene",
                        "asset_id": "function-machine-3d",
                        "focus_part": "gear_cluster",
                        "hidden_parts": [],
                        "show_labels": True,
                    }
                ],
            },
            {
                "scene_key": "pat-quiz",
                "scene_type": "quiz",
                "title": "Verified Mastery Check: Pattern Rules",
                "learning_objective": "Compute future terms accurately using a linear rule.",
                "narration_text": "Apply the pattern rule to predict the next terms accurately!",
                "content_json": {
                    "headline": "Sequence Prediction Check",
                    "body": "Substitute n carefully into the rule.",
                },
                "visual_actions_json": [],
            },
        ],
        questions_spec=[
            {
                "scene_key": "pat-quiz",
                "question_type": "numerical",
                "concept_tag": "arithmetic_sequence_nth_term",
                "prompt_text": "In the sequence 4, 7, 10, 13, 16, ... with rule a(n) = 3n + 1, what is the 6th term a(6)?",
                "difficulty": "standard",
                "options_json": [],
                "correct_answer_json": {"value": 19, "tolerance": 0.001},
                "hints_json": ["Substitute n = 6 into 3n + 1: compute 3 × 6 + 1."],
                "explanation_text": "a(6) = 3(6) + 1 = 18 + 1 = 19 (and 16 + 3 = 19).",
                "points": 15,
            },
            {
                "scene_key": "pat-quiz",
                "question_type": "mcq",
                "concept_tag": "pattern_rule_discovery",
                "prompt_text": "A sequence starts 5, 10, 15, 20, ... Which function rule generates the nth term?",
                "difficulty": "foundation",
                "options_json": [
                    {"id": "a", "label": "a(n) = 5n"},
                    {"id": "b", "label": "a(n) = n + 5"},
                    {"id": "c", "label": "a(n) = 5n + 5"},
                ],
                "correct_answer_json": {
                    "selected_id": "a",
                    "misconceptions": {
                        "b": "confused_constant_step_with_offset",
                        "c": "off_by_one_index_shift",
                    },
                },
                "hints_json": ["Test n = 1 and n = 2 in each rule: a(1) must be 5 and a(2) must be 10."],
                "explanation_text": "For a(n) = 5n: a(1) = 5, a(2) = 10, a(3) = 15, a(4) = 20.",
                "points": 10,
            },
        ],
    )

    db.commit()
