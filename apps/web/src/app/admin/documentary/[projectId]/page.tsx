"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Play,
  RefreshCw,
  Save,
  ShieldCheck,
  Video,
  Volume2,
} from "@/components/ui/EduxIcons";
import { API_BASE_URL, apiFetch } from "@/lib/api";
import {
  FORMAT_META,
  type DocumentaryFormat,
  type DocumentaryProjectRecord,
  type DocumentarySceneRecord,
} from "@/lib/documentary";
import { Badge, Button, Card } from "@/components/ui/Primitives";

function fmtMs(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

export default function DocumentaryTimelineEditorPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const [project, setProject] = useState<DocumentaryProjectRecord | null>(null);
  const [availableGlbs, setAvailableGlbs] = useState<Array<{ id: string; filename: string }>>([]);
  const [availableImages, setAvailableImages] = useState<Array<{ id: string; public_url: string }>>([]);
  const [selectedSceneId, setSelectedSceneId] = useState<string>("");
  const [previewMode, setPreviewMode] = useState<"master" | "scene">("master");
  const [activeTab, setActiveTab] = useState<"editor" | "qc" | "research">("editor");

  // Render controls
  const [renderResolution, setRenderResolution] = useState<"720p" | "1080p">("720p");
  const [useBlender3D, setUseBlender3D] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busyAction, setBusyAction] = useState("");

  // Selected scene editable fields
  const [editTitle, setEditTitle] = useState("");
  const [editFormat, setEditFormat] = useState<DocumentaryFormat>("motion_graphics");
  const [editNarration, setEditNarration] = useState("");
  const [editLang, setEditLang] = useState<"en" | "ml">("en");
  const [editVoice, setEditVoice] = useState("af_heart");
  const [editSpeed, setEditSpeed] = useState(1.0);
  const [editVisualDir, setEditVisualDir] = useState("");
  const [editAnimInstr, setEditAnimInstr] = useState("");
  const [editSoundInstr, setEditSoundInstr] = useState("");
  const [editDurationMs, setEditDurationMs] = useState(8000);
  const [editTransition, setEditTransition] = useState<
    "cut_the_curve" | "zoom_through" | "shutter_cut" | "dissolve"
  >("cut_the_curve");
  const [editTransitionMs, setEditTransitionMs] = useState(420);
  const [editGlbModel, setEditGlbModel] = useState("");
  const [editImagePlate, setEditImagePlate] = useState("");
  const [editHeadline, setEditHeadline] = useState("");
  const [editSubtitle, setEditSubtitle] = useState("");
  const [editVerified, setEditVerified] = useState(false);
  const [editSciNotes, setEditSciNotes] = useState("");

  const [reviewNotes, setReviewNotes] = useState("");

  const hydrateSceneEditor = useCallback((sc: DocumentarySceneRecord) => {
    setEditTitle(sc.title);
    setEditFormat(sc.visual_format);
    setEditNarration(sc.narration_text);
    setEditLang(sc.narration_language);
    setEditVoice(sc.voice_id);
    setEditSpeed(sc.speech_speed || 1.0);
    setEditVisualDir(sc.visual_direction);
    setEditAnimInstr(sc.animation_instructions);
    setEditSoundInstr(sc.sound_design_instructions);
    setEditDurationMs(sc.duration_ms);
    setEditTransition(sc.transition_type);
    setEditTransitionMs(sc.transition_ms);
    setEditGlbModel(String(sc.asset_config_json?.glb_model ?? ""));
    setEditImagePlate(String(sc.asset_config_json?.image_plate ?? ""));
    setEditHeadline(String(sc.on_screen_text_json?.headline ?? sc.title));
    setEditSubtitle(String(sc.on_screen_text_json?.subtitle ?? ""));
    setEditVerified(sc.scientific_verified);
    setEditSciNotes(sc.scientific_notes || "");
  }, []);

  const loadProject = useCallback(async () => {
    if (!projectId) return;
    try {
      const res = await apiFetch<{ project: DocumentaryProjectRecord }>(
        `/api/v1/documentary/projects/${projectId}`
      );
      setProject(res.project);
      setReviewNotes(res.project.scientific_review_notes || "");
      if (!selectedSceneId && res.project.scenes.length > 0) {
        setSelectedSceneId(res.project.scenes[0]!.id);
        hydrateSceneEditor(res.project.scenes[0]!);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documentary project.");
    }
  }, [projectId, selectedSceneId, hydrateSceneEditor]);

  useEffect(() => {
    void loadProject();
    apiFetch<{
      available_glb_models: Array<{ id: string; filename: string }>;
      available_image_plates: Array<{ id: string; public_url: string }>;
    }>("/api/v1/documentary/capabilities")
      .then((c) => {
        setAvailableGlbs(c.available_glb_models || []);
        setAvailableImages(c.available_image_plates || []);
      })
      .catch(() => {});
  }, [loadProject]);

  // Live poll while pipeline is queued or running
  useEffect(() => {
    if (!project || (project.status !== "running" && project.status !== "queued")) return;
    const timer = setInterval(() => {
      void loadProject();
    }, 2500);
    return () => clearInterval(timer);
  }, [project, loadProject]);

  const selectedScene = useMemo(
    () => project?.scenes.find((s) => s.id === selectedSceneId) ?? project?.scenes[0] ?? null,
    [project, selectedSceneId]
  );

  const selectScene = (sc: DocumentarySceneRecord) => {
    setSelectedSceneId(sc.id);
    hydrateSceneEditor(sc);
  };

  const handleSaveScene = async () => {
    if (!project || !selectedScene) return;
    setBusyAction("saving");
    setError("");
    setNotice("");
    try {
      const nextAssetConfig = {
        ...(selectedScene.asset_config_json || {}),
        glb_model: editGlbModel || undefined,
        interactive_3d_asset_id: editGlbModel
          ? editGlbModel.replace(/\.glb$/i, "")
          : selectedScene.asset_config_json?.interactive_3d_asset_id,
        image_plate: editImagePlate || undefined,
      };
      const nextOnScreen = {
        ...(selectedScene.on_screen_text_json || {}),
        headline: editHeadline,
        subtitle: editSubtitle,
      };
      const res = await apiFetch<{ project: DocumentaryProjectRecord }>(
        `/api/v1/documentary/projects/${project.id}/scenes/${selectedScene.id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            title: editTitle,
            visual_format: editFormat,
            narration_text: editNarration,
            narration_language: editLang,
            voice_id: editVoice,
            speech_speed: editSpeed,
            visual_direction: editVisualDir,
            animation_instructions: editAnimInstr,
            sound_design_instructions: editSoundInstr,
            on_screen_text_json: nextOnScreen,
            asset_config_json: nextAssetConfig,
            duration_ms: editDurationMs,
            transition_type: editTransition,
            transition_ms: editTransitionMs,
            scientific_verified: editVerified,
            scientific_notes: editSciNotes,
          }),
        }
      );
      setProject(res.project);
      setNotice("Scene updated. Click 'Regenerate Scene' or 'Render Full Documentary' to apply.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save scene.");
    } finally {
      setBusyAction("");
    }
  };

  const renderDims = renderResolution === "1080p" ? { width: 1920, height: 1080 } : { width: 1280, height: 720 };

  const handleTriggerFullRender = async (forceAll = false) => {
    if (!project) return;
    setBusyAction("render");
    setError("");
    setNotice("Starting real 10-stage documentary production pipeline...");
    try {
      await apiFetch(`/api/v1/documentary/projects/${project.id}/render`, {
        method: "POST",
        body: JSON.stringify({
          ...renderDims,
          fps: 24,
          use_blender_3d: useBlender3D,
          force_rerender_all: forceAll,
        }),
      });
      await loadProject();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start render.");
    } finally {
      setBusyAction("");
    }
  };

  const handleRegenerateScene = async () => {
    if (!project || !selectedScene) return;
    setBusyAction("regen");
    setError("");
    setNotice(`Regenerating scene "${selectedScene.title}" & re-compositing master video...`);
    try {
      await apiFetch(
        `/api/v1/documentary/projects/${project.id}/scenes/${selectedScene.id}/regenerate`,
        {
          method: "POST",
          body: JSON.stringify({
            ...renderDims,
            fps: 24,
            use_blender_3d: useBlender3D,
            force_rerender_all: false,
          }),
        }
      );
      await loadProject();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scene regeneration failed.");
    } finally {
      setBusyAction("");
    }
  };

  const handleReviewApproval = async (approved: boolean) => {
    if (!project) return;
    setBusyAction("review");
    try {
      const res = await apiFetch<{ project: DocumentaryProjectRecord }>(
        `/api/v1/documentary/projects/${project.id}/review`,
        {
          method: "PUT",
          body: JSON.stringify({
            scientific_review_approved: approved,
            scientific_review_notes: reviewNotes,
          }),
        }
      );
      setProject(res.project);
      setNotice(approved ? "Scientific accuracy review approved." : "Scientific approval cleared.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update scientific review.");
    } finally {
      setBusyAction("");
    }
  };

  const handlePublish = async () => {
    if (!project) return;
    setBusyAction("publish");
    setError("");
    try {
      const res = await apiFetch<{
        published: { lesson_id: string; synced_interactions: number };
        project: DocumentaryProjectRecord;
      }>(`/api/v1/documentary/projects/${project.id}/publish`, {
        method: "POST",
      });
      setProject(res.project);
      setNotice(
        `Published to live course lesson with ${res.published.synced_interactions} synchronized timeline checkpoints.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed.");
    } finally {
      setBusyAction("");
    }
  };

  if (!project) {
    return (
      <div className="mx-auto max-w-6xl p-8 text-center text-sm text-[#575550]">
        {error ? error : "Loading Visual Timeline Editor..."}
      </div>
    );
  }

  const isRunning = project.status === "running" || project.status === "queued";
  const activeVideoUrl =
    previewMode === "scene" && selectedScene?.preview_video_url
      ? `${API_BASE_URL}${selectedScene.preview_video_url}`
      : project.video_stream_url
      ? `${API_BASE_URL}${project.video_stream_url}`
      : null;

  return (
    <div data-testid="documentary-timeline-editor" className="mx-auto max-w-[1440px] space-y-5 py-4">
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/documentary">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
              All Documentaries
            </Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={
                  project.status === "published"
                    ? "emerald"
                    : project.status === "failed"
                    ? "red"
                    : isRunning
                    ? "amber"
                    : "blue"
                }
              >
                {project.status.toUpperCase()}
              </Badge>
              <span className="font-mono text-xs text-[#6B6860]">
                {project.subject_name} · {project.curriculum_code} G{project.grade} ·{" "}
                {project.language.toUpperCase()} · {fmtMs(project.total_duration_ms)}
              </span>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-[#141413]">
              {project.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={renderResolution}
            onChange={(e) => setRenderResolution(e.target.value as "720p" | "1080p")}
            className="h-9 rounded-lg border border-[#D8D3C8] bg-white px-2.5 text-xs font-semibold"
          >
            <option value="720p">1280×720 HD (24fps)</option>
            <option value="1080p">1920×1080 Full HD (24fps)</option>
          </select>
          <label className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D8D3C8] bg-white px-3 text-xs font-semibold">
            <input
              type="checkbox"
              checked={useBlender3D}
              onChange={(e) => setUseBlender3D(e.target.checked)}
            />
            Blender 5.3 3D
          </label>
          <Button
            size="sm"
            variant="outline"
            disabled={isRunning || busyAction === "render"}
            onClick={() => void handleTriggerFullRender(false)}
            data-testid="render-documentary-btn"
          >
            <Video className="h-4 w-4" />
            {isRunning ? `Rendering (${project.current_stage})...` : "Render Full Documentary"}
          </Button>
          <Button
            size="sm"
            disabled={!project.final_video_asset_id || !project.lesson_id || busyAction === "publish"}
            onClick={() => void handlePublish()}
            data-testid="publish-documentary-btn"
          >
            <ShieldCheck className="h-4 w-4" />
            Publish Lesson
          </Button>
          {project.lesson_id && (
            <Link href={`/student/lessons/${project.lesson_id}`}>
              <Button variant="ghost" size="sm">
                Student View
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </Link>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {notice}
        </div>
      )}
      {(error || project.last_error) && (
        <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Production Error: {error || project.last_error}</span>
        </div>
      )}

      {/* 10-Stage Live Pipeline Progress Strip */}
      <Card className="border border-[#E6E4DF] bg-[#0B0E11] p-4 text-[#F4F2EC]">
        <div className="mb-2.5 flex items-center justify-between">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            10-Stage Production Pipeline Telemetry
          </p>
          <button
            type="button"
            onClick={() => void loadProject()}
            className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-300 hover:text-white"
          >
            <RefreshCw className={`h-3 w-3 ${isRunning ? "animate-spin" : ""}`} />
            Refresh State
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-10">
          {project.stage_progress.map((st, idx) => (
            <div
              key={st.stage}
              title={st.error || st.message || st.stage}
              className={`rounded-lg border p-2 text-left ${
                st.status === "completed"
                  ? "border-emerald-500/50 bg-emerald-500/15"
                  : st.status === "running"
                  ? "border-amber-400/70 bg-amber-500/15"
                  : st.status === "failed"
                  ? "border-red-500/70 bg-red-500/20"
                  : "border-white/10 bg-white/[0.03]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-slate-400">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    st.status === "completed"
                      ? "bg-emerald-400"
                      : st.status === "running"
                      ? "animate-pulse bg-amber-400"
                      : st.status === "failed"
                      ? "bg-red-500"
                      : "bg-slate-600"
                  }`}
                />
              </div>
              <p className="mt-1 truncate font-mono text-[10px] font-bold uppercase text-white">
                {st.stage.replace("_", " ")}
              </p>
              <p className="mt-0.5 truncate text-[10px] text-slate-400">
                {st.duration_ms > 0 ? `${(st.duration_ms / 1000).toFixed(1)}s` : st.status}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Main Split: Video Monitor + Multi-Track Timeline (Left) & Scene Inspector / QC (Right) */}
      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        {/* Left Column: Monitor & Visual Timeline */}
        <div className="space-y-4">
          <Card className="space-y-3 border border-[#E6E4DF] bg-[#0B0E11] p-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewMode("master")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    previewMode === "master"
                      ? "bg-emerald-500 text-[#090C10]"
                      : "bg-white/10 text-slate-300 hover:bg-white/15"
                  }`}
                >
                  Master Documentary MP4
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("scene")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    previewMode === "scene"
                      ? "bg-emerald-500 text-[#090C10]"
                      : "bg-white/10 text-slate-300 hover:bg-white/15"
                  }`}
                >
                  Selected Scene Preview
                </button>
              </div>
              {selectedScene?.render_engine_used && (
                <span className="font-mono text-[11px] text-emerald-300">
                  Engine: {selectedScene.render_engine_used}
                </span>
              )}
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black">
              {activeVideoUrl ? (
                <video
                  key={activeVideoUrl}
                  src={activeVideoUrl}
                  poster={
                    previewMode === "scene" && selectedScene?.preview_frame_url
                      ? `${API_BASE_URL}${selectedScene.preview_frame_url}`
                      : project.poster_url
                      ? `${API_BASE_URL}${project.poster_url}`
                      : undefined
                  }
                  controls
                  className="h-full w-full object-contain"
                >
                  {previewMode === "master" && project.vtt_url && (
                    <track
                      kind="subtitles"
                      src={`${API_BASE_URL}${project.vtt_url}`}
                      srcLang={project.language}
                      default
                    />
                  )}
                </video>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-slate-400">
                  <Play className="h-8 w-8 text-emerald-400" />
                  <p className="text-sm font-semibold text-white">
                    No rendered MP4 yet
                  </p>
                  <p className="max-w-sm text-xs">
                    Click &ldquo;Render Full Documentary&rdquo; to run Blender 5.3, neural narration,
                    Chromium motion graphics, and PyAV H.264/AAC encoding.
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Visual Multi-Track Timeline */}
          <Card className="space-y-3 border border-[#E6E4DF] bg-[#11161D] p-4 text-white">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-400">
                Visual Multi-Track Timeline ({project.scenes.length} Scenes · {fmtMs(project.total_duration_ms)})
              </h2>
              <span className="font-mono text-[11px] text-slate-400">
                Click any clip to edit script, assets & timing
              </span>
            </div>

            {/* Track 1: Video / Visual Format Clips */}
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase text-slate-400">V1 · Visual & 3D Clips</p>
              <div className="flex w-full gap-1 overflow-x-auto rounded-xl bg-black/50 p-2">
                {project.scenes.map((sc, idx) => {
                  const widthPct = Math.max(
                    12,
                    (sc.duration_ms / Math.max(1, project.total_duration_ms)) * 100
                  );
                  const meta = FORMAT_META[sc.visual_format] || FORMAT_META.motion_graphics;
                  const isSel = selectedScene?.id === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      data-testid={`timeline-scene-${idx}`}
                      onClick={() => selectScene(sc)}
                      style={{
                        flex: `${widthPct} 1 0%`,
                        borderColor: isSel ? "#FFFFFF" : `${meta.color}88`,
                        backgroundColor: isSel ? `${meta.color}38` : `${meta.color}1F`,
                      }}
                      className="min-w-[110px] rounded-lg border-2 p-2 text-left transition hover:brightness-110"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          style={{ color: meta.color }}
                          className="font-mono text-[10px] font-bold"
                        >
                          {meta.short}
                        </span>
                        <span className="font-mono text-[10px] text-slate-300">
                          {fmtMs(sc.start_ms)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-semibold text-white">
                        {idx + 1}. {sc.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-300">
                        {(sc.duration_ms / 1000).toFixed(1)}s · {sc.render_status}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Track 2: Narration Audio Track */}
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase text-slate-400">A1 · Neural Narration ({project.language.toUpperCase()})</p>
              <div className="flex w-full gap-1 rounded-xl bg-black/40 p-1.5">
                {project.scenes.map((sc) => {
                  const widthPct = Math.max(
                    12,
                    (sc.duration_ms / Math.max(1, project.total_duration_ms)) * 100
                  );
                  return (
                    <div
                      key={sc.id}
                      style={{ flex: `${widthPct} 1 0%` }}
                      className="flex min-w-[110px] items-center justify-between rounded bg-sky-500/20 px-2 py-1 font-mono text-[10px] text-sky-200"
                    >
                      <span className="truncate">{sc.voice_id}</span>
                      <span>{sc.word_timings.length}w</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Track 3: Sound Design & Checkpoints */}
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase text-slate-400">
                A2 + FX · Ducked Score & Synced Checkpoints
              </p>
              <div className="flex w-full gap-1 rounded-xl bg-black/40 p-1.5">
                {project.scenes.map((sc) => {
                  const widthPct = Math.max(
                    12,
                    (sc.duration_ms / Math.max(1, project.total_duration_ms)) * 100
                  );
                  return (
                    <div
                      key={sc.id}
                      style={{ flex: `${widthPct} 1 0%` }}
                      className="flex min-w-[110px] items-center justify-between rounded bg-amber-500/15 px-2 py-1 font-mono text-[10px] text-amber-200"
                    >
                      <span className="truncate">{sc.transition_type}</span>
                      {sc.knowledge_check_json ? (
                        <span className="rounded bg-amber-400 px-1 text-[#090C10] font-bold">
                          QUIZ
                        </span>
                      ) : sc.visual_format === "blender_3d" ? (
                        <span className="rounded bg-emerald-400 px-1 text-[#090C10] font-bold">
                          3D
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Scene Inspector / QC Report / Research Dossier */}
        <Card className="flex flex-col border border-[#E6E4DF] p-0 overflow-hidden">
          <div className="grid grid-cols-3 border-b border-[#E6E4DF] bg-[#F7F6F2] text-xs font-semibold">
            {(
              [
                { id: "editor", label: "Scene Inspector" },
                { id: "qc", label: "QC & Keyframes" },
                { id: "research", label: "Research & Accuracy" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`border-b-2 py-3 transition ${
                  activeTab === t.id
                    ? "border-emerald-700 bg-white text-emerald-900"
                    : "border-transparent text-[#6B6860] hover:text-[#141413]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 max-h-[780px]">
            {activeTab === "editor" && selectedScene && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] text-[#6B6860]">
                      SCENE {selectedScene.order_index + 1} · {selectedScene.scene_key}
                    </span>
                    <h3 className="text-base font-semibold text-[#141413]">
                      {selectedScene.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyAction === "saving"}
                      onClick={() => void handleSaveScene()}
                      data-testid="save-scene-btn"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save
                    </Button>
                    <Button
                      size="sm"
                      disabled={isRunning || busyAction === "regen"}
                      onClick={() => void handleRegenerateScene()}
                      data-testid="regenerate-scene-btn"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Regenerate Scene
                    </Button>
                  </div>
                </div>

                {selectedScene.render_error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-900">
                    Scene Render Error: {selectedScene.render_error}
                  </div>
                )}

                {selectedScene.audio_url && (
                  <div className="flex items-center gap-2 rounded-lg border border-[#E6E4DF] bg-[#FCFBF8] p-2">
                    <Volume2 className="h-4 w-4 text-emerald-700" />
                    <audio
                      controls
                      src={`${API_BASE_URL}${selectedScene.audio_url}`}
                      className="h-8 flex-1"
                    />
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>Scene Title</span>
                    <input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded-lg border border-[#D8D3C8] px-2.5 py-1.5 text-sm"
                    />
                  </label>

                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>Visual Format</span>
                    <select
                      value={editFormat}
                      onChange={(e) => setEditFormat(e.target.value as DocumentaryFormat)}
                      className="w-full rounded-lg border border-[#D8D3C8] bg-white px-2.5 py-1.5 text-sm"
                    >
                      {Object.entries(FORMAT_META).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>3D Model Asset (.glb)</span>
                    <select
                      value={editGlbModel}
                      onChange={(e) => setEditGlbModel(e.target.value)}
                      className="w-full rounded-lg border border-[#D8D3C8] bg-white px-2.5 py-1.5 text-sm"
                    >
                      <option value="">None / Auto Procedural</option>
                      {availableGlbs.map((m) => (
                        <option key={m.filename} value={m.filename}>
                          {m.filename}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>Archival / Documentary Plate</span>
                    <select
                      value={editImagePlate}
                      onChange={(e) => setEditImagePlate(e.target.value)}
                      className="w-full rounded-lg border border-[#D8D3C8] bg-white px-2.5 py-1.5 text-sm"
                    >
                      <option value="">None</option>
                      {availableImages.map((img) => (
                        <option key={img.public_url} value={img.public_url}>
                          {img.id}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block space-y-1 text-xs font-semibold text-[#3C3B37]">
                  <span>Narration Script</span>
                  <textarea
                    rows={4}
                    value={editNarration}
                    onChange={(e) => setEditNarration(e.target.value)}
                    className="w-full rounded-lg border border-[#D8D3C8] px-3 py-2 text-sm leading-relaxed"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>Language</span>
                    <select
                      value={editLang}
                      onChange={(e) => setEditLang(e.target.value as "en" | "ml")}
                      className="w-full rounded-lg border border-[#D8D3C8] bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="en">English (en)</option>
                      <option value="ml">Malayalam (ml)</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>Voice ID</span>
                    <input
                      value={editVoice}
                      onChange={(e) => setEditVoice(e.target.value)}
                      className="w-full rounded-lg border border-[#D8D3C8] px-2 py-1.5 text-xs"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>Speech Speed</span>
                    <input
                      type="number"
                      step={0.05}
                      min={0.75}
                      max={1.35}
                      value={editSpeed}
                      onChange={(e) => setEditSpeed(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#D8D3C8] px-2 py-1.5 text-xs"
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>Duration (ms)</span>
                    <input
                      type="number"
                      step={250}
                      min={2500}
                      max={90000}
                      value={editDurationMs}
                      onChange={(e) => setEditDurationMs(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#D8D3C8] px-2 py-1.5 text-xs"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>Transition</span>
                    <select
                      value={editTransition}
                      onChange={(e) =>
                        setEditTransition(
                          e.target.value as
                            | "cut_the_curve"
                            | "zoom_through"
                            | "shutter_cut"
                            | "dissolve"
                        )
                      }
                      className="w-full rounded-lg border border-[#D8D3C8] bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="cut_the_curve">Cut the Curve</option>
                      <option value="zoom_through">Zoom Through</option>
                      <option value="dissolve">Editorial Dissolve</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>Transition (ms)</span>
                    <input
                      type="number"
                      step={50}
                      min={150}
                      max={1500}
                      value={editTransitionMs}
                      onChange={(e) => setEditTransitionMs(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#D8D3C8] px-2 py-1.5 text-xs"
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>On-Screen Headline</span>
                    <input
                      value={editHeadline}
                      onChange={(e) => setEditHeadline(e.target.value)}
                      className="w-full rounded-lg border border-[#D8D3C8] px-2.5 py-1.5 text-xs"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
                    <span>On-Screen Subtitle</span>
                    <input
                      value={editSubtitle}
                      onChange={(e) => setEditSubtitle(e.target.value)}
                      className="w-full rounded-lg border border-[#D8D3C8] px-2.5 py-1.5 text-xs"
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs font-semibold text-[#3C3B37]">
                  <span>Visual & Camera Direction</span>
                  <textarea
                    rows={2}
                    value={editVisualDir}
                    onChange={(e) => setEditVisualDir(e.target.value)}
                    className="w-full rounded-lg border border-[#D8D3C8] px-2.5 py-1.5 text-xs"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-[#3C3B37]">
                  <span>Animation & Sound Design Notes</span>
                  <textarea
                    rows={2}
                    value={`${editAnimInstr}\n${editSoundInstr}`.trim()}
                    onChange={(e) => setEditAnimInstr(e.target.value)}
                    className="w-full rounded-lg border border-[#D8D3C8] px-2.5 py-1.5 text-xs"
                  />
                </label>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-emerald-950">
                    <input
                      type="checkbox"
                      checked={editVerified}
                      onChange={(e) => setEditVerified(e.target.checked)}
                    />
                    Mark scene scientifically verified by subject reviewer
                  </label>
                  <input
                    value={editSciNotes}
                    onChange={(e) => setEditSciNotes(e.target.value)}
                    placeholder="Reviewer accuracy notes..."
                    className="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}

            {activeTab === "qc" && (
              <div className="space-y-4">
                {project.qc_report?.overall_score ? (
                  <>
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                      <div>
                        <p className="font-mono text-[11px] font-bold uppercase text-emerald-800">
                          Post-Render Decoded MP4 Audit
                        </p>
                        <p className="text-lg font-bold text-emerald-950">
                          Score: {project.qc_report.overall_score} / 100 (
                          {project.qc_report.passed ? "PASSED" : "FAILED"})
                        </p>
                      </div>
                      <Badge tone={project.qc_report.passed ? "emerald" : "red"}>
                        {project.qc_report.video_codec}/{project.qc_report.audio_codec}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg border border-[#E6E4DF] p-2.5">
                        <span className="text-[#6B6860]">Resolution / FPS</span>
                        <p className="font-mono font-bold">
                          {project.qc_report.resolution} @ {project.qc_report.fps}fps
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#E6E4DF] p-2.5">
                        <span className="text-[#6B6860]">A/V Sync Drift</span>
                        <p className="font-mono font-bold">
                          {project.qc_report.av_sync_drift_ms} ms
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#E6E4DF] p-2.5">
                        <span className="text-[#6B6860]">Audio RMS Loudness</span>
                        <p className="font-mono font-bold">
                          {project.qc_report.audio_rms_db} dBFS
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#E6E4DF] p-2.5">
                        <span className="text-[#6B6860]">Scientific Fact Coverage</span>
                        <p className="font-mono font-bold">
                          {project.qc_report.scientific_fact_coverage_pct}%
                        </p>
                      </div>
                    </div>

                    {project.qc_report.slideshow_risk_rubric && (
                      <div className="space-y-1.5">
                        <p className="font-mono text-[11px] font-bold uppercase text-[#575550]">
                          6-Dimension Visual Craft Rubric
                        </p>
                        {Object.entries(project.qc_report.slideshow_risk_rubric).map(
                          ([dim, score]) => (
                            <div key={dim} className="space-y-0.5 text-xs">
                              <div className="flex justify-between">
                                <span className="capitalize">{dim.replace(/_/g, " ")}</span>
                                <span className="font-mono font-bold">{score}/100</span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-[#E6E4DF]">
                                <div
                                  style={{ width: `${score}%` }}
                                  className="h-full rounded-full bg-emerald-600"
                                />
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {(project.qc_report.keyframe_urls || []).length > 0 && (
                      <div className="space-y-2">
                        <p className="font-mono text-[11px] font-bold uppercase text-[#575550]">
                          Decoded MP4 Inspection Keyframes
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {(project.qc_report.keyframe_urls || []).map((url, idx) => (
                            <div
                              key={url}
                              className="overflow-hidden rounded-lg border border-[#E6E4DF]"
                            >
                              <img
                                src={`${API_BASE_URL}${url}`}
                                alt={`Decoded scene ${idx + 1}`}
                                className="aspect-video w-full object-cover"
                              />
                              <p className="bg-[#F7F6F2] px-2 py-1 font-mono text-[10px] text-[#575550]">
                                Act {idx + 1} Decoded Frame
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-[#6B6860]">
                    Run a render to generate decoded MP4 QC telemetry and inspection keyframes.
                  </p>
                )}

                {project.recent_jobs[0]?.logs?.length ? (
                  <div className="space-y-1.5">
                    <p className="font-mono text-[11px] font-bold uppercase text-[#575550]">
                      Latest Render Job Log
                    </p>
                    <div className="max-h-48 overflow-y-auto rounded-lg bg-[#0B0E11] p-3 font-mono text-[11px] text-slate-200 space-y-1">
                      {project.recent_jobs[0].logs.map((l, i) => (
                        <div key={i} className={l.level === "error" ? "text-red-400" : ""}>
                          [{l.stage}] {l.message}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {activeTab === "research" && (
              <div className="space-y-4 text-xs">
                <div className="space-y-2 rounded-xl border border-[#E6E4DF] bg-[#FCFBF8] p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-[#141413]">Scientific Accuracy Sign-Off</p>
                    <Badge tone={project.scientific_review_approved ? "emerald" : "amber"}>
                      {project.scientific_review_approved ? "APPROVED" : "PENDING REVIEW"}
                    </Badge>
                  </div>
                  <textarea
                    rows={2}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Record scientific verification notes or NCERT/SCERT citation checks..."
                    className="w-full rounded-lg border border-[#D8D3C8] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => void handleReviewApproval(true)}
                      disabled={busyAction === "review"}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Scientific Accuracy
                    </Button>
                    {project.scientific_review_approved && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleReviewApproval(false)}
                      >
                        Revoke
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#575550]">
                    Educational Objectives
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-[#3C3B37]">
                    {project.objectives.map((o, i) => (
                      <li key={i}>{o}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#575550]">
                    Verified Research Facts
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-[#3C3B37]">
                    {(project.research_dossier.verified_facts || []).map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#575550]">
                    Citations
                  </p>
                  {(project.research_dossier.citations || []).map((c, i) => (
                    <p key={i} className="text-[#575550]">
                      • {c}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
