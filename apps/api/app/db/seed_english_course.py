"""Idempotent English Learning Course seeder — Digital Teacher LSRW + Duolingo Interactive Drills.

Creates a comprehensive, real English Language Lab course ("English Mastery: Speaking, Grammar & Stories")
structured into 4 progressive units inspired by Digital Teacher's 2D animated smart-classroom LSRW
methodology (Listening, Speaking, Reading, Writing) combined with Duolingo-style interactive drills:
  - Word-Bank Sentence Builders
  - Tap-to-Match Bilingual & Grammar Pairs
  - Listen & Choose (powered by Kokoro-82M / Edge Neural studio audio)
  - Speak It Aloud Pronunciation Practice (with syllable stress guides & live speech check)
  - Color-coded Grammar & Story Reading Labs
"""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.seed_maths_courses import (
    _create_lesson_if_missing,
    _get_or_create_chapter,
    _get_or_create_course,
)
from app.models.entities import Curriculum, Subject


def seed_english_course(db: Session) -> None:
    cbse = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE"))
    if not cbse:
        return

    eng_subj = db.scalar(select(Subject).where(Subject.code == "CBSE-ENG-5"))
    if not eng_subj:
        eng_subj = Subject(
            curriculum_id=cbse.id,
            code="CBSE-ENG-5",
            grade=5,
            name_en="English Language Lab",
            name_ml="ഇംഗ്ലീഷ് ഭാഷാ പഠനം",
            icon_key="book-open",
            color_token="emerald",
        )
        db.add(eng_subj)
        db.flush()

    ch_eng = _get_or_create_chapter(
        db,
        subject_id=eng_subj.id,
        order_index=1,
        title_en="Everyday English: LSRW Speaking, Grammar & Storytelling",
        title_ml="നിത്യജീവിത ഇംഗ്ലീഷ്: സംസാരം, വ്യാകരണം & കഥപറച്ചിൽ",
        summary_en="CEFR A1-A2 Listening, Speaking, Reading, and Writing mastery with situational 2D animated dialogues, phonetic stress guides, and interactive Duolingo-style drills.",
        summary_ml="ദൈനംദിന സംഭാഷണങ്ങൾ, ഉച്ചാരണം, വ്യാകരണം, കഥപറച്ചിൽ എന്നിവ ലളിതമായി പഠിക്കാം.",
        approved_facts=[
            {"fact": "Polite greetings depend on time of day: 'Good morning' before noon, 'Good afternoon' from 12 PM to 5 PM, and 'Good evening' after 5 PM."},
            {"fact": "An English declarative sentence follows Subject + Verb + Object order (e.g., 'Meera reads a book')."},
            {"fact": "In the Simple Present Tense, third-person singular subjects (he, she, it, a single name) add -s or -es to the base verb ('She plays', 'He watches')."},
            {"fact": "WH-questions (What, Where, When, Why, Who, How) gather specific information, while 'Do/Does' forms yes-or-no questions."},
            {"fact": "Conjunctions connect ideas cleanly: 'and' adds information, 'but' shows contrast, and 'because' explains a reason."},
        ],
    )

    course_eng = _get_or_create_course(
        db,
        curriculum_id=cbse.id,
        subject_id=eng_subj.id,
        grade=5,
        title_en="English Mastery: Speaking, Grammar & Stories",
        title_ml="ഇംഗ്ലീഷ് മാസ്റ്ററി: സംസാരം, വ്യാകരണം & കഥകൾ",
        description=(
            "A structured English Language Lab built on situational 2D dialogues, phonetic stress guides, "
            "color-coded grammar tables, and guided speaking, listening, and reading exercises."
        ),
    )

    # =========================================================================
    # UNIT 1: Confident Greetings, Introductions & Polite Phrases
    # =========================================================================
    _create_lesson_if_missing(
        db,
        slug="eng-u1-greetings-and-introductions",
        course_id=course_eng.id,
        subject_id=eng_subj.id,
        chapter_id=ch_eng.id,
        curriculum_id=cbse.id,
        title="Unit 1: Confident Greetings & Self-Introductions",
        title_ml="യൂണിറ്റ് 1: ആത്മവിശ്വാസത്തോടെ പരിചയപ്പെടാം",
        summary="Greet teachers and friends naturally, introduce yourself in full sentences, and practice polite phrases with real voice listening and speaking drills.",
        language="en",
        grade=5,
        difficulty="foundation",
        estimated_minutes=12,
        learning_objectives=[
            "Choose the right greeting for morning, afternoon, evening, and formal vs casual settings",
            "Introduce your name, class, hometown, and favorite hobby in clear English sentences",
            "Pronounce key polite phrases ('Please', 'Excuse me', 'Nice to meet you') with natural stress",
        ],
        scenes_spec=[
            {
                "scene_key": "eng-u1-dialogue",
                "scene_type": "introduction",
                "title": "Animated Classroom Story: First Day at School",
                "learning_objective": "Observe how Aarav and Meera greet their teacher and introduce themselves politely.",
                "narration_text": (
                    "Welcome to Unit 1 of English Mastery! Watch Aarav and Meera meet on the first morning of Class 5. "
                    "Notice how they smile, use 'Good morning' for their teacher, and introduce themselves in complete, confident sentences."
                ),
                "content_json": {
                    "headline": "First Day at School — Live 2D Dialogue",
                    "body": "Listen carefully to how polite greetings open friendly conversations at school.",
                    "lsrw_focus": ["Listening", "Speaking"],
                    "dialogue_storyboard": {
                        "setting": "classroom",
                        "title": "Morning Greeting at School",
                        "lines": [
                            {"speaker": "Meera", "role": "student_f", "side": "left", "text": "Good morning, Ma'am! My name is Meera.", "hint_ml": "സുപ്രഭാതം ടീച്ചർ! എന്റെ പേര് മീര എന്നാണ്."},
                            {"speaker": "Ms. Kavya", "role": "teacher", "side": "right", "text": "Good morning, Meera! Welcome to Class 5. Where are you from?", "hint_ml": "സുപ്രഭാതം മീര! അഞ്ചാം ക്ലാസ്സിലേക്ക് സ്വാഗതം."},
                            {"speaker": "Meera", "role": "student_f", "side": "left", "text": "I am from Kochi, and I love drawing and science.", "hint_ml": "ഞാൻ കൊച്ചിയിൽ നിന്നാണ്. എനിക്ക് ചിത്രം വരയും ശാസ്ത്രവും ഇഷ്ടമാണ്."},
                            {"speaker": "Aarav", "role": "student_m", "side": "left", "text": "Hi Meera! Nice to meet you. Could you please pass the notebook?", "hint_ml": "ഹായ് മീര! പരിചയപ്പെട്ടതിൽ സന്തോഷം."},
                        ],
                    },
                },
                "visual_actions_json": [],
            },
            {
                "scene_key": "eng-u1-phonetics",
                "scene_type": "text_explanation",
                "title": "Pronunciation & Polite Phrase Smartboard",
                "learning_objective": "Master natural syllable stress and formal vs friendly greetings.",
                "narration_text": (
                    "Great English sounds warm and clear when you stress the right syllable! "
                    "Say 'Good MORN-ing' to teachers and elders, and 'Hi, nice to MEET you!' to classmates. "
                    "Magic polite words like 'Please', 'Thank you', and 'Excuse me' make your English shine."
                ),
                "content_json": {
                    "headline": "LSRW Pronunciation & Polite Phrases",
                    "body": "Tap any phrase card in the practice drill to hear crystal-clear studio pronunciation.",
                    "phonetics": [
                        {"word": "Good morning", "syllables": "Good MORN-ing", "use": "Before 12:00 PM (Formal & Friendly)", "meaning_ml": "സുപ്രഭാതം"},
                        {"word": "Excuse me", "syllables": "ex-CUSE me", "use": "Politely get attention or walk past", "meaning_ml": "ദയവായി ശ്രദ്ധിക്കൂ / ക്ഷമിക്കണം"},
                        {"word": "Nice to meet you", "syllables": "Nice to MEET you", "use": "When meeting someone for the first time", "meaning_ml": "പരിചയപ്പെട്ടതിൽ സന്തോഷം"},
                        {"word": "Thank you very much", "syllables": "THANK you ver-y MUCH", "use": "Showing warm gratitude", "meaning_ml": "വളരെ നന്ദി"},
                    ],
                    "key_terms": [
                        {"term": "Good morning", "meaning": "Used from sunrise until 12:00 noon."},
                        {"term": "My name is...", "meaning": "Clear, polite way to introduce yourself."},
                        {"term": "Excuse me", "meaning": "Polite phrase before asking a question."},
                    ],
                },
                "visual_actions_json": [],
            },
            {
                "scene_key": "eng-u1-drills",
                "scene_type": "quiz",
                "title": "Interactive Workbook — Unit 1",
                "learning_objective": "Build full greeting sentences, match meanings, listen carefully, and speak aloud.",
                "narration_text": (
                    "Now practice what you learned in the Unit 1 Interactive Workbook: assemble greeting sentences, "
                    "match English and Malayalam phrases, listen closely, and practice clear pronunciation."
                ),
                "content_json": {
                    "headline": "Unit 1 Practice Arena",
                    "body": "Complete every challenge to master greetings and introductions.",
                    "duolingo_drills": [
                        {
                            "id": "u1-d1",
                            "kind": "word_bank",
                            "prompt": "Build a polite morning introduction sentence:",
                            "audio_text": "Good morning, my name is Meera.",
                            "answer_tokens": ["Good", "morning,", "my", "name", "is", "Meera."],
                            "distractor_tokens": ["are", "night,", "she"],
                            "explanation": "Use 'Good morning' followed by 'my name is ...' for a clear introduction.",
                        },
                        {
                            "id": "u1-d2",
                            "kind": "match_pairs",
                            "prompt": "Tap matching English & Malayalam greeting pairs:",
                            "pairs": [
                                {"left": "Good morning", "right": "സുപ്രഭാതം"},
                                {"left": "Thank you", "right": "നന്ദി"},
                                {"left": "Nice to meet you", "right": "പരിചയപ്പെട്ടതിൽ സന്തോഷം"},
                                {"left": "Please help me", "right": "ദയവായി സഹായിക്കൂ"},
                            ],
                            "explanation": "Matching everyday greetings builds instant conversational recall.",
                        },
                        {
                            "id": "u1-d3",
                            "kind": "listen_choose",
                            "prompt": "Listen to the teacher and pick the exact sentence spoken:",
                            "audio_text": "Excuse me, could you please show me the library?",
                            "options": [
                                "Excuse me, could you please show me the library?",
                                "Good evening, I am eating in the library.",
                                "Excuse me, where is the playground?",
                            ],
                            "correct_index": 0,
                            "explanation": "'Excuse me, could you please...' is the politest way to ask for directions.",
                        },
                        {
                            "id": "u1-d4",
                            "kind": "speak_aloud",
                            "prompt": "Listen, then tap the microphone and say this sentence aloud:",
                            "audio_text": "Hello, my name is Aarav and I love learning English.",
                            "target_phrase": "Hello my name is Aarav and I love learning English",
                            "syllable_guide": "Hel-LO, my NAME is AA-rav and I LOVE LEARN-ing ENG-lish.",
                            "explanation": "Great job practicing confident spoken rhythm and clear word endings!",
                        },
                    ],
                },
                "visual_actions_json": [],
            },
        ],
        questions_spec=[
            {
                "scene_key": "eng-u1-drills",
                "question_type": "mcq",
                "concept_tag": "english_polite_greetings",
                "prompt_text": "It is 9:00 AM and you meet your school principal in the hallway. What is the best greeting?",
                "difficulty": "foundation",
                "options_json": [
                    {"id": "a", "label": "Good morning, Ma'am!"},
                    {"id": "b", "label": "Good night, Ma'am!"},
                    {"id": "c", "label": "Hey buddy, what's up?"},
                ],
                "correct_answer_json": {"selected_id": "a", "misconceptions": {"b": "time_of_day_mismatch", "c": "informal_register_error"}},
                "hints_json": ["9:00 AM is before noon, and a principal calls for a polite formal greeting."],
                "explanation_text": "'Good morning, Ma'am!' is both time-accurate (before 12 PM) and respectful.",
                "points": 10,
            },
            {
                "scene_key": "eng-u1-drills",
                "question_type": "mcq",
                "concept_tag": "english_self_introduction",
                "prompt_text": "Which sentence introduces yourself with correct English grammar?",
                "difficulty": "foundation",
                "options_json": [
                    {"id": "a", "label": "My name is Diya and I am in Class 5."},
                    {"id": "b", "label": "Myself Diya studying five class."},
                    {"id": "c", "label": "I name are Diya in Class 5."},
                ],
                "correct_answer_json": {"selected_id": "a"},
                "hints_json": ["Avoid starting with 'Myself...'; always use 'My name is...' or 'I am...'."],
                "explanation_text": "'My name is Diya and I am in Class 5.' uses proper subject-verb agreement ('name is', 'I am').",
                "points": 10,
            },
        ],
    )

    # =========================================================================
    # UNIT 2: Sentence Building — Nouns, Verbs & Simple Present Tense
    # =========================================================================
    _create_lesson_if_missing(
        db,
        slug="eng-u2-sentence-building-present-tense",
        course_id=course_eng.id,
        subject_id=eng_subj.id,
        chapter_id=ch_eng.id,
        curriculum_id=cbse.id,
        title="Unit 2: Sentence Structure & Simple Present Tense",
        title_ml="യൂണിറ്റ് 2: വാക്യനിർമ്മാണവും വർത്തമാനകാലവും",
        summary="Build rock-solid Subject + Verb + Object sentences and master the golden -s/-es rule for he, she, and it.",
        language="en",
        grade=5,
        difficulty="standard",
        estimated_minutes=14,
        learning_objectives=[
            "Arrange words in correct English Subject + Verb + Object (SVO) order",
            "Apply the third-person singular -s / -es rule accurately (She reads vs They read)",
            "Describe daily school and home routines using Simple Present Tense",
        ],
        scenes_spec=[
            {
                "scene_key": "eng-u2-storyboard",
                "scene_type": "introduction",
                "title": "Digital Smartboard: How English Sentences Snap Together",
                "learning_objective": "See how Subject + Verb + Object works like colored Lego blocks.",
                "narration_text": (
                    "Every strong English sentence snaps together in three clear blocks: Subject, Verb, and Object! "
                    "Look at 'Rohan kicks the football'. Rohan is the Subject doing the action, 'kicks' is the action Verb, "
                    "and 'the football' is the Object. Notice the letter 's' at the end of 'kicks'—because Rohan is ONE person!"
                ),
                "content_json": {
                    "headline": "The S–V–O Sentence Engine & Golden '-s' Rule",
                    "body": "In Simple Present Tense, add -s or -es when the subject is He, She, It, or one singular person/thing.",
                    "grammar_slots": [
                        {"subject": "I / You / We / They", "verb": "read", "object": "storybooks every evening.", "rule": "Base verb (no -s)"},
                        {"subject": "She / He / Meera", "verb": "reads", "object": "a science book every evening.", "rule": "Singular subject → Verb + s"},
                        {"subject": "The bus", "verb": "reaches", "object": "our school at 8:30 AM.", "rule": "Ends in -ch → add -es"},
                    ],
                    "dialogue_storyboard": {
                        "setting": "home",
                        "title": "Daily Routine Conversation",
                        "lines": [
                            {"speaker": "Aarav", "role": "student_m", "side": "left", "text": "I wake up at 6:30 every morning. What about your sister?", "hint_ml": "ഞാൻ എല്ലാ ദിവസവും 6:30-ന് എഴുന്നേൽക്കും."},
                            {"speaker": "Meera", "role": "student_f", "side": "right", "text": "She wakes up at 6:00 and waters the garden plants!", "hint_ml": "അവൾ 6 മണിക്ക് എഴുന്നേറ്റ് ചെടികൾക്ക് വെള്ളം ഒഴിക്കും!"},
                            {"speaker": "Ms. Kavya", "role": "teacher", "side": "right", "text": "Notice that! 'I wake' has no -s, but 'She wakes' and 'waters' add -s!", "hint_ml": "'She' എന്ന ഏകവചനത്തിനൊപ്പം ക്രിയയിൽ '-s' ചേർക്കുന്നു!"},
                        ],
                    },
                },
                "visual_actions_json": [],
            },
            {
                "scene_key": "eng-u2-drills",
                "scene_type": "quiz",
                "title": "Interactive Workbook — Unit 2",
                "learning_objective": "Assemble SVO sentences and verify subject-verb agreement.",
                "narration_text": "Time to level up! Snap the word tiles into clean SVO order and master the '-s' rule!",
                "content_json": {
                    "headline": "Unit 2 Sentence Builder Arena",
                    "body": "Build accurate present-tense sentences and check every verb ending.",
                    "duolingo_drills": [
                        {
                            "id": "u2-d1",
                            "kind": "word_bank",
                            "prompt": "Arrange the tiles into a grammatically correct sentence:",
                            "audio_text": "Meera plays the violin every evening.",
                            "answer_tokens": ["Meera", "plays", "the", "violin", "every", "evening."],
                            "distractor_tokens": ["play", "are"],
                            "explanation": "Meera is singular (she), so the verb takes '-s': 'Meera plays'.",
                        },
                        {
                            "id": "u2-d2",
                            "kind": "fill_blank",
                            "prompt": "Choose the right verb form: 'The train ___ at the station at seven o'clock.'",
                            "audio_text": "The train arrives at the station at seven o'clock.",
                            "options": ["arrives", "arrive", "arriving"],
                            "correct_index": 0,
                            "explanation": "'The train' is singular (it), so we use 'arrives'.",
                        },
                        {
                            "id": "u2-d3",
                            "kind": "match_pairs",
                            "prompt": "Match each Subject to its correct Present Tense Verb:",
                            "pairs": [
                                {"left": "He", "right": "watches"},
                                {"left": "They", "right": "play"},
                                {"left": "My mother", "right": "cooks"},
                                {"left": "We", "right": "study"},
                            ],
                            "explanation": "He/She/My mother take -s/-es; We/They use the base verb.",
                        },
                        {
                            "id": "u2-d4",
                            "kind": "speak_aloud",
                            "prompt": "Speak this daily routine sentence clearly:",
                            "audio_text": "She reads an interesting book after school.",
                            "target_phrase": "She reads an interesting book after school",
                            "syllable_guide": "She READS an IN-ter-est-ing BOOK AF-ter SCHOOL.",
                            "explanation": "Crisp pronunciation of the final '-s' in 'reads' makes your grammar unmistakable!",
                        },
                    ],
                },
                "visual_actions_json": [],
            },
        ],
        questions_spec=[
            {
                "scene_key": "eng-u2-drills",
                "question_type": "mcq",
                "concept_tag": "english_present_tense_agreement",
                "prompt_text": "Choose the correct sentence in Simple Present Tense:",
                "difficulty": "standard",
                "options_json": [
                    {"id": "a", "label": "Arjun writes neatly in his science notebook."},
                    {"id": "b", "label": "Arjun write neatly in his science notebook."},
                    {"id": "c", "label": "Arjun writing neatly in his science notebook."},
                ],
                "correct_answer_json": {"selected_id": "a", "misconceptions": {"b": "dropped_third_person_s", "c": "missing_auxiliary_verb"}},
                "hints_json": ["Arjun is one singular person (He). What ending does 'write' need?"],
                "explanation_text": "Singular third-person subject 'Arjun' requires 'writes' (+s).",
                "points": 15,
            },
        ],
    )

    # =========================================================================
    # UNIT 3: Asking Smart Questions & Real-Life Conversations
    # =========================================================================
    _create_lesson_if_missing(
        db,
        slug="eng-u3-questions-and-conversations",
        course_id=course_eng.id,
        subject_id=eng_subj.id,
        chapter_id=ch_eng.id,
        curriculum_id=cbse.id,
        title="Unit 3: WH-Questions & Real-Life Conversations",
        title_ml="യൂണിറ്റ് 3: ചോദ്യങ്ങൾ ചോദിക്കാനും സംസാരിക്കാനും പഠിക്കാം",
        summary="Ask clear What, Where, When, Why, and How questions and navigate real-world dialogues at a bookshop or market.",
        language="en",
        grade=5,
        difficulty="standard",
        estimated_minutes=14,
        learning_objectives=[
            "Match each WH-question word (Who, What, Where, When, Why, How) to its exact purpose",
            "Form accurate questions using 'Do you...?' and 'Does she...?' without adding -s twice",
            "Hold a polite real-world dialogue at a bookshop or library",
        ],
        scenes_spec=[
            {
                "scene_key": "eng-u3-bookshop",
                "scene_type": "introduction",
                "title": "Animated Skit: At the Neighborhood Bookshop",
                "learning_objective": "See how WH-questions and polite requests work in real Indian everyday life.",
                "narration_text": (
                    "Let us visit a cozy bookshop with Aarav! Watch how he uses 'Where', 'How much', and 'Does' "
                    "to find his favorite space atlas. Remember the magic rule: once 'Does' carries the -s, "
                    "the main verb goes back to its base form—'Does it have maps?', never 'Does it has'!"
                ),
                "content_json": {
                    "headline": "Real-Life Dialogue: At the Bookshop",
                    "body": "Observe how each question starts with a clear question word or Do/Does helper.",
                    "dialogue_storyboard": {
                        "setting": "bookshop",
                        "title": "Finding a Space Atlas",
                        "lines": [
                            {"speaker": "Aarav", "role": "student_m", "side": "left", "text": "Excuse me, where can I find the astronomy books?", "hint_ml": "ക്ഷമിക്കണം, ജ്യോതിശാസ്ത്ര പുസ്തകങ്ങൾ എവിടെയാണ്?"},
                            {"speaker": "Shopkeeper", "role": "teacher", "side": "right", "text": "They are on the second shelf by the window! Which topic do you like?", "hint_ml": "ജനലിനടുത്തുള്ള രണ്ടാമത്തെ ഷെൽഫിലുണ്ട്!"},
                            {"speaker": "Aarav", "role": "student_m", "side": "left", "text": "Does this space atlas have star charts? How much does it cost?", "hint_ml": "ഈ അറ്റ്ലസിൽ നക്ഷത്ര ഭൂപടങ്ങളുണ്ടോ? ഇതിന് എത്ര വിലയാണ്?"},
                            {"speaker": "Shopkeeper", "role": "teacher", "side": "right", "text": "Yes, it does! It costs 180 rupees.", "hint_ml": "അതെ, ഉണ്ട്! ഇതിന് 180 രൂപയാണ്."},
                        ],
                    },
                },
                "visual_actions_json": [],
            },
            {
                "scene_key": "eng-u3-drills",
                "scene_type": "quiz",
                "title": "Interactive Workbook — Unit 3",
                "learning_objective": "Form crisp WH and Do/Does questions through interactive drills.",
                "narration_text": "Practice building sharp questions! Tap the tiles, match question words, and listen closely.",
                "content_json": {
                    "headline": "Unit 3 Question Mastery Arena",
                    "body": "Build accurate real-world English questions.",
                    "duolingo_drills": [
                        {
                            "id": "u3-d1",
                            "kind": "word_bank",
                            "prompt": "Build a polite question asking for the price:",
                            "audio_text": "How much does this storybook cost?",
                            "answer_tokens": ["How", "much", "does", "this", "storybook", "cost?"],
                            "distractor_tokens": ["costs?", "do"],
                            "explanation": "After 'does', always use the base verb 'cost' (never 'costs').",
                        },
                        {
                            "id": "u3-d2",
                            "kind": "match_pairs",
                            "prompt": "Match each Question Word to what it asks about:",
                            "pairs": [
                                {"left": "Where", "right": "A place or location"},
                                {"left": "When", "right": "Time or date"},
                                {"left": "Why", "right": "A reason"},
                                {"left": "Who", "right": "A person"},
                            ],
                            "explanation": "Knowing all 6 WH-words unlocks clear curiosity in English!",
                        },
                        {
                            "id": "u3-d3",
                            "kind": "listen_choose",
                            "prompt": "Listen carefully and pick the grammatically correct question:",
                            "audio_text": "Does Meera live near the railway station?",
                            "options": [
                                "Does Meera live near the railway station?",
                                "Does Meera lives near the railway station?",
                                "Do Meera lives near the railway station?",
                            ],
                            "correct_index": 0,
                            "explanation": "'Does' + singular subject + base verb ('live') is the exact rule.",
                        },
                    ],
                },
                "visual_actions_json": [],
            },
        ],
        questions_spec=[
            {
                "scene_key": "eng-u3-drills",
                "question_type": "mcq",
                "concept_tag": "english_does_question_formation",
                "prompt_text": "Which question is grammatically correct?",
                "difficulty": "standard",
                "options_json": [
                    {"id": "a", "label": "Does Rohan play chess after school?"},
                    {"id": "b", "label": "Does Rohan plays chess after school?"},
                    {"id": "c", "label": "Do Rohan play chess after school?"},
                ],
                "correct_answer_json": {"selected_id": "a", "misconceptions": {"b": "double_s_after_does", "c": "do_with_singular_subject"}},
                "hints_json": ["'Does' already carries the -s, so the main verb stays in its base form!"],
                "explanation_text": "'Does Rohan play chess after school?' uses 'Does' for singular Rohan and base verb 'play'.",
                "points": 15,
            },
        ],
    )

    # =========================================================================
    # UNIT 4: Adjectives, Connectors & Vivid Storytelling
    # =========================================================================
    _create_lesson_if_missing(
        db,
        slug="eng-u4-adjectives-connectors-storytelling",
        course_id=course_eng.id,
        subject_id=eng_subj.id,
        chapter_id=ch_eng.id,
        curriculum_id=cbse.id,
        title="Unit 4: Vivid Adjectives, Connectors & Storytelling",
        title_ml="യൂണിറ്റ് 4: വിശേഷണങ്ങളും മനോഹരമായ കഥപറച്ചിലും",
        summary="Upgrade plain sentences into vivid stories using descriptive adjectives and logical connectors (and, but, because).",
        language="en",
        grade=5,
        difficulty="challenge",
        estimated_minutes=14,
        learning_objectives=[
            "Use vivid adjectives to paint clear pictures of people, places, and weather",
            "Connect two clauses accurately with 'and' (addition), 'but' (contrast), and 'because' (cause)",
            "Read a short illustrated story and answer comprehension questions accurately",
        ],
        scenes_spec=[
            {
                "scene_key": "eng-u4-story",
                "scene_type": "introduction",
                "title": "Illustrated Reading Lab: The Monsoon Paper Boat",
                "learning_objective": "Notice how adjectives and 'and / but / because' bring a short story to life.",
                "narration_text": (
                    "Compare two sentences: 'A girl made a boat.' versus 'Meera folded a bright yellow paper boat "
                    "because the silver monsoon rain filled the courtyard stream!' Adjectives paint colors in the "
                    "listener's mind, and connectors like 'and', 'but', and 'because' link ideas smoothly."
                ),
                "content_json": {
                    "headline": "Story Reading Lab: The Monsoon Paper Boat",
                    "body": (
                        "Dark grey clouds rolled over the tall coconut palms, and cool raindrops tapped on the tiled roof. "
                        "Aarav wanted to play cricket outside, but the grassy field had turned into a shiny puddle. "
                        "Instead, Meera smiled and folded two bright paper boats because she knew the little stream would carry them like racing ships!"
                    ),
                    "grammar_slots": [
                        {"subject": "and", "verb": "Adds ideas", "object": "Clouds rolled in, AND cool rain began.", "rule": "Addition"},
                        {"subject": "but", "verb": "Shows contrast", "object": "He wanted cricket, BUT the field was wet.", "rule": "Contrast"},
                        {"subject": "because", "verb": "Gives a reason", "object": "She folded boats BECAUSE the stream was flowing.", "rule": "Cause / Reason"},
                    ],
                },
                "visual_actions_json": [],
            },
            {
                "scene_key": "eng-u4-drills",
                "scene_type": "quiz",
                "title": "Interactive Workbook — Unit 4 Capstone",
                "learning_objective": "Choose accurate connectors and craft vivid descriptive English sentences.",
                "narration_text": "Complete the Unit 4 workbook exercises to review adjectives, connectors, and storytelling.",
                "content_json": {
                    "headline": "Unit 4 Storytelling Capstone",
                    "body": "Combine adjectives and connectors with precision.",
                    "duolingo_drills": [
                        {
                            "id": "u4-d1",
                            "kind": "fill_blank",
                            "prompt": "Pick the exact connector: 'We stayed indoors ___ it was raining heavily.'",
                            "audio_text": "We stayed indoors because it was raining heavily.",
                            "options": ["because", "but", "or"],
                            "correct_index": 0,
                            "explanation": "'Because' introduces the reason why we stayed indoors.",
                        },
                        {
                            "id": "u4-d2",
                            "kind": "word_bank",
                            "prompt": "Assemble this vivid story sentence:",
                            "audio_text": "The curious kitten chased the bright red ball.",
                            "answer_tokens": ["The", "curious", "kitten", "chased", "the", "bright", "red", "ball."],
                            "distractor_tokens": ["blue", "slowly"],
                            "explanation": "Adjectives ('curious', 'bright red') come right before the nouns they describe.",
                        },
                        {
                            "id": "u4-d3",
                            "kind": "match_pairs",
                            "prompt": "Match each connector to its logical meaning:",
                            "pairs": [
                                {"left": "and", "right": "Joins two similar ideas"},
                                {"left": "but", "right": "Shows a contrast or surprise"},
                                {"left": "because", "right": "Explains the reason why"},
                                {"left": "so", "right": "Shows the result or outcome"},
                            ],
                            "explanation": "Connectors turn short choppy sentences into fluent storytelling!",
                        },
                    ],
                },
                "visual_actions_json": [],
            },
        ],
        questions_spec=[
            {
                "scene_key": "eng-u4-drills",
                "question_type": "mcq",
                "concept_tag": "english_conjunctions_contrast",
                "prompt_text": "Fill in the blank: 'The puzzle was tricky, ___ Meera solved it calmly.'",
                "difficulty": "standard",
                "options_json": [
                    {"id": "a", "label": "but"},
                    {"id": "b", "label": "because"},
                    {"id": "c", "label": "or"},
                ],
                "correct_answer_json": {"selected_id": "a", "misconceptions": {"b": "confused_contrast_with_reason"}},
                "hints_json": ["A tricky puzzle usually seems hard to solve, yet she solved it—that's a contrast!"],
                "explanation_text": "'but' connects two contrasting ideas smoothly.",
                "points": 15,
            },
        ],
    )

    db.commit()
