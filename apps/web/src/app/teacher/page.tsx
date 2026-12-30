"use client";
import { Glyph } from "@/components/ui/EduxIcons";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Badge, Button, Card } from "@/components/ui/Primitives";

interface TeacherLessonSummary {
  id: string;
  title: string;
  language: "en" | "ml";
  grade: number;
  status: string;
  current_version_number: number;
  curriculum_code: string;
  subject_name_en: string;
}

interface TeacherAnalytics {
  authored_lessons_total: number;
  published_lessons_total: number;
  classes_total: number;
  enrolled_students_total: number;
  lesson_metrics: Array<{
    lesson_id: string;
    title: string;
    status: string;
    version: number;
    learners_started: number;
    learners_completed: number;
    question_attempts: number;
    accuracy_pct: number | null;
  }>;
  student_summaries: Array<{
    student_id: string;
    display_name: string;
    grade: number;
    class_name: string;
    completed_lessons: number;
    concepts_tracked: number;
    needs_practice_concepts: string[];
  }>;
}

export default function TeacherWorkspacePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "lessons" | "ai_generator" | "classes" | "question_bank" | "analytics"
  >("lessons");

  const [myLessons, setMyLessons] = useState<TeacherLessonSummary[]>([]);
  const [subjects, setSubjects] = useState<
    Array<{ id: string; name_en: string; grade: number; curriculum_id: string }>
  >([]);
  const [classes, setClasses] = useState<
    Array<{ id: string; name: string; grade: number; invite_code: string; student_count: number }>
  >([]);
  const [questionBank, setQuestionBank] = useState<
    Array<{ id: string; question_type: string; concept_tag: string; prompt_text: string; difficulty: string }>
  >([]);
  const [analytics, setAnalytics] = useState<TeacherAnalytics | null>(null);

  const [genTopic, setGenTopic] = useState("");
  const [genCurr, setGenCurr] = useState<"CBSE" | "KERALA_STATE">("CBSE");
  const [genGrade, setGenGrade] = useState(5);
  const [genSubjectId, setGenSubjectId] = useState("");
  const [genLang, setGenLang] = useState<"en" | "ml">("en");
  const [genDifficulty, setGenDifficulty] = useState<"foundation" | "standard" | "challenge">("standard");
  const [genDuration, setGenDuration] = useState(15);
  const [genObjectivesText, setGenObjectivesText] = useState(
    "Understand the core mechanism\nIdentify real-world applications"
  );
  const [generating, setGenerating] = useState(false);
  const [pipelineReport, setPipelineReport] = useState<Array<{ step: number; name: string; status: string }>>([]);
  const [generatedLessonId, setGeneratedLessonId] = useState<string | null>(null);

  const [newClassName, setNewClassName] = useState("");
  const [newClassGrade, setNewClassGrade] = useState(5);
  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const loadWorkspace = async () => {
    try {
      const [lesRes, subRes, clsRes, qbRes, anRes] = await Promise.all([
        apiFetch<{ lessons: TeacherLessonSummary[] }>("/api/v1/lessons?mine=true"),
        apiFetch<{ subjects: Array<{ id: string; name_en: string; grade: number; curriculum_id: string }> }>(
          "/api/v1/catalog/subjects"
        ),
        apiFetch<{ classes: Array<{ id: string; name: string; grade: number; invite_code: string; student_count: number }> }>(
          "/api/v1/catalog/classes"
        ),
        apiFetch<{ questions: Array<{ id: string; question_type: string; concept_tag: string; prompt_text: string; difficulty: string }> }>(
          "/api/v1/assessments/question-bank"
        ),
        apiFetch<TeacherAnalytics>("/api/v1/assessments/teacher/analytics"),
      ]);
      setMyLessons(lesRes.lessons);
      setSubjects(subRes.subjects);
      if (subRes.subjects[0] && !genSubjectId) {
        setGenSubjectId(subRes.subjects[0].id);
      }
      setClasses(clsRes.classes);
      setQuestionBank(qbRes.questions);
      setAnalytics(anRes);
    } catch {
      router.push("/login");
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, []);

  const effectiveSubjectId = genSubjectId || subjects[0]?.id || "";

  const handleGenerateAILesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genTopic.trim()) {
      setStatusMsg("Please enter a lesson topic.");
      return;
    }
    if (!effectiveSubjectId) {
      setStatusMsg("Subjects are still loading—please try again in a moment.");
      return;
    }
    setGenerating(true);
    setStatusMsg("");
    try {
      const objectives = genObjectivesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiFetch<{
        lesson_id: string;
        status: string;
        pipeline_report: Array<{ step: number; name: string; status: string }>;
      }>("/api/v1/ai/studio/generate-lesson", {
        method: "POST",
        body: JSON.stringify({
          topic: genTopic.trim(),
          grade: genGrade,
          curriculum_code: genCurr,
          subject_id: effectiveSubjectId,
          learning_objectives: objectives.length > 0 ? objectives : [genTopic.trim()],
          language: genLang,
          duration_minutes: genDuration,
          difficulty: genDifficulty,
        }),
      });
      setPipelineReport(res.pipeline_report);
      setGeneratedLessonId(res.lesson_id);
      await loadWorkspace();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleStatusChange = async (
    lessonId: string,
    targetStatus: "published" | "unpublished" | "archived"
  ) => {
    await apiFetch(`/api/v1/lessons/${lessonId}/status`, {
      method: "POST",
      body: JSON.stringify({
        target_status: targetStatus,
        review_notes: `Teacher transitioned status to ${targetStatus}`,
      }),
    });
    await loadWorkspace();
  };

  const handleDuplicate = async (lessonId: string) => {
    await apiFetch(`/api/v1/lessons/${lessonId}/duplicate`, { method: "POST" });
    await loadWorkspace();
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    await apiFetch("/api/v1/catalog/classes", {
      method: "POST",
      body: JSON.stringify({
        curriculum_code: genCurr,
        name: newClassName.trim(),
        grade: newClassGrade,
      }),
    });
    setNewClassName("");
    await loadWorkspace();
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseTitle.trim() || !effectiveSubjectId) return;
    await apiFetch("/api/v1/catalog/courses", {
      method: "POST",
      body: JSON.stringify({
        curriculum_code: genCurr,
        subject_id: effectiveSubjectId,
        grade: genGrade,
        title_en: newCourseTitle.trim(),
      }),
    });
    setNewCourseTitle("");
    setStatusMsg("Course created and published to catalog.");
  };

  return (
    <div className="space-y-7">
      {/* Clay University Teacher Studio Hero */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[12.5px] font-medium text-[#7A7872]">
              Teacher Authoring &amp; Classroom Workspace
            </p>
            <h1 className="mt-0.5 text-[26px] font-bold tracking-[-0.03em] text-[#141413] sm:text-[32px]">
              Teacher Content Studio
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href="/admin/documentary">
              <Button variant="outline" data-testid="open-documentary-studio-btn">
                <Glyph name="bi-film" className="inline-block h-4 w-4" aria-hidden="true" />
                Documentary Studio
              </Button>
            </Link>
            <Button onClick={() => setActiveTab("ai_generator")} data-testid="open-ai-generator-btn">
              <Glyph name="bi-stars" className="inline-block h-4 w-4" aria-hidden="true"  />
              AI Lesson Studio
            </Button>
            <Link href="/teacher/studio/new">
              <Button variant="outline">
                <Glyph name="bi-plus-lg" className="inline-block h-4 w-4" aria-hidden="true"  />
                Blank Lesson Editor
              </Button>
            </Link>
          </div>
        </div>

        {/* Colored-Frame Teacher Action Bento + Metrics */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="flex flex-col overflow-hidden rounded-[22px] bg-[#6E2CF4] p-[5px] lg:col-span-7">
            <div className="grid flex-1 items-center gap-4 rounded-[17px] bg-white p-4 sm:grid-cols-12 sm:p-5">
              <div className="space-y-2.5 sm:col-span-7">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E2CF4]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#6E2CF4]" />
                  Teacher Review Workflow
                </span>
                <h2 className="text-[20px] font-bold leading-snug tracking-[-0.025em] text-[#141413]">
                  Draft multi-scene classes in minutes
                </h2>
                <p className="text-[13px] leading-relaxed text-[#575550]">
                  Every AI-generated lesson is saved as an editable draft with verified scenes,
                  approved 2D/3D assets, and answer keys — published only after your approval.
                </p>
              </div>
              <div className="overflow-hidden rounded-[14px] sm:col-span-5">
                <img
                  src="/images/dashboard/course-science.jpg"
                  alt="Teacher Studio authoring workspace"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>

          {analytics && (
            <div className="grid grid-cols-2 gap-3 lg:col-span-5">
              {[
                { label: "Authored Lessons", val: analytics.authored_lessons_total, accent: "#141413", bi: "bi-file-earmark-text" },
                { label: "Published Live", val: analytics.published_lessons_total, accent: "#057A4B", bi: "bi-check-circle-fill" },
                { label: "Active Classes", val: analytics.classes_total, accent: "#0052CC", bi: "bi-people-fill" },
                { label: "Enrolled Students", val: analytics.enrolled_students_total, accent: "#C8007B", bi: "bi-mortarboard-fill" },
              ].map((m) => (
                <div
                  key={m.label}
                  className="flex flex-col justify-between rounded-2xl border border-[#E6E4DF] bg-[#FAF9F6] p-4"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#6E6C66]">
                    <span>{m.label}</span>
                    <Glyph name={m.bi} className="inline-block h-4 w-4" style={{ color: m.accent }} aria-hidden="true"  />
                  </div>
                  <div
                    className="mt-2 font-mono text-[26px] font-bold tracking-tight"
                    style={{ color: m.accent }}
                  >
                    {m.val}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Clean Horizontal Pill Tabs */}
      <div className="edux-thin-scroll flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: "lessons", label: "My Lessons & Publishing", bi: "bi-pencil-square" },
          { id: "ai_generator", label: "Lesson Generator", bi: "bi-stars" },
          { id: "classes", label: "Classes & Courses", bi: "bi-people" },
          { id: "question_bank", label: "Question Bank", bi: "bi-question-circle" },
          { id: "analytics", label: "Measured Analytics", bi: "bi-bar-chart-line" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as typeof activeTab)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === t.id
                ? "border-[#141413] bg-[#141413] text-white"
                : "border-[#E6E4DF] bg-white text-[#575550] hover:bg-[#FAF9F6] hover:text-[#141413]"
            }`}
          >
            <Glyph name={t.bi} className="inline-block h-4 w-4" aria-hidden="true"  />
            {t.label}
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-sm font-semibold text-[#065F46]">
          {statusMsg}
        </div>
      )}

      {/* TAB 1: My Lessons & Publishing Controls */}
      {activeTab === "lessons" && (
        <div className="space-y-3">
          {myLessons.length === 0 ? (
            <Card className="space-y-3 py-8 text-center">
              <p className="text-sm text-[#575550]">
                You have not authored any lessons yet. Use the AI Lesson Studio or Blank Lesson
                Editor to create your first structured lesson.
              </p>
              <Button onClick={() => setActiveTab("ai_generator")}>
                Generate Structured Lesson with AI
              </Button>
            </Card>
          ) : (
            myLessons.map((les) => (
              <Card
                key={les.id}
                data-testid={`teacher-lesson-row-${les.id}`}
                className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      tone={
                        les.status === "published"
                          ? "emerald"
                          : les.status === "draft"
                          ? "amber"
                          : "slate"
                      }
                    >
                      {les.status.toUpperCase()}
                    </Badge>
                    <Badge tone="blue">
                      {les.curriculum_code} · Grade {les.grade} · v{les.current_version_number}
                    </Badge>
                    <span className="text-xs text-[#6E6C66]">{les.subject_name_en}</span>
                  </div>
                  <h3 className="mt-1.5 text-[16px] font-bold text-[#141413]">{les.title}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/teacher/studio/${les.id}`}>
                    <Button size="sm" variant="outline">
                      <Glyph name="bi-pencil" className="inline-block h-4 w-4" aria-hidden="true"  />
                      Edit &amp; Preview
                    </Button>
                  </Link>
                  <Link href={`/teacher/video/${les.id}`}>
                    <Button size="sm" variant="outline">
                      <Glyph name="bi-camera-video" className="inline-block h-4 w-4" aria-hidden="true"  />
                      Video Timeline
                    </Button>
                  </Link>
                  <Button size="sm" variant="outline" onClick={() => void handleDuplicate(les.id)}>
                    <Glyph name="bi-copy" className="inline-block h-4 w-4" aria-hidden="true"  />
                    Duplicate
                  </Button>
                  {les.status !== "published" ? (
                    <Button
                      size="sm"
                      onClick={() => void handleStatusChange(les.id, "published")}
                      data-testid={`publish-lesson-btn-${les.id}`}
                    >
                      <Glyph name="bi-check-circle" className="inline-block h-4 w-4" aria-hidden="true"  />
                      Approve &amp; Publish
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="amber"
                      onClick={() => void handleStatusChange(les.id, "unpublished")}
                    >
                      Unpublish
                    </Button>
                  )}
                  {les.status !== "archived" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Archive lesson"
                      onClick={() => void handleStatusChange(les.id, "archived")}
                    >
                      <Glyph name="bi-archive" className="inline-block h-4 w-4" aria-hidden="true"  />
                    </Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 2: AI Lesson Generation Studio */}
      {activeTab === "ai_generator" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <h2 className="text-[18px] font-bold text-[#141413]">
              AI Structured Lesson Generator
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#6E6C66]">
              Generates multi-scene visual lessons with approved 2D/3D assets, quiz questions, and
              answer keys. Always saved as an editable DRAFT requiring explicit teacher approval.
            </p>

            <form onSubmit={handleGenerateAILesson} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="ai-topic" className="block text-xs font-semibold text-[#141413]">
                  Lesson Topic
                </label>
                <input
                  id="ai-topic"
                  type="text"
                  required
                  placeholder="e.g., Monsoon Clouds and Condensation"
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] px-3.5 text-sm focus:border-[#141413] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="ai-curr" className="block text-xs font-semibold text-[#141413]">
                    Curriculum
                  </label>
                  <select
                    id="ai-curr"
                    value={genCurr}
                    onChange={(e) => setGenCurr(e.target.value as "CBSE" | "KERALA_STATE")}
                    className="mt-1 h-11 w-full rounded-xl border border-[#DFDDD6] bg-white px-3 text-sm"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="KERALA_STATE">Kerala State</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ai-grade" className="block text-xs font-semibold text-[#141413]">
                    Grade
                  </label>
                  <select
                    id="ai-grade"
                    value={genGrade}
                    onChange={(e) => setGenGrade(Number(e.target.value))}
                    className="mt-1 h-11 w-full rounded-xl border border-[#DFDDD6] bg-white px-3 text-sm"
                  >
                    {[3, 4, 5, 6, 7, 8].map((g) => (
                      <option key={g} value={g}>
                        Class {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ai-lang" className="block text-xs font-semibold text-[#141413]">
                    Language
                  </label>
                  <select
                    id="ai-lang"
                    value={genLang}
                    onChange={(e) => setGenLang(e.target.value as "en" | "ml")}
                    className="mt-1 h-11 w-full rounded-xl border border-[#DFDDD6] bg-white px-3 text-sm"
                  >
                    <option value="en">English</option>
                    <option value="ml">English (SCERT)</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="ai-subject" className="block text-xs font-semibold text-[#141413]">
                    Subject
                  </label>
                  <select
                    id="ai-subject"
                    value={genSubjectId}
                    onChange={(e) => setGenSubjectId(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[#DFDDD6] bg-white px-3 text-sm"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name_en} (G{s.grade})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ai-diff" className="block text-xs font-semibold text-[#141413]">
                    Difficulty
                  </label>
                  <select
                    id="ai-diff"
                    value={genDifficulty}
                    onChange={(e) =>
                      setGenDifficulty(e.target.value as "foundation" | "standard" | "challenge")
                    }
                    className="mt-1 h-11 w-full rounded-xl border border-[#DFDDD6] bg-white px-3 text-sm"
                  >
                    <option value="foundation">Foundation</option>
                    <option value="standard">Standard</option>
                    <option value="challenge">Challenge</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ai-dur" className="block text-xs font-semibold text-[#141413]">
                    Duration (mins)
                  </label>
                  <input
                    id="ai-dur"
                    type="number"
                    min={5}
                    max={60}
                    value={genDuration}
                    onChange={(e) => setGenDuration(Number(e.target.value))}
                    className="mt-1 h-11 w-full rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ai-obj" className="block text-xs font-semibold text-[#141413]">
                  Learning Objectives (one per line)
                </label>
                <textarea
                  id="ai-obj"
                  rows={3}
                  value={genObjectivesText}
                  onChange={(e) => setGenObjectivesText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] p-3 text-sm focus:border-[#141413] focus:bg-white focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                loading={generating}
                disabled={!effectiveSubjectId}
              >
                <Glyph name="bi-stars" className="inline-block h-4 w-4" aria-hidden="true"  />
                {!effectiveSubjectId
                  ? "Loading Curriculum Catalog..."
                  : "Generate Lesson Draft"}
              </Button>
            </form>
          </Card>

          <Card className="space-y-3 bg-[#FAF9F6] lg:col-span-5">
            <h3 className="text-[16px] font-bold text-[#141413]">
              Validation &amp; Review Pipeline Status
            </h3>
            {pipelineReport.length === 0 ? (
              <p className="text-xs leading-relaxed text-[#6E6C66]">
                Submit the generator form to run curriculum grounding, scene generation, 2D/3D asset
                matching, answer key creation, and schema verification.
              </p>
            ) : (
              <div className="space-y-2">
                {pipelineReport.map((st) => (
                  <div
                    key={st.step}
                    className="flex items-center justify-between rounded-xl border border-[#A7F3D0] bg-white px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-[#141413]">
                      {st.step}. {st.name.replace(/_/g, " ")}
                    </span>
                    <Badge tone="emerald">{st.status}</Badge>
                  </div>
                ))}

                {generatedLessonId && (
                  <div className="pt-2">
                    <Link href={`/teacher/studio/${generatedLessonId}`}>
                      <Button className="w-full" data-testid="review-generated-draft-btn">
                        Open Draft in Lesson Studio to Edit &amp; Approve
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: Classes & Courses */}
      {activeTab === "classes" && (
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="space-y-3.5">
            <h3 className="text-[16px] font-bold text-[#141413]">
              Create Classroom &amp; Invite Code
            </h3>
            <form onSubmit={handleCreateClass} className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="e.g. Class 5-A Science"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                className="h-10 min-w-[160px] flex-1 rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] px-3 text-sm"
              />
              <select
                value={newClassGrade}
                onChange={(e) => setNewClassGrade(Number(e.target.value))}
                className="h-10 rounded-xl border border-[#DFDDD6] bg-white px-2.5 text-sm"
              >
                {[3, 4, 5, 6, 7, 8].map((g) => (
                  <option key={g} value={g}>
                    G{g}
                  </option>
                ))}
              </select>
              <Button type="submit">Create Class</Button>
            </form>

            <div className="space-y-2 pt-1">
              {classes.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#141413]">
                      {c.name} (Grade {c.grade})
                    </div>
                    <div className="text-[#6E6C66]">{c.student_count} enrolled students</div>
                  </div>
                  <Badge tone="teal">Invite: {c.invite_code}</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3.5">
            <h3 className="flex items-center gap-2 text-[16px] font-bold text-[#141413]">
              <Glyph name="bi-folder-plus" className="inline-block h-4 w-4 text-[#0052CC]" aria-hidden="true"  />
              Create Course Unit
            </h3>
            <form onSubmit={handleCreateCourse} className="space-y-3">
              <input
                type="text"
                placeholder="Course Title (e.g., Monsoon Ecology & Water)"
                value={newCourseTitle}
                onChange={(e) => setNewCourseTitle(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] px-3 text-sm"
              />
              <Button type="submit" variant="outline">
                Publish Course Unit
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* TAB 4: Question Bank */}
      {activeTab === "question_bank" && (
        <Card className="space-y-3">
          <h3 className="text-[16px] font-bold text-[#141413]">
            Curriculum &amp; Teacher Question Bank ({questionBank.length})
          </h3>
          <div className="space-y-2">
            {questionBank.map((q) => (
              <div
                key={q.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3 text-xs"
              >
                <span className="font-semibold text-[#141413]">{q.prompt_text}</span>
                <div className="flex items-center gap-1.5">
                  <Badge tone="teal">{q.concept_tag}</Badge>
                  <Badge tone="slate">{q.question_type}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* TAB 5: Measured Lesson & Student Analytics */}
      {activeTab === "analytics" && analytics && (
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="space-y-3">
            <h3 className="text-[16px] font-bold text-[#141413]">Lesson Engagement &amp; Accuracy</h3>
            {analytics.lesson_metrics.length === 0 ? (
              <p className="text-xs text-[#6E6C66]">No authored lessons yet.</p>
            ) : (
              analytics.lesson_metrics.map((m) => (
                <div key={m.lesson_id} className="rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3.5 text-xs">
                  <div className="font-bold text-[#141413]">
                    {m.title} (v{m.version} · {m.status})
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-3 text-[#6E6C66]">
                    <span>Started: {m.learners_started}</span>
                    <span>Completed: {m.learners_completed}</span>
                    <span>Attempts: {m.question_attempts}</span>
                    <span>
                      Accuracy: {m.accuracy_pct !== null ? `${m.accuracy_pct}%` : "No attempts yet"}
                    </span>
                  </div>
                </div>
              ))
            )}
          </Card>

          <Card className="space-y-3">
            <h3 className="text-[16px] font-bold text-[#141413]">Enrolled Student Learning Evidence</h3>
            {analytics.student_summaries.length === 0 ? (
              <p className="text-xs text-[#6E6C66]">
                Share a classroom invite code with students to monitor their concept mastery here.
              </p>
            ) : (
              analytics.student_summaries.map((st) => (
                <div key={st.student_id} className="rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3.5 text-xs">
                  <div className="font-bold text-[#141413]">
                    {st.display_name} ({st.class_name})
                  </div>
                  <div className="mt-1 text-[#6E6C66]">
                    Completed Lessons: {st.completed_lessons} · Concepts Assessed:{" "}
                    {st.concepts_tracked}
                  </div>
                  {st.needs_practice_concepts.length > 0 && (
                    <div className="mt-1 text-[#9C3D0E]">
                      Needs Practice: {st.needs_practice_concepts.join(", ")}
                    </div>
                  )}
                </div>
              ))
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
