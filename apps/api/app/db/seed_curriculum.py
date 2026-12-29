"""Idempotent curriculum & sample demonstration lesson seeder (CBSE & Kerala State, EN & ML).

Strictly follows engineering rules:
- Clearly labels demonstration lessons with `is_sample_content=True` and `[Sample Lesson]` prefix.
- NEVER creates fake student accounts, fake student progress, fake chats, or fake analytics.
"""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.deps import get_storage
from app.core.security import hash_password
from app.db.seed_photosynthesis_course import seed_photosynthesis_course
from app.db.seed_toy_joy_course import seed_toy_joy_course
from app.models.entities import (
    Chapter,
    ConsentRecord,
    Course,
    Curriculum,
    Lesson,
    LessonVersion,
    MediaAsset,
    ParentProfile,
    Question,
    Scene,
    StudentProfile,
    Subject,
    TeacherProfile,
    User,
    VideoInteraction,
)


def _ensure_dev_admin(db: Session) -> None:
    """Create idempotent local development test accounts when EDUX_ENV != production.

    Does NOT create fake progress, scores, chats, or analytics.
    """
    settings = get_settings()
    if settings.edux_env == "production":
        return

    changed = False

    # 1. Admin account
    admin_user = db.scalar(select(User).where(User.username == "admin"))
    if not admin_user:
        admin_user = User(
            email="admin@edux.local",
            username="admin",
            password_hash=hash_password(settings.admin_bootstrap_password),
            role="admin",
            display_name="EduX Platform Admin",
            preferred_language="en",
        )
        db.add(admin_user)
        db.flush()
        db.add(
            TeacherProfile(
                user_id=admin_user.id,
                specialization="Platform Administration",
                is_verified_teacher=True,
            )
        )
        changed = True

    # 2. Demo Parent account
    parent_user = db.scalar(select(User).where(User.username == "parent"))
    if not parent_user:
        parent_user = User(
            email="parent@edux.local",
            username="parent",
            password_hash=hash_password("ParentEduX123!"),
            role="parent",
            display_name="Demo Parent",
            preferred_language="en",
        )
        db.add(parent_user)
        db.flush()
        parent_profile = ParentProfile(user_id=parent_user.id, verified_adult=True)
        db.add(parent_profile)
        db.flush()
        changed = True
    else:
        parent_profile = db.scalar(select(ParentProfile).where(ParentProfile.user_id == parent_user.id))
        if not parent_profile:
            parent_profile = ParentProfile(user_id=parent_user.id, verified_adult=True)
            db.add(parent_profile)
            db.flush()
            changed = True

    # 3. Demo Student account (linked to demo parent with DPDP consent, zero fake activity)
    student_user = db.scalar(select(User).where(User.username == "student"))
    if not student_user:
        cbse = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE"))
        student_user = User(
            email=None,
            username="student",
            password_hash=hash_password("StudentEduX123!"),
            role="student",
            display_name="Demo Student",
            preferred_language="en",
        )
        db.add(student_user)
        db.flush()
        student_profile = StudentProfile(
            user_id=student_user.id,
            parent_id=parent_profile.id,
            curriculum_id=cbse.id if cbse else None,
            grade=5,
            age_years=10,
            parental_consent_verified=True,
            microphone_allowed=True,
            ai_tutor_allowed=True,
        )
        db.add(student_profile)
        db.flush()
        for consent_kind in ("account_creation", "ai_tutor", "voice_microphone", "progress_analytics"):
            db.add(
                ConsentRecord(
                    parent_id=parent_profile.id,
                    student_id=student_profile.id,
                    consent_type=consent_kind,
                    granted=True,
                    ip_hash="local-dev-seed",
                )
            )
        changed = True

    # 4. Demo Teacher account
    teacher_user = db.scalar(select(User).where(User.username == "teacher"))
    if not teacher_user:
        teacher_user = User(
            email="teacher@edux.local",
            username="teacher",
            password_hash=hash_password("TeacherEduX123!"),
            role="teacher",
            display_name="Demo Teacher",
            preferred_language="en",
        )
        db.add(teacher_user)
        db.flush()
        db.add(
            TeacherProfile(
                user_id=teacher_user.id,
                specialization="Science & Mathematics",
                is_verified_teacher=True,
            )
        )
        changed = True

    if changed:
        db.commit()


def _generate_minimal_valid_mp4_or_vtt() -> bytes:
    """Return a valid ISO Base Media (MP4 ftyp+moov) container header or WebVTT captions."""
    # Minimal valid WebVTT for sample caption track
    return (
        b"WEBVTT\n\n"
        b"00:00:00.000 --> 00:00:04.000\n"
        b"Welcome to our Solar System interactive exploration!\n\n"
        b"00:00:04.000 --> 00:00:09.000\n"
        b"Notice how Earth orbits the Sun in the habitable zone.\n\n"
        b"00:00:09.000 --> 00:00:15.000\n"
        b"Jupiter is the largest gas giant planet in our Solar System.\n"
    )


