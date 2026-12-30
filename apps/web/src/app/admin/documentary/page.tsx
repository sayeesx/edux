"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Video,
} from "@/components/ui/EduxIcons";
import { apiFetch } from "@/lib/api";
import type { DocumentaryProjectRecord } from "@/lib/documentary";
import { Badge, Button, Card } from "@/components/ui/Primitives";

interface LessonOption {
  id: string;
  title: string;
  course_id: string | null;
  subject_name_en: string;
  grade: number;
  curriculum_code: string;
}

interface CapabilitiesPayload {
  tools: Record<
    string,
    { available?: boolean; license?: string; role?: string; limitations?: string; codecs?: Record<string, boolean> }
  >;
  available_glb_models: Array<{ id: string; filename: string }>;
}

export default function DocumentaryStudioHubPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<DocumentaryProjectRecord[]>([]);
  const [lessons, setLessons] = useState<LessonOption[]>([]);
  const [caps, setCaps] = useState<CapabilitiesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  // New Documentary form state
  const [selectedLessonId, setSelectedLessonId] = useState("");
  const [topic, setTopic] = useState("Photosynthesis in Higher Plants");
  const [subjectName, setSubjectName] = useState("Biology");
  const [grade, setGrade] = useState(11);
  const [curriculumCode, setCurriculumCode] = useState("CBSE");
  const [language, setLanguage] = useState<"en" | "ml">("en");
  const [voiceId, setVoiceId] = useState("af_heart");
  const [startRenderImmediately, setStartRenderImmediately] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const [projRes, lesRes, capRes] = await Promise.all([
        apiFetch<{ projects: DocumentaryProjectRecord[] }>("/api/v1/documentary/projects"),
        apiFetch<{ lessons: LessonOption[] }>("/api/v1/lessons"),
        apiFetch<CapabilitiesPayload>("/api/v1/documentary/capabilities"),
      ]);
      setProjects(projRes.projects);
      setLessons(lesRes.lessons);
      setCaps(capRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documentary production hub.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleLessonPick = (lid: string) => {
    setSelectedLessonId(lid);
    const found = lessons.find((l) => l.id === lid);
    if (found) {
      setTopic(found.title);
      setSubjectName(found.subject_name_en || "Science");
      setGrade(found.grade || 11);
      setCurriculumCode(found.curriculum_code || "CBSE");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError("");
    try {
      const found = lessons.find((l) => l.id === selectedLessonId);
      const res = await apiFetch<{ project: DocumentaryProjectRecord }>(
        "/api/v1/documentary/projects",
        {
          method: "POST",
          body: JSON.stringify({
            lesson_id: selectedLessonId || null,
            course_id: found?.course_id || null,
            subject_name: subjectName,
            topic,
            curriculum_code: curriculumCode,
            grade,
            language,
            voice_id: language === "ml" && !voiceId.startsWith("edge_") ? "edge_sobhana" : voiceId,
            auto_generate_script: true,
            start_render: startRenderImmediately,
          }),
        }
      );
      router.push(`/admin/documentary/${res.project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create documentary project.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Admin Studio
            </Button>
          </Link>
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-emerald-700">
              AI Educational Documentary Production Engine
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-[#141413]">
              Documentary Studio & Visual Timeline Hub
            </h1>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadAll()}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Honest Runtime Capabilities & Licensing Matrix */}
      {caps && (
        <Card className="space-y-3 border border-[#E6E4DF] bg-[#FCFBF8]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-emerald-700" />
              <h2 className="text-sm font-semibold text-[#141413]">
                Verified Render Engines & Open-Source Stack
              </h2>
            </div>
            <span className="font-mono text-xs text-[#6B6860]">
              {caps.available_glb_models.length} Blender 3D GLB Models Ready
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(caps.tools).map(([key, info]) => {
              const ok = info.available !== false;
              return (
                <div
                  key={key}
                  className="rounded-xl border border-[#E6E4DF] bg-white p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold uppercase text-[#141413]">
                      {key.replace(/_/g, " ")}
                    </span>
                    <Badge tone={ok ? "emerald" : "amber"}>
                      {ok ? "READY" : "UNAVAILABLE"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[#4A4945]">{info.role}</p>
                  {info.license && (
                    <p className="mt-1 font-mono text-[10px] text-emerald-800">
                      License: {info.license}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Create New Documentary Form */}
      <Card className="border border-[#E6E4DF]">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex items-center gap-2">
            <Video className="h-5 w-5 text-emerald-700" />
            <h2 className="text-lg font-semibold text-[#141413]">
              Generate New Educational Documentary
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
              <span>Link to Course Lesson (Optional)</span>
              <select
                value={selectedLessonId}
                onChange={(e) => handleLessonPick(e.target.value)}
                className="w-full rounded-lg border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#141413]"
              >
                <option value="">Standalone Documentary Topic</option>
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title} ({l.curriculum_code} G{l.grade})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
              <span>Documentary Topic</span>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Photosynthesis in Higher Plants"
                className="w-full rounded-lg border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#141413]"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
              <span>Subject</span>
              <input
                type="text"
                required
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                className="w-full rounded-lg border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#141413]"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
              <span>Narration Language</span>
              <select
                value={language}
                onChange={(e) => {
                  const next = e.target.value as "en" | "ml";
                  setLanguage(next);
                  setVoiceId(next === "ml" ? "edge_sobhana" : "af_heart");
                }}
                className="w-full rounded-lg border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#141413]"
              >
                <option value="en">English (Kokoro-82M / Edge Neural)</option>
                <option value="ml">Malayalam / മലയാളം (Edge Neural / Indic Tiny)</option>
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
              <span>Narrator Voice</span>
              <select
                value={voiceId}
                onChange={(e) => setVoiceId(e.target.value)}
                className="w-full rounded-lg border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#141413]"
              >
                {language === "en" ? (
                  <>
                    <option value="af_heart">Heart — Studio Warm Narrator (Kokoro Local)</option>
                    <option value="am_michael">Michael — Documentary Narrator (Kokoro Local)</option>
                    <option value="bf_emma">Emma — British Documentary (Kokoro Local)</option>
                    <option value="edge_ava">Ava — Multilingual Neural (Edge)</option>
                    <option value="edge_neerja">Neerja — Indian English Expressive (Edge)</option>
                  </>
                ) : (
                  <>
                    <option value="edge_sobhana">Sobhana — Malayalam Neural Female (Edge)</option>
                    <option value="edge_midhun">Midhun — Malayalam Neural Male (Edge)</option>
                    <option value="indic_offline">Indic Tiny — Offline Local Malayalam</option>
                  </>
                )}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold text-[#3C3B37]">
              <span>Grade / Curriculum</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={grade}
                  onChange={(e) => setGrade(Number(e.target.value))}
                  className="w-20 rounded-lg border border-[#D8D3C8] bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={curriculumCode}
                  onChange={(e) => setCurriculumCode(e.target.value)}
                  className="flex-1 rounded-lg border border-[#D8D3C8] bg-white px-3 py-2 text-sm"
                />
              </div>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3C3B37]">
              <input
                type="checkbox"
                checked={startRenderImmediately}
                onChange={(e) => setStartRenderImmediately(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Start full 10-stage render pipeline immediately after blueprint generation
            </label>
            <Button type="submit" disabled={creating} data-testid="create-documentary-btn">
              <Plus className="h-4 w-4" />
              {creating ? "Generating Blueprint..." : "Create Documentary Project"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Existing Projects List */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-[#141413]" />
          <h2 className="text-lg font-semibold text-[#141413]">
            Documentary Productions ({projects.length})
          </h2>
        </div>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#6B6860]">
            Loading documentary productions...
          </Card>
        ) : projects.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[#6B6860]">
            No documentary projects yet. Create one above to start the 10-stage production pipeline.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {projects.map((p) => (
              <Card
                key={p.id}
                className="flex flex-col justify-between gap-4 border border-[#E6E4DF]"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        tone={
                          p.status === "published"
                            ? "emerald"
                            : p.status === "failed"
                            ? "red"
                            : p.status === "review_ready"
                            ? "blue"
                            : "amber"
                        }
                      >
                        {p.status.toUpperCase()}
                      </Badge>
                      <span className="font-mono text-[11px] text-[#6B6860]">
                        {p.language.toUpperCase()} · {p.scenes.length} scenes ·{" "}
                        {Math.round(p.total_duration_ms / 1000)}s
                      </span>
                    </div>
                    {p.qc_report?.overall_score ? (
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        QC {p.qc_report.overall_score}/100
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-base font-semibold text-[#141413]">{p.title}</h3>
                  <p className="text-xs text-[#575550]">
                    {p.subject_name} · {p.curriculum_code} Grade {p.grade} · Stage:{" "}
                    <span className="font-mono font-semibold">{p.current_stage}</span>
                  </p>
                  {p.last_error && (
                    <p className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-800">
                      Error: {p.last_error}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEAE4] pt-3">
                  <Link href={`/admin/documentary/${p.id}`}>
                    <Button size="sm" data-testid={`open-editor-${p.id}`}>
                      <Play className="h-3.5 w-3.5" />
                      Open Timeline Editor
                    </Button>
                  </Link>
                  {p.lesson_id && (
                    <Link
                      href={`/student/lessons/${p.lesson_id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
                    >
                      View Student Lesson
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
