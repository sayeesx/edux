"""Idempotent Mathematics Courses & Interactive Lessons seeder (CBSE & Kerala SCERT, EN & ML).

Creates structured Mathematics courses with multi-scene lessons, interactive 2D diagrams,
3D geometry solids, KaTeX step-by-step formulas, and server-graded assessments.
Never creates fake student accounts or fake progress.
"""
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
)


def _get_or_create_chapter(
    db: Session,
    *,
    subject_id: str,
    order_index: int,
    title_en: str,
    title_ml: str,
    summary_en: str,
    summary_ml: str,
    approved_facts: List[Dict[str, str]],
) -> Chapter:
    ch = db.scalar(
        select(Chapter).where(Chapter.subject_id == subject_id, Chapter.title_en == title_en)
    )
    if ch:
        return ch
    ch = Chapter(
        subject_id=subject_id,
        order_index=order_index,
        title_en=title_en,
        title_ml=title_ml,
        summary_en=summary_en,
        summary_ml=summary_ml,
        approved_facts_json=approved_facts,
    )
    db.add(ch)
    db.flush()
    return ch


def _get_or_create_course(
    db: Session,
    *,
    curriculum_id: str,
    subject_id: str,
    grade: int,
    title_en: str,
    title_ml: str,
    description: str,
) -> Course:
    co = db.scalar(
        select(Course).where(Course.curriculum_id == curriculum_id, Course.title_en == title_en)
    )
    if co:
        return co
    co = Course(
        curriculum_id=curriculum_id,
        subject_id=subject_id,
        grade=grade,
        title_en=title_en,
        title_ml=title_ml,
        description=description,
        status="published",
    )
    db.add(co)
    db.flush()
    return co


def _create_lesson_if_missing(
    db: Session,
    *,
    slug: str,
    course_id: str,
    subject_id: str,
    chapter_id: str,
    curriculum_id: str,
    title: str,
    title_ml: str,
    summary: str,
    language: str,
    grade: int,
    difficulty: str,
    estimated_minutes: int,
    learning_objectives: List[str],
    scenes_spec: List[Dict[str, Any]],
    questions_spec: List[Dict[str, Any]],
) -> None:
    existing = db.scalar(select(Lesson).where(Lesson.slug == slug))
    if existing:
        if existing.course_id is None:
            existing.course_id = course_id
        return

    les = Lesson(
        course_id=course_id,
        subject_id=subject_id,
        chapter_id=chapter_id,
        curriculum_id=curriculum_id,
        slug=slug,
        title=title,
        title_ml=title_ml,
        summary=summary,
        language=language,
        grade=grade,
        difficulty=difficulty,
        estimated_minutes=estimated_minutes,
        status="published",
        is_sample_content=True,
        current_version_number=1,
        learning_objectives_json=learning_objectives,
    )
    db.add(les)
    db.flush()

    scene_map: Dict[str, Scene] = {}
    for idx, sp in enumerate(scenes_spec):
        sc = Scene(
            lesson_id=les.id,
            version_number=1,
            order_index=idx,
            scene_key=sp["scene_key"],
            scene_type=sp["scene_type"],
            title=sp["title"],
            learning_objective=sp["learning_objective"],
            narration_text=sp["narration_text"],
            content_json=sp.get("content_json", {}),
            visual_actions_json=sp.get("visual_actions_json", []),
        )
        db.add(sc)
        db.flush()
        scene_map[sc.scene_key] = sc

    for qp in questions_spec:
        sc = scene_map.get(qp["scene_key"])
        q = Question(
            subject_id=subject_id,
            chapter_id=chapter_id,
            lesson_id=les.id,
            scene_id=sc.id if sc else None,
            question_type=qp["question_type"],
            language=language,
            difficulty=qp.get("difficulty", difficulty),
            concept_tag=qp["concept_tag"],
            prompt_text=qp["prompt_text"],
            options_json=qp.get("options_json", []),
            correct_answer_json=qp["correct_answer_json"],
            hints_json=qp.get("hints_json", []),
            explanation_text=qp["explanation_text"],
            points=qp.get("points", 10),
        )
        db.add(q)

    db.add(
        LessonVersion(
            lesson_id=les.id,
            version_number=1,
            title=les.title,
            language=language,
            scenes_snapshot_json=[
                {"scene_key": s["scene_key"], "scene_type": s["scene_type"]}
                for s in scenes_spec
            ],
            change_notes="Initial Mathematics Course lesson",
        )
    )