def seed_initial_catalog(db: Session) -> None:
    _ensure_dev_admin(db)
    seed_photosynthesis_course(db)
    seed_toy_joy_course(db)
    return

    existing_cbse = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE"))
    if existing_cbse:
        # Clean up any legacy bracketed prefixes on existing sample lessons
        for les in db.scalars(select(Lesson).where(Lesson.is_sample_content.is_(True))).all():
            if les.title.startswith("[Sample Lesson] "):
                les.title = les.title.replace("[Sample Lesson] ", "", 1)
            if les.title.startswith("[മാതൃകാ പാഠം] "):
                les.title = les.title.replace("[മാതൃകാ പാഠം] ", "", 1)
            if les.title_ml.startswith("[മാതൃകാ പാഠം] "):
                les.title_ml = les.title_ml.replace("[മാതൃകാ പാഠം] ", "", 1)
        db.commit()
        seed_maths_courses(db)
        seed_logic_functions_course(db)
        seed_english_course(db)
        seed_class1_courses(db)
        _upgrade_flagship_cinematic_lessons(db)
        _ensure_dev_admin(db)
        return

    cbse = Curriculum(
        code="CBSE",
        name_en="CBSE (Central Board of Secondary Education)",
        name_ml="സി.ബി.എസ്.ഇ (CBSE)",
        description_en="NCERT-aligned national curriculum for conceptual Science and Mathematics.",
        description_ml="എൻ.സി.ഇ.ആർ.ടി അധിഷ്ഠിത ദേശീയ പാഠ്യപദ്ധതി.",
    )
    kerala = Curriculum(
        code="KERALA_STATE",
        name_en="Kerala State Syllabus (SCERT)",
        name_ml="കേരള സ്റ്റേറ്റ് സിലബസ് (SCERT)",
        description_en="SCERT Kerala inquiry-driven curriculum in English and Malayalam.",
        description_ml="എസ്.സി.ഇ.ആർ.ടി കേരള പാഠ്യപദ്ധതി (മലയാളം & ഇംഗ്ലീഷ്).",
    )
    db.add_all([cbse, kerala])
    db.flush()

    # Subjects across Grades 4, 5, 6 (target age 8-12)
    cbse_sci_5 = Subject(
        curriculum_id=cbse.id,
        code="CBSE-SCI-5",
        grade=5,
        name_en="Environmental & General Science",
        name_ml="പരിസര പഠനവും ശാസ്ത്രവും",
        icon_key="flask-conical",
        color_token="teal",
    )
    cbse_math_5 = Subject(
        curriculum_id=cbse.id,
        code="CBSE-MATH-5",
        grade=5,
        name_en="Mathematics",
        name_ml="ഗണിതം",
        icon_key="calculator",
        color_token="amber",
    )
    cbse_sci_6 = Subject(
        curriculum_id=cbse.id,
        code="CBSE-SCI-6",
        grade=6,
        name_en="Science",
        name_ml="ശാസ്ത്രം",
        icon_key="orbit",
        color_token="blue",
    )
    kerala_sci_5 = Subject(
        curriculum_id=kerala.id,
        code="KL-BSCI-5",
        grade=5,
        name_en="Basic Science (Kerala)",
        name_ml="അടിസ്ഥാന ശാസ്ത്രം",
        icon_key="sprout",
        color_token="emerald",
    )
    kerala_math_5 = Subject(
        curriculum_id=kerala.id,
        code="KL-MATH-5",
        grade=5,
        name_en="Mathematics (Kerala)",
        name_ml="ഗണിതം (കേരള)",
        icon_key="shapes",
        color_token="amber",
    )
    db.add_all([cbse_sci_5, cbse_math_5, cbse_sci_6, kerala_sci_5, kerala_math_5])
    db.flush()

    # Approved Chapters with verified curriculum facts (prevents AI curriculum hallucination!)
    ch_water = Chapter(
        subject_id=cbse_sci_5.id,
        order_index=1,
        title_en="Water and the Water Cycle",
        title_ml="ജലവും ജലചക്രവും",
        summary_en="Evaporation, condensation, precipitation, collection, and conservation of water.",
        summary_ml="ബാഷ്പീകരണം, സാന്ദ്രീകരണം, വർഷപാതം, ജലസംരക്ഷണം.",
        approved_facts_json=[
            {"fact": "Solar heat warms liquid surface water and turns it into water vapour (evaporation)."},
            {"fact": "As warm water vapour rises higher into cooler air, it cools into tiny droplets forming clouds (condensation)."},
            {"fact": "When cloud droplets combine and grow heavy, water falls back as rain, hail, or snow (precipitation)."},
            {"fact": "A water molecule (H2O) consists of two hydrogen atoms bonded to one oxygen atom."},
        ],
    )
    ch_fractions = Chapter(
        subject_id=cbse_math_5.id,
        order_index=1,
        title_en="Parts and Wholes — Fractions",
        title_ml="ഭിന്നസംഖ്യകൾ — ഭാഗങ്ങളും പൂർണ്ണവും",
        summary_en="Numerator, denominator, equivalent fractions, and visual comparison.",
        summary_ml="അംശം, ഛേദം, തുല്യ ഭിന്നസംഖ്യകൾ.",
        approved_facts_json=[
            {"fact": "A fraction represents equal parts of a whole: numerator (top) counts chosen parts, denominator (bottom) counts total equal parts."},
            {"fact": "Multiplying or dividing both numerator and denominator by the same non-zero number gives an equivalent fraction (e.g. 1/2 = 2/4 = 3/6)."},
            {"fact": "The denominator of a fraction can never be zero."},
        ],
    )
    ch_photo = Chapter(
        subject_id=kerala_sci_5.id,
        order_index=1,
        title_en="Life Mysteries in Little Chambers & Photosynthesis",
        title_ml="സസ്യങ്ങളിലെ ആഹാരനിർമ്മാണം — പ്രകാശസംശ്ലേഷണം",
        summary_en="How green plants prepare food using sunlight, chlorophyll, water, and carbon dioxide.",
        summary_ml="സൂര്യപ്രകാശം, ഹരിതകം, ജലം, കാർബൺ ഡൈ ഓക്സൈഡ് എന്നിവ ഉപയോഗിച്ച് സസ്യങ്ങൾ ആഹാരം നിർമ്മിക്കുന്നു.",
        approved_facts_json=[
            {"fact": "ഹരിതകം (Chlorophyll) ഉള്ള ഇലകൾ സൂര്യപ്രകാശം ആഗിരണം ചെയ്യുന്നു."},
            {"fact": "വേരുകൾ വഴി ജലം (Water) എടുക്കുകയും ആസ്യരന്ധ്രങ്ങൾ (Stomata) വഴി കാർബൺ ഡൈ ഓക്സൈഡ് സ്വീകരിക്കുകയും ചെയ്യുന്നു."},
            {"fact": "പ്രകാശസംശ്ലേഷണത്തിന്റെ ഫലമായി ഗ്ലൂക്കോസും (ആഹാരം) ഓക്സിജനും ഉണ്ടാകുന്നു."},
        ],
    )
    ch_solar = Chapter(
        subject_id=cbse_sci_6.id,
        order_index=1,
        title_en="Earth in the Solar System",
        title_ml="സൗരയൂഥത്തിലെ ഭൂമി",
        summary_en="The Sun, eight planets in order, terrestrial vs gas giants, and Earth's rotation/revolution.",
        summary_ml="സൂര്യനും എട്ട് ഗ്രഹങ്ങളും ഭൂമിയുടെ ചലനങ്ങളും.",
        approved_facts_json=[
            {"fact": "The eight planets in order from the Sun are Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune."},
            {"fact": "Earth rotates on its tilted axis roughly every 24 hours causing day and night, and revolves around the Sun in about 365.25 days."},
            {"fact": "Jupiter is the largest planet in our Solar System."},
        ],
    )
    db.add_all([ch_water, ch_fractions, ch_photo, ch_solar])
    db.flush()

    course_sci = Course(
        curriculum_id=cbse.id,
        subject_id=cbse_sci_5.id,
        grade=5,
        title_en="Grade 5 Interactive Science Explorations",
        title_ml="ക്ലാസ് 5 ശാസ്ത്ര പരീക്ഷണങ്ങൾ",
        description="Visual 2D/3D CBSE Grade 5 Science course.",
        status="published",
    )
    course_kl = Course(
        curriculum_id=kerala.id,
        subject_id=kerala_sci_5.id,
        grade=5,
        title_en="Kerala SCERT Class 5 Basic Science",
        title_ml="കേരള സിലബസ് ക്ലാസ് 5 അടിസ്ഥാന ശാസ്ത്രം",
        description="Bilingual Malayalam & English SCERT Basic Science lessons.",
        status="published",
    )
    db.add_all([course_sci, course_kl])
    db.flush()

    # Store caption asset for interactive video lesson
    storage = get_storage()
    stored_vtt = storage.put_bytes("caption", _generate_minimal_valid_mp4_or_vtt(), "text/vtt", ".vtt")
    caption_asset = MediaAsset(
        asset_kind="caption",
        title="Solar System Captions (EN)",
        storage_provider=stored_vtt.storage_provider,
        storage_key=stored_vtt.storage_key,
        mime_type="text/vtt",
        size_bytes=stored_vtt.size_bytes,
        sha256_hash=stored_vtt.sha256_hash,
        is_approved_library_asset=True,
    )
    # Procedural canvas-backed / upload-replaceable educational video descriptor
    video_asset = MediaAsset(
        asset_kind="video",
        title="[Sample Video] Solar System Orbit Tour",
        storage_provider="local",
        storage_key="library/procedural-solar-tour",
        mime_type="video/webm",
        size_bytes=0,
        duration_ms=16000,
        is_approved_library_asset=True,
        metadata_json={"procedural_track": "solar-orbit-tour", "caption_asset_id": ""},
    )
    db.add_all([caption_asset, video_asset])
    db.flush()

    # --- SAMPLE LESSON 1: CBSE Grade 5 Science (Water Cycle) ---
    les1 = Lesson(
        course_id=course_sci.id,
        subject_id=cbse_sci_5.id,
        chapter_id=ch_water.id,
        curriculum_id=cbse.id,
        slug="sample-cbse-g5-water-cycle",
        title="The Water Cycle & States of Water",
        title_ml="ജലചക്രവും ജലത്തിന്റെ അവസ്ഥകളും",
        summary="Explore evaporation, condensation, precipitation, and H2O molecules using interactive 2D diagrams, a temperature simulation, and a 3D environment.",
        language="en",
        grade=5,
        difficulty="standard",
        estimated_minutes=15,
        status="published",
        is_sample_content=True,
        current_version_number=1,
        learning_objectives_json=[
            "Explain how solar heat drives evaporation from rivers and oceans",
            "Distinguish evaporation, condensation, and precipitation on a diagram",
            "Explore the 3D structure of an H2O molecule and water cycle terrain",
        ],
    )
    db.add(les1)
    db.flush()

    s1_1 = Scene(
        lesson_id=les1.id,
        version_number=1,
        order_index=0,
        scene_key="intro-water",
        scene_type="introduction",
        title="Where Does Rainwater Come From?",
        learning_objective="Connect everyday rain in India's monsoon to the continuous water cycle",
        narration_text="Have you watched puddles disappear on a sunny afternoon after a monsoon shower? That water did not vanish—it changed state and began a journey into the sky!",
        content_json={
            "headline": "Nature's Continuous Recycling System",
            "body": "Earth uses the same water over and over again. Powered by heat from the Sun, liquid water rises as invisible water vapour, forms clouds high in the cool sky, and returns as rain.",
            "key_terms": [
                {"term": "Evaporation", "meaning": "Liquid water warming up and turning into water vapour gas"},
                {"term": "Condensation", "meaning": "Water vapour cooling down into tiny cloud droplets"},
                {"term": "Precipitation", "meaning": "Heavy water droplets falling as rain, hail, or snow"},
            ],
        },
        visual_actions_json=[
            {
                "action": "show_diagram",
                "diagram_id": "water-cycle",
                "title": "The Complete Water Cycle",
                "visible_layers": ["sun", "ocean", "evaporation", "clouds", "precipitation"],
            }
        ],
    )
    s1_2 = Scene(
        lesson_id=les1.id,
        version_number=1,
        order_index=1,
        scene_key="diagram-stages",
        scene_type="diagram",
        title="Interactive Diagram: Trace Each Stage",
        learning_objective="Identify evaporation, condensation, precipitation, and collection",
        narration_text="Click each glowing stage on the water cycle diagram to inspect what happens to water temperature and state.",
        content_json={
            "diagram_id": "water-cycle",
            "instructions": "Select each stage on the teaching canvas or adjust the Sunlight Temperature slider.",
            "hotspots": [
                {"id": "evaporation", "label": "1. Evaporation", "detail": "Sun heats surface water into rising vapour."},
                {"id": "condensation", "label": "2. Condensation", "detail": "Cool upper air turns vapour into cloud droplets."},
                {"id": "precipitation", "label": "3. Precipitation", "detail": "Heavy droplets fall back to Earth as rain."},
                {"id": "collection", "label": "4. Collection", "detail": "Rivers and groundwater carry water back to lakes and seas."},
            ],
        },
        visual_actions_json=[
            {
                "action": "show_diagram",
                "diagram_id": "water-cycle",
                "title": "Interactive Water Cycle Stages",
                "visible_layers": ["sun", "ocean", "evaporation", "condensation", "precipitation", "collection"],
            },
            {"action": "highlight_object", "target_id": "evaporation", "color": "amber", "pulse": True},
        ],
    )
    s1_3 = Scene(
        lesson_id=les1.id,
        version_number=1,
        order_index=2,
        scene_key="sim-temperature",
        scene_type="simulation",
        title="Temperature & States of Water Simulation",
        learning_objective="Observe how heating and cooling shift ice, liquid water, and water vapour",
        narration_text="Move the temperature slider from -10°C to 110°C and observe how water molecules move faster as heat energy increases!",
        content_json={
            "simulation_id": "water-temperature-sim",
            "parameter_key": "temperature_c",
            "min": -10,
            "max": 110,
            "initial": 28,
            "unit": "°C",
            "thresholds": [
                {"max": 0, "state": "Solid (Ice)", "note": "Molecules stay locked in a crystal lattice below 0°C."},
                {"max": 99, "state": "Liquid Water", "note": "Molecules slide past one another; surface evaporation increases as water warms."},
                {"max": 120, "state": "Gas (Steam / Water Vapour)", "note": "At 100°C water boils rapidly into gas."},
            ],
        },
        visual_actions_json=[
            {"action": "change_parameter", "parameter_key": "temperature_c", "value": 28, "unit": "C"},
        ],
    )
    s1_4 = Scene(
        lesson_id=les1.id,
        version_number=1,
        order_index=3,
        scene_key="3d-water-molecule",
        scene_type="interactive_3d",
        title="3D Lab: Inside a Water Molecule & Terrain",
        learning_objective="Inspect the 3D spatial arrangement of H2O and terrain elevation",
        narration_text="Rotate and zoom the 3D model! One oxygen atom bonds with two hydrogen atoms to build every drop of rain.",
        content_json={
            "asset_id": "water-cycle-3d",
            "secondary_asset_id": "molecule-h2o",
            "caption": "Drag to rotate, scroll or pinch to zoom, and click parts to inspect labels.",
        },
        visual_actions_json=[
            {
                "action": "show_3d_scene",
                "asset_id": "water-cycle-3d",
                "focus_part": "cloud",
                "hidden_parts": [],
                "show_labels": True,
            }
        ],
    )
    s1_5 = Scene(
        lesson_id=les1.id,
        version_number=1,
        order_index=4,
        scene_key="drag-order-cycle",
        scene_type="drag_and_drop",
        title="Activity: Order the Water Cycle Journey",
        learning_objective="Sequence the four core stages starting from solar heating of the sea",
        narration_text="Arrange the four steps in order starting when sunlight warms the ocean surface.",
        content_json={
            "prompt": "Order the stages from 1st to 4th starting from sunlight warming ocean water:",
            "items": [
                {"id": "condensation", "label": "Condensation into clouds"},
                {"id": "collection", "label": "Collection in rivers and seas"},
                {"id": "evaporation", "label": "Evaporation into water vapour"},
                {"id": "precipitation", "label": "Precipitation as rain"},
            ],
        },
        visual_actions_json=[],
    )
    s1_6 = Scene(
        lesson_id=les1.id,
        version_number=1,
        order_index=5,
        scene_key="quiz-water",
        scene_type="quiz",
        title="Check Your Understanding",
        learning_objective="Verify mastery of evaporation and condensation",
        narration_text="Answer these two quick questions to test your understanding!",
        content_json={"pass_message": "Great scientific thinking!"},
        visual_actions_json=[],
    )
    db.add_all([s1_1, s1_2, s1_3, s1_4, s1_5, s1_6])
    db.flush()

    q1_drag = Question(
        subject_id=cbse_sci_5.id,
        chapter_id=ch_water.id,
        lesson_id=les1.id,
        scene_id=s1_5.id,
        question_type="drag_drop",
        language="en",
        difficulty="standard",
        concept_tag="water_cycle_sequence",
        prompt_text="Place the stages of the water cycle in order starting with sunlight warming the ocean.",
        options_json=[
            {"id": "evaporation", "label": "Evaporation into water vapour"},
            {"id": "condensation", "label": "Condensation into clouds"},
            {"id": "precipitation", "label": "Precipitation as rain"},
            {"id": "collection", "label": "Collection in rivers and seas"},
        ],
        correct_answer_json={"ordered_ids": ["evaporation", "condensation", "precipitation", "collection"]},
        hints_json=[
            "First, heat turns liquid ocean water into rising vapour.",
            "After vapour rises and cools into clouds (condensation), heavy drops fall as rain.",
        ],
        explanation_text="Sunlight drives evaporation first, rising vapour cools by condensation into clouds, falls as precipitation, and gathers via collection.",
        points=10,
    )
    q1_mcq = Question(
        subject_id=cbse_sci_5.id,
        chapter_id=ch_water.id,
        lesson_id=les1.id,
        scene_id=s1_6.id,
        question_type="mcq",
        language="en",
        difficulty="standard",
        concept_tag="condensation",
        prompt_text="Why do tiny water droplets appear on the outside of a cold steel tumbler on a humid day?",
        options_json=[
            {"id": "a", "label": "Water leaked straight through the solid steel wall"},
            {"id": "b", "label": "Water vapour in the surrounding air cooled and condensed on the cold surface"},
            {"id": "c", "label": "The cold steel boiled the air around it"},
            {"id": "d", "label": "Sunlight melted the steel surface"},
        ],
        correct_answer_json={
            "selected_id": "b",
            "misconceptions": {"a": "believes_water_passes_through_metal"},
        },
        hints_json=[
            "Think about what happens when invisible water vapour in warm air touches a cold surface.",
            "It is the exact same process that forms clouds high in the cool sky!",
        ],
        explanation_text="Water vapour present in the air cools down when it touches the cold tumbler and condenses into liquid droplets.",
        points=10,
    )
    q1_num = Question(
        subject_id=cbse_sci_5.id,
        chapter_id=ch_water.id,
        lesson_id=les1.id,
        scene_id=s1_6.id,
        question_type="numerical",
        language="en",
        difficulty="foundation",
        concept_tag="states_of_water",
        prompt_text="At sea level, at what temperature in °C does pure liquid water boil rapidly into steam?",
        options_json=[],
        correct_answer_json={"value": 100, "tolerance": 0.5},
        hints_json=["Ice melts at 0°C, and pure water boils at a round three-digit Celsius number."],
        explanation_text="Pure water boils at 100°C at standard sea-level atmospheric pressure.",
        points=10,
    )
    db.add_all([q1_drag, q1_mcq, q1_num])
    db.add(
        LessonVersion(
            lesson_id=les1.id,
            version_number=1,
            title=les1.title,
            language="en",
            scenes_snapshot_json=[{"scene_key": s.scene_key, "scene_type": s.scene_type} for s in [s1_1, s1_2, s1_3, s1_4, s1_5, s1_6]],
            change_notes="Initial CBSE Grade 5 sample lesson",
        )
    )

    # --- SAMPLE LESSON 2: CBSE Grade 5 Mathematics (Equivalent Fractions) ---
    les2 = Lesson(
        subject_id=cbse_math_5.id,
        chapter_id=ch_fractions.id,
        curriculum_id=cbse.id,
        slug="sample-cbse-g5-equivalent-fractions",
        title="Understanding Equivalent Fractions",
        title_ml="തുല്യ ഭിന്നസംഖ്യകൾ",
        summary="Fold chapatis, slice interactive 2D fraction bars, compare tables, and master equivalent fractions.",
        language="en",
        grade=5,
        difficulty="standard",
        estimated_minutes=15,
        status="published",
        is_sample_content=True,
        current_version_number=1,
        learning_objectives_json=[
            "Represent numerator and denominator visually with equal parts",
            "Discover why 1/2, 2/4, and 4/8 cover the exact same amount",
            "Solve numerical and multiple-choice fraction equivalence problems",
        ],
    )
    db.add(les2)
    db.flush()

    s2_1 = Scene(
        lesson_id=les2.id,
        version_number=1,
        order_index=0,
        scene_key="fraction-intro",
        scene_type="mathematics",
        title="Sharing One Whole Equally",
        learning_objective="Understand numerator and denominator as equal divisions",
        narration_text="Suppose two friends share a warm Kerala parotta or chapati. If one eats 1 out of 2 equal halves, and the other cuts theirs into 4 equal quarters and eats 2 quarters—who ate more?",
        content_json={
            "formula_latex": "\\frac{1}{2} = \\frac{1 \\times 2}{2 \\times 2} = \\frac{2}{4} = \\frac{4}{8}",
            "steps": [
                "Denominator (bottom number) tells how many EQUAL parts make the whole.",
                "Numerator (top number) tells how many equal parts we selected.",
                "Both 1/2 and 2/4 cover the exact same half of the whole!",
            ],
        },
        visual_actions_json=[
            {
                "action": "show_diagram",
                "diagram_id": "fraction-bars",
                "title": "Visual Fraction Bars: 1/2 vs 2/4 vs 4/8",
                "visible_layers": ["half", "quarters", "eighths"],
            },
            {
                "action": "show_formula",
                "latex": "\\frac{1}{2} = \\frac{2}{4} = \\frac{4}{8}",
                "label": "Equivalent Fractions Rule",
                "steps": ["Multiply numerator and denominator by 2"],
            },
        ],
    )
    s2_2 = Scene(
        lesson_id=les2.id,
        version_number=1,
        order_index=1,
        scene_key="fraction-2d-canvas",
        scene_type="interactive_2d",
        title="2D Interactive Canvas: Build Equivalent Bars",
        learning_objective="Manipulate 2D fraction tiles and verify equal widths",
        narration_text="Click segments on the 2D fraction canvas to shade quarters and eighths until they match 1/2!",
        content_json={
            "diagram_id": "fraction-bars",
            "target_fraction": "1/2",
            "interactive_denominator": 8,
        },
        visual_actions_json=[
            {
                "action": "show_diagram",
                "diagram_id": "fraction-bars",
                "title": "Shade Eighths to Match One Half",
                "visible_layers": ["half", "eighths"],
            }
        ],
    )
    s2_3 = Scene(
        lesson_id=les2.id,
        version_number=1,
        order_index=2,
        scene_key="fraction-comparison",
        scene_type="comparison",
        title="Equal Parts vs Unequal Cuts",
        learning_objective="Avoid the misconception that any cut creates a valid fraction",
        narration_text="Remember: a fraction denominator ONLY counts when every piece has the same size!",
        content_json={
            "left_title": "Valid Fraction (Equal Parts)",
            "left_points": ["Every slice has identical area", "2 out of 4 equal slices = 2/4 = 1/2"],
            "right_title": "Not a Valid Fraction Cut",
            "right_points": ["One giant slice and three tiny crumbs", "Counting unequal pieces misleads you!"],
        },
        visual_actions_json=[],
    )
    s2_4 = Scene(
        lesson_id=les2.id,
        version_number=1,
        order_index=3,
        scene_key="fraction-quiz",
        scene_type="assessment",
        title="Fractions Mastery Check",
        learning_objective="Calculate missing numerator for an equivalent fraction",
        narration_text="Try solving these two fraction challenges on your own!",
        content_json={},
        visual_actions_json=[],
    )
    db.add_all([s2_1, s2_2, s2_3, s2_4])
    db.flush()

    q2_num = Question(
        subject_id=cbse_math_5.id,
        chapter_id=ch_fractions.id,
        lesson_id=les2.id,
        scene_id=s2_4.id,
        question_type="numerical",
        language="en",
        difficulty="standard",
        concept_tag="equivalent_fractions",
        prompt_text="Find the missing numerator: 3/4 = ?/12",
        options_json=[],
        correct_answer_json={"value": 9, "tolerance": 0.01},
        hints_json=[
            "Look at the denominator: 4 was multiplied by 3 to make 12.",
            "Multiply the numerator 3 by 3 as well!",
        ],
        explanation_text="Since 4 × 3 = 12, multiply the numerator by 3 too: 3 × 3 = 9. So 3/4 = 9/12.",
        points=10,
    )
    q2_tf = Question(
        subject_id=cbse_math_5.id,
        chapter_id=ch_fractions.id,
        lesson_id=les2.id,
        scene_id=s2_4.id,
        question_type="true_false",
        language="en",
        difficulty="foundation",
        concept_tag="equivalent_fractions",
        prompt_text="True or False: 2/6 is equivalent to 1/3.",
        options_json=[{"id": "true", "label": "True"}, {"id": "false", "label": "False"}],
        correct_answer_json={"value": True},
        hints_json=["Divide both 2 and 6 by 2."],
        explanation_text="Dividing numerator 2 and denominator 6 by 2 gives 1/3, so they are equivalent!",
        points=10,
    )
    db.add_all([q2_num, q2_tf])
    db.add(
        LessonVersion(
            lesson_id=les2.id,
            version_number=1,
            title=les2.title,
            language="en",
            scenes_snapshot_json=[{"scene_key": s.scene_key, "scene_type": s.scene_type} for s in [s2_1, s2_2, s2_3, s2_4]],
            change_notes="Initial CBSE Grade 5 Math sample lesson",
        )
    )

    # --- SAMPLE LESSON 3: Kerala State Grade 5 Basic Science (Malayalam) ---
    les3 = Lesson(
        course_id=course_kl.id,
        subject_id=kerala_sci_5.id,
        chapter_id=ch_photo.id,
        curriculum_id=kerala.id,
        slug="sample-kerala-g5-photosynthesis-ml",
        title="പ്രകാശസംശ്ലേഷണം — സസ്യങ്ങളിലെ ആഹാരനിർമ്മാണം",
        title_ml="പ്രകാശസംശ്ലേഷണം — സസ്യങ്ങളിലെ ആഹാരനിർമ്മാണം",
        summary="സൂര്യപ്രകാശം, ജലം, കാർബൺ ഡൈ ഓക്സൈഡ്, ഹരിതകം എന്നിവ ഉപയോഗിച്ച് സസ്യങ്ങൾ ആഹാരം നിർമ്മിക്കുന്ന വിധം ചിത്രങ്ങളിലൂടെയും 3D കോശ മാതൃകയിലൂടെയും പഠിക്കാം.",
        language="ml",
        grade=5,
        difficulty="standard",
        estimated_minutes=15,
        status="published",
        is_sample_content=True,
        current_version_number=1,
        learning_objectives_json=[
            "പ്രകാശസംശ്ലേഷണത്തിന് ആവശ്യമായ ഘടകങ്ങൾ തിരിച്ചറിയുക",
            "ഹരിതകത്തിന്റെയും (Chlorophyll) ആസ്യരന്ധ്രങ്ങളുടെയും (Stomata) പങ്ക് മനസ്സിലാക്കുക",
            "3D സസ്യകോശ മാതൃക നിരീക്ഷിക്കുക",
        ],
    )
    db.add(les3)
    db.flush()

    s3_1 = Scene(
        lesson_id=les3.id,
        version_number=1,
        order_index=0,
        scene_key="ml-photo-intro",
        scene_type="flowchart",
        title="ഇലകളിലെ അടുക്കള — പ്രകാശസംശ്ലേഷണം",
        learning_objective="സസ്യങ്ങൾ സ്വന്തമായി ആഹാരം നിർമ്മിക്കുന്ന പ്രക്രിയ മനസ്സിലാക്കുക",
        narration_text="ഹരിതസസ്യങ്ങൾ സൂര്യപ്രകാശത്തിന്റെ സഹായത്തോടെ ഇലകളിൽ വെച്ച് സ്വന്തമായി ആഹാരം നിർമ്മിക്കുന്ന പ്രക്രിയയാണ് പ്രകാശസംശ്ലേഷണം (Photosynthesis).",
        content_json={
            "steps": [
                {"step": "1", "title": "സൂര്യപ്രകാശം (Sunlight)", "detail": "ഇലകളിലെ ഹരിതകം പ്രകാശോർജ്ജം ആഗിരണം ചെയ്യുന്നു."},
                {"step": "2", "title": "ജലവും കാർബൺ ഡൈ ഓക്സൈഡും", "detail": "വേരുകൾ ജലവും ഇലയിലെ ആസ്യരന്ധ്രങ്ങൾ കാർബൺ ഡൈ ഓക്സൈഡും സ്വീകരിക്കുന്നു."},
                {"step": "3", "title": "ഗ്ലൂക്കോസും ഓക്സിജനും", "detail": "സസ്യം ഗ്ലൂക്കോസ് ആഹാരമായി നിർമ്മിക്കുകയും ഓക്സിജൻ പുറത്തുവിടുകയും ചെയ്യുന്നു."},
            ]
        },
        visual_actions_json=[
            {
                "action": "show_diagram",
                "diagram_id": "photosynthesis",
                "title": "പ്രകാശസംശ്ലേഷണം (Photosynthesis)",
                "visible_layers": ["sunlight", "leaf", "co2", "water", "oxygen"],
            }
        ],
    )
    s3_2 = Scene(
        lesson_id=les3.id,
        version_number=1,
        order_index=1,
        scene_key="ml-plant-cell-3d",
        scene_type="interactive_3d",
        title="3D സസ്യകോശവും ഹരിതകണവും (3D Plant Cell)",
        learning_objective="ഹരിതകണം (Chloroplast) 3D മാതൃകയിൽ കണ്ടെത്തുക",
        narration_text="3D സസ്യകോശം തിരിച്ച് നോക്കൂ! പച്ച നിറത്തിൽ കാണുന്ന ഹരിതകണത്തിലാണ് (Chloroplast) പ്രകാശസംശ്ലേഷണം നടക്കുന്നത്.",
        content_json={
            "asset_id": "plant-cell",
            "caption": "3D സസ്യകോശം തിരിച്ച് ഹരിതകണം (Chloroplast), മർമ്മം (Nucleus) എന്നിവ പരിശോധിക്കൂ.",
        },
        visual_actions_json=[
            {
                "action": "show_3d_scene",
                "asset_id": "plant-cell",
                "focus_part": "chloroplast",
                "hidden_parts": [],
                "show_labels": True,
            }
        ],
    )
    s3_3 = Scene(
        lesson_id=les3.id,
        version_number=1,
        order_index=2,
        scene_key="ml-photo-quiz",
        scene_type="quiz",
        title="ചോദ്യോത്തരം (Quick Check)",
        learning_objective="പ്രകാശസംശ്ലേഷണ ഉൽപ്പന്നങ്ങൾ പരിശോധിക്കുക",
        narration_text="താഴെ പറയുന്ന ചോദ്യത്തിന് ശരിയായ ഉത്തരം തിരഞ്ഞെടുക്കൂ.",
        content_json={},
        visual_actions_json=[],
    )
    db.add_all([s3_1, s3_2, s3_3])
    db.flush()

    q3_mcq = Question(
        subject_id=kerala_sci_5.id,
        chapter_id=ch_photo.id,
        lesson_id=les3.id,
        scene_id=s3_3.id,
        question_type="mcq",
        language="ml",
        difficulty="standard",
        concept_tag="photosynthesis",
        prompt_text="പ്രകാശസംശ്ലേഷണ സമയത്ത് സസ്യങ്ങൾ അന്തരീക്ഷത്തിലേക്ക് പുറത്തുവിടുന്ന വാതകം ഏത്?",
        options_json=[
            {"id": "a", "label": "കാർബൺ ഡൈ ഓക്സൈഡ് (Carbon Dioxide)"},
            {"id": "b", "label": "ഓക്സിജൻ (Oxygen)"},
            {"id": "c", "label": "നൈട്രജൻ (Nitrogen)"},
            {"id": "d", "label": "ഹൈഡ്രജൻ (Hydrogen)"},
        ],
        correct_answer_json={"selected_id": "b"},
        hints_json=["നമുക്ക് ശ്വസിക്കാൻ ആവശ്യമായ ജീവവായുവാണ് സസ്യങ്ങൾ പുറത്തുവിടുന്നത്!"],
        explanation_text="പ്രകാശസംശ്ലേഷണ സമയത്ത് സസ്യങ്ങൾ കാർബൺ ഡൈ ഓക്സൈഡ് സ്വീകരിച്ച് ഓക്സിജൻ പുറത്തുവിടുന്നു.",
        points=10,
    )
    db.add(q3_mcq)
    db.add(
        LessonVersion(
            lesson_id=les3.id,
            version_number=1,
            title=les3.title,
            language="ml",
            scenes_snapshot_json=[{"scene_key": s.scene_key, "scene_type": s.scene_type} for s in [s3_1, s3_2, s3_3]],
            change_notes="Initial Kerala SCERT Malayalam sample lesson",
        )
    )

    # --- SAMPLE LESSON 4: Interactive Video & 3D Solar System (CBSE Grade 6) ---
    les4 = Lesson(
        subject_id=cbse_sci_6.id,
        chapter_id=ch_solar.id,
        curriculum_id=cbse.id,
        slug="sample-cbse-g6-solar-system-video",
        title="Exploring Our Solar System",
        title_ml="നമ്മുടെ സൗരയൂഥം",
        summary="Experience an authoritative-clock interactive video lesson with timestamped hotspots, auto-pause questions, and a live 3D Solar System simulation.",
        language="en",
        grade=6,
        difficulty="standard",
        estimated_minutes=12,
        status="published",
        is_sample_content=True,
        current_version_number=1,
        learning_objectives_json=[
            "Order the planets from the Sun",
            "Complete timestamped interactive video checkpoints",
            "Explore planetary orbits in 3D",
        ],
        primary_video_asset_id=video_asset.id,
    )
    db.add(les4)
    db.flush()

    s4_1 = Scene(
        lesson_id=les4.id,
        version_number=1,
        order_index=0,
        scene_key="solar-interactive-video",
        scene_type="interactive_video",
        title="Interactive Video Tour: From Sun to Gas Giants",
        learning_objective="Respond to timestamped hotspots and questions synchronized to the playback clock",
        narration_text="Press Play! At key timestamps the video pauses automatically for interactive hotspots and questions.",
        content_json={
            "media_asset_id": video_asset.id,
            "duration_ms": 16000,
            "chapters": [
                {"timestamp_ms": 0, "title": "The Sun & Inner Rocky Planets"},
                {"timestamp_ms": 6000, "title": "Earth's Habitable Orbit"},
                {"timestamp_ms": 11000, "title": "Jupiter & Outer Giants"},
            ],
        },
        visual_actions_json=[
            {
                "action": "show_3d_scene",
                "asset_id": "solar-system",
                "focus_part": "earth",
                "hidden_parts": [],
                "show_labels": True,
            }
        ],
    )
    s4_2 = Scene(
        lesson_id=les4.id,
        version_number=1,
        order_index=1,
        scene_key="solar-3d-sandbox",
        scene_type="interactive_3d",
        title="3D Planetary Orbit Explorer",
        learning_objective="Compare inner rocky planets and outer gas giants in 3D space",
        narration_text="Inspect the 3D Solar System! Select any planet to view its orbit radius and properties.",
        content_json={"asset_id": "solar-system"},
        visual_actions_json=[
            {
                "action": "show_3d_scene",
                "asset_id": "solar-system",
                "focus_part": "jupiter",
                "hidden_parts": [],
                "show_labels": True,
            }
        ],
    )
    db.add_all([s4_1, s4_2])
    db.flush()

    q4_vid = Question(
        subject_id=cbse_sci_6.id,
        chapter_id=ch_solar.id,
        lesson_id=les4.id,
        scene_id=s4_1.id,
        question_type="mcq",
        language="en",
        difficulty="foundation",
        concept_tag="solar_system_planets",
        prompt_text="Which planet is the third planet from the Sun and supports liquid surface water?",
        options_json=[
            {"id": "venus", "label": "Venus"},
            {"id": "earth", "label": "Earth"},
            {"id": "mars", "label": "Mars"},
            {"id": "jupiter", "label": "Jupiter"},
        ],
        correct_answer_json={"selected_id": "earth"},
        hints_json=["Mercury is 1st, Venus is 2nd—which planet comes 3rd?"],
        explanation_text="Earth is the third planet from the Sun and orbits in the habitable zone.",
        points=10,
    )
    db.add(q4_vid)
    db.flush()

    vi_1 = VideoInteraction(
        lesson_id=les4.id,
        media_asset_id=video_asset.id,
        timestamp_ms=3000,
        duration_ms=3500,
        pause_on_trigger=False,
        interaction_type="hotspot",
        title="Hotspot: The Sun Holds 99.8% of Solar System Mass",
        payload_json={"x_pct": 50, "y_pct": 48, "badge": "Star Fact", "detail": "Gravity from the Sun keeps all eight planets in orbit."},
        order_index=0,
    )
    vi_2 = VideoInteraction(
        lesson_id=les4.id,
        media_asset_id=video_asset.id,
        timestamp_ms=7000,
        duration_ms=5000,
        pause_on_trigger=True,
        interaction_type="mcq",
        title="Checkpoint Question: Third Planet from the Sun",
        payload_json={"x_pct": 62, "y_pct": 45},
        question_id=q4_vid.id,
        order_index=1,
    )
    vi_3 = VideoInteraction(
        lesson_id=les4.id,
        media_asset_id=video_asset.id,
        timestamp_ms=12000,
        duration_ms=4000,
        pause_on_trigger=False,
        interaction_type="overlay_3d",
        title="3D Overlay: Inspect Jupiter",
        payload_json={"asset_id": "solar-system", "focus_part": "jupiter"},
        order_index=2,
    )
    db.add_all([vi_1, vi_2, vi_3])
    db.add(
        LessonVersion(
            lesson_id=les4.id,
            version_number=1,
            title=les4.title,
            language="en",
            scenes_snapshot_json=[{"scene_key": s4_1.scene_key, "scene_type": s4_1.scene_type}, {"scene_key": s4_2.scene_key, "scene_type": s4_2.scene_type}],
            change_notes="Initial Interactive Video Solar System sample lesson",
        )
    )
    db.commit()
    seed_maths_courses(db)
    seed_logic_functions_course(db)
    seed_english_course(db)
    seed_class1_courses(db)
    _upgrade_flagship_cinematic_lessons(db)
    _ensure_dev_admin(db)


