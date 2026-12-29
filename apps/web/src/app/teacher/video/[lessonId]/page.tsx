"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Plus, Save, Upload, Eye, Trash2 } from "@/components/ui/EduxIcons";
import type { LessonQuestion, VideoInteractionItem } from "@edux/schemas";
import { apiFetch } from "@/lib/api";
import { InteractiveVideoPlayer } from "@/components/video/InteractiveVideoPlayer";
import { Badge, Button, Card } from "@/components/ui/Primitives";

interface EditableTimelineItem {
  localId: string;
  timestamp_ms: number;
  duration_ms: number;
  pause_on_trigger: boolean;
  interaction_type: "hotspot" | "mcq" | "annotation" | "overlay_3d";
  title: string;
  detail: string;
  x_pct: number;
  y_pct: number;
  question_prompt: string;
  option_a: string;
  option_b: string;
  correct_id: "a" | "b";
}

export default function TeacherVideoEditorPage() {
  const params = useParams<{ lessonId: string }>();
  const lessonId = params.lessonId;

  const [lessonTitle, setLessonTitle] = useState("");
  const [mediaAssetId, setMediaAssetId] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");
  const [items, setItems] = useState<EditableTimelineItem[]>([]);
  const [questions, setQuestions] = useState<LessonQuestion[]>([]);
  const [previewMode, setPreviewMode] = useState(false);
  const [saveBanner, setSaveBanner] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!lessonId) return;
    apiFetch<{
      lesson: { title: string; primary_video_asset_id: string | null };
      video_interactions: VideoInteractionItem[];
      questions: LessonQuestion[];
    }>(`/api/v1/lessons/${lessonId}`)
      .then((res) => {
        setLessonTitle(res.lesson.title);
        setMediaAssetId(res.lesson.primary_video_asset_id ?? "");
        setQuestions(res.questions);
        setItems(
          res.video_interactions.map((vi) => ({
            localId: vi.id,
            timestamp_ms: vi.timestamp_ms,
            duration_ms: vi.duration_ms,
            pause_on_trigger: vi.pause_on_trigger,
            interaction_type:
              (vi.interaction_type as EditableTimelineItem["interaction_type"]) || "hotspot",
            title: vi.title,
            detail: String(vi.payload.detail ?? ""),
            x_pct: Number(vi.payload.x_pct ?? 50),
            y_pct: Number(vi.payload.y_pct ?? 40),
            question_prompt: "Check question",
            option_a: "Option A",
            option_b: "Option B",
            correct_id: "a",
          }))
        );
      })
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : "Failed to load lesson."));
  }, [lessonId]);

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus("Uploading and verifying container signature...");
    setErrorMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", `${lessonTitle} Video`);
      fd.append("duration_ms", "16000");
      const res = await apiFetch<{ id: string; processing_status: string }>("/api/v1/media/upload", {
        method: "POST",
        body: fd,
      });
      setMediaAssetId(res.id);
      setUploadStatus(`Video ready (Asset ${res.id.slice(0, 8)} • status: ${res.processing_status})`);
    } catch (err) {
      setUploadStatus("");
      setErrorMsg(err instanceof Error ? err.message : "Upload rejected.");
    }
  };

  const addTimelineInteraction = () => {
    setItems((prev) => [
      ...prev,
      {
        localId: `vi-${Date.now()}`,
        timestamp_ms: 4000,
        duration_ms: 4000,
        pause_on_trigger: true,
        interaction_type: "hotspot",
        title: "Concept Spotlight",
        detail: "Notice how energy drives this transition.",
        x_pct: 50,
        y_pct: 35,
        question_prompt: "Which process occurs at this timestamp?",
        option_a: "Evaporation",
        option_b: "Freezing",
        correct_id: "a",
      },
    ]);
  };

  const saveTimeline = async () => {
    if (!mediaAssetId) {
      setErrorMsg("Upload a video file (MP4/WebM) first before saving timeline interactions.");
      return;
    }
    setErrorMsg("");
    setSaveBanner("Saving timeline...");
    try {
      await apiFetch(`/api/v1/media/lessons/${lessonId}/video-timeline`, {
        method: "PUT",
        body: JSON.stringify({
          media_asset_id: mediaAssetId,
          interactions: items.map((it) => ({
            timestamp_ms: it.timestamp_ms,
            duration_ms: it.duration_ms,
            pause_on_trigger: it.pause_on_trigger,
            interaction_type: it.interaction_type,
            title: it.title,
            payload_json:
              it.interaction_type === "overlay_3d"
                ? { asset_id: "solar-system", focus_part: "earth", x_pct: it.x_pct, y_pct: it.y_pct }
                : { detail: it.detail, x_pct: it.x_pct, y_pct: it.y_pct },
            question:
              it.interaction_type === "mcq"
                ? {
                    question_type: "mcq",
                    concept_tag: "video_checkpoint",
                    prompt_text: it.question_prompt,
                    difficulty: "standard",
                    language: "en",
                    options_json: [
                      { id: "a", label: it.option_a },
                      { id: "b", label: it.option_b },
                    ],
                    correct_answer_json: { selected_id: it.correct_id },
                    hints_json: ["Re-watch the last few seconds carefully."],
                    explanation_text: "Verified checkpoint explanation.",
                    points: 10,
                  }
                : null,
          })),
        }),
      });
      setSaveBanner("Video timeline saved.");
    } catch (err) {
      setSaveBanner("");
      setErrorMsg(err instanceof Error ? err.message : "Failed to save timeline.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/teacher">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Teacher Workspace
          </Button>
        </Link>

        <div className="flex items-center gap-2">
          {saveBanner && <Badge tone="emerald">{saveBanner}</Badge>}
          <Button variant="outline" size="sm" onClick={() => setPreviewMode((p) => !p)}>
            <Eye className="h-4 w-4" />
            {previewMode ? "Edit Timeline" : "Preview Interactive Video"}
          </Button>
          <Button size="sm" onClick={() => void saveTimeline()}>
            <Save className="h-4 w-4" />
            Save Video Timeline
          </Button>
        </div>
      </div>

      <Card className="space-y-3 border border-[#E6E4DF]">
        <h1 className="text-xl font-semibold tracking-tight text-[#141413]">
          Interactive Video Timeline Authoring — {lessonTitle}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#184E3B] bg-[#EEF4F0] px-4 py-2 text-xs font-semibold text-[#14241E] transition-colors hover:bg-[#E1ECE6]">
            <Upload className="h-4 w-4" />
            Upload MP4 / WebM Video
            <input
              type="file"
              accept="video/mp4,video/webm"
              onChange={(e) => void handleVideoFileUpload(e)}
              className="hidden"
            />
          </label>
          {uploadStatus && <span className="text-xs font-medium text-[#184E3B]">{uploadStatus}</span>}
          {mediaAssetId && <Badge tone="teal">Active Video Asset: {mediaAssetId.slice(0, 8)}</Badge>}
        </div>
        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {errorMsg}
          </div>
        )}
      </Card>

      {previewMode && mediaAssetId ? (
        <InteractiveVideoPlayer
          lessonId={lessonId}
          mediaAssetId={mediaAssetId}
          interactions={items.map((it) => ({
            id: it.localId,
            media_asset_id: mediaAssetId,
            timestamp_ms: it.timestamp_ms,
            duration_ms: it.duration_ms,
            pause_on_trigger: it.pause_on_trigger,
            interaction_type: it.interaction_type,
            title: it.title,
            payload: { detail: it.detail, x_pct: it.x_pct, y_pct: it.y_pct },
            question_id: null,
          }))}
          questions={questions}
          isProceduralSample
        />
      ) : (
        <div className="space-y-3">
          {items.map((it, idx) => (
            <Card key={it.localId} className="space-y-3 border border-[#E6E4DF]">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold tabular-nums text-[#184E3B]">
                  Interaction {idx + 1} · {(it.timestamp_ms / 1000).toFixed(1)}s
                </span>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-xs font-medium text-red-700 hover:underline"
                >
                  <Trash2 className="inline h-3.5 w-3.5" /> Remove
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-[#575550]">Timestamp (ms)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={it.timestamp_ms}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, timestamp_ms: Number(e.target.value) } : x
                        )
                      )
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2.5 font-mono text-sm tabular-nums text-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#575550]">Duration (ms)</label>
                  <input
                    type="number"
                    min={500}
                    step={500}
                    value={it.duration_ms}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, duration_ms: Number(e.target.value) } : x
                        )
                      )
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2.5 font-mono text-sm tabular-nums text-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#575550]">Type</label>
                  <select
                    value={it.interaction_type}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) =>
                          i === idx
                            ? {
                                ...x,
                                interaction_type: e.target
                                  .value as EditableTimelineItem["interaction_type"],
                              }
                            : x
                        )
                      )
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2 text-sm text-[#141413]"
                  >
                    <option value="hotspot">Hotspot</option>
                    <option value="mcq">Auto-Pause MCQ</option>
                    <option value="annotation">Text Annotation</option>
                    <option value="overlay_3d">3D Canvas Sync</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 pt-5 text-xs font-medium text-[#141413]">
                  <input
                    type="checkbox"
                    checked={it.pause_on_trigger}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, pause_on_trigger: e.target.checked } : x
                        )
                      )
                    }
                    className="h-4 w-4 accent-[#184E3B]"
                  />
                  Pause video at timestamp
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#575550]">Overlay Title</label>
                  <input
                    type="text"
                    value={it.title}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                      )
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2.5 text-sm text-[#141413]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-[#575550]">X %</label>
                    <input
                      type="number"
                      min={5}
                      max={95}
                      value={it.x_pct}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, x_pct: Number(e.target.value) } : x
                          )
                        )
                      }
                      className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2 font-mono text-sm tabular-nums text-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#575550]">Y %</label>
                    <input
                      type="number"
                      min={5}
                      max={95}
                      value={it.y_pct}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, y_pct: Number(e.target.value) } : x
                          )
                        )
                      }
                      className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2 font-mono text-sm tabular-nums text-[#141413]"
                    />
                  </div>
                </div>
              </div>

              {it.interaction_type === "mcq" && (
                <div className="grid gap-2 rounded-lg border border-[#E6E4DF] bg-[#FAF9F6] p-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={it.question_prompt}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, question_prompt: e.target.value } : x
                        )
                      )
                    }
                    placeholder="Question prompt"
                    className="rounded-lg border border-[#DFDDD6] bg-white px-2.5 py-2 text-xs text-[#141413]"
                  />
                  <input
                    type="text"
                    value={it.option_a}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, option_a: e.target.value } : x))
                      )
                    }
                    placeholder="Option A (Correct)"
                    className="rounded-lg border border-[#DFDDD6] bg-white px-2.5 py-2 text-xs text-[#141413]"
                  />
                  <input
                    type="text"
                    value={it.option_b}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, option_b: e.target.value } : x))
                      )
                    }
                    placeholder="Option B"
                    className="rounded-lg border border-[#DFDDD6] bg-white px-2.5 py-2 text-xs text-[#141413]"
                  />
                </div>
              )}
            </Card>
          ))}

          <Button variant="outline" onClick={addTimelineInteraction}>
            <Plus className="h-4 w-4" />
            Add Timestamped Interaction
          </Button>
        </div>
      )}
    </div>
  );
}
