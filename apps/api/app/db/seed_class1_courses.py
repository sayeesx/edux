"""Idempotent Class 1 (1st Standard) interactive courses & lessons seeder.

Creates engaging, age-appropriate (ages 6-7) NCERT/CBSE & Kerala SCERT Class 1 courses:
  1. CBSE Class 1 Mathematics — Numbers 1-10, Addition & 3D Shapes Around Us (2 interactive lessons)
  2. CBSE Class 1 English — Vowel Friends (A, E, I, O, U) & Magic Words (LSRW animated dialogue + phonics)
  3. CBSE Class 1 EVS / Science — Parts of a Plant & How Seeds Grow (interactive diagram + 3D lab)
  4. Kerala SCERT Class 1 (മലയാളം) — ഒന്നുമുതൽ പത്തുവരെ എണ്ണാം & സസ്യങ്ങളെ അറിയാം (native Malayalam)
"""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.seed_maths_courses import (
    _create_lesson_if_missing,
    _get_or_create_chapter,
    _get_or_create_course,
)
from app.models.entities import Curriculum, Subject


def _get_or_create_subject(
    db: Session,
    *,
    curriculum_id,
    code: str,
    grade: int,
    name_en: str,
    name_ml: str,
    icon_key: str,
    color_token: str,
) -> Subject:
    existing = db.scalar(select(Subject).where(Subject.code == code))
    if existing:
        return existing
    subj = Subject(
        curriculum_id=curriculum_id,
        code=code,
        grade=grade,
        name_en=name_en,
        name_ml=name_ml,
        icon_key=icon_key,
        color_token=color_token,
    )
    db.add(subj)
    db.flush()
    return subj