def _upgrade_flagship_cinematic_lessons(db: Session) -> None:
    """Idempotently enrich flagship demonstration lessons with validated cinematic scene metadata.

    Preserves exact scene counts (e.g., 6 scenes for Water Cycle), scene keys, and question IDs.
    """
    water_lesson = db.scalar(select(Lesson).where(Lesson.slug == "sample-cbse-g5-water-cycle"))
    if water_lesson:
        scenes = db.scalars(
            select(Scene)
            .where(Scene.lesson_id == water_lesson.id, Scene.version_number == water_lesson.current_version_number)
            .order_by(Scene.order_index)
        ).all()

        upgrades = {
            "intro-water": {
                "immersive_mode": "cinematic_storytelling",
                "narrative_stage": "opening_hook",
                "atmosphere": "monsoon_sky",
                "camera_instructions": {"preset": "hero_dolly", "zoom": 1.04, "duration_sec": 1.6},
                "transition_behaviour": {"kind": "cinematic_fade", "duration_ms": 500},
                "visual_assets": [
                    {
                        "id": "water-cycle-backdrop",
                        "kind": "illustrated_backdrop",
                        "asset_ref": "monsoon_sky",
                        "label": "Monsoon Atmosphere Scene",
                        "fallback_label": "High-contrast title banner",
                        "license": "CC0-1.0 / EduX Original",
                    }
                ],
                "animation_timeline": [
                    {"at_sec": 0.2, "target": "headline", "effect": "slide_up", "duration_sec": 0.7},
                    {"at_sec": 1.5, "target": "sub", "effect": "fade_in", "duration_sec": 0.6},
                ],
                "accessibility": {
                    "alt_text": "Atmospheric monsoon landscape with drifting clouds, sunlight beams, Western Ghats ridges, and rising water vapour.",
                    "reduced_motion_summary": "Static monsoon scene introducing how rain puddles cycle into clouds.",
                    "keyboard_hints": "Space to play or pause, Left/Right arrows to seek.",
                    "high_contrast_safe": True,
                },
            },
            "diagram-stages": {
                "immersive_mode": "animated_explanation",
                "narrative_stage": "explanation",
                "atmosphere": "monsoon_sky",
                "camera_instructions": {"preset": "wide", "duration_sec": 0.8},
                "transition_behaviour": {"kind": "parallax_sweep", "duration_ms": 420},
                "visual_assets": [
                    {
                        "id": "water-cycle-diagram",
                        "kind": "svg_diagram",
                        "asset_ref": "water-cycle",
                        "label": "Hydrological Water Cycle Cross-Section",
                        "fallback_label": "Stage list summary",
                        "license": "CC0-1.0 / EduX Original",
                    }
                ],
                "animation_timeline": [
                    {"at_sec": 0.5, "target": "evaporation", "effect": "spotlight", "duration_sec": 1.2},
                    {"at_sec": 2.4, "target": "condensation", "effect": "spotlight", "duration_sec": 1.2},
                    {"at_sec": 4.4, "target": "precipitation", "effect": "spotlight", "duration_sec": 1.2},
                    {"at_sec": 6.2, "target": "collection", "effect": "spotlight", "duration_sec": 1.2},
                ],
                "accessibility": {
                    "alt_text": "Interactive cross-section diagram tracing evaporation, condensation, precipitation, and collection.",
                    "reduced_motion_summary": "Labeled static diagram of the four water cycle stages.",
                    "keyboard_hints": "Tab to jump across interactive hotspots and press Enter to zoom in.",
                    "high_contrast_safe": True,
                },
            },
            "sim-temperature": {
                "immersive_mode": "virtual_experiment",
                "narrative_stage": "student_interaction",
                "atmosphere": "lab_obsidian",
                "camera_instructions": {"preset": "wide", "duration_sec": 0.6},
                "transition_behaviour": {"kind": "cross_dissolve", "duration_ms": 380},
                "visual_assets": [
                    {
                        "id": "states-canvas-sim",
                        "kind": "canvas_sim",
                        "asset_ref": "states-of-matter",
                        "label": "Molecular States of Water Simulation",
                        "fallback_label": "Temperature phase table",
                        "license": "CC0-1.0 / EduX Original",
                    }
                ],
                "interaction_definitions": [
                    {
                        "id": "temp-slider",
                        "kind": "slider",
                        "label": "Temperature (°C)",
                        "parameter_key": "temperature_c",
                        "min": -10,
                        "max": 110,
                        "unit": "°C",
                        "teacher_reaction": "Observe particle speed as you cross 0°C and 100°C!",
                    },
                    {
                        "id": "record-trial",
                        "kind": "experiment_trial",
                        "label": "Record Observation Trial",
                    },
                ],
                "accessibility": {
                    "alt_text": "Interactive particle motion lab where students control temperature from -10°C ice to 110°C steam.",
                    "reduced_motion_summary": "Adjustable temperature readout showing Solid, Liquid, or Gas thresholds.",
                    "keyboard_hints": "Use Left/Right arrow keys on the slider to change temperature.",
                    "high_contrast_safe": True,
                },
            },
            "3d-water-molecule": {
                "immersive_mode": "3d_exploration",
                "narrative_stage": "demonstration",
                "atmosphere": "lab_obsidian",
                "secondary_asset_id": "molecule-h2o",
                "camera_instructions": {"preset": "orbit", "position": [0.4, 2.8, 6.8], "target": [0, 0, 0], "duration_sec": 1.0},
                "transition_behaviour": {"kind": "camera_dolly", "duration_ms": 480},
                "visual_assets": [
                    {
                        "id": "water-cycle-glb",
                        "kind": "glb_3d",
                        "asset_ref": "/models/water-cycle-3d.glb",
                        "label": "3D Watershed & Cloud Cycle",
                        "fallback_label": "Interactive 2D Water Cycle Plate",
                        "license": "CC0-1.0 / EduX Original Procedural Blender Asset",
                    },
                    {
                        "id": "molecule-h2o-glb",
                        "kind": "glb_3d",
                        "asset_ref": "/models/molecule-h2o.glb",
                        "label": "3D Water Molecule (H2O)",
                        "fallback_label": "H2O Atomic Composition Card",
                        "license": "CC0-1.0 / EduX Original Procedural Blender Asset",
                    },
                ],
                "accessibility": {
                    "alt_text": "Interactive 3D Blender models of a watershed terrain and an H2O water molecule.",
                    "reduced_motion_summary": "2D Lite fallback diagram showing labeled watershed stages.",
                    "keyboard_hints": "Click any part button or camera preset to inspect.",
                    "high_contrast_safe": True,
                },
            },
            "drag-order-cycle": {
                "immersive_mode": "educational_game",
                "narrative_stage": "challenge",
                "atmosphere": "lab_obsidian",
                "transition_behaviour": {"kind": "cinematic_fade", "duration_ms": 380},
                "accessibility": {
                    "alt_text": "Interactive sequence ordering game for the four water cycle stages.",
                    "reduced_motion_summary": "Use the Move Up and Move Down buttons to order the stages.",
                    "keyboard_hints": "Tab to Move Up / Move Down buttons and press Enter.",
                    "high_contrast_safe": True,
                },
            },
            "quiz-water": {
                "immersive_mode": "knowledge_challenge",
                "narrative_stage": "verification",
                "atmosphere": "lab_obsidian",
                "transition_behaviour": {"kind": "cinematic_fade", "duration_ms": 380},
                "accessibility": {
                    "alt_text": "Knowledge verification quiz with hints and server-graded feedback.",
                    "reduced_motion_summary": "Multiple-choice and numerical check questions with instant feedback.",
                    "keyboard_hints": "Tab between options and press Enter to submit.",
                    "high_contrast_safe": True,
                },
            },
        }

        for sc in scenes:
            patch = upgrades.get(sc.scene_key)
            if patch:
                merged = dict(sc.content_json or {})
                merged.update(patch)
                sc.content_json = merged

    # Tag fractions lesson for mathematical_visualisation and solar system for cosmos_deep
    frac_lesson = db.scalar(select(Lesson).where(Lesson.slug == "sample-cbse-g5-equivalent-fractions"))
    if frac_lesson:
        for sc in db.scalars(select(Scene).where(Scene.lesson_id == frac_lesson.id)).all():
            if sc.scene_type in ("mathematics", "formula"):
                merged = dict(sc.content_json or {})
                merged.setdefault("immersive_mode", "mathematical_visualisation")
                merged.setdefault("narrative_stage", "demonstration")
                merged.setdefault("atmosphere", "lab_obsidian")
                sc.content_json = merged

    db.commit()
