/**
 * Lesson Composition Compiler.
 *
 * Converts structured lesson scenes into a linear, time-addressable "video" timeline of segments.
 * Every on-stage frame is a pure function of (segment, localTime), so the lesson can be played,
 * paused, scrubbed and seeked exactly like a video while remaining fully interactive HTML.
 *
 * Branching: learner choices, element selections (detours) and quiz answers recompile the
 * timeline, inserting new segments right after the current point — the "video" changes based
 * on what the learner selects.
 */
import {
  type AnimationCue,
  type Approved3DSceneId,
  type ApprovedDiagramId,
  type AtmosphereTheme,
  type CameraInstruction,
  type ImmersiveSceneMode,
  type LessonQuestion,
  type LessonScene,
  type NarrativeStage,
  type TransitionBehaviour,
  resolveImmersiveMode,
} from "@edux/schemas";
import { DIAGRAM_LIBRARY, SCENE_3D_LIBRARY } from "@edux/visual-engine";

export type Lang = "en" | "ml";

export interface Selectable {
  id: string;
  label: string;
  detail: string;
}

export type StageVisual =
  | { kind: "title"; eyebrow: string; headline: string; sub: string }
  | { kind: "bullets"; heading: string; items: string[] }
  | {
      kind: "table";
      heading: string;
      head: [string, string];
      rows: Array<[string, string]>;
      personal: boolean;
    }
  | { kind: "steps"; heading: string; steps: Selectable[] }
  | {
      kind: "compare";
      heading: string;
      leftTitle: string;
      leftPoints: string[];
      rightTitle: string;
      rightPoints: string[];
    }
  | { kind: "formula"; heading: string; latex: string; steps: string[] }
  | { kind: "explore"; heading: string; diagramId: ApprovedDiagramId; selectables: Selectable[] }
  | { kind: "model3d"; heading: string; assetId: Approved3DSceneId; secondaryAssetId?: Approved3DSceneId | null }
  | {
      kind: "game";
      heading: string;
      prompt: string;
      options: Array<{ id: string; label: string }>;
      questionId?: string | null;
    }
  | {
      kind: "simulation";
      heading: string;
      paramLabel: string;
      min: number;
      max: number;
      unit: string;
      thresholds: Array<{ max: number; state: string; note: string }>;
    }
  | {
      kind: "choice";
      heading: string;
      variable: string;
      options: Array<{ id: string; label: string; hint: string; icon: ContextIcon }>;
    }
  | { kind: "quiz"; questionId: string }
  | { kind: "feedback"; questionId: string; correct: boolean; heading: string; body: string }
  | {
      kind: "spotlight";
      label: string;
      body: string;
      diagramId: ApprovedDiagramId | null;
      focusId: string;
    }
  | {
      kind: "video";
      mediaAssetId: string;
      durationMs: number;
      chapters: Array<{ timestamp_ms: number; title: string }>;
    }
  | {
      kind: "storyboard";
      heading: string;
      storyboard?: Record<string, unknown>;
      phonetics?: Array<Record<string, unknown>>;
      grammarSlots?: Array<Record<string, unknown>>;
    }
  | { kind: "recap"; heading: string; items: string[] };

export type ContextIcon = "home" | "school" | "outdoors";

export interface Segment {
  id: string;
  sceneId: string;
  sceneKey?: string;
  sceneIndex: number;
  section: string;
  /** Spoken narration (possibly translated). */
  narration: string;
  /** Narration as authored, before translation. */
  sourceNarration: string;
  visual: StageVisual;
  gate?: "choice" | "quiz" | "video";
  kind: "narration" | "interaction" | "detour" | "feedback";
  start: number;
  duration: number;
  end: number;
  /** Seconds of speech inside the segment (measured from audio when available). */
  speechSec: number;
  immersiveMode?: ImmersiveSceneMode;
  narrativeStage?: NarrativeStage;
  atmosphere?: AtmosphereTheme;
  animationTimeline?: AnimationCue[];
  cameraInstructions?: CameraInstruction;
  transitionBehaviour?: TransitionBehaviour;
}

type Draft = Omit<Segment, "start" | "duration" | "end" | "speechSec" | "narration"> & {
  narration?: string;
};

export interface Detour {
  afterId: string;
  key: string;
  label: string;
  detail: string;
  diagramId: ApprovedDiagramId | null;
  focusId: string;
}

export interface QuizResult {
  correct: boolean;
  feedback: string;
  hint: string | null;
}

export interface CompileInput {
  lessonTitle: string;
  subjectName: string;
  /** Language used for generated narration and UI-facing segment text. */
  language: Lang;
  scenes: LessonScene[];
  questions: LessonQuestion[];
  choices: Record<string, string>;
  detours: Detour[];
  quizResults: Record<string, QuizResult>;
  /** Measured speech length (seconds) keyed by narration text. */
  measured: Record<string, number>;
  primaryVideoAssetId: string | null;
  translate: (text: string) => string;
}

const L = (lang: Lang, en: string, ml: string): string => (lang === "ml" ? ml : en);
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown, fallback: number): number =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;
const isDiagramId = (v: unknown): v is ApprovedDiagramId =>
  typeof v === "string" && Object.prototype.hasOwnProperty.call(DIAGRAM_LIBRARY, v);
const is3D = (v: unknown): v is Approved3DSceneId =>
  typeof v === "string" && Object.prototype.hasOwnProperty.call(SCENE_3D_LIBRARY, v);

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function estimateSpeechSec(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  const words = clean.split(/\s+/).length;
  return Math.max(words / 2.5, clean.length / 15);
}