def seed_class1_courses(db: Session) -> None:
    cbse = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE"))
    kerala = db.scalar(select(Curriculum).where(Curriculum.code == "KERALA_STATE"))
    if not cbse:
        return

    # -------------------------------------------------------------------------
    # 1. CBSE CLASS 1 MATHEMATICS
    # -------------------------------------------------------------------------
    math1 = _get_or_create_subject(
        db,
        curriculum_id=cbse.id,
        code="CBSE-MATH-1",
        grade=1,
        name_en="Class 1 Mathematics",
        name_ml="ക്ലാസ് 1 ഗണിതം",
        icon_key="calculator",
        color_token="amber",
    )

    ch_math1 = _get_or_create_chapter(
        db,
        subject_id=math1.id,
        order_index=1,
        title_en="Numbers 1 to 10, Simple Addition & Shapes Around Us",
        title_ml="1 മുതൽ 10 വരെയുള്ള സംഖ്യകളും രൂപങ്ങളും",
        summary_en="Build joyful number sense with visual counting, making tens, number lines, and real-world 3D shapes.",
        summary_ml="ചിത്രങ്ങളിലൂടെയും 3D രൂപങ്ങളിലൂടെയും എണ്ണലും കൂട്ടലും പഠിക്കാം.",
        approved_facts=[
            {"fact": "Counting pairs each object with one number in order: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10."},
            {"fact": "Addition means putting two groups together to find the total (for example, 3 + 2 = 5 and 5 + 5 = 10)."},
            {"fact": "A number line helps us count forward when adding and compare which number is bigger."},
            {"fact": "A cube has 6 flat square faces like a game die; a cylinder rolls smoothly like a water bottle; a cone has 1 flat circular base and 1 sharp tip like a party hat."},
        ],
    )

    course_math1 = _get_or_create_course(
        db,
        curriculum_id=cbse.id,
        subject_id=math1.id,
        grade=1,
        title_en="Class 1 Maths Adventure: Numbers, Addition & 3D Shapes",
        title_ml="ക്ലാസ് 1 ഗണിത യാത്ര: സംഖ്യകൾ, കൂട്ടൽ & 3D രൂപങ്ങൾ",
        description=(
            "A playful, visual Class 1 Mathematics course designed for 1st Standard learners. "
            "Count everyday objects, master simple addition on the number line, and spin real 3D shapes!"
        ),
    )

    _create_lesson_if_missing(
        db,
        slug="class1-math-counting-and-addition",
        course_id=course_math1.id,
        subject_id=math1.id,
        chapter_id=ch_math1.id,
        curriculum_id=cbse.id,
        title="Counting 1 to 10 & Fun Addition",
        title_ml="1 മുതൽ 10 വരെ എണ്ണലും ലളിതമായ കൂട്ടലും",
        summary="Count mangoes, hop forward on the number line, and solve friendly addition puzzles up to 10.",
        language="en",
        grade=1,
        difficulty="foundation",
        estimated_minutes=10,
        learning_objectives=[
            "Count objects accurately from 1 to 10",
            "Combine two small groups to add numbers up to 10",
            "Use a number line to hop forward and check addition answers",
        ],
        scenes_spec=[
            {
                "scene_key": "c1-math-intro",
                "scene_type": "introduction",
                "title": "Welcome to Number Land!",
                "learning_objective": "Recognize how we use numbers every single day.",
                "narration_text": (
                    "Hello, young explorer! Welcome to Class 1 Maths Adventure! "
                    "Numbers are everywhere around us — on our fingers, on clock faces, and in our fruit basket. "
                    "Today we are going to count from 1 to 10 and discover the magic of putting numbers together!"
                ),
                "content_json": {
                    "headline": "Count, Hop & Add with Confidence!",
                    "body": "Use your fingers, bright mangoes, and the number line to see how numbers grow.",
                    "highlights": [
                        "5 fingers on one hand + 5 fingers on the other hand = 10!",
                        "Adding means putting two groups together to find the total.",
                        "Zero (0) means there are none in the basket.",
                    ],
                },
                "visual_actions_json": [],
            },
            {
                "scene_key": "c1-math-number-line",
                "scene_type": "diagram",
                "title": "Hop Along the Number Line!",
                "learning_objective": "Explore how numbers sit in order on a number line.",
                "narration_text": (
                    "Look at our interactive number line! Every time we take one hop to the right, the number gets bigger by 1. "
                    "Tap any point on the board to zoom in and see how zero, half, and one line up."
                ),
                "content_json": {
                    "diagram_id": "number-line",
                    "body": "Tap a number point to inspect its position on the number line.",
                },
                "visual_actions_json": [
                    {"action": "show_diagram", "diagram_id": "number-line", "title": "Interactive Number Line", "visible_layers": []}
                ],
            },
            {
                "scene_key": "c1-math-addition-steps",
                "scene_type": "mathematics",
                "title": "Putting Groups Together: 3 + 2 = 5",
                "learning_objective": "Add two single-digit numbers step by step.",
                "narration_text": (
                    "Imagine you have 3 sweet mangoes in your left hand, and your friend gives you 2 more mangoes! "
                    "Start at 3, then count forward two hops: 4, 5! So 3 plus 2 equals 5!"
                ),
                "content_json": {
                    "formula_latex": "3 + 2 = 5 \\quad\\text{and}\\quad 5 + 5 = 10",
                    "label": "Simple Addition Magic",
                    "steps": [
                        "Start with the first group: 3 mangoes.",
                        "Count on 2 more hops: 4... 5!",
                        "Total together = 5 mangoes!",
                        "Bonus friend pair: 5 + 5 makes a full 10!",
                    ],
                },
                "visual_actions_json": [
                    {
                        "action": "show_formula",
                        "latex": "3 + 2 = 5",
                        "label": "Adding Two Groups",
                        "steps": ["Start at 3", "Hop 2 forward: 4, 5", "Answer = 5"],
                    }
                ],
            },
            {
                "scene_key": "c1-math-quiz",
                "scene_type": "quiz",
                "title": "Star Counter Quick Check!",
                "learning_objective": "Verify counting and simple addition up to 10.",
                "narration_text": "Your turn, superstar! Let's solve two quick and fun addition puzzles.",
                "content_json": {"body": "Pick the right answer to earn your Class 1 Maths Star!"},
                "visual_actions_json": [],
            },
        ],
        questions_spec=[
            {
                "scene_key": "c1-math-quiz",
                "question_type": "mcq",
                "concept_tag": "class1_addition_within_10",
                "prompt_text": "Maya has 4 red apples and 3 green apples. How many apples does she have altogether?",
                "options_json": {
                    "choices": [
                        {"id": "a", "text": "6 apples"},
                        {"id": "b", "text": "7 apples"},
                        {"id": "c", "text": "8 apples"},
                    ]
                },
                "correct_answer_json": {"choice_id": "b"},
                "hint_text": "Start at 4 and count 3 fingers forward: 5, 6, ...!",
                "explanation_text": "Awesome! Starting from 4 and counting 3 more gives 5, 6, 7. So 4 + 3 = 7 apples!",
            },
            {
                "scene_key": "c1-math-quiz",
                "question_type": "mcq",
                "concept_tag": "class1_making_ten",
                "prompt_text": "Which pair of numbers adds up to make 10?",
                "options_json": {
                    "choices": [
                        {"id": "a", "text": "5 + 5"},
                        {"id": "b", "text": "4 + 4"},
                        {"id": "c", "text": "3 + 5"},
                    ]
                },
                "correct_answer_json": {"choice_id": "a"},
                "hint_text": "Count all the fingers on both of your hands!",
                "explanation_text": "Yes! 5 fingers on one hand plus 5 fingers on the other hand make 10!",
            },
        ],
    )

    _create_lesson_if_missing(
        db,
        slug="class1-math-3d-shapes-around-us",
        course_id=course_math1.id,
        subject_id=math1.id,
        chapter_id=ch_math1.id,
        curriculum_id=cbse.id,
        title="3D Shapes Around Us: Cube, Cylinder & Cone",
        title_ml="നമുക്ക് ചുറ്റുമുള്ള 3D രൂപങ്ങൾ",
        summary="Spin, zoom, and explore real 3D cubes, cylinders, and cones—and match them to everyday toys and objects!",
        language="en",
        grade=1,
        difficulty="foundation",
        estimated_minutes=10,
        learning_objectives=[
            "Identify Cube, Cylinder, and Cone in 3D space",
            "Tell which shapes can roll and which shapes can slide and stack",
            "Spot 3D shapes in everyday home and classroom objects",
        ],
        scenes_spec=[
            {
                "scene_key": "c1-shapes-intro",
                "scene_type": "introduction",
                "title": "Spot the Shapes in Your Room!",
                "learning_objective": "Connect 3D solids to familiar toys and objects.",
                "narration_text": (
                    "Look around your room! A game die is a Cube, your water bottle is a Cylinder, "
                    "and a birthday party hat is a Cone! Let's jump into our interactive 3D Shape Lab and spin them!"
                ),
                "content_json": {
                    "headline": "Every Toy Has a Secret 3D Shape!",
                    "body": "Some 3D shapes have flat sides that stack neatly, while round shapes love to roll!",
                    "highlights": [
                        "Cube: 6 flat square faces — great for stacking like blocks!",
                        "Cylinder: 2 flat circle ends + 1 curved middle — it can both stack and roll!",
                        "Cone: 1 flat circle bottom + 1 pointy tip — just like an ice-cream cone!",
                    ],
                },
                "visual_actions_json": [],
            },
            {
                "scene_key": "c1-shapes-3d-lab",
                "scene_type": "interactive_3d",
                "title": "Spin & Explore Real 3D Solids!",
                "learning_objective": "Interact with 3D Cube, Cylinder, and Cone models.",
                "narration_text": (
                    "Drag with your finger or mouse to spin our 3D shapes! "
                    "Tap the Cube, Cylinder, or Cone—or press Explode to see them float apart in 3D!"
                ),
                "content_json": {
                    "asset_id": "geometry-solids",
                    "body": "Rotate, zoom, and tap each 3D solid to learn its special superpower.",
                },
                "visual_actions_json": [
                    {"action": "show_3d_scene", "asset_id": "geometry-solids", "focus_part": "cube", "hidden_parts": [], "show_labels": True}
                ],
            },
            {
                "scene_key": "c1-shapes-quiz",
                "scene_type": "quiz",
                "title": "3D Shape Detective Check!",
                "learning_objective": "Match real-world objects to their 3D geometric solid.",
                "narration_text": "Time to be a Shape Detective! Pick the right 3D shape below.",
                "content_json": {"body": "Match each everyday object to its 3D shape."},
                "visual_actions_json": [],
            },
        ],
        questions_spec=[
            {
                "scene_key": "c1-shapes-quiz",
                "question_type": "mcq",
                "concept_tag": "class1_3d_shapes",
                "prompt_text": "Which 3D shape looks just like a birthday party hat or an ice-cream cone?",
                "options_json": {
                    "choices": [
                        {"id": "a", "text": "Cube"},
                        {"id": "b", "text": "Cone"},
                        {"id": "c", "text": "Cylinder"},
                    ]
                },
                "correct_answer_json": {"choice_id": "b"},
                "hint_text": "Think of a shape with one round bottom and one pointy tip at the top!",
                "explanation_text": "Brilliant! A Cone has one circular base and tapers smoothly to a pointy tip!",
            },
            {
                "scene_key": "c1-shapes-quiz",
                "question_type": "mcq",
                "concept_tag": "class1_3d_shapes_cube",
                "prompt_text": "How many flat square faces does a Cube (like a board-game die) have?",
                "options_json": {
                    "choices": [
                        {"id": "a", "text": "4 faces"},
                        {"id": "b", "text": "6 faces"},
                        {"id": "c", "text": "2 faces"},
                    ]
                },
                "correct_answer_json": {"choice_id": "b"},
                "hint_text": "Think of the numbers 1 to 6 printed on a game die!",
                "explanation_text": "Spot on! Every cube has 6 equal flat square faces!",
            },
        ],
    )

    # -------------------------------------------------------------------------
    # 2. CBSE CLASS 1 ENGLISH PHONICS & HAPPY SPEAKING
    # -------------------------------------------------------------------------
    eng1 = _get_or_create_subject(
        db,
        curriculum_id=cbse.id,
        code="CBSE-ENG-1",
        grade=1,
        name_en="Class 1 English",
        name_ml="ക്ലാസ് 1 ഇംഗ്ലീഷ്",
        icon_key="book-open",
        color_token="emerald",
    )

    ch_eng1 = _get_or_create_chapter(
        db,
        subject_id=eng1.id,
        order_index=1,
        title_en="Vowel Friends (A, E, I, O, U) & Magic Polite Words",
        title_ml="സ്വരാക്ഷരങ്ങളും നല്ല വാക്കുകളും",
        summary_en="Listen, speak, and read short vowel sounds and joyful everyday polite sentences.",
        summary_ml="ഇംഗ്ലീഷ് അക്ഷരശബ്ദങ്ങളും മര്യാദയുള്ള വാക്കുകളും രസകരമായി പഠിക്കാം.",
        approved_facts=[
            {"fact": "The 5 English vowels are A, E, I, O, and U."},
            {"fact": "Short vowel examples: A as in Apple, E as in Elephant, I as in Igloo, O as in Orange, U as in Umbrella."},
            {"fact": "Polite magic words like 'Please', 'Thank you', 'Sorry', and 'Good morning' make everyone smile."},
        ],
    )

    course_eng1 = _get_or_create_course(
        db,
        curriculum_id=cbse.id,
        subject_id=eng1.id,
        grade=1,
        title_en="Class 1 English: Phonics Friends & Happy Speaking",
        title_ml="ക്ലാസ് 1 ഇംഗ്ലീഷ്: ഫോണിക്സും സംസാരവും",
        description=(
            "An engaging Class 1 English adventure with animated classroom dialogues, crisp phonics cards, "
            "and friendly speaking practice powered by studio voice."
        ),
    )

    _create_lesson_if_missing(
        db,
        slug="class1-eng-vowels-and-magic-words",
        course_id=course_eng1.id,
        subject_id=eng1.id,
        chapter_id=ch_eng1.id,
        curriculum_id=cbse.id,
        title="Vowel Friends (A, E, I, O, U) & Magic Words",
        title_ml="സ്വരാക്ഷര കൂട്ടുകാരും മാജിക് വാക്കുകളും",
        summary="Meet the 5 Vowel Friends, practice clear phonics sounds, and learn the 4 magic polite words in a live classroom story.",
        language="en",
        grade=1,
        difficulty="foundation",
        estimated_minutes=10,
        learning_objectives=[
            "Recognize and pronounce the 5 vowels: A, E, I, O, U",
            "Match short vowel sounds to everyday words (Apple, Elephant, Igloo, Orange, Umbrella)",
            "Use polite magic words ('Good morning', 'Please', 'Thank you') in daily conversations",
        ],
        scenes_spec=[
            {
                "scene_key": "c1-eng-dialogue",
                "scene_type": "introduction",
                "title": "Sunny Morning in Class 1!",
                "learning_objective": "Hear how polite magic words brighten our classroom.",
                "narration_text": (
                    "Good morning, Class 1! Listen to little Maya and Leo talking to their teacher Ms. Ananya. "
                    "Notice the magic words 'Good morning', 'Please', and 'Thank you'!"
                ),
                "content_json": {
                    "headline": "The Magic Words Story",
                    "body": "Watch how friendly words make school happy for everyone.",
                    "lsrw_focus": ["Listening", "Speaking"],
                    "dialogue_storyboard": {
                        "setting": "classroom",
                        "title": "Magic Words in Class 1",
                        "lines": [
                            {"speaker": "Maya", "role": "student_f", "side": "left", "text": "Good morning, Teacher! May I come in, please?", "hint_ml": "സുപ്രഭാതം ടീച്ചർ! ഞാൻ അകത്ത് വന്നോട്ടെ?"},
                            {"speaker": "Ms. Ananya", "role": "teacher", "side": "right", "text": "Good morning, Maya! Yes, welcome to Class 1!", "hint_ml": "സുപ്രഭാതം മായ! ക്ലാസ് ഒന്നിലേക്ക് സ്വാഗതം!"},
                            {"speaker": "Leo", "role": "student_m", "side": "left", "text": "Maya, here is a bright red crayon for your drawing!", "hint_ml": "മായ, നിന്റെ ചിത്രത്തിന് ഒരു ചുവന്ന ക്രയോൺ ഇതാ!"},
                            {"speaker": "Maya", "role": "student_f", "side": "left", "text": "Thank you so much, Leo! You are a kind friend.", "hint_ml": "വളരെ നന്ദി ലിയോ!"},
                        ],
                    },
                },
                "visual_actions_json": [],
            },
            {
                "scene_key": "c1-eng-phonics",
                "scene_type": "concept",
                "title": "Meet the 5 Vowel Friends: A, E, I, O, U!",
                "learning_objective": "Sound out each of the 5 English vowels with fun picture words.",
                "narration_text": (
                    "In the English alphabet, 5 special letters are called Vowels: A, E, I, O, and U! "
                    "Say them out loud with me: A for Apple, E for Elephant, I for Igloo, O for Orange, and U for Umbrella!"
                ),
                "content_json": {
                    "headline": "The 5 Vowel Friends",
                    "body": "Tap or say each vowel sound aloud with your teacher!",
                    "phonetic_cards": [
                        {"word": "A — Apple", "phonetic": "/æp-əl/", "meaning_ml": "ആപ്പിൾ", "example": "A crisp red Apple."},
                        {"word": "E — Elephant", "phonetic": "/el-ɪ-fənt/", "meaning_ml": "ആന", "example": "A gentle big Elephant."},
                        {"word": "I — Igloo", "phonetic": "/ɪg-luː/", "meaning_ml": "മഞ്ഞുവീട്", "example": "A cozy snow Igloo."},
                        {"word": "O — Orange", "phonetic": "/ɒr-ɪndʒ/", "meaning_ml": "ഓറഞ്ച്", "example": "A juicy sweet Orange."},
                        {"word": "U — Umbrella", "phonetic": "/ʌm-brel-ə/", "meaning_ml": "കുട", "example": "A colorful rain Umbrella."},
                    ],
                },
                "visual_actions_json": [],
            },
            {
                "scene_key": "c1-eng-quiz",
                "scene_type": "quiz",
                "title": "Phonics & Magic Words Check!",
                "learning_objective": "Identify vowels and polite phrases.",
                "narration_text": "Let's play a quick game to test our Vowel Friends and Magic Words!",
                "content_json": {"body": "Choose the best answer below."},
                "visual_actions_json": [],
            },
        ],
        questions_spec=[
            {
                "scene_key": "c1-eng-quiz",
                "question_type": "mcq",
                "concept_tag": "class1_vowels",
                "prompt_text": "Which group lists all 5 English Vowel Friends?",
                "options_json": {
                    "choices": [
                        {"id": "a", "text": "A, E, I, O, U"},
                        {"id": "b", "text": "B, C, D, F, G"},
                        {"id": "c", "text": "A, B, C, D, E"},
                    ]
                },
                "correct_answer_json": {"choice_id": "a"},
                "hint_text": "Remember: Apple, Elephant, Igloo, Orange, Umbrella!",
                "explanation_text": "Woohoo! A, E, I, O, and U are the 5 English vowels!",
            },
            {
                "scene_key": "c1-eng-quiz",
                "question_type": "mcq",
                "concept_tag": "class1_magic_words",
                "prompt_text": "When a friend shares their pencil with you, what magic word should you say?",
                "options_json": {
                    "choices": [
                        {"id": "a", "text": "Thank you!"},
                        {"id": "b", "text": "Goodbye!"},
                        {"id": "c", "text": "Good night!"},
                    ]
                },
                "correct_answer_json": {"choice_id": "a"},
                "hint_text": "It shows you are happy and grateful for their kindness!",
                "explanation_text": "Wonderful! Saying 'Thank you!' shows kindness and good manners.",
            },
        ],
    )

    # -------------------------------------------------------------------------
    # 3. CBSE CLASS 1 EVS / SCIENCE: MY WONDERFUL WORLD
    # -------------------------------------------------------------------------
    evs1 = _get_or_create_subject(
        db,
        curriculum_id=cbse.id,
        code="CBSE-EVS-1",
        grade=1,
        name_en="Class 1 EVS & Nature",
        name_ml="ക്ലാസ് 1 പരിസര പഠനം",
        icon_key="sprout",
        color_token="teal",
    )

    ch_evs1 = _get_or_create_chapter(
        db,
        subject_id=evs1.id,
        order_index=1,
        title_en="Green Plants Around Us & How Seeds Grow",
        title_ml="നമുക്ക് ചുറ്റുമുള്ള സസ്യങ്ങൾ",
        summary_en="Discover roots, stems, leaves, and flowers—and what every little plant needs to grow tall.",
        summary_ml="വേര്, തണ്ട്, ഇല, പൂവ് എന്നിവയുടെ ധർമ്മം രസകരമായി അറിയാം.",
        approved_facts=[
            {"fact": "Roots grow underground to hold the plant firmly and drink water from the soil."},
            {"fact": "The stem carries water up from the roots to the leaves and flowers."},
            {"fact": "Green leaves make food for the plant using sunlight, air, and water."},
            {"fact": "Plants are living things: they need sunlight, water, air, and soil to grow."},
        ],
    )

    course_evs1 = _get_or_create_course(
        db,
        curriculum_id=cbse.id,
        subject_id=evs1.id,
        grade=1,
        title_en="Class 1 Wonderful World: Plants, Nature & Living Things",
        title_ml="ക്ലാസ് 1 പ്രകൃതി പഠനം: സസ്യങ്ങളും ജീവജാലങ്ങളും",
        description=(
            "Explore the living world around you! Tap interactive plant diagrams, discover how seeds sprout, "
            "and peek inside a real 3D plant cell."
        ),
    )

    _create_lesson_if_missing(
        db,
        slug="class1-evs-parts-of-a-plant",
        course_id=course_evs1.id,
        subject_id=evs1.id,
        chapter_id=ch_evs1.id,
        curriculum_id=cbse.id,
        title="Parts of a Green Plant & How Seeds Grow",
        title_ml="സസ്യഭാഗങ്ങളും വിത്തുകൾ വളരുന്ന വിധവും",
        summary="Meet Roots, Stem, Leaves, and Flowers in an interactive garden explorer and discover how sunlight helps plants grow.",
        language="en",
        grade=1,
        difficulty="foundation",
        estimated_minutes=10,
        learning_objectives=[
            "Name the 4 main parts of a flowering plant: Roots, Stem, Leaves, and Flower",
            "Explain what roots and green leaves do for the plant",
            "List what a little seed needs to grow: water, sunlight, air, and soil",
        ],
        scenes_spec=[
            {
                "scene_key": "c1-evs-intro",
                "scene_type": "introduction",
                "title": "A Tiny Seed's Big Adventure!",
                "learning_objective": "Understand that plants are living things that grow.",
                "narration_text": (
                    "Have you ever planted a tiny bean seed in warm soil and watered it? "
                    "In just a few days, roots reach down into the earth and a bright green shoot pops up toward the sun! "
                    "Let's explore every part of a happy green plant!"
                ),
                "content_json": {
                    "headline": "Plants Are Living Friends!",
                    "body": "Just like us, plants drink water, soak up sunlight, and grow bigger every day.",
                    "highlights": [
                        "Roots drink water underground like tiny straws.",
                        "Stems stand tall and carry water upward.",
                        "Green leaves are the plant's kitchen — they cook food using sunlight!",
                    ],
                },
                "visual_actions_json": [],
            },
            {
                "scene_key": "c1-evs-diagram",
                "scene_type": "diagram",
                "title": "Tap Every Part of the Plant!",
                "learning_objective": "Inspect Roots, Stem, Leaves, and Flower on an interactive diagram.",
                "narration_text": (
                    "Tap the Roots, Stem, Leaves, or Flower on our interactive board to zoom in and see what each part does!"
                ),
                "content_json": {
                    "diagram_id": "plant-parts",
                    "body": "Click any plant part to learn its special job.",
                },
                "visual_actions_json": [
                    {"action": "show_diagram", "diagram_id": "plant-parts", "title": "Parts of a Flowering Plant", "visible_layers": []}
                ],
            },
            {
                "scene_key": "c1-evs-3d",
                "scene_type": "interactive_3d",
                "title": "Magic Microscope: Inside a Green Leaf in 3D!",
                "learning_objective": "Explore a 3D plant cell and spot the green chloroplasts.",
                "narration_text": (
                    "Let's put on our magic 3D microscope! Inside every green leaf are tiny green kitchens called Chloroplasts. "
                    "Spin the 3D model and tap the green Chloroplast to see it glow!"
                ),
                "content_json": {
                    "asset_id": "plant-cell",
                    "body": "Drag to rotate and tap the green Chloroplast inside the leaf cell!",
                },
                "visual_actions_json": [
                    {"action": "show_3d_scene", "asset_id": "plant-cell", "focus_part": "chloroplast", "hidden_parts": [], "show_labels": True}
                ],
            },
            {
                "scene_key": "c1-evs-quiz",
                "scene_type": "quiz",
                "title": "Junior Botanist Quiz!",
                "learning_objective": "Check understanding of plant parts.",
                "narration_text": "Ready, Junior Botanist? Let's answer two quick plant questions!",
                "content_json": {"body": "Pick the correct plant part."},
                "visual_actions_json": [],
            },
        ],
        questions_spec=[
            {
                "scene_key": "c1-evs-quiz",
                "question_type": "mcq",
                "concept_tag": "class1_plant_roots",
                "prompt_text": "Which part of the plant grows underground and drinks water from the soil?",
                "options_json": {
                    "choices": [
                        {"id": "a", "text": "Roots"},
                        {"id": "b", "text": "Flower"},
                        {"id": "c", "text": "Fruit"},
                    ]
                },
                "correct_answer_json": {"choice_id": "a"},
                "hint_text": "This part hides under the soil and holds the plant tight!",
                "explanation_text": "Super! Roots hold the plant firmly in the soil and soak up water.",
            },
            {
                "scene_key": "c1-evs-quiz",
                "question_type": "mcq",
                "concept_tag": "class1_plant_leaves",
                "prompt_text": "Which green part of a plant uses sunlight to make food?",
                "options_json": {
                    "choices": [
                        {"id": "a", "text": "Roots"},
                        {"id": "b", "text": "Leaves"},
                        {"id": "c", "text": "Seeds"},
                    ]
                },
                "correct_answer_json": {"choice_id": "b"},
                "hint_text": "They are flat, green, and love soaking up warm sunshine!",
                "explanation_text": "Yes! Green leaves act like tiny sunlit kitchens making food for the plant.",
            },
        ],
    )

    # -------------------------------------------------------------------------
    # 4. KERALA SCERT CLASS 1 (MALAYALAM)
    # -------------------------------------------------------------------------
    if kerala:
        kl1 = _get_or_create_subject(
            db,
            curriculum_id=kerala.id,
            code="KL-FOUND-1",
            grade=1,
            name_en="Class 1 Malayalam & Maths (SCERT)",
            name_ml="ക്ലാസ് 1 അക്കങ്ങളും പ്രകൃതിയും",
            icon_key="sparkles",
            color_token="emerald",
        )

        ch_kl1 = _get_or_create_chapter(
            db,
            subject_id=kl1.id,
            order_index=1,
            title_en="My First Numbers & Nature (Kerala Class 1)",
            title_ml="എന്റെ ആദ്യത്തെ അക്കങ്ങളും പ്രകൃതിയും",
            summary_en="Bilingual Kerala SCERT Class 1 foundation in counting 1-10, shapes, and garden plants.",
            summary_ml="ഒന്നാം ക്ലാസ്സുകാർക്കായി എണ്ണലും 3D രൂപങ്ങളും സസ്യപഠനവും മലയാളത്തിൽ.",
            approved_facts=[
                {"fact": "ഒന്നു മുതൽ പത്തു വരെയുള്ള സംഖ്യകൾ: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10."},
                {"fact": "സസ്യങ്ങൾക്ക് വളരാൻ സൂര്യപ്രകാശവും ജലവും വായുവും ആവശ്യമാണ്."},
            ],
        )

        course_kl1 = _get_or_create_course(
            db,
            curriculum_id=kerala.id,
            subject_id=kl1.id,
            grade=1,
            title_en="Kerala SCERT Class 1: First Numbers & Nature",
            title_ml="കേരള SCERT ക്ലാസ് 1: അക്കങ്ങളും പ്രകൃതിയും",
            description=(
                "ഒന്നാം ക്ലാസ്സിലെ കൊച്ചുകൂട്ടുകാർക്കായി മലയാളം ശബ്ദവിവരണത്തോടുകൂടിയ "
                "സംഖ്യാ പഠനവും 3D രൂപങ്ങളും സസ്യലോകവും!"
            ),
        )

        _create_lesson_if_missing(
            db,
            slug="class1-kerala-numbers-and-shapes-ml",
            course_id=course_kl1.id,
            subject_id=kl1.id,
            chapter_id=ch_kl1.id,
            curriculum_id=kerala.id,
            title="ഒന്നാം ക്ലാസ്: അക്കങ്ങളും 3D രൂപങ്ങളും",
            title_ml="ഒന്നാം ക്ലാസ്: അക്കങ്ങളും 3D രൂപങ്ങളും",
            summary="ഒന്നുമുതൽ പത്തുവരെ എണ്ണാനും ചുറ്റുമുള്ള 3D രൂപങ്ങൾ തിരിച്ചറിയാനും മലയാളത്തിൽ പഠിക്കാം.",
            language="ml",
            grade=1,
            difficulty="foundation",
            estimated_minutes=10,
            learning_objectives=[
                "ഒന്നുമുതൽ പത്തുവരെ കൃത്യമായി എണ്ണാൻ പഠിക്കുക",
                "സമചതുരക്കട്ട (Cube), വൃത്തസ്തംഭം (Cylinder), വൃത്തസ്തൂപിക (Cone) എന്നിവ തിരിച്ചറിയുക",
            ],
            scenes_spec=[
                {
                    "scene_key": "kl1-intro",
                    "scene_type": "introduction",
                    "title": "നമസ്കാരം ഒന്നാം ക്ലാസ് കൂട്ടുകാരേ!",
                    "learning_objective": "സന്തോഷത്തോടെ സംഖ്യകളും രൂപങ്ങളും പരിചയപ്പെടാം.",
                    "narration_text": (
                        "നമസ്കാരം കൊച്ചുകൂട്ടുകാരേ! ഒന്നാം ക്ലാസ്സിലെ രസകരമായ ഗണിത ക്ലാസ്സിലേക്ക് സ്വാഗതം. "
                        "ഇന്ന് നമുക്ക് ഒന്നുമുതൽ പത്തുവരെ എണ്ണാനും ചുറ്റുമുള്ള മനോഹരമായ 3D രൂപങ്ങൾ കാണാനും പഠിക്കാം!"
                    ),
                    "content_json": {
                        "headline": "എണ്ണാം, കളിക്കാം, പഠിക്കാം!",
                        "body": "കൈവിരലുകൾ ഉപയോഗിച്ച് 1 മുതൽ 10 വരെ എണ്ണി നോക്കൂ!",
                        "highlights": [
                            "ഒരു കൈയിൽ 5 വിരലുകൾ, രണ്ടു കൈയിലും കൂടി 10 വിരലുകൾ!",
                            "3 + 2 = 5 എന്നത് ലളിതമായി കൂട്ടാൻ പഠിക്കാം.",
                        ],
                    },
                    "visual_actions_json": [],
                },
                {
                    "scene_key": "kl1-3d-shapes",
                    "scene_type": "interactive_3d",
                    "title": "3D രൂപങ്ങൾ തൊട്ടു നോക്കാം!",
                    "learning_objective": "3D ജ്യാമിതീയ രൂപങ്ങൾ തിരിച്ചറിയുക.",
                    "narration_text": (
                        "ഇതാ നമ്മുടെ 3D രൂപങ്ങൾ! സമചതുരക്കട്ട, വൃത്തസ്തംഭം, വൃത്തസ്തൂപിക എന്നിവ വിരൽ കൊണ്ട് തിരിച്ചു നോക്കൂ!"
                    ),
                    "content_json": {
                        "asset_id": "geometry-solids",
                        "body": "ഓരോ 3D രൂപത്തിലും തൊട്ട് അതിന്റെ പേരും പ്രത്യേകതയും അറിയൂ.",
                    },
                    "visual_actions_json": [
                        {"action": "show_3d_scene", "asset_id": "geometry-solids", "focus_part": "cube", "hidden_parts": [], "show_labels": True}
                    ],
                },
                {
                    "scene_key": "kl1-quiz",
                    "scene_type": "quiz",
                    "title": "കൊച്ചു ചോദ്യങ്ങൾ!",
                    "learning_objective": "എണ്ണലും രൂപങ്ങളും ഉറപ്പിക്കുക.",
                    "narration_text": "മിടുക്കരായ കൂട്ടുകാരേ, ഈ എളുപ്പമുള്ള ചോദ്യത്തിന് ഉത്തരം കണ്ടെത്തൂ!",
                    "content_json": {"body": "ശരിയായ ഉത്തരം തിരഞ്ഞെടുക്കൂ."},
                    "visual_actions_json": [],
                },
            ],
            questions_spec=[
                {
                    "scene_key": "kl1-quiz",
                    "question_type": "mcq",
                    "concept_tag": "kl1_counting_addition",
                    "prompt_text": "അമ്മുന്റെ കയ്യിൽ 3 മാമ്പഴവും അപ്പുന്റെ കയ്യിൽ 2 മാമ്പഴവും ഉണ്ട്. ആകെ എത്ര മാമ്പഴം ഉണ്ട്?",
                    "options_json": {
                        "choices": [
                            {"id": "a", "text": "4 മാമ്പഴം"},
                            {"id": "b", "text": "5 മാമ്പഴം"},
                            {"id": "c", "text": "6 മാമ്പഴം"},
                        ]
                    },
                    "correct_answer_json": {"choice_id": "b"},
                    "hint_text": "3-ന് ശേഷം 2 വിരലുകൾ കൂടി എണ്ണി നോക്കൂ: 4, 5!",
                    "explanation_text": "മിടുക്കൻ/മിടുക്കി! 3 + 2 = 5 മാമ്പഴം!",
                }
            ],
        )

    db.commit()
