import { z } from "zod";

export const LanguageCodeSchema = z.enum(["en", "ml"]);
export type LanguageCode = z.infer<typeof LanguageCodeSchema>;

export const CurriculumCodeSchema = z.enum(["CBSE", "KERALA_STATE"]);
export type CurriculumCode = z.infer<typeof CurriculumCodeSchema>;

export const UserRoleSchema = z.enum(["student", "parent", "teacher", "admin"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const ALL_SCENE_TYPES = [
  "introduction",
  "text_explanation",
  "audio_explanation",
  "image",
  "video",
  "interactive_video",
  "diagram",
  "flowchart",
  "comparison",
  "timeline",
  "table",
  "formula",
  "mathematics",
  "quiz",
  "drag_and_drop",
  "interactive_2d",
  "interactive_3d",
  "simulation",
  "revision",
  "assessment",
] as const;

export const SceneTypeSchema = z.enum(ALL_SCENE_TYPES);
export type SceneType = z.infer<typeof SceneTypeSchema>;

export const ALL_QUESTION_TYPES = [
  "mcq",
  "multi_select",
  "true_false",
  "short_answer",
  "numerical",
  "drag_drop",
  "matching",
  "label_diagram",
  "interactive_problem",
  "spoken_answer",
] as const;

export const QuestionTypeSchema = z.enum(ALL_QUESTION_TYPES);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

export const APPROVED_DIAGRAM_IDS = [
  "water-cycle",
  "photosynthesis",
  "human-digestive-system",
  "fraction-bars",
  "number-line",
  "kerala-rivers-map",
  "electric-circuit",
  "plant-parts",
  "food-chain",
  "states-of-matter",
] as const;

export const ApprovedDiagramIdSchema = z.enum(APPROVED_DIAGRAM_IDS);
export type ApprovedDiagramId = z.infer<typeof ApprovedDiagramIdSchema>;

export const APPROVED_3D_SCENE_IDS = [
  "solar-system",
  "water-cycle-3d",
  "human-heart",
  "plant-cell",
  "geometry-solids",
  "molecule-h2o",
  "simple-lever",
  "earth-layers",
] as const;

export const Approved3DSceneIdSchema = z.enum(APPROVED_3D_SCENE_IDS);
export type Approved3DSceneId = z.infer<typeof Approved3DSceneIdSchema>;

const SafeIdPattern = /^[a-zA-Z0-9_-]+$/;

// --- 14 Strictly Allowlisted Safe AI Visual Actions ---
export const ShowDiagramActionSchema = z
  .object({
    action: z.literal("show_diagram"),
    diagram_id: ApprovedDiagramIdSchema,
    title: z.string().min(1).max(140),
    visible_layers: z.array(z.string()).max(12).default([]),
  })
  .strict();

export const ShowFormulaActionSchema = z
  .object({
    action: z.literal("show_formula"),
    latex: z.string().min(1).max(240),
    label: z.string().min(1).max(140),
    steps: z.array(z.string()).max(8).default([]),
  })
  .strict();

export const DrawShapeActionSchema = z
  .object({
    action: z.literal("draw_shape"),
    shape_id: z.string().min(1).max(60).regex(SafeIdPattern),
    shape_kind: z.enum(["circle", "rectangle", "arrow", "line", "triangle"]),
    x: z.number().min(0).max(1000),
    y: z.number().min(0).max(600),
    width: z.number().min(4).max(800).default(120),
    height: z.number().min(4).max(600).default(80),
    color: z.enum(["teal", "amber", "emerald", "blue", "rose", "slate"]).default("teal"),
    label: z.string().max(80).default(""),
  })
  .strict();

export const HighlightObjectActionSchema = z
  .object({
    action: z.literal("highlight_object"),
    target_id: z.string().min(1).max(80).regex(SafeIdPattern),
    color: z.enum(["amber", "emerald", "teal", "rose", "blue"]).default("amber"),
    pulse: z.boolean().default(true),
  })
  .strict();

export const MoveObjectActionSchema = z
  .object({
    action: z.literal("move_object"),
    target_id: z.string().min(1).max(80).regex(SafeIdPattern),
    x: z.number().min(-500).max(1000),
    y: z.number().min(-500).max(600),
    z: z.number().min(-50).max(50).default(0),
  })
  .strict();

export const RotateObjectActionSchema = z
  .object({
    action: z.literal("rotate_object"),
    target_id: z.string().min(1).max(80).regex(SafeIdPattern),
    rx_deg: z.number().min(-360).max(360).default(0),
    ry_deg: z.number().min(-360).max(360).default(45),
    rz_deg: z.number().min(-360).max(360).default(0),
  })
  .strict();

export const ChangeParameterActionSchema = z
  .object({
    action: z.literal("change_parameter"),
    parameter_key: z.string().min(1).max(60).regex(SafeIdPattern),
    value: z.union([z.number(), z.string(), z.boolean()]),
    unit: z.string().max(24).default(""),
  })
  .strict();

export const Show3DSceneActionSchema = z
  .object({
    action: z.literal("show_3d_scene"),
    asset_id: Approved3DSceneIdSchema,
    focus_part: z.string().max(60).nullable().optional(),
    hidden_parts: z.array(z.string()).max(10).default([]),
    show_labels: z.boolean().default(true),
  })
  .strict();

export const AnimateProcessActionSchema = z
  .object({
    action: z.literal("animate_process"),
    process_id: z.string().min(1).max(60).regex(SafeIdPattern),
    step_index: z.number().int().min(0).max(20).default(0),
    speed: z.number().min(0.25).max(3).default(1),
    playing: z.boolean().default(true),
  })
  .strict();

export const AddAnnotationActionSchema = z
  .object({
    action: z.literal("add_annotation"),
    annotation_id: z.string().min(1).max(60).regex(SafeIdPattern),
    text: z.string().min(1).max(180),
    x: z.number().min(0).max(1000),
    y: z.number().min(0).max(600),
    anchor_target_id: z.string().max(80).nullable().optional(),
  })
  .strict();

export const AskQuestionActionSchema = z
  .object({
    action: z.literal("ask_question"),
    prompt: z.string().min(3).max(300),
    options: z.array(z.string()).max(6).default([]),
    concept_tag: z.string().max(80).default("general"),
  })
  .strict();

export const ShowHintActionSchema = z
  .object({
    action: z.literal("show_hint"),
    hint_text: z.string().min(3).max(260),
    level: z.number().int().min(1).max(3).default(1),
  })
  .strict();

export const CheckAnswerActionSchema = z
  .object({
    action: z.literal("check_answer"),
    is_correct: z.boolean(),
    feedback: z.string().min(2).max(280),
  })
  .strict();

export const NextSceneActionSchema = z
  .object({
    action: z.literal("next_scene"),
    reason: z.string().max(120).default("concept_completed"),
  })
  .strict();

export const SafeVisualActionSchema = z.discriminatedUnion("action", [
  ShowDiagramActionSchema,
  ShowFormulaActionSchema,
  DrawShapeActionSchema,
  HighlightObjectActionSchema,
  MoveObjectActionSchema,
  RotateObjectActionSchema,
  ChangeParameterActionSchema,
  Show3DSceneActionSchema,
  AnimateProcessActionSchema,
  AddAnnotationActionSchema,
  AskQuestionActionSchema,
  ShowHintActionSchema,
  CheckAnswerActionSchema,
  NextSceneActionSchema,
]);

export type SafeVisualAction = z.infer<typeof SafeVisualActionSchema>;

export function validateSafeVisualActions(rawActions: unknown[]): {
  valid: SafeVisualAction[];
  rejected: string[];
} {
  const valid: SafeVisualAction[] = [];
  const rejected: string[] = [];
  for (let i = 0; i < Math.min(rawActions.length, 12); i++) {
    const item = rawActions[i];
    const parsed = SafeVisualActionSchema.safeParse(item);
    if (parsed.success) {
      valid.push(parsed.data);
    } else {
      rejected.push(`Action[${i}] rejected: ${parsed.error.issues[0]?.message ?? "invalid"}`);
    }
  }
  return { valid, rejected };
}

// --- Scene, Question, and Video Timeline Contracts ---
export const LessonSceneSchema = z.object({
  id: z.string(),
  scene_key: z.string(),
  order_index: z.number().int().nonnegative(),
  scene_type: SceneTypeSchema,
  title: z.string(),
  learning_objective: z.string().default(""),
  narration_text: z.string().default(""),
  content: z.record(z.unknown()).default({}),
  teacher_instructions: z.record(z.unknown()).default({}),
  interactions: z.array(z.record(z.unknown())).default([]),
  visual_actions: z.array(z.record(z.unknown())).default([]),
});
export type LessonScene = z.infer<typeof LessonSceneSchema>;

export const LessonQuestionSchema = z.object({
  id: z.string(),
  scene_id: z.string().nullable().optional(),
  question_type: QuestionTypeSchema,
  language: LanguageCodeSchema,
  difficulty: z.string(),
  concept_tag: z.string(),
  prompt_text: z.string(),
  options: z.array(z.object({ id: z.string(), label: z.string() })).default([]),
  hints: z.array(z.string()).default([]),
  points: z.number().default(10),
  correct_answer: z.record(z.unknown()).optional(),
  explanation_text: z.string().optional(),
});
export type LessonQuestion = z.infer<typeof LessonQuestionSchema>;

export const VideoInteractionSchema = z.object({
  id: z.string(),
  media_asset_id: z.string(),
  timestamp_ms: z.number().int().nonnegative(),
  duration_ms: z.number().int().positive(),
  pause_on_trigger: z.boolean(),
  interaction_type: z.enum([
    "hotspot",
    "clickable_object",
    "mcq",
    "drag_drop",
    "annotation",
    "overlay_2d",
    "overlay_3d",
    "chapter_marker",
  ]),
  title: z.string(),
  payload: z.record(z.unknown()).default({}),
  question_id: z.string().nullable().optional(),
});
export type VideoInteractionItem = z.infer<typeof VideoInteractionSchema>;

export const UI_COPY = {
  en: {
    appName: "EduX Learning",
    studentPortal: "My Learning",
    teacherStudio: "Teacher Workspace",
    parentPortal: "Parent Controls",
    continueLearning: "Continue Learning",
    availableLessons: "Interactive Lessons",
    aiTutor: "Ask AI Tutor",
    startVoice: "Speak to Tutor",
    interruptTutor: "Interrupt",
    endSession: "End Tutor Session",
    nextScene: "Next Scene",
    prevScene: "Previous",
    simplifyConcept: "Make It Simpler",
    giveHint: "Give Me a Hint",
    showVisual: "Show Visual",
    sampleBadge: "Sample Content",
    lowPerfMode: "2D Lite Mode (Battery & Low-RAM Friendly)",
  },
  ml: {
    appName: "EduX പഠനവേദി",
    studentPortal: "എന്റെ പഠനം",
    teacherStudio: "അധ്യാപക സ്റ്റുഡിയോ",
    parentPortal: "രക്ഷിതാക്കളുടെ പോർട്ടൽ",
    continueLearning: "പഠനം തുടരാം",
    availableLessons: "പാഠഭാഗങ്ങൾ",
    aiTutor: "AI അധ്യാപകനോട് ചോദിക്കാം",
    startVoice: "സംസാരിക്കാം",
    interruptTutor: "നിർത്തുക",
    endSession: "സെഷൻ അവസാനിപ്പിക്കുക",
    nextScene: "അടുത്ത ഭാഗം",
    prevScene: "മുൻപത്തെ ഭാഗം",
    simplifyConcept: "ലളിതമായി പറഞ്ഞുതരൂ",
    giveHint: "ഒരു സൂചന തരൂ",
    showVisual: "ചിത്രം കാണിക്കൂ",
    sampleBadge: "മാതൃകാ പാഠം",
    lowPerfMode: "2D ലൈറ്റ് മോഡ്",
  },
} as const;