/* ------------------------------------------------------------------ */
/* Personalised example contexts ("every learner, their own example") */
/* ------------------------------------------------------------------ */

type Family = "water" | "plants" | "fractions" | "geometry" | "numbers" | "space" | "general";

interface ContextOption {
  id: ContextIcon;
  label: Record<Lang, string>;
  hint: Record<Lang, string>;
  heading: string;
  rows: Array<[string, string]>;
}

const CONTEXTS: Record<Family, ContextOption[]> = {
  water: [
    {
      id: "home",
      label: { en: "Home Kitchen", ml: "വീട്ടിലെ അടുക്കള" },
      hint: { en: "Cooking, steam and lids", ml: "പാചകം, ആവി, മൂടി" },
      heading: "Your example: Water in your kitchen",
      rows: [
        ["Pot of water heated to 100°C", "Boils rapidly into steam"],
        ["Cool steel lid held above the pot", "Steam condenses into droplets"],
        ["Wet towel hung near the window", "Water slowly evaporates"],
      ],
    },
    {
      id: "school",
      label: { en: "School Cricket Ground", ml: "സ്കൂൾ ക്രിക്കറ്റ് മൈതാനം" },
      hint: { en: "Dew, sunshine and bottles", ml: "മഞ്ഞ്, വെയിൽ, കുപ്പി" },
      heading: "Your example: Morning on the cricket ground",
      rows: [
        ["6:30 AM, cool grass blades", "Water vapour condenses into dew"],
        ["11:30 AM, bright sunshine", "The dew evaporates into the air"],
        ["Cold water bottle at the boundary", "Droplets form on the outside"],
      ],
    },
    {
      id: "outdoors",
      label: { en: "Kerala Monsoon Courtyard", ml: "മഴക്കാലത്തെ വീട്ടുമുറ്റം" },
      hint: { en: "Puddles, sun and rain", ml: "വെള്ളക്കെട്ട്, വെയിൽ, മഴ" },
      heading: "Your example: Rainwater in a Kerala courtyard",
      rows: [
        ["Morning rain puddle, about 1 litre", "Liquid water at 26°C"],
        ["Afternoon sunshine", "Most of it evaporates as vapour"],
        ["Cool air high above", "Vapour condenses into new rain clouds"],
      ],
    },
  ],
  plants: [
    {
      id: "home",
      label: { en: "Balcony Tulsi Plant", ml: "ബാൽക്കണിയിലെ തുളസി" },
      hint: { en: "Sunlight, water, leaves", ml: "വെയിൽ, വെള്ളം, ഇലകൾ" },
      heading: "Your example: The tulsi plant on your balcony",
      rows: [
        ["Morning sunlight on the leaves", "Chlorophyll captures light energy"],
        ["You water the pot", "Roots carry water up the stem"],
        ["Leaves in fresh air", "Take in carbon dioxide, give out oxygen"],
      ],
    },
    {
      id: "school",
      label: { en: "School Garden", ml: "സ്കൂൾ പൂന്തോട്ടം" },
      hint: { en: "Shade versus sunlight", ml: "തണലും വെയിലും" },
      heading: "Your example: Two plants in the school garden",
      rows: [
        ["Plant in full sunlight", "Makes plenty of food, grows faster"],
        ["Plant kept in deep shade", "Makes less food, grows slowly"],
        ["Both watered daily", "Water is one raw material for food"],
      ],
    },
    {
      id: "outdoors",
      label: { en: "Coconut Grove", ml: "തെങ്ങിൻതോപ്പ്" },
      hint: { en: "Tall trees and soil", ml: "ഉയരമുള്ള മരങ്ങളും മണ്ണും" },
      heading: "Your example: A coconut grove in Kerala",
      rows: [
        ["Tall palms reach for the sun", "More light means more food made"],
        ["Monsoon rain soaks the soil", "Roots absorb water for photosynthesis"],
        ["Cool shade under the trees", "Leaves above release oxygen"],
      ],
    },
  ],
  fractions: [
    {
      id: "home",
      label: { en: "Sharing a Chapati", ml: "ചപ്പാത്തി പങ്കിടൽ" },
      hint: { en: "Cutting into equal parts", ml: "തുല്യ ഭാഗങ്ങളായി മുറിക്കൽ" },
      heading: "Your example: Sharing one chapati",
      rows: [
        ["Cut into 2 equal pieces, take 1", "1/2 of the chapati"],
        ["Cut into 4 equal pieces, take 2", "2/4, the same as 1/2"],
        ["Cut into 8 equal pieces, take 4", "4/8, still the same as 1/2"],
      ],
    },
    {
      id: "school",
      label: { en: "Class Cricket Team", ml: "ക്ലാസ് ക്രിക്കറ്റ് ടീം" },
      hint: { en: "Players in groups", ml: "കളിക്കാർ ഗ്രൂപ്പുകളായി" },
      heading: "Your example: A team of 12 players",
      rows: [
        ["6 of 12 players are batting", "6/12 = 1/2 of the team"],
        ["3 of 12 players are bowling", "3/12 = 1/4 of the team"],
        ["12 of 12 players wear caps", "12/12 = 1 whole team"],
      ],
    },
    {
      id: "outdoors",
      label: { en: "Market Fruit Stall", ml: "ചന്തയിലെ പഴക്കട" },
      hint: { en: "Bananas by the dozen", ml: "ഡസൻ കണക്കിന് പഴം" },
      heading: "Your example: A dozen bananas at the market",
      rows: [
        ["Sold 6 of 12 bananas", "6/12 = 1/2 sold"],
        ["Sold 9 of 12 bananas", "9/12 = 3/4 sold"],
        ["Sold 4 of 8 mangoes", "4/8 = 1/2 sold"],
      ],
    },
  ],
  geometry: [
    {
      id: "home",
      label: { en: "Bedroom Floor & Carpet", ml: "വീട്ടിലെ മുറിയും തറയും" },
      hint: { en: "Tiles, walls and frames", ml: "ടൈലുകൾ, ചുമരുകൾ, ഫ്രെയിം" },
      heading: "Your example: Measuring your bedroom",
      rows: [
        ["Room is 4 m long and 3 m wide", "Perimeter = 2 × (4 + 3) = 14 m"],
        ["Square floor tiles inside the room", "Area = 4 × 3 = 12 sq m"],
        ["Shoebox kept on the shelf", "3D cuboid: 6 faces, 12 edges, 8 vertices"],
      ],
    },
    {
      id: "school",
      label: { en: "School Blackboard & Desk", ml: "ക്ലാസ് മുറിയിലെ ബോർഡും ഡെസ്കും" },
      hint: { en: "Borders and flat surfaces", ml: "അരികുകളും പ്രതലങ്ങളും" },
      heading: "Your example: Inside your classroom",
      rows: [
        ["Ribbon border around a 2 m × 1 m chart", "Perimeter = 6 m of ribbon"],
        ["Painting the 2 m × 1 m board", "Area = 2 sq m of paint"],
        ["Chalk stick on the ledge", "3D cylinder with 2 circular bases"],
      ],
    },
    {
      id: "outdoors",
      label: { en: "School Football Field", ml: "സ്കൂൾ കളിസ്ഥലം" },
      hint: { en: "Running track and grass", ml: "ട്രാക്കും പുൽത്തകിടിയും" },
      heading: "Your example: The school playground",
      rows: [
        ["Running one full lap around 50 m × 30 m", "Perimeter = 160 m"],
        ["Grass turf covering the inside", "Area = 1,500 sq m"],
        ["Traffic cones on the track", "3D cones with 1 circular base and 1 apex"],
      ],
    },
  ],
  numbers: [
    {
      id: "home",
      label: { en: "Kitchen Spice Jars", ml: "അടുക്കളയിലെ പാത്രങ്ങൾ" },
      hint: { en: "Arranging in equal rows", ml: "തുല്യ നിരകളിൽ അടുക്കൽ" },
      heading: "Your example: Arranging 12 jars at home",
      rows: [
        ["2 shelves with 6 jars each", "2 and 6 are factors of 12"],
        ["3 shelves with 4 jars each", "3 and 4 are factors of 12"],
        ["Trying 5 shelves equally", "2 left over — 5 is not a factor"],
      ],
    },
    {
      id: "school",
      label: { en: "Morning Assembly Lines", ml: "സ്കൂൾ അസംബ്ലി വരികൾ" },
      hint: { en: "Grouping classmates equally", ml: "തുല്യ ഗ്രൂപ്പുകളാക്കൽ" },
      heading: "Your example: Lining up 24 students",
      rows: [
        ["4 rows of 6 students", "4 × 6 = 24 (zero students left out)"],
        ["Bells ring every 4 and 6 minutes", "Both ring together at 12 min (LCM)"],
        ["7 students in a music club", "7 is prime — only 1 × 7 works"],
      ],
    },
    {
      id: "outdoors",
      label: { en: "Planting Saplings", ml: "വൃക്ഷത്തൈ നടീൽ" },
      hint: { en: "Equal rows in a garden", ml: "തോട്ടത്തിലെ തുല്യ നിരകൾ" },
      heading: "Your example: Planting in a Kerala garden",
      rows: [
        ["12 mango saplings in 3 rows", "4 saplings per row (3 × 4 = 12)"],
        ["Watering every 2 days, fertilizing every 3", "Both happen on Day 6 (LCM)"],
        ["11 coconut saplings", "11 is prime — only 1 row of 11"],
      ],
    },
  ],
  space: [
    {
      id: "home",
      label: { en: "Day and Night at Home", ml: "വീട്ടിലെ പകലും രാത്രിയും" },
      hint: { en: "Sunrise to sunset", ml: "ഉദയം മുതൽ അസ്തമയം വരെ" },
      heading: "Your example: One day at your home",
      rows: [
        ["6 AM, sunrise from the east", "Your side of Earth turns toward the Sun"],
        ["12 noon, short shadows", "The Sun is high in your sky"],
        ["7 PM, night begins", "Your side turns away from the Sun"],
      ],
    },
    {
      id: "school",
      label: { en: "School Sundial", ml: "സ്കൂളിലെ സൂര്യഘടികാരം" },
      hint: { en: "Shadows over a day", ml: "ഒരു ദിവസത്തെ നിഴലുകൾ" },
      heading: "Your example: The sundial in the school yard",
      rows: [
        ["Morning assembly", "Long shadow pointing west"],
        ["Lunch break", "Shortest shadow of the day"],
        ["Last bell", "Long shadow pointing east"],
      ],
    },
    {
      id: "outdoors",
      label: { en: "Night Sky over Kerala", ml: "കേരളത്തിലെ രാത്രിയാകാശം" },
      hint: { en: "Moon, stars and planets", ml: "ചന്ദ്രൻ, നക്ഷത്രങ്ങൾ, ഗ്രഹങ്ങൾ" },
      heading: "Your example: Looking up on a clear night",
      rows: [
        ["Bright steady 'star' near the Moon", "Often Jupiter or Venus"],
        ["Twinkling points of light", "Distant stars far beyond our Sun"],
        ["The Moon changing shape weekly", "We see different lit parts as it orbits"],
      ],
    },
  ],
  general: [
    {
      id: "home",
      label: { en: "At Home", ml: "വീട്ടിൽ" },
      hint: { en: "Everyday routines", ml: "ദൈനംദിന ശീലങ്ങൾ" },
      heading: "Your example: At home",
      rows: [
        ["Morning routine", "Look for one place this idea appears"],
        ["In the kitchen", "Notice how things change with heat or time"],
        ["Evening", "Explain the idea to someone at home"],
      ],
    },
    {
      id: "school",
      label: { en: "At School", ml: "സ്കൂളിൽ" },
      hint: { en: "Classroom and playground", ml: "ക്ലാസും കളിസ്ഥലവും" },
      heading: "Your example: At school",
      rows: [
        ["In class", "Spot the idea in your textbook pictures"],
        ["On the playground", "Look for it in games and movement"],
        ["With friends", "Ask each other one question about it"],
      ],
    },
    {
      id: "outdoors",
      label: { en: "Outdoors", ml: "പുറത്ത്" },
      hint: { en: "Nature around you", ml: "ചുറ്റുമുള്ള പ്രകൃതി" },
      heading: "Your example: Outdoors",
      rows: [
        ["Trees and plants", "Observe how they change over a week"],
        ["Sky and weather", "Note what you see each morning"],
        ["Water around you", "Watch where it goes after rain"],
      ],
    },
  ],
};

