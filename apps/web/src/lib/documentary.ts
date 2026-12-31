export type DocumentaryFormat =
  | "blender_3d"
  | "motion_graphics"
  | "animated_typography"
  | "scientific_diagram"
  | "interactive_simulation"
  | "map_timeline"
  | "historical_reconstruction"
  | "documentary_plate"
  | "data_visualisation";

export interface DocumentaryStageProgress {
  stage: string;
  status: "pending" | "running" | "completed" | "failed";
  started_at: string | null;
  finished_at: string | null;
  duration_ms: number;
  message: string;
  error: string;
}

export interface DocumentaryWordTiming {
  word: string;
  start: number;
  end: number;
}

export interface DocumentarySceneRecord {
  id: string;
  project_id: string;
  order_index: number;
  scene_key: string;
  title: string;
  narrative_role: string;
  visual_format: DocumentaryFormat;
  narration_text: string;
  narration_language: "en" | "ml";
  voice_id: string;
  speech_speed: number;
  visual_direction: string;
  animation_instructions: string;
  sound_design_instructions: string;
  on_screen_text_json: Record<string, unknown>;
  asset_config_json: Record<string, unknown>;
  knowledge_check_json: Record<string, unknown> | null;
  textbook_note_json: Record<string, unknown>;
  start_ms: number;
  duration_ms: number;
  transition_type: "cut_the_curve" | "zoom_through" | "shutter_cut" | "dissolve";
  transition_ms: number;
  audio_url: string | null;
  audio_duration_ms: number;
  word_timings: DocumentaryWordTiming[];
  preview_video_url: string | null;
  preview_frame_url: string | null;
  render_status: "pending" | "rendering" | "ready" | "failed";
  render_error: string;
  render_engine_used: string;
  scientific_verified: boolean;
  scientific_notes: string;
  updated_at: string | null;
}

export interface DocumentaryRenderJobRecord {
  id: string;
  job_kind: string;
  target_scene_id: string | null;
  status: "queued" | "running" | "succeeded" | "failed";
  current_stage: string;
  error_message: string;
  logs: Array<{ ts: string; stage: string; level: string; message: string }>;
  started_at: string | null;
  finished_at: string | null;
}

export interface DocumentaryQCReport {
  passed?: boolean;
  overall_score?: number;
  resolution?: string;
  fps?: number;
  duration_sec?: number;
  audio_duration_sec?: number;
  av_sync_drift_ms?: number;
  video_codec?: string;
  audio_codec?: string;
  audio_rms_db?: number;
  non_blank_ratio?: number;
  unique_visual_formats?: number;
  blender_3d_verified?: boolean;
  scientific_fact_coverage_pct?: number;
  slideshow_risk_rubric?: Record<string, number>;
  keyframe_urls?: string[];
  warnings?: string[];
  errors?: string[];
}

export interface DocumentaryProjectRecord {
  id: string;
  lesson_id: string | null;
  course_id: string | null;
  title: string;
  subject_name: string;
  topic: string;
  curriculum_code: string;
  grade: number;
  language: "en" | "ml";
  voice_id: string;
  visual_style: string;
  status: "draft" | "queued" | "running" | "review_ready" | "published" | "failed";
  current_stage: string;
  stage_progress: DocumentaryStageProgress[];
  objectives: string[];
  research_dossier: {
    summary?: string;
    verified_facts?: string[];
    key_equations?: string[];
    citations?: string[];
    historical_milestones?: Array<{ year: string; scientist: string; finding: string }>;
    scale_comparisons?: Array<{ subject: string; scale: string }>;
  };
  narrative_arc: {
    hook?: string;
    central_question?: string;
    progression_beats?: string[];
    climax_discovery?: string;
    synthesis_conclusion?: string;
  };
  storyboard: Record<string, unknown>;
  qc_report: DocumentaryQCReport;
  final_video_asset_id: string | null;
  video_stream_url: string | null;
  poster_url: string | null;
  vtt_url: string | null;
  total_duration_ms: number;
  scientific_review_approved: boolean;
  scientific_review_notes: string;
  last_error: string;
  created_at: string | null;
  updated_at: string | null;
  published_at: string | null;
  scenes: DocumentarySceneRecord[];
  recent_jobs: DocumentaryRenderJobRecord[];
}

export interface LessonDocumentaryPayload {
  project_id: string;
  title: string;
  language: "en" | "ml";
  status: string;
  video_asset_id: string;
  video_stream_url: string;
  poster_url: string | null;
  vtt_url: string | null;
  total_duration_ms: number;
  objectives: string[];
  research_dossier: DocumentaryProjectRecord["research_dossier"];
  qc_score: number;
  scenes: Array<{
    id: string;
    scene_key: string;
    title: string;
    narrative_role: string;
    visual_format: DocumentaryFormat;
    narration_text: string;
    start_ms: number;
    duration_ms: number;
    word_timings: DocumentaryWordTiming[];
    interactive_3d_asset_id: string | null;
    on_screen_text?: {
      eyebrow?: string;
      headline?: string;
      subtitle?: string;
      stat_badge?: string;
      equation_latex?: string;
      callouts?: string[];
      lower_third?: string;
    };
    textbook_note: {
      concept_title?: string;
      summary?: string;
      short_explanation?: string;
      detailed_explanation?: string;
      key_takeaway?: string;
      key_terms?: Array<{ term: string; definition: string }>;
    };
    knowledge_check: Record<string, unknown> | null;
  }>;
}

export const FORMAT_META: Record<
  DocumentaryFormat,
  { label: string; short: string; color: string }
> = {
  blender_3d: { label: "Blender 3D", short: "3D", color: "#10B981" },
  motion_graphics: { label: "Motion Graphics", short: "MG", color: "#F59E0B" },
  animated_typography: { label: "Animated Typography", short: "TYPE", color: "#38BDF8" },
  scientific_diagram: { label: "Scientific Diagram", short: "DIAG", color: "#34D399" },
  interactive_simulation: { label: "Interactive Simulation", short: "SIM", color: "#A78BFA" },
  map_timeline: { label: "Map & Timeline", short: "TIME", color: "#FB923C" },
  historical_reconstruction: { label: "Historical Plate", short: "HIST", color: "#EAB308" },
  documentary_plate: { label: "Documentary Plate", short: "DOC", color: "#60A5FA" },
  data_visualisation: { label: "Data Visualisation", short: "DATA", color: "#F43F5E" },
};