def seed_maths_courses(db: Session) -> None:
    """Seed structured CBSE & Kerala SCERT Mathematics courses and interactive lessons."""
    cbse = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE"))
    kerala = db.scalar(select(Curriculum).where(Curriculum.code == "KERALA_STATE"))
    if not cbse or not kerala:
        return

    cbse_math_5 = db.scalar(select(Subject).where(Subject.code == "CBSE-MATH-5"))
    kerala_math_5 = db.scalar(select(Subject).where(Subject.code == "KL-MATH-5"))
    if not cbse_math_5 or not kerala_math_5:
        return

    # Chapters
    ch_frac = _get_or_create_chapter(
        db,
        subject_id=cbse_math_5.id,
        order_index=1,
        title_en="Parts and Wholes — Fractions",
        title_ml="ഭിന്നസംഖ്യകൾ — ഭാഗങ്ങളും പൂർണ്ണവും",
        summary_en="Equivalent fractions, addition/subtraction, and decimals.",
        summary_ml="തുല്യ ഭിന്നസംഖ്യകൾ, കൂട്ടലും കുറയ്ക്കലും, ദശാംശസംഖ്യകൾ.",
        approved_facts=[
            {"fact": "To add fractions with the same denominator, add only the numerators and keep the denominator unchanged."},
            {"fact": "To add fractions with different denominators, first rewrite them as equivalent fractions with a common denominator."},
            {"fact": "One rupee equals 100 paise, so 50 paise = 0.50 rupees = 1/2 rupee."},
        ],
    )
    ch_geom = _get_or_create_chapter(
        db,
        subject_id=cbse_math_5.id,
        order_index=2,
        title_en="Area, Perimeter & 3D Geometric Solids",
        title_ml="ചുറ്റളവ്, പരപ്പളവ്, 3D രൂപങ്ങൾ",
        summary_en="Measuring boundaries (perimeter), covering surfaces (area), and inspecting 3D solids.",
        summary_ml="ചുറ്റളവും പരപ്പളവും 3D ജ്യാമിതീയ രൂപങ്ങളും.",
        approved_facts=[
            {"fact": "Perimeter is the total boundary distance around a closed 2D shape. For a rectangle, P = 2 × (length + breadth)."},
            {"fact": "Area measures the surface enclosed inside a 2D shape in square units. For a rectangle, A = length × breadth."},
            {"fact": "A cube has 6 square faces, 12 edges, and 8 vertices."},
        ],
    )
    ch_factors = _get_or_create_chapter(
        db,
        subject_id=cbse_math_5.id,
        order_index=3,
        title_en="Factors, Multiples & Prime Numbers",
        title_ml="ഘടകങ്ങളും ഗുണിതങ്ങളും അഭാജ്യസംഖ്യകളും",
        summary_en="Divisibility, factor pairs, common multiples, and prime vs composite numbers.",
        summary_ml="ഘടകങ്ങൾ, ഗുണിതങ്ങൾ, അഭാജ്യസംഖ്യകൾ.",
        approved_facts=[
            {"fact": "A factor divides a number exactly with zero remainder. Every number has 1 and itself as factors."},
            {"fact": "A prime number has exactly two factors: 1 and itself. 2 is the smallest and only even prime number."},
            {"fact": "The Least Common Multiple (LCM) is the smallest positive number that is a multiple of two or more numbers."},
        ],
    )
    ch_kl_math = _get_or_create_chapter(
        db,
        subject_id=kerala_math_5.id,
        order_index=1,
        title_en="Fractions & Shapes (SCERT Kerala)",
        title_ml="ഭിന്നസംഖ്യകളും ജ്യാമിതീയ രൂപങ്ങളും",
        summary_en="SCERT Class 5 fractions, perimeter, area, and 3D solids in Malayalam.",
        summary_ml="കേരള സിലബസ് ക്ലാസ് 5 ഭിന്നസംഖ്യകൾ, ചുറ്റളവ്, 3D രൂപങ്ങൾ.",
        approved_facts=[
            {"fact": "ഒരു പൂർണ്ണവസ്തുവിനെ തുല്യഭാഗങ്ങളായി വിഭജിക്കുമ്പോൾ ലഭിക്കുന്ന ഭാഗങ്ങളെയാണ് ഭിന്നസംഖ്യകൾ സൂചിപ്പിക്കുന്നത്."},
            {"fact": "1/2, 2/4, 4/8 എന്നിവ തുല്യ ഭിന്നസംഖ്യകളാണ്."},
            {"fact": "സമചതുരക്കട്ടയ്ക്ക് (Cube) 6 മുഖങ്ങളും 12 വക്കുകളും 8 മൂലകളുമുണ്ട്."},
        ],
    )

    # ------------------------------------------------------------------
    # COURSE 1: Fractions & Decimals Mastery (CBSE Class 5)
    # ------------------------------------------------------------------
    course_frac = _get_or_create_course(
        db,
        curriculum_id=cbse.id,
        subject_id=cbse_math_5.id,
        grade=5,
        title_en="Fractions & Decimals Mastery",
        title_ml="ഭിന്നസംഖ്യകളും ദശാംശങ്ങളും",
        description="Visual bars, number lines, everyday Indian rupee problems, and step-by-step fraction arithmetic.",
    )

    # Link existing equivalent fractions lesson into Course 1
    existing_equiv = db.scalar(
        select(Lesson).where(Lesson.slug == "sample-cbse-g5-equivalent-fractions")
    )
    if existing_equiv:
        existing_equiv.course_id = course_frac.id

    _create_lesson_if_missing(
        db,
        slug="sample-cbse-g5-adding-fractions",
        course_id=course_frac.id,
        subject_id=cbse_math_5.id,
        chapter_id=ch_frac.id,
        curriculum_id=cbse.id,
        title="Adding & Subtracting Fractions with Visual Bars",
        title_ml="ഭിന്നസംഖ്യകൾ കൂട്ടലും കുറയ്ക്കലും",
        summary="Combine like and unlike fractions step by step using equivalent fraction bars and worked equations.",
        language="en",
        grade=5,
        difficulty="standard",
        estimated_minutes=14,
        learning_objectives=[
            "Add and subtract fractions sharing a common denominator",
            "Convert unlike denominators using equivalent fractions before adding",
            "Avoid the common mistake of adding denominators together",
        ],
        scenes_spec=[
            {
                "scene_key": "add-frac-intro",
                "scene_type": "introduction",
                "title": "Combining Equal Parts",
                "learning_objective": "Understand why pieces must be the same size before adding",
                "narration_text": "Suppose you drink one quarter litre of milk in the morning and two quarter litres in the evening. Because both parts are quarters, you simply count the quarters: one plus two makes three quarters!",
                "content_json": {
                    "headline": "Same-Size Pieces Add Directly",
                    "body": "When denominators match, every piece is the exact same size. We add only the numerators to count how many pieces we have in total.",
                    "key_terms": [
                        {"term": "Like Fractions", "meaning": "Fractions that share the exact same denominator, like 1/4 and 2/4"},
                        {"term": "Unlike Fractions", "meaning": "Fractions with different denominators, like 1/2 and 1/4"},
                        {"term": "Common Denominator", "meaning": "A shared denominator so both fractions use equal-sized parts"},
                    ],
                },
                "visual_actions_json": [
                    {
                        "action": "show_diagram",
                        "diagram_id": "fraction-bars",
                        "title": "Aligning Fraction Bars Before Adding",
                        "visible_layers": ["half", "quarters"],
                    }
                ],
            },
            {
                "scene_key": "add-frac-formula",
                "scene_type": "mathematics",
                "title": "Worked Method: Adding 1/2 and 1/4",
                "learning_objective": "Convert 1/2 into 2/4 so both pieces are quarters",
                "narration_text": "What if the pieces are different sizes, like one half plus one quarter? First rewrite one half as two quarters. Now both are quarters, so two quarters plus one quarter equals three quarters!",
                "content_json": {
                    "formula_latex": "\\frac{1}{2} + \\frac{1}{4} = \\frac{2}{4} + \\frac{1}{4} = \\frac{3}{4}",
                    "steps": [
                        "Check denominators: 2 and 4 are different sizes.",
                        "Rewrite 1/2 as the equivalent fraction 2/4.",
                        "Add the numerators: 2 + 1 = 3, keeping denominator 4.",
                    ],
                },
                "visual_actions_json": [
                    {
                        "action": "show_formula",
                        "latex": "\\frac{1}{2} + \\frac{1}{4} = \\frac{2}{4} + \\frac{1}{4} = \\frac{3}{4}",
                        "label": "Adding Unlike Fractions",
                        "steps": ["Convert 1/2 to 2/4", "Add numerators: 2 + 1 = 3"],
                    }
                ],
            },
            {
                "scene_key": "add-frac-compare",
                "scene_type": "comparison",
                "title": "Right Way vs Common Mistake",
                "learning_objective": "Never add the denominators when combining fractions",
                "narration_text": "Watch out for the number one fraction trap: never add the bottom numbers! One half plus one quarter is three quarters, not two sixths.",
                "content_json": {
                    "left_title": "Correct Method",
                    "left_points": [
                        "Keep equal-sized quarters: 2/4 + 1/4 = 3/4",
                        "Result is larger than 1/2, which makes sense!",
                    ],
                    "right_title": "Common Mistake",
                    "right_points": [
                        "Adding tops and bottoms: (1+1)/(2+4) = 2/6 = 1/3",
                        "1/3 is smaller than 1/2—impossible when adding positive parts!",
                    ],
                },
            },
            {
                "scene_key": "add-frac-quiz",
                "scene_type": "quiz",
                "title": "Quick Check: Fraction Addition",
                "learning_objective": "Compute sums of like and unlike fractions accurately",
                "narration_text": "Test your fraction addition skills with these two quick problems!",
                "content_json": {},
            },
        ],
        questions_spec=[
            {
                "scene_key": "add-frac-quiz",
                "question_type": "mcq",
                "concept_tag": "adding_fractions",
                "prompt_text": "What is 1/2 + 1/4?",
                "options_json": [
                    {"id": "a", "label": "2/6"},
                    {"id": "b", "label": "3/4"},
                    {"id": "c", "label": "1/6"},
                    {"id": "d", "label": "2/4"},
                ],
                "correct_answer_json": {
                    "selected_id": "b",
                    "misconceptions": {"a": "added_denominators_directly"},
                },
                "hints_json": ["Rewrite 1/2 as 2/4 first, then add 1/4."],
                "explanation_text": "1/2 equals 2/4. Adding 2/4 + 1/4 gives 3/4.",
            },
            {
                "scene_key": "add-frac-quiz",
                "question_type": "numerical",
                "concept_tag": "adding_fractions",
                "prompt_text": "If you add 3/8 + 4/8, what is the numerator of the answer (out of 8)?",
                "correct_answer_json": {"value": 7, "tolerance": 0.01},
                "hints_json": ["Both fractions already have denominator 8, so simply add 3 + 4."],
                "explanation_text": "3/8 + 4/8 = 7/8, so the numerator is 7.",
            },
        ],
    )

    _create_lesson_if_missing(
        db,
        slug="sample-cbse-g5-decimals-money",
        course_id=course_frac.id,
        subject_id=cbse_math_5.id,
        chapter_id=ch_frac.id,
        curriculum_id=cbse.id,
        title="Decimals in Everyday Money & Measurement",
        title_ml="ദശാംശസംഖ്യകൾ — പണവും അളവുകളും",
        summary="Connect tenths and hundredths to Indian Rupees, paise, and centimetre rulers on an interactive number line.",
        language="en",
        grade=5,
        difficulty="standard",
        estimated_minutes=12,
        learning_objectives=[
            "Read decimal place values (tenths and hundredths)",
            "Convert simple fractions like 1/2 and 1/4 into decimals (0.5 and 0.25)",
            "Add rupee and paise amounts accurately by aligning the decimal point",
        ],
        scenes_spec=[
            {
                "scene_key": "dec-intro",
                "scene_type": "introduction",
                "title": "Why Do Prices Have a Dot?",
                "learning_objective": "Connect the decimal point to whole rupees and fractional paise",
                "narration_text": "When a notebook costs twenty-five rupees and fifty paise, we write 25.50. The decimal point neatly separates whole rupees on the left from fractional paise on the right!",
                "content_json": {
                    "headline": "Fractions Written in Base Ten",
                    "body": "Every step right of the decimal point divides by ten. The first place is tenths (1/10) and the second place is hundredths (1/100).",
                    "key_terms": [
                        {"term": "0.5 (Five Tenths)", "meaning": "5/10 = 1/2 of a whole, like 50 paise = half a rupee"},
                        {"term": "0.25 (Twenty-Five Hundredths)", "meaning": "25/100 = 1/4 of a whole, like 25 paise"},
                        {"term": "Decimal Point", "meaning": "Separates whole units on the left from parts smaller than 1 on the right"},
                    ],
                },
                "visual_actions_json": [
                    {
                        "action": "show_diagram",
                        "diagram_id": "number-line",
                        "title": "Decimals Between 0 and 1",
                        "visible_layers": ["zero", "half_pt", "one"],
                    }
                ],
            },
            {
                "scene_key": "dec-formula",
                "scene_type": "mathematics",
                "title": "Aligning the Decimal Point",
                "learning_objective": "Add decimal money values cleanly column by column",
                "narration_text": "To add 12.50 rupees and 7.25 rupees, always line up the decimal points vertically. Add paise to paise and rupees to rupees to get 19.75 rupees!",
                "content_json": {
                    "formula_latex": "12.50 + 7.25 = 19.75 \\quad \\text{and} \\quad 0.5 = \\frac{5}{10} = \\frac{1}{2}",
                    "steps": [
                        "Line up the decimal points directly under each other.",
                        "Add hundredths and tenths: 0.50 + 0.25 = 0.75.",
                        "Add whole rupees: 12 + 7 = 19, giving 19.75.",
                    ],
                },
            },
            {
                "scene_key": "dec-quiz",
                "scene_type": "quiz",
                "title": "Quick Check: Decimals & Money",
                "learning_objective": "Solve decimal addition and fraction-to-decimal equivalence",
                "narration_text": "Try these two quick decimal questions!",
                "content_json": {},
            },
        ],
        questions_spec=[
            {
                "scene_key": "dec-quiz",
                "question_type": "numerical",
                "concept_tag": "decimal_addition",
                "prompt_text": "A pencil costs ₹4.50 and an eraser costs ₹3.25. What is the total cost in rupees?",
                "correct_answer_json": {"value": 7.75, "tolerance": 0.01},
                "hints_json": ["Add whole rupees (4 + 3 = 7) and paise (50 + 25 = 75)."],
                "explanation_text": "₹4.50 + ₹3.25 = ₹7.75.",
            },
            {
                "scene_key": "dec-quiz",
                "question_type": "mcq",
                "concept_tag": "decimal_fraction_equivalence",
                "prompt_text": "Which decimal is equal to the fraction 1/2?",
                "options_json": [
                    {"id": "a", "label": "0.2"},
                    {"id": "b", "label": "0.5"},
                    {"id": "c", "label": "0.05"},
                    {"id": "d", "label": "1.2"},
                ],
                "correct_answer_json": {"selected_id": "b"},
                "hints_json": ["Convert 1/2 into tenths: 1/2 = 5/10."],
                "explanation_text": "1/2 = 5/10 = 0.5.",
            },
        ],
    )

    # ------------------------------------------------------------------
    # COURSE 2: Geometry, Perimeter, Area & 3D Solids (CBSE Class 5)
    # ------------------------------------------------------------------
    course_geom = _get_or_create_course(
        db,
        curriculum_id=cbse.id,
        subject_id=cbse_math_5.id,
        grade=5,
        title_en="Geometry, Area & 3D Solids Lab",
        title_ml="ജ്യാമിതി — ചുറ്റളവ്, പരപ്പളവ്, 3D രൂപങ്ങൾ",
        description="Master perimeter vs area formulas and manipulate interactive 3D cubes, cylinders, and cones.",
    )

    _create_lesson_if_missing(
        db,
        slug="sample-cbse-g5-perimeter-area",
        course_id=course_geom.id,
        subject_id=cbse_math_5.id,
        chapter_id=ch_geom.id,
        curriculum_id=cbse.id,
        title="Perimeter & Area of Rectangles and Squares",
        title_ml="ചതുരത്തിന്റെയും സമചതുരത്തിന്റെയും ചുറ്റളവും പരപ്പളവും",
        summary="Distinguish boundary distance (perimeter) from surface coverage (area) with school garden and tiling problems.",
        language="en",
        grade=5,
        difficulty="standard",
        estimated_minutes=14,
        learning_objectives=[
            "Calculate perimeter of rectangles and squares in linear units (cm, m)",
            "Calculate area in square units (sq cm, sq m)",
            "Decide whether a real-world problem needs perimeter or area",
        ],
        scenes_spec=[
            {
                "scene_key": "pa-intro",
                "scene_type": "introduction",
                "title": "Fencing vs Tiling a Courtyard",
                "learning_objective": "Contrast walking along the edge with covering the inside floor",
                "narration_text": "Imagine building a school vegetable garden. To buy wire fencing for the outer border, you measure perimeter. To buy grass turf to cover the ground inside, you measure area!",
                "content_json": {
                    "headline": "Border Length vs Inside Space",
                    "body": "Perimeter adds all outer sides together in metres or centimetres. Area counts how many unit squares fit flat inside the shape.",
                    "key_terms": [
                        {"term": "Perimeter", "meaning": "Total length around the outer boundary of a closed shape"},
                        {"term": "Area", "meaning": "Amount of flat surface enclosed inside the shape (square units)"},
                        {"term": "Unit Square", "meaning": "A 1 cm × 1 cm or 1 m × 1 m square used to measure area"},
                    ],
                },
            },
            {
                "scene_key": "pa-formula",
                "scene_type": "mathematics",
                "title": "Rectangle Formulas in Action",
                "learning_objective": "Apply P = 2(l + b) and A = l × b",
                "narration_text": "For a rectangular classroom 8 metres long and 5 metres wide, the perimeter is 2 times 8 plus 5, which equals 26 metres. The area is 8 times 5, which equals 40 square metres!",
                "content_json": {
                    "formula_latex": "P = 2(l + b) \\qquad A = l \\times b",
                    "steps": [
                        "Length l = 8 m and Breadth b = 5 m.",
                        "Perimeter P = 2 × (8 + 5) = 2 × 13 = 26 m.",
                        "Area A = 8 × 5 = 40 sq m.",
                    ],
                },
                "visual_actions_json": [
                    {
                        "action": "show_formula",
                        "latex": "P = 2(l + b), \\quad A = l \\times b",
                        "label": "Rectangle Perimeter & Area",
                        "steps": ["Add length and breadth, then double for perimeter", "Multiply length by breadth for area"],
                    }
                ],
            },
            {
                "scene_key": "pa-compare",
                "scene_type": "comparison",
                "title": "When Do We Use Perimeter vs Area?",
                "learning_objective": "Choose the right measurement for everyday problems",
                "narration_text": "Ask yourself: am I going around the outside edge, or am I covering the whole flat surface?",
                "content_json": {
                    "left_title": "Use Perimeter (m, cm)",
                    "left_points": [
                        "Putting a ribbon around a photo frame",
                        "Building a fence around a playground",
                        "Running one lap around a rectangular track",
                    ],
                    "right_title": "Use Area (sq m, sq cm)",
                    "right_points": [
                        "Painting a classroom wall",
                        "Laying square floor tiles in a room",
                        "Spreading a carpet across a hall",
                    ],
                },
            },
            {
                "scene_key": "pa-quiz",
                "scene_type": "quiz",
                "title": "Quick Check: Perimeter & Area",
                "learning_objective": "Calculate perimeter and area of a rectangle",
                "narration_text": "Solve these two quick measurement problems!",
                "content_json": {},
            },
        ],
        questions_spec=[
            {
                "scene_key": "pa-quiz",
                "question_type": "numerical",
                "concept_tag": "rectangle_area",
                "prompt_text": "A rectangular garden is 9 m long and 4 m wide. What is its area in square metres?",
                "correct_answer_json": {"value": 36, "tolerance": 0.01},
                "hints_json": ["Area of a rectangle = length × breadth."],
                "explanation_text": "Area = 9 m × 4 m = 36 square metres.",
            },
            {
                "scene_key": "pa-quiz",
                "question_type": "numerical",
                "concept_tag": "rectangle_perimeter",
                "prompt_text": "What is the perimeter in metres of the same 9 m by 4 m rectangular garden?",
                "correct_answer_json": {"value": 26, "tolerance": 0.01},
                "hints_json": ["Perimeter = 2 × (9 + 4)."],
                "explanation_text": "Perimeter = 2 × (9 + 4) = 2 × 13 = 26 metres.",
            },
        ],
    )

    _create_lesson_if_missing(
        db,
        slug="sample-cbse-g5-3d-solids",
        course_id=course_geom.id,
        subject_id=cbse_math_5.id,
        chapter_id=ch_geom.id,
        curriculum_id=cbse.id,
        title="3D Geometric Solids: Faces, Edges & Vertices",
        title_ml="3D ജ്യാമിതീയ രൂപങ്ങൾ — മുഖങ്ങൾ, വക്കുകൾ, മൂലകൾ",
        summary="Rotate interactive 3D cubes, cylinders, and cones to count flat faces, curved surfaces, edges, and vertices.",
        language="en",
        grade=5,
        difficulty="standard",
        estimated_minutes=12,
        learning_objectives=[
            "Differentiate 2D flat shapes from 3D solid objects",
            "Count the 6 faces, 12 edges, and 8 vertices of a cube in 3D",
            "Compare flat circular faces and curved surfaces on cylinders and cones",
        ],
        scenes_spec=[
            {
                "scene_key": "solids-intro",
                "scene_type": "introduction",
                "title": "Shapes You Can Hold in Your Hand",
                "learning_objective": "Identify length, breadth, and height in 3D solids",
                "narration_text": "A square drawn on paper is flat and two-dimensional. A wooden dice has length, width, and height—it takes up space in three dimensions!",
                "content_json": {
                    "headline": "Exploring Three Dimensions",
                    "body": "Every 3D solid is built from flat or curved faces, line edges where faces meet, and sharp corner points called vertices.",
                    "key_terms": [
                        {"term": "Face", "meaning": "A flat or curved surface on the outside of a 3D solid"},
                        {"term": "Edge", "meaning": "The line segment where two faces meet"},
                        {"term": "Vertex", "meaning": "A corner point where three or more edges meet"},
                    ],
                },
            },
            {
                "scene_key": "solids-3d",
                "scene_type": "interactive_3d",
                "title": "3D Geometry Lab: Cube, Cylinder & Cone",
                "learning_objective": "Inspect faces, curved surfaces, and vertices by rotating the 3D solids",
                "narration_text": "Drag to spin the 3D geometry lab! Tap the cube, cylinder, and cone to compare their flat bases and curved surfaces.",
                "content_json": {
                    "asset_id": "geometry-solids",
                    "caption": "Drag to rotate the cube, cylinder, and cone. Tap any solid to inspect its properties.",
                },
                "visual_actions_json": [
                    {
                        "action": "show_3d_scene",
                        "asset_id": "geometry-solids",
                        "focus_part": "cube",
                        "hidden_parts": [],
                        "show_labels": True,
                    }
                ],
            },
            {
                "scene_key": "solids-quiz",
                "scene_type": "quiz",
                "title": "Quick Check: 3D Solids",
                "learning_objective": "Verify faces, edges, and vertices of a cube and cylinder",
                "narration_text": "Count carefully and answer these two 3D shape questions!",
                "content_json": {},
            },
        ],
        questions_spec=[
            {
                "scene_key": "solids-quiz",
                "question_type": "numerical",
                "concept_tag": "cube_edges",
                "prompt_text": "How many edges does a cube have in total?",
                "correct_answer_json": {"value": 12, "tolerance": 0.01},
                "hints_json": ["Count 4 edges on the top square, 4 on the bottom square, and 4 vertical edges."],
                "explanation_text": "A cube has 4 top + 4 bottom + 4 vertical edges = 12 edges in total.",
            },
            {
                "scene_key": "solids-quiz",
                "question_type": "mcq",
                "concept_tag": "cylinder_properties",
                "prompt_text": "Which 3D solid has two flat circular bases joined by one curved surface?",
                "options_json": [
                    {"id": "a", "label": "Cube"},
                    {"id": "b", "label": "Cylinder"},
                    {"id": "c", "label": "Cone"},
                    {"id": "d", "label": "Sphere"},
                ],
                "correct_answer_json": {"selected_id": "b"},
                "hints_json": ["Think of the shape of a steel water bottle or chalk stick."],
                "explanation_text": "A cylinder has two parallel circular flat faces and one curved lateral surface.",
            },
        ],
    )

    # ------------------------------------------------------------------
    # COURSE 3: Factors, Multiples & Number Theory (CBSE Class 5)
    # ------------------------------------------------------------------
    course_num = _get_or_create_course(
        db,
        curriculum_id=cbse.id,
        subject_id=cbse_math_5.id,
        grade=5,
        title_en="Factors, Multiples & Prime Numbers",
        title_ml="ഘടകങ്ങളും ഗുണിതങ്ങളും അഭാജ്യസംഖ്യകളും",
        description="Build rock-solid number sense with factor trees, prime numbers, HCF, and LCM.",
    )

    _create_lesson_if_missing(
        db,
        slug="sample-cbse-g5-factors-multiples",
        course_id=course_num.id,
        subject_id=cbse_math_5.id,
        chapter_id=ch_factors.id,
        curriculum_id=cbse.id,
        title="Factors, Multiples & Prime Numbers",
        title_ml="ഘടകങ്ങൾ, ഗുണിതങ്ങൾ, അഭാജ്യസംഖ്യകൾ",
        summary="Discover how numbers break into equal factor pairs and why prime numbers are the building blocks of mathematics.",
        language="en",
        grade=5,
        difficulty="standard",
        estimated_minutes=12,
        learning_objectives=[
            "List all factor pairs of a whole number",
            "Distinguish prime numbers from composite numbers",
            "Find the Least Common Multiple (LCM) of two small numbers",
        ],
        scenes_spec=[
            {
                "scene_key": "fm-intro",
                "scene_type": "introduction",
                "title": "Arranging 12 Saplings in Equal Rows",
                "learning_objective": "Understand factors as exact divisors with zero remainder",
                "narration_text": "Suppose your class plants 12 mango saplings in equal rows. You can make 1 row of 12, 2 rows of 6, or 3 rows of 4. Every number that divides 12 cleanly with no leftovers is called a factor of 12!",
                "content_json": {
                    "headline": "Factors Divide In, Multiples Skip Out",
                    "body": "Factors of a number are always less than or equal to the number. Multiples go on forever like skip-counting on a number line.",
                    "key_terms": [
                        {"term": "Factor", "meaning": "A number that divides another number exactly with remainder 0"},
                        {"term": "Multiple", "meaning": "The result of multiplying a number by 1, 2, 3, 4, and so on"},
                        {"term": "Prime Number", "meaning": "A number greater than 1 with exactly two factors: 1 and itself"},
                    ],
                },
            },
            {
                "scene_key": "fm-formula",
                "scene_type": "mathematics",
                "title": "Factor Pairs & Finding LCM",
                "learning_objective": "Compute factor pairs of 12 and LCM of 4 and 6",
                "narration_text": "Check the multiples of 4: four, eight, twelve, sixteen. Check the multiples of 6: six, twelve, eighteen. The very first number that appears in both lists is 12—that is the Least Common Multiple!",
                "content_json": {
                    "formula_latex": "12 = 1 \\times 12 = 2 \\times 6 = 3 \\times 4 \\qquad \\operatorname{LCM}(4, 6) = 12",
                    "steps": [
                        "Factors of 12 are 1, 2, 3, 4, 6, and 12.",
                        "Multiples of 4: 4, 8, 12, 16, 20...",
                        "Multiples of 6: 6, 12, 18, 24... First match is 12!",
                    ],
                },
            },
            {
                "scene_key": "fm-quiz",
                "scene_type": "quiz",
                "title": "Quick Check: Factors & Primes",
                "learning_objective": "Verify prime number recognition and LCM calculation",
                "narration_text": "Let us check your number-theory sharpness with two quick questions!",
                "content_json": {},
            },
        ],
        questions_spec=[
            {
                "scene_key": "fm-quiz",
                "question_type": "numerical",
                "concept_tag": "lcm_calculation",
                "prompt_text": "What is the Least Common Multiple (LCM) of 4 and 6?",
                "correct_answer_json": {"value": 12, "tolerance": 0.01},
                "hints_json": ["List multiples of 4 (4, 8, 12...) and multiples of 6 (6, 12...)."],
                "explanation_text": "12 is the smallest positive multiple shared by both 4 and 6.",
            },
            {
                "scene_key": "fm-quiz",
                "question_type": "true_false",
                "concept_tag": "prime_numbers",
                "prompt_text": "True or False: 2 is the smallest prime number.",
                "options_json": [{"id": "true", "label": "True"}, {"id": "false", "label": "False"}],
                "correct_answer_json": {"value": True},
                "hints_json": ["Does 2 have exactly two factors: 1 and 2?"],
                "explanation_text": "Yes! 2 has exactly two factors (1 and 2) and is the only even prime number.",
            },
        ],
    )

    # ------------------------------------------------------------------
    # COURSE 4: Kerala SCERT Class 5 Mathematics (Malayalam)
    # ------------------------------------------------------------------
    course_kl_math = _get_or_create_course(
        db,
        curriculum_id=kerala.id,
        subject_id=kerala_math_5.id,
        grade=5,
        title_en="Kerala SCERT Class 5 Mathematics (Malayalam)",
        title_ml="കേരള സിലബസ് ക്ലാസ് 5 ഗണിതം — ഭിന്നസംഖ്യകളും രൂപങ്ങളും",
        description="Interactive Malayalam mathematics course covering fractions, visual bars, and 3D geometric solids.",
    )

    _create_lesson_if_missing(
        db,
        slug="sample-kerala-g5-fractions-ml",
        course_id=course_kl_math.id,
        subject_id=kerala_math_5.id,
        chapter_id=ch_kl_math.id,
        curriculum_id=kerala.id,
        title="ഭിന്നസംഖ്യകളും തുല്യഭാഗങ്ങളും (Fractions in Malayalam)",
        title_ml="ഭിന്നസംഖ്യകളും തുല്യഭാഗങ്ങളും",
        summary="അംശം, ഛേദം, തുല്യ ഭിന്നസംഖ്യകൾ എന്നിവ ചിത്രങ്ങളിലൂടെയും ഉദാഹരണങ്ങളിലൂടെയും മലയാളത്തിൽ പഠിക്കാം.",
        language="ml",
        grade=5,
        difficulty="standard",
        estimated_minutes=14,
        learning_objectives=[
            "അംശവും (Numerator) ഛേദവും (Denominator) തിരിച്ചറിയുക",
            "1/2, 2/4, 4/8 എന്നിവ തുല്യ ഭിന്നസംഖ്യകളാണെന്ന് കണ്ടെത്തുക",
            "ദൈനംദിന ഉദാഹരണങ്ങളിൽ ഭിന്നസംഖ്യകൾ പ്രയോഗിക്കുക",
        ],
        scenes_spec=[
            {
                "scene_key": "ml-frac-intro",
                "scene_type": "introduction",
                "title": "തുല്യഭാഗങ്ങളായി പങ്കിടാം",
                "learning_objective": "ഭിന്നസംഖ്യ എന്നാൽ ഒരു പൂർണ്ണവസ്തുവിന്റെ തുല്യഭാഗങ്ങളാണെന്ന് മനസ്സിലാക്കുക",
                "narration_text": "ഒരു അപ്പം രണ്ട് തുല്യ ഭാഗങ്ങളായി മുറിച്ച് അതിൽ ഒരെണ്ണം എടുത്താൽ അത് അര അഥവാ ഒന്നേ ബൈ രണ്ട് ആണ്. നാല് തുല്യ ഭാഗങ്ങളിൽ രണ്ടെണ്ണം എടുത്താലും അതേ അളവ് തന്നെയാണ് ലഭിക്കുന്നത്!",
                "content_json": {
                    "headline": "ഭാഗങ്ങളും പൂർണ്ണവും — ഭിന്നസംഖ്യകൾ",
                    "body": "ഒരു വസ്തുവിനെ തുല്യഭാഗങ്ങളായി വിഭജിക്കുമ്പോൾ ആകെ ഭാഗങ്ങളുടെ എണ്ണം ഛേദവും തിരഞ്ഞെടുത്ത ഭാഗങ്ങളുടെ എണ്ണം അംശവുമാണ്.",
                    "key_terms": [
                        {"term": "അംശം (Numerator)", "meaning": "മുകളിലെ സംഖ്യ — തിരഞ്ഞെടുത്ത തുല്യഭാഗങ്ങളുടെ എണ്ണം"},
                        {"term": "ഛേദം (Denominator)", "meaning": "താഴത്തെ സംഖ്യ — ആകെ തുല്യഭാഗങ്ങളുടെ എണ്ണം"},
                        {"term": "തുല്യ ഭിന്നസംഖ്യകൾ", "meaning": "വ്യത്യസ്ത സംഖ്യകളാണെങ്കിലും ഒരേ അളവ് കാണിക്കുന്ന ഭിന്നസംഖ്യകൾ (1/2 = 2/4)"},
                    ],
                },
                "visual_actions_json": [
                    {
                        "action": "show_diagram",
                        "diagram_id": "fraction-bars",
                        "title": "തുല്യ ഭിന്നസംഖ്യാ ബാർ (1/2 = 2/4 = 4/8)",
                        "visible_layers": ["half", "quarters", "eighths"],
                    }
                ],
            },
            {
                "scene_key": "ml-frac-math",
                "scene_type": "mathematics",
                "title": "തുല്യ ഭിന്നസംഖ്യകൾ കണ്ടെത്തുന്ന വിധം",
                "learning_objective": "അംശത്തെയും ഛേദത്തെയും ഒരേ സംഖ്യ കൊണ്ട് ഗുണിച്ച് തുല്യ ഭിന്നസംഖ്യ ഉണ്ടാക്കുക",
                "narration_text": "ഒരു ഭിന്നസംഖ്യയുടെ അംശത്തെയും ഛേദത്തെയും ഒരേ സംഖ്യ കൊണ്ട് ഗുണിച്ചാൽ തുല്യ ഭിന്നസംഖ്യ ലഭിക്കും. ഉദാഹരണത്തിന്, ഒന്നേ ബൈ രണ്ടിനെ രണ്ടുകൊണ്ട് ഗുണിച്ചാൽ രണ്ടേ ബൈ നാല് ലഭിക്കും.",
                "content_json": {
                    "formula_latex": "\\frac{1}{2} = \\frac{1 \\times 2}{2 \\times 2} = \\frac{2}{4} = \\frac{4}{8}",
                    "steps": [
                        "1/2 എന്നതിലെ അംശം 1, ഛേദം 2.",
                        "രണ്ടിനെയും 2 കൊണ്ട് ഗുണിച്ചാൽ 2/4 ലഭിക്കും.",
                        "വീണ്ടും 2 കൊണ്ട് ഗുണിച്ചാൽ 4/8 ലഭിക്കും — എല്ലാം ഒരേ പകുതിയാണ്!",
                    ],
                },
            },
            {
                "scene_key": "ml-frac-quiz",
                "scene_type": "quiz",
                "title": "ചോദ്യോത്തരം — ഭിന്നസംഖ്യകൾ",
                "learning_objective": "തുല്യ ഭിന്നസംഖ്യ തിരിച്ചറിയുക",
                "narration_text": "താഴെ പറയുന്ന ഗണിത ചോദ്യത്തിന് ശരിയായ ഉത്തരം തിരഞ്ഞെടുക്കൂ.",
                "content_json": {},
            },
        ],
        questions_spec=[
            {
                "scene_key": "ml-frac-quiz",
                "question_type": "mcq",
                "concept_tag": "equivalent_fractions_ml",
                "prompt_text": "1/2 എന്ന ഭിന്നസംഖ്യയ്ക്ക് തുല്യമായ ഭിന്നസംഖ്യ ഏതാണ്?",
                "options_json": [
                    {"id": "a", "label": "1/4"},
                    {"id": "b", "label": "3/6"},
                    {"id": "c", "label": "2/5"},
                    {"id": "d", "label": "3/4"},
                ],
                "correct_answer_json": {"selected_id": "b"},
                "hints_json": ["അംശവും ഛേദവും 3 കൊണ്ട് ഗുണിച്ചു നോക്കൂ: (1×3)/(2×3)."],
                "explanation_text": "1/2 ലെ അംശത്തെയും ഛേദത്തെയും 3 കൊണ്ട് ഗുണിച്ചാൽ 3/6 ലഭിക്കും. അതിനാൽ 1/2 = 3/6.",
            }
        ],
    )

    _create_lesson_if_missing(
        db,
        slug="sample-kerala-g5-3d-shapes-ml",
        course_id=course_kl_math.id,
        subject_id=kerala_math_5.id,
        chapter_id=ch_kl_math.id,
        curriculum_id=kerala.id,
        title="3D ജ്യാമിതീയ രൂപങ്ങൾ — സമചതുരക്കട്ടയും സ്തൂപികയും",
        title_ml="3D ജ്യാമിതീയ രൂപങ്ങൾ — സമചതുരക്കട്ടയും സ്തൂപികയും",
        summary="3D സമചതുരക്കട്ട, വൃത്തസ്തംഭം, വൃത്തസ്തൂപിക എന്നിവ തിരിച്ച് നോക്കി മുഖങ്ങളും വക്കുകളും മലയാളത്തിൽ പഠിക്കാം.",
        language="ml",
        grade=5,
        difficulty="standard",
        estimated_minutes=12,
        learning_objectives=[
            "സമചതുരക്കട്ടയുടെ മുഖങ്ങൾ, വക്കുകൾ, മൂലകൾ തിരിച്ചറിയുക",
            "വൃത്തസ്തംഭവും വൃത്തസ്തൂപികയും 3D മാതൃകയിൽ താരതമ്യം ചെയ്യുക",
        ],
        scenes_spec=[
            {
                "scene_key": "ml-3d-intro",
                "scene_type": "interactive_3d",
                "title": "3D ഗണിത ലാബ് — രൂപങ്ങൾ തിരിച്ച് നോക്കൂ",
                "learning_objective": "3D ജ്യാമിതീയ രൂപങ്ങളുടെ പ്രത്യേകതകൾ നിരീക്ഷിക്കുക",
                "narration_text": "ഈ 3D ഗണിത ലാബിൽ സമചതുരക്കട്ട, വൃത്തസ്തംഭം, വൃത്തസ്തൂപിക എന്നിവ വിരൽ കൊണ്ട് തിരിച്ച് നോക്കൂ! സമചതുരക്കട്ടയ്ക്ക് ആറ് സമചതുര മുഖങ്ങളാണുള്ളത്.",
                "content_json": {
                    "asset_id": "geometry-solids",
                    "caption": "3D രൂപങ്ങൾ തിരിച്ച് ഓരോന്നിന്റെയും മുഖങ്ങളും മൂലകളും പരിശോധിക്കൂ.",
                },
                "visual_actions_json": [
                    {
                        "action": "show_3d_scene",
                        "asset_id": "geometry-solids",
                        "focus_part": "cube",
                        "hidden_parts": [],
                        "show_labels": True,
                    }
                ],
            },
            {
                "scene_key": "ml-3d-quiz",
                "scene_type": "quiz",
                "title": "ചോദ്യോത്തരം — 3D രൂപങ്ങൾ",
                "learning_objective": "സമചതുരക്കട്ടയുടെ മുഖങ്ങളുടെ എണ്ണം പരിശോധിക്കുക",
                "narration_text": "ശരിയായ ഉത്തരം തിരഞ്ഞെടുക്കൂ.",
                "content_json": {},
            },
        ],
        questions_spec=[
            {
                "scene_key": "ml-3d-quiz",
                "question_type": "numerical",
                "concept_tag": "cube_faces_ml",
                "prompt_text": "ഒരു സമചതുരക്കട്ടയ്ക്ക് (Cube) ആകെ എത്ര സമചതുര മുഖങ്ങൾ (Faces) ഉണ്ട്?",
                "correct_answer_json": {"value": 6, "tolerance": 0.01},
                "hints_json": ["ഒരു പകിടയിൽ (Dice) എത്ര വശങ്ങളാണ് ഉള്ളത്?"],
                "explanation_text": "ഒരു സമചതുരക്കട്ടയ്ക്ക് 6 സമചതുര മുഖങ്ങൾ ഉണ്ട്.",
            }
        ],
    )

    db.commit()