function detectFamily(text: string): Family {
  const t = text.toLowerCase();
  if (/(water|rain|evapor|condens|cloud|monsoon|ജല|മഴ)/.test(t)) return "water";
  if (/(plant|photo|leaf|chloro|സസ്യ|പ്രകാശ)/.test(t)) return "plants";
  if (/(perimeter|area|solid|cube|cylinder|cone|geometry|ചുറ്റളവ്|പരപ്പളവ്|ജ്യാമിത|സമചതുര)/.test(t)) return "geometry";
  if (/(factor|multiple|prime|lcm|hcf|ഘടക|ഗുണിത|അഭാജ്യ)/.test(t)) return "numbers";
  if (/(fraction|half|equivalent|decimal|rupee|ഭിന്ന|ദശാംശ)/.test(t)) return "fractions";
  if (/(solar|planet|orbit|earth|space|സൗര|ഗ്രഹ)/.test(t)) return "space";
  return "general";
}

/* ------------------------------------------------------------------ */
/* Scene → segment drafts                                             */
/* ------------------------------------------------------------------ */

function sceneDrafts(scene: LessonScene, idx: number, input: CompileInput): Draft[] {
  const lang = input.language;
  const c = scene.content as Record<string, unknown>;
  const out: Draft[] = [];
  const mk = (suffix: string, d: Omit<Draft, "id" | "sceneId" | "sceneIndex">): void => {
    out.push({ id: `${scene.id}:${suffix}`, sceneId: scene.id, sceneIndex: idx, ...d });
  };

  const actions = (scene.visual_actions ?? []) as Array<Record<string, unknown>>;
  const diagramAction = actions.find((a) => a.action === "show_diagram");
  const action3d = actions.find((a) => a.action === "show_3d_scene");
  const sceneSection = scene.title.toUpperCase();
  const immersiveMode = resolveImmersiveMode(scene);
  const atmosphere: AtmosphereTheme | undefined =
    typeof c.atmosphere === "string" &&
    ["monsoon_sky", "lab_obsidian", "cosmos_deep", "editorial_parchment", "forest_canopy", "heritage_warm"].includes(c.atmosphere)
      ? (c.atmosphere as AtmosphereTheme)
      : /solar|planet|space|orbit/i.test(scene.title)
      ? "cosmos_deep"
      : /plant|photo|leaf/i.test(scene.title)
      ? "forest_canopy"
      : "monsoon_sky";
  const narrativeStage: NarrativeStage | undefined =
    typeof c.narrative_stage === "string" ? (c.narrative_stage as NarrativeStage) : undefined;
  const animationTimeline: AnimationCue[] | undefined = Array.isArray(c.animation_timeline)
    ? (c.animation_timeline as AnimationCue[])
    : undefined;
  const transitionBehaviour: TransitionBehaviour | undefined =
    c.transition_behaviour && typeof c.transition_behaviour === "object"
      ? (c.transition_behaviour as TransitionBehaviour)
      : undefined;
  const cameraInstructions: CameraInstruction | undefined =
    c.camera_instructions && typeof c.camera_instructions === "object"
      ? (c.camera_instructions as CameraInstruction)
      : undefined;

  const baseMeta = {
    sceneKey: scene.scene_key,
    immersiveMode,
    narrativeStage,
    atmosphere,
    animationTimeline,
    cameraInstructions,
    transitionBehaviour,
  };

  const introNarration =
    scene.narration_text.trim() ||
    L(lang, `Let's begin: ${scene.title}.`, `നമുക്ക് തുടങ്ങാം: ${scene.title}.`);

  const isTextbookStructured = Boolean(c.textbook_card);
  const hasDirect3D =
    scene.scene_type === "interactive_3d" &&
    (is3D(c.asset_3d_id) || is3D(c.asset_id) || is3D(action3d?.asset_id) || is3D(action3d?.scene_id));
  const hasDirectLab =
    scene.scene_type === "interactive_2d" &&
    (isDiagramId(c.diagram_id) || isDiagramId(diagramAction?.diagram_id));
  const directVisualScene =
    scene.scene_type === "interactive_3d" ||
    scene.scene_type === "diagram" ||
    scene.scene_type === "formula" ||
    scene.scene_type === "quiz";

  if (!hasDirect3D && !hasDirectLab && (!isTextbookStructured || !directVisualScene)) {
    mk("intro", {
      ...baseMeta,
      section: sceneSection,
      sourceNarration: introNarration,
      kind: "narration",
      visual: {
        kind: "title",
        eyebrow: L(lang, `Part ${idx + 1}`, `ഭാഗം ${idx + 1}`),
        headline: str(c.headline) || scene.title,
        sub: str(c.subtitle) || scene.learning_objective,
      },
    });
  }

  // Digital Teacher 2D Animated Storyboard / Phonetics / Grammar Smartboard
  const hasStoryboard = Boolean(c.dialogue_storyboard) || Array.isArray(c.phonetics) || Array.isArray(c.grammar_slots);
  if (hasStoryboard) {
    const sb = c.dialogue_storyboard as { lines?: Array<{ text?: string }> } | undefined;
    const lineSpeech = sb?.lines?.map((l) => l.text).filter(Boolean).join(" ") || introNarration;
    mk("storyboard", {
      section: L(lang, "2D ANIMATED CLASSROOM", "2D ക്ലാസ്സ്റൂം സ്റ്റോറി"),
      sourceNarration: lineSpeech,
      kind: "narration",
      visual: {
        kind: "storyboard",
        heading: str(c.headline) || scene.title,
        storyboard: c.dialogue_storyboard as Record<string, unknown> | undefined,
        phonetics: Array.isArray(c.phonetics) ? (c.phonetics as Array<Record<string, unknown>>) : undefined,
        grammarSlots: Array.isArray(c.grammar_slots) ? (c.grammar_slots as Array<Record<string, unknown>>) : undefined,
      },
    });
  }

  // Interactive video
  if (scene.scene_type === "interactive_video" || scene.scene_type === "video") {
    const mediaId = str(c.media_asset_id) || input.primaryVideoAssetId || "";
    if (mediaId) {
      mk("video", {
        section: L(lang, "WATCH AND RESPOND", "കണ്ട് പ്രതികരിക്കൂ"),
        sourceNarration: L(
          lang,
          "Watch this short video. It stops at checkpoints so you can answer. When you are done, press continue.",
          "ഈ ചെറിയ വീഡിയോ കാണൂ. ഇടയ്ക്ക് ചോദ്യങ്ങൾക്കായി നിൽക്കും. കഴിഞ്ഞാൽ തുടരുക അമർത്തൂ."
        ),
        kind: "interaction",
        gate: "video",
        visual: {
          kind: "video",
          mediaAssetId: mediaId,
          durationMs: num(c.duration_ms, 16000),
          chapters: Array.isArray(c.chapters)
            ? (c.chapters as Array<{ timestamp_ms: number; title: string }>)
            : [],
        },
      });
    }
  }

  // Key terms table
  const terms: Array<[string, string]> = Array.isArray(c.key_terms)
    ? (c.key_terms as Array<Record<string, unknown>>)
        .map((t) => [str(t.term), str(t.meaning)] as [string, string])
        .filter((r) => r[0].length > 0)
    : [];
  if (terms.length > 0) {
    mk("terms", {
      section: L(lang, "KEY IDEAS", "പ്രധാന ആശയങ്ങൾ"),
      sourceNarration: terms.map(([a, b]) => `${a}: ${b}.`).join(" "),
      kind: "narration",
      visual: {
        kind: "table",
        heading: L(lang, "The key ideas", "പ്രധാന ആശയങ്ങൾ"),
        head: [L(lang, "Idea", "ആശയം"), L(lang, "What it means", "അർത്ഥം")],
        rows: terms,
        personal: false,
      },
    });
  }

  // Body as bullet build
  const body = str(c.body);
  if (body && body !== introNarration) {
    mk("body", {
      section: L(lang, "IN SIMPLE WORDS", "ലളിതമായി"),
      sourceNarration: body,
      kind: "narration",
      visual: {
        kind: "bullets",
        heading: str(c.headline) || scene.title,
        items: splitSentences(body).slice(0, 4),
      },
    });
  }

  // Flowchart / timeline steps
  if (
    Array.isArray(c.steps) &&
    c.steps.length > 0 &&
    typeof c.steps[0] === "object" &&
    c.steps[0] !== null
  ) {
    const steps: Selectable[] = (c.steps as Array<Record<string, unknown>>)
      .map((s, i) => ({ id: `step-${i + 1}`, label: str(s.title), detail: str(s.detail) }))
      .filter((s) => s.label.length > 0);
    if (steps.length > 0) {
      mk("steps", {
        section: L(lang, "STEP BY STEP", "ഘട്ടം ഘട്ടമായി"),
        sourceNarration: steps.map((s) => `${s.label}. ${s.detail}`).join(" "),
        kind: "interaction",
        visual: { kind: "steps", heading: scene.title, steps },
      });
    }
  }

  // Comparison
  if (scene.scene_type === "comparison") {
    const leftPoints = Array.isArray(c.left_points) ? (c.left_points as string[]) : [];
    const rightPoints = Array.isArray(c.right_points) ? (c.right_points as string[]) : [];
    const leftTitle = str(c.left_title) || L(lang, "Correct", "ശരി");
    const rightTitle = str(c.right_title) || L(lang, "Common mistake", "സാധാരണ തെറ്റ്");
    mk("compare", {
      section: L(lang, "SIDE BY SIDE", "താരതമ്യം"),
      sourceNarration: `${leftTitle}: ${leftPoints.join(". ")}. ${rightTitle}: ${rightPoints.join(". ")}.`,
      kind: "narration",
      visual: {
        kind: "compare",
        heading: scene.title,
        leftTitle,
        leftPoints,
        rightTitle,
        rightPoints,
      },
    });
  }

  // Formula
  const latex = str(c.formula_latex) || str(c.latex);
  if (latex) {
    const fsteps = Array.isArray(c.steps)
      ? (c.steps as unknown[]).filter((s): s is string => typeof s === "string")
      : [];
    mk("formula", {
      ...baseMeta,
      section: L(lang, "BIOLOGICAL EQUATION", "സമവാക്യം"),
      sourceNarration:
        (isTextbookStructured && introNarration) ||
        fsteps.join(" ") ||
        L(lang, "Here is the relationship written as maths.", "ഇതാ ഇതിന്റെ ഗണിത രൂപം."),
      kind: "narration",
      visual: { kind: "formula", heading: scene.title, latex, steps: fsteps },
    });
  }

  // Explorable diagram (do not duplicate onto introduction hook scenes)
  const dActId = diagramAction?.diagram_id;
  const diagramId: ApprovedDiagramId | null =
    scene.scene_type === "introduction"
      ? null
      : isDiagramId(c.diagram_id)
      ? c.diagram_id
      : isDiagramId(dActId)
      ? dActId
      : null;
  if (diagramId && scene.scene_type !== "simulation") {
    const def = DIAGRAM_LIBRARY[diagramId];
    const hotspots: Selectable[] = Array.isArray(c.hotspots)
      ? (c.hotspots as Array<Record<string, unknown>>)
          .map((h) => ({ id: str(h.id), label: str(h.label), detail: str(h.detail) }))
          .filter((h) => h.id.length > 0)
      : [];
    const selectables: Selectable[] =
      hotspots.length > 0
        ? hotspots
        : def.nodes.map((n) => ({
            id: n.id,
            label: lang === "ml" ? n.labelMl : n.label,
            detail: n.description,
          }));
    const instructions = str(c.instructions);
    mk("explore", {
      ...baseMeta,
      section: L(lang, "INTERACTIVE BIOLOGY LAB", "നേരിട്ട് കാണാം"),
      sourceNarration:
        (isTextbookStructured && introNarration) ||
        (instructions ? `${instructions} ` : "") +
        L(
          lang,
          "Watch it happen on the board. Tap any part to zoom in on it.",
          "ബോർഡിൽ ഇത് സംഭവിക്കുന്നത് നോക്കൂ. ഏതെങ്കിലും ഭാഗത്ത് തൊട്ടാൽ അതിനെക്കുറിച്ച് കൂടുതൽ കാണാം."
        ),
      kind: "interaction",
      visual: {
        kind: "explore",
        heading: isTextbookStructured ? scene.title : lang === "ml" ? def.titleMl : def.titleEn,
        diagramId,
        selectables,
      },
    });
  }

  // Interactive educational game (drag_and_drop / sequence ordering)
  if (scene.scene_type === "drag_and_drop") {
    const rawItems = Array.isArray(c.items)
      ? (c.items as Array<Record<string, unknown>>)
          .map((it) => ({ id: str(it.id), label: str(it.label) }))
          .filter((it) => it.id.length > 0 && it.label.length > 0)
      : [];
    const dragQ = input.questions.find((qq) => qq.scene_id === scene.id && qq.question_type === "drag_drop");
    const gameOptions = rawItems.length > 0 ? rawItems : dragQ?.options ?? [];
    if (gameOptions.length > 0) {
      mk("game", {
        ...baseMeta,
        section: L(lang, "INTERACTIVE GAME", "പഠന ഗെയിം"),
        sourceNarration:
          str(c.prompt) ||
          L(lang, "Arrange the stages in the correct order and check your answer!", "ഘട്ടങ്ങൾ ശരിയായ ക്രമത്തിൽ അടുക്കൂ!"),
        kind: "interaction",
        visual: {
          kind: "game",
          heading: scene.title,
          prompt: str(c.prompt) || scene.learning_objective,
          options: gameOptions,
          questionId: dragQ?.id ?? null,
        },
      });
    }
  }

  // Parameter simulation
  if (scene.scene_type === "simulation") {
    const thresholds = Array.isArray(c.thresholds)
      ? (c.thresholds as Array<{ max: number; state: string; note: string }>)
      : [];
    mk("sim", {
      ...baseMeta,
      section: L(lang, "TRY IT YOURSELF", "സ്വയം ശ്രമിക്കൂ"),
      sourceNarration: L(
        lang,
        "Watch the temperature change and see what happens to the particles. Then drag the slider yourself.",
        "താപനില മാറുമ്പോൾ കണികകൾക്ക് എന്ത് സംഭവിക്കുന്നു എന്ന് നോക്കൂ. പിന്നെ സ്ലൈഡർ നിങ്ങൾ തന്നെ നീക്കി നോക്കൂ."
      ),
      kind: "interaction",
      visual: {
        kind: "simulation",
        heading: scene.title,
        paramLabel: L(lang, "Temperature", "താപനില"),
        min: num(c.min, -10),
        max: num(c.max, 110),
        unit: str(c.unit) || "°C",
        thresholds,
      },
    });
  }

  // 3D model (do not duplicate onto introduction hook scenes)
  const a3 = action3d?.asset_id ?? action3d?.scene_id;
  const assetId: Approved3DSceneId | null =
    scene.scene_type === "introduction"
      ? null
      : is3D(c.asset_3d_id)
      ? c.asset_3d_id
      : is3D(c.asset_id)
      ? c.asset_id
      : is3D(a3)
      ? a3
      : null;
  const secondaryAssetId: Approved3DSceneId | null = is3D(c.secondary_asset_id)
    ? c.secondary_asset_id
    : null;
  if (assetId) {
    const def3 = SCENE_3D_LIBRARY[assetId];
    mk("model", {
      ...baseMeta,
      section: L(lang, "3D INTERACTIVE LAB", "3D കാഴ്ച"),
      sourceNarration:
        ((isTextbookStructured || hasDirect3D) && introNarration) ||
        str(c.caption) ||
        L(
          lang,
          "Here is a 3D model. Drag to turn it, and tap a part to learn its name.",
          "ഇതാ ഒരു 3D മാതൃക. തിരിക്കാൻ വലിക്കൂ, ഭാഗങ്ങളുടെ പേര് അറിയാൻ തൊടൂ."
        ),
      kind: "interaction",
      visual: {
        kind: "model3d",
        heading:
          isTextbookStructured || hasDirect3D
            ? scene.title
            : lang === "ml"
            ? def3.titleMl
            : def3.titleEn,
        assetId,
        secondaryAssetId,
      },
    });
  }

  // Recap
  if (Array.isArray(c.summary_points) && c.summary_points.length > 0) {
    const items = (c.summary_points as unknown[]).filter(
      (s): s is string => typeof s === "string"
    );
    mk("recap", {
      section: L(lang, "RECAP", "പുനരവലോകനം"),
      sourceNarration: items.join(" "),
      kind: "narration",
      visual: { kind: "recap", heading: scene.title, items },
    });
  }

  // Questions (gated)
  for (const q of input.questions.filter((qq) => qq.scene_id === scene.id)) {
    mk(`quiz-${q.id}`, {
      section: L(lang, "QUICK CHECK", "ചെറിയ ചോദ്യം"),
      sourceNarration: q.prompt_text,
      kind: "interaction",
      gate: "quiz",
      visual: { kind: "quiz", questionId: q.id },
    });
  }

  return out;
}

