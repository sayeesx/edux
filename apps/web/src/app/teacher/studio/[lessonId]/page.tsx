"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, History, Plus, Save, Trash2 } from "@/components/ui/EduxIcons";
import {
  ALL_SCENE_TYPES,
  APPROVED_3D_SCENE_IDS,
  APPROVED_DIAGRAM_IDS,
  type LessonQuestion,
  type LessonScene,
  type SceneType,
} from "@edux/schemas";
import { apiFetch } from "@/lib/api";
import { SceneLessonPlayer, type LessonMeta } from "@/components/lesson/SceneLessonPlayer";
import { Badge, Button, Card } from "@/components/ui/Primitives";

interface EditableSceneDraft {
  scene_key: string;
  scene_type: SceneType;
  title: string;
  learning_objective: string;
  narration_text: string;
  body_text: string;
  diagram_id: string;
  asset_3d_id: string;
}

export default function TeacherLessonStudioPage() {
  const params = useParams<{ lessonId: string }>();
  const router = useRouter();
  const lessonId = params.lessonId;
  const isNew = lessonId === "new";

  const [title, setTitle] = useState("");
  const [titleMl, setTitleMl] = useState("");
  const [summary, setSummary] = useState("");
  const [curriculumCode, setCurriculumCode] = useState<"CBSE" | "KERALA_STATE">("CBSE");
  const [subjectId, setSubjectId] = useState("");
  const [grade, setGrade] = useState(5);
  const [language, setLanguage] = useState<"en" | "ml">("en");
  const [status, setStatus] = useState("draft");
  const [versionNum, setVersionNum] = useState(1);
  const [scenes, setScenes] = useState<EditableSceneDraft[]>([
    {
      scene_key: "scene-1",
      scene_type: "introduction",
      title: "Introduction to Concept",
      learning_objective: "Understand core idea",
      narration_text: "Let us explore this concept step by step.",
      body_text: "Explore the diagram and ask your AI tutor questions.",
      diagram_id: "water-cycle",
      asset_3d_id: "water-cycle-3d",
    },
  ]);
  const [subjects, setSubjects] = useState<Array<{ id: string; name_en: string; grade: number }>>([]);
  const [versions, setVersions] = useState<
    Array<{ version_number: number; change_notes: string; generated_by_ai: boolean; created_at: string }>
  >([]);
  const [loadedQuestions, setLoadedQuestions] = useState<LessonQuestion[]>([]);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autosaveNote, setAutosaveNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const dirtyRef = useRef(false);

  useEffect(() => {
    apiFetch<{ subjects: Array<{ id: string; name_en: string; grade: number }> }>(
      "/api/v1/catalog/subjects"
    )
      .then((res) => {
        setSubjects(res.subjects);
        if (isNew && res.subjects[0]) setSubjectId(res.subjects[0].id);
      })
      .catch(() => undefined);

    if (!isNew && lessonId) {
      apiFetch<{
        lesson: LessonMeta & { subject_id: string };
        scenes: LessonScene[];
        questions: LessonQuestion[];
      }>(`/api/v1/lessons/${lessonId}`)
        .then((res) => {
          setTitle(res.lesson.title);
          setTitleMl(res.lesson.title_ml);
          setSummary(res.lesson.summary);
          setCurriculumCode(res.lesson.curriculum_code as "CBSE" | "KERALA_STATE");
          setSubjectId(res.lesson.subject_id);
          setGrade(res.lesson.grade);
          setLanguage(res.lesson.language);
          setStatus(res.lesson.status);
          setVersionNum(res.lesson.current_version_number);
          setLoadedQuestions(res.questions);
          setScenes(
            res.scenes.map((sc) => ({
              scene_key: sc.scene_key,
              scene_type: sc.scene_type,
              title: sc.title,
              learning_objective: sc.learning_objective,
              narration_text: sc.narration_text,
              body_text: String((sc.content as Record<string, unknown>).body ?? ""),
              diagram_id: String(
                (sc.content as Record<string, unknown>).diagram_id ?? "water-cycle"
              ),
              asset_3d_id: String(
                (sc.content as Record<string, unknown>).asset_id ?? "water-cycle-3d"
              ),
            }))
          );
        })
        .catch((err) => setErrorMsg(err instanceof Error ? err.message : "Could not load lesson."));

      apiFetch<{
        versions: Array<{
          version_number: number;
          change_notes: string;
          generated_by_ai: boolean;
          created_at: string;
        }>;
      }>(`/api/v1/lessons/${lessonId}/versions`)
        .then((v) => setVersions(v.versions))
        .catch(() => undefined);
    }
  }, [isNew, lessonId]);

  const buildPayload = (notes: string) => ({
    title: title.trim() || "Untitled Lesson",
    title_ml: titleMl.trim(),
    summary: summary.trim(),
    curriculum_code: curriculumCode,
    subject_id: subjectId,
    language,
    grade,
    difficulty: "standard",
    estimated_minutes: 15,
    learning_objectives: scenes.map((s) => s.learning_objective).filter(Boolean),
    scenes: scenes.map((sc, idx) => ({
      scene_key: sc.scene_key || `scene-${idx + 1}`,
      scene_type: sc.scene_type,
      title: sc.title || `Scene ${idx + 1}`,
      learning_objective: sc.learning_objective,
      narration_text: sc.narration_text,
      content_json: {
        body: sc.body_text,
        diagram_id: sc.diagram_id,
        asset_id: sc.asset_3d_id,
      },
      teacher_instructions_json: {},
      interactions_json: [],
      visual_actions_json:
        sc.scene_type === "interactive_3d"
          ? [
              {
                action: "show_3d_scene",
                asset_id: sc.asset_3d_id,
                focus_part: null,
                hidden_parts: [],
                show_labels: true,
              },
            ]
          : [
              {
                action: "show_diagram",
                diagram_id: sc.diagram_id,
                title: (sc.title || "Concept Diagram").slice(0, 120),
                visible_layers: [],
              },
            ],
    })),
    questions: loadedQuestions.map((q) => ({
      question_type: q.question_type,
      concept_tag: q.concept_tag,
      prompt_text: q.prompt_text,
      difficulty: "standard",
      language: q.language,
      options_json: q.options,
      correct_answer_json: q.correct_answer ?? { selected_id: "a" },
      hints_json: q.hints,
      explanation_text: q.explanation_text ?? "",
      points: q.points,
    })),
    change_notes: notes,
  });

  const saveDraft = async (notes = "Teacher studio save") => {
    if (!subjectId || !title.trim()) {
      setErrorMsg("Please provide a lesson title and subject.");
      return null;
    }
    setSaving(true);
    setErrorMsg("");
    try {
      if (isNew) {
        const res = await apiFetch<{ id: string; version: number }>("/api/v1/lessons", {
          method: "POST",
          body: JSON.stringify(buildPayload(notes)),
        });
        dirtyRef.current = false;
        setAutosaveNote(`Saved v${res.version}`);
        router.replace(`/teacher/studio/${res.id}`);
        return res.id;
      } else {
        const res = await apiFetch<{ id: string; version: number }>(`/api/v1/lessons/${lessonId}`, {
          method: "PUT",
          body: JSON.stringify(buildPayload(notes)),
        });
        dirtyRef.current = false;
        setVersionNum(res.version);
        setAutosaveNote(`Saved v${res.version} at ${new Date().toLocaleTimeString()}`);
        return res.id;
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed.");
      return null;
    } finally {
      setSaving(false);
    }
  };

  // Reliable autosave every 20 seconds when dirty on existing draft
  useEffect(() => {
    if (isNew) return;
    const timer = setInterval(() => {
      if (dirtyRef.current && !saving) {
        void saveDraft("Autosave checkpoint");
      }
    }, 20000);
    return () => clearInterval(timer);
  });

  const handlePublish = async () => {
    const savedId = await saveDraft("Teacher pre-publish review save");
    const targetId = savedId ?? (isNew ? null : lessonId);
    if (!targetId) return;
    await apiFetch(`/api/v1/lessons/${targetId}/status`, {
      method: "POST",
      body: JSON.stringify({
        target_status: "published",
        review_notes: "Reviewed and published in Teacher Studio",
      }),
    });
    setStatus("published");
    setAutosaveNote("Published for students.");
  };

  const updateScene = (idx: number, patch: Partial<EditableSceneDraft>) => {
    dirtyRef.current = true;
    setScenes((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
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

        <div className="flex flex-wrap items-center gap-2">
          {autosaveNote && <span className="text-xs font-medium text-[#184E3B]">{autosaveNote}</span>}
          <Badge tone={status === "published" ? "emerald" : "amber"}>
            {status} · v{versionNum}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => setPreviewOpen((p) => !p)}>
            <Eye className="h-4 w-4" />
            {previewOpen ? "Back to Editor" : "Live Student Preview"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void saveDraft("Manual teacher save")}
            disabled={saving}
            data-testid="save-lesson-btn"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Version"}
          </Button>
          <Button size="sm" onClick={() => void handlePublish()} data-testid="studio-publish-btn">
            <CheckCircle2 className="h-4 w-4" />
            Approve & Publish
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {previewOpen ? (
        <SceneLessonPlayer
          previewMode
          lesson={{
            id: isNew ? "preview" : lessonId,
            title: title || "Preview Lesson",
            title_ml: titleMl,
            summary,
            language,
            grade,
            difficulty: "standard",
            estimated_minutes: 15,
            status,
            is_sample_content: false,
            current_version_number: versionNum,
            subject_name_en: "Preview",
            curriculum_code: curriculumCode,
            learning_objectives: scenes.map((s) => s.learning_objective),
            primary_video_asset_id: null,
          }}
          scenes={scenes.map((sc, idx) => ({
            id: `preview-sc-${idx}`,
            scene_key: sc.scene_key,
            order_index: idx,
            scene_type: sc.scene_type,
            title: sc.title,
            learning_objective: sc.learning_objective,
            narration_text: sc.narration_text,
            content: { body: sc.body_text, diagram_id: sc.diagram_id, asset_id: sc.asset_3d_id },
            teacher_instructions: {},
            interactions: [],
            visual_actions:
              sc.scene_type === "interactive_3d"
                ? [{ action: "show_3d_scene", asset_id: sc.asset_3d_id, show_labels: true, hidden_parts: [] }]
                : [{ action: "show_diagram", diagram_id: sc.diagram_id, title: sc.title || "Diagram", visible_layers: [] }],
          }))}
          questions={loadedQuestions}
          videoInteractions={[]}
          initialProgress={null}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <Card className="space-y-3 border border-[#E6E4DF]">
              <h2 className="text-base font-semibold text-[#141413]">Lesson Metadata</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="studio-title" className="block text-xs font-medium text-[#575550]">
                    Lesson Title
                  </label>
                  <input
                    id="studio-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      dirtyRef.current = true;
                      setTitle(e.target.value);
                    }}
                    className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-3 text-sm text-[#141413] focus:border-[#14241E] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="studio-title-ml" className="block text-xs font-medium text-[#575550]">
                    Malayalam Title (Optional)
                  </label>
                  <input
                    id="studio-title-ml"
                    type="text"
                    value={titleMl}
                    onChange={(e) => {
                      dirtyRef.current = true;
                      setTitleMl(e.target.value);
                    }}
                    className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-3 text-sm text-[#141413] focus:border-[#14241E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-[#575550]">Curriculum</label>
                  <select
                    value={curriculumCode}
                    onChange={(e) => setCurriculumCode(e.target.value as "CBSE" | "KERALA_STATE")}
                    className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2.5 text-sm text-[#141413]"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="KERALA_STATE">Kerala State</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#575550]">Subject</label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2.5 text-sm text-[#141413]"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name_en} (G{s.grade})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#575550]">Grade</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={grade}
                    onChange={(e) => setGrade(Number(e.target.value))}
                    className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-3 font-mono text-sm tabular-nums text-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#575550]">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as "en" | "ml")}
                    className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2.5 text-sm text-[#141413]"
                  >
                    <option value="en">English</option>
                    <option value="ml">SCERT</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="studio-summary" className="block text-xs font-medium text-[#575550]">
                  Summary
                </label>
                <textarea
                  id="studio-summary"
                  rows={2}
                  value={summary}
                  onChange={(e) => {
                    dirtyRef.current = true;
                    setSummary(e.target.value);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] p-2.5 text-sm text-[#141413] focus:border-[#14241E] focus:bg-white focus:outline-none"
                />
              </div>
            </Card>

            {/* Ordered Scene Cards */}
            <div className="space-y-3">
              {scenes.map((sc, idx) => (
                <Card key={sc.scene_key} className="space-y-3 border border-[#E6E4DF]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#184E3B]">
                      Scene {idx + 1}
                    </span>
                    {scenes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setScenes((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs font-medium text-red-700 hover:underline"
                      >
                        <Trash2 className="inline h-3.5 w-3.5" /> Remove
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-[#575550]">Scene Title</label>
                      <input
                        type="text"
                        value={sc.title}
                        onChange={(e) => updateScene(idx, { title: e.target.value })}
                        className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-3 text-sm text-[#141413]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#575550]">Scene Type</label>
                      <select
                        value={sc.scene_type}
                        onChange={(e) =>
                          updateScene(idx, { scene_type: e.target.value as SceneType })
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2.5 text-sm text-[#141413]"
                      >
                        {ALL_SCENE_TYPES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#575550]">
                        Approved 2D Diagram
                      </label>
                      <select
                        value={sc.diagram_id}
                        onChange={(e) => updateScene(idx, { diagram_id: e.target.value })}
                        className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2.5 text-sm text-[#141413]"
                      >
                        {APPROVED_DIAGRAM_IDS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#575550]">
                        Approved 3D Asset
                      </label>
                      <select
                        value={sc.asset_3d_id}
                        onChange={(e) => updateScene(idx, { asset_3d_id: e.target.value })}
                        className="mt-1 h-10 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] px-2.5 text-sm text-[#141413]"
                      >
                        {APPROVED_3D_SCENE_IDS.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#575550]">
                      Spoken AI Teacher Narration
                    </label>
                    <textarea
                      rows={2}
                      value={sc.narration_text}
                      onChange={(e) => updateScene(idx, { narration_text: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#DFDDD6] bg-[#FAF9F6] p-2.5 text-sm text-[#141413]"
                    />
                  </div>
                </Card>
              ))}

              <Button
                variant="outline"
                onClick={() =>
                  setScenes((prev) => [
                    ...prev,
                    {
                      scene_key: `scene-${Date.now().toString(36)}`,
                      scene_type: "diagram",
                      title: `Scene ${prev.length + 1}`,
                      learning_objective: "Explore visual concept",
                      narration_text: "Let us inspect this diagram closely.",
                      body_text: "",
                      diagram_id: "water-cycle",
                      asset_3d_id: "water-cycle-3d",
                    },
                  ])
                }
              >
                <Plus className="h-4 w-4" />
                Add Scene
              </Button>
            </div>
          </div>

          {/* Right Column: Version History */}
          <div className="space-y-4 lg:col-span-4">
            <Card className="space-y-3 border border-[#E6E4DF]">
              <h3 className="flex items-center gap-2 text-base font-semibold text-[#141413]">
                <History className="h-4 w-4 text-[#184E3B]" />
                Version History
              </h3>
              {versions.length === 0 ? (
                <p className="text-xs text-[#6B6860]">Save your draft to record version history.</p>
              ) : (
                versions.map((v) => (
                  <div key={v.version_number} className="rounded-lg border border-[#E6E4DF] bg-[#FAF9F6] p-2.5 text-xs">
                    <div className="flex items-center justify-between font-semibold text-[#141413]">
                      <span className="font-mono tabular-nums">Version {v.version_number}</span>
                      {v.generated_by_ai && <Badge tone="amber">AI Draft</Badge>}
                    </div>
                    <div className="mt-0.5 text-[#575550]">{v.change_notes}</div>
                  </div>
                ))
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