function personalizationDrafts(
  scene: LessonScene,
  idx: number,
  family: Family,
  input: CompileInput
): Draft[] {
  const lang = input.language;
  const opts = CONTEXTS[family];
  const base = { sceneId: scene.id, sceneIndex: idx };
  const out: Draft[] = [
    {
      ...base,
      id: `${scene.id}:choice`,
      section: L(lang, "YOUR TURN", "നിങ്ങളുടെ ഊഴം"),
      sourceNarration: L(
        lang,
        "Now, an interaction for you. Which of these is most like your everyday life? Tap your answer. The lesson waits for you, and then shows an example made for you.",
        "ഇനി നിങ്ങൾക്കുള്ള ഒരു ചോദ്യം. ഇവയിൽ ഏതാണ് നിങ്ങളുടെ ദിവസത്തോട് ഏറ്റവും അടുത്തത്? ഒന്ന് തൊടൂ. ക്ലാസ് നിങ്ങൾക്കായി കാത്തിരിക്കും, പിന്നെ നിങ്ങൾക്കായി ഒരു ഉദാഹരണം കാണിക്കും."
      ),
      kind: "interaction",
      gate: "choice",
      visual: {
        kind: "choice",
        heading: L(lang, "Which one is most like your day?", "ഇവയിൽ ഏതാണ് നിങ്ങളുടെ ദിവസം പോലെ?"),
        variable: "context",
        options: opts.map((o) => ({
          id: o.id,
          label: o.label[lang],
          hint: o.hint[lang],
          icon: o.id,
        })),
      },
    },
  ];

  const pick = opts.find((o) => o.id === input.choices.context);
  if (pick) {
    out.push({
      ...base,
      id: `${scene.id}:example-${pick.id}`,
      section: L(lang, "YOUR EXAMPLE", "നിങ്ങളുടെ ഉദാഹരണം"),
      sourceNarration: `${pick.heading}. ${pick.rows.map(([a, b]) => `${a}: ${b}.`).join(" ")}`,
      kind: "narration",
      visual: {
        kind: "table",
        heading: pick.heading,
        head: [L(lang, "Situation", "സാഹചര്യം"), L(lang, "What happens", "എന്ത് സംഭവിക്കുന്നു")],
        rows: pick.rows,
        personal: true,
      },
    });
    out.push({
      ...base,
      id: `${scene.id}:notice`,
      section: L(lang, "EVERY LEARNER, THEIR OWN EXAMPLE", "ഓരോ കുട്ടിക്കും സ്വന്തം ഉദാഹരണം"),
      sourceNarration: L(
        lang,
        "Did you notice? That example was made for your choice. Another learner in the same class sees a different one, and the lesson remembers your answer for the parts that follow.",
        "ശ്രദ്ധിച്ചോ? ആ ഉദാഹരണം നിങ്ങളുടെ തിരഞ്ഞെടുപ്പിനായി ഉണ്ടാക്കിയതാണ്. അതേ ക്ലാസിലെ മറ്റൊരു കുട്ടി വേറൊന്ന് കാണും. നിങ്ങളുടെ ഉത്തരം ക്ലാസ് ഓർത്തുവയ്ക്കും."
      ),
      kind: "narration",
      visual: {
        kind: "bullets",
        heading: L(lang, "Every learner, their own example", "ഓരോ കുട്ടിക്കും സ്വന്തം ഉദാഹരണം"),
        items: [
          L(lang, `You chose: ${pick.label.en}`, `നിങ്ങൾ തിരഞ്ഞെടുത്തത്: ${pick.label.ml}`),
          L(lang, "Another learner may see a different example", "മറ്റൊരാൾ വേറൊരു ഉദാഹരണം കാണാം"),
          L(lang, "The lesson remembers your choice", "നിങ്ങളുടെ തിരഞ്ഞെടുപ്പ് ക്ലാസ് ഓർക്കും"),
        ],
      },
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Timeline assembly                                                   */
/* ------------------------------------------------------------------ */

export function compileTimeline(input: CompileInput): Segment[] {
  const lang = input.language;
  const family = detectFamily(`${input.lessonTitle} ${input.subjectName}`);
  const drafts: Draft[] = [];

  const allowPersonalizationPrompt = input.scenes.some(
    (s) => Boolean((s.content as Record<string, unknown> | undefined)?.personalization_prompt)
  );

  input.scenes.forEach((scene, idx) => {
    const ds = sceneDrafts(scene, idx, input);
    if (idx === 0 && allowPersonalizationPrompt) {
      const nonQuiz = ds.filter((d) => d.gate !== "quiz");
      const quiz = ds.filter((d) => d.gate === "quiz");
      drafts.push(...nonQuiz, ...personalizationDrafts(scene, idx, family, input), ...quiz);
    } else {
      drafts.push(...ds);
    }
  });

  const expanded: Draft[] = [];
  for (const d of drafts) {
    expanded.push(d);
    if (d.visual.kind === "quiz") {
      const qid = d.visual.questionId;
      const r = input.quizResults[qid];
      if (r) {
        const rawBody = r.correct || !r.hint ? r.feedback : `${r.feedback} ${r.hint}`;
        const cleanBody =
          rawBody
            .replace(/^(correct|not quite(?: yet)?|great job|well done|ശരിയാണ്|ശരിയായില്ല)[!.:—–-\s]+/i, "")
            .trim() || rawBody;
        const alreadyPrefixed = /^(not quite|correct|great job|well done|ശരിയാണ്|ശരിയായില്ല)/i.test(rawBody.trim());
        const prefix = alreadyPrefixed
          ? ""
          : `${r.correct ? L(lang, "Correct.", "ശരിയാണ്.") : L(lang, "Not quite yet.", "ശരിയായില്ല.")} `;
        expanded.push({
          id: `${d.id}:feedback`,
          sceneId: d.sceneId,
          sceneIndex: d.sceneIndex,
          section: d.section,
          sourceNarration: `${prefix}${cleanBody}`,
          kind: "feedback",
          visual: {
            kind: "feedback",
            questionId: qid,
            correct: r.correct,
            heading: r.correct
              ? L(lang, "Correct", "ശരിയാണ്")
              : L(lang, "Not quite yet", "ഒന്നുകൂടി ശ്രമിക്കാം"),
            body: cleanBody,
          },
        });
      }
    }
    for (const det of input.detours.filter((x) => x.afterId === d.id)) {
      expanded.push({
        id: `${d.id}:detour:${det.key}`,
        sceneId: d.sceneId,
        sceneIndex: d.sceneIndex,
        section: L(lang, "ZOOMING IN", "കൂടുതൽ അടുത്ത്"),
        sourceNarration: `${det.label}. ${det.detail}`,
        kind: "detour",
        visual: {
          kind: "spotlight",
          label: det.label,
          body: det.detail,
          diagramId: det.diagramId,
          focusId: det.focusId,
        },
      });
    }
  }

  let cursor = 0;
  return expanded.map((d) => {
    const narration = input.translate(d.sourceNarration);
    const measured = input.measured[narration];
    const speechSec = measured ?? estimateSpeechSec(narration);
    const duration = Math.min(
      75,
      Math.max(d.gate ? 4.5 : 3.5, speechSec + (measured ? 0.8 : 1.2))
    );
    const seg: Segment = {
      ...d,
      narration,
      start: cursor,
      duration,
      end: cursor + duration,
      speechSec,
    };
    cursor += duration;
    return seg;
  });
}

export function findSegmentIndex(segments: Segment[], t: number): number {
  if (segments.length === 0) return -1;
  let lo = 0;
  let hi = segments.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (segments[mid]!.start <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/* ------------------------------------------------------------------ */
/* Karaoke caption timing                                              */
/* ------------------------------------------------------------------ */

const wordCache = new Map<string, { words: string[]; cum: number[] }>();

function wordTimeline(text: string): { words: string[]; cum: number[] } {
  const cached = wordCache.get(text);
  if (cached) return cached;
  const words = text.split(/\s+/).filter(Boolean);
  const weights = words.map((w) => w.length + 2 + (/[.,!?;:]$/.test(w) ? 3 : 0));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  const cum = weights.map((w) => {
    acc += w;
    return acc / total;
  });
  const entry = { words, cum };
  if (wordCache.size > 400) wordCache.clear();
  wordCache.set(text, entry);
  return entry;
}

export function captionWindow(
  text: string,
  progress: number
): { words: string[]; activeIdx: number } {
  const { words, cum } = wordTimeline(text);
  if (words.length === 0) return { words: [], activeIdx: -1 };
  let globalIdx = cum.findIndex((c) => c >= progress);
  if (globalIdx < 0) globalIdx = words.length - 1;

  // Chunk into readable caption lines (sentence-aware, max ~12 words)
  const chunks: Array<[number, number]> = [];
  let start = 0;
  for (let i = 0; i < words.length; i++) {
    const endsSentence = /[.!?]$/.test(words[i]!);
    if (endsSentence || i - start >= 11 || i === words.length - 1) {
      chunks.push([start, i]);
      start = i + 1;
    }
  }
  const chunk = chunks.find(([a, b]) => globalIdx >= a && globalIdx <= b) ?? chunks[0]!;
  return {
    words: words.slice(chunk[0], chunk[1] + 1),
    activeIdx: globalIdx - chunk[0],
  };
}
