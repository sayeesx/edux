"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Copy,
  Edit3,
  FolderPlus,
  PlusCircle,
  Layers,
  Users,
  Video,
  CheckCircle2,
  Archive,
  HelpCircle,
} from "lucide-react";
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

  // AI Lesson Generator Form State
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

  // Classroom & Course Creation State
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
    if (!newCourseTitle.trim() || !genSubjectId) return;
    await apiFetch("/api/v1/catalog/courses", {
      method: "POST",
      body: JSON.stringify({
        curriculum_code: genCurr,
        subject_id: genSubjectId,
        grade: genGrade,
        title_en: newCourseTitle.trim(),
      }),
    });
    setNewCourseTitle("");
    setStatusMsg("Course created and published to catalog.");
  };

  return (
    <div className="space-y-6">
      {/* Header & Metrics */}
      <section className="rounded-2xl border-2 border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="teal">Teacher Authoring & Classroom Workspace</Badge>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              Teacher Content Studio & Analytics
            </h1>
            <p className="text-sm text-slate-600">
              Generate AI lesson drafts, edit structured scenes, build timestamped interactive videos, and review student mastery evidence.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setActiveTab("ai_generator")} data-testid="open-ai-generator-btn">
              <Layers className="h-4 w-4" />
              AI Lesson Studio
            </Button>
            <Link href="/teacher/studio/new">
              <Button variant="outline">
                <PlusCircle className="h-4 w-4" />
                Blank Lesson Editor
              </Button>
            </Link>
          </div>
        </div>

        {analytics && (
          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-paper p-3.5">
              <div className="text-xs font-bold text-slate-500">Authored Lessons</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {analytics.authored_lessons_total}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-paper p-3.5">
              <div className="text-xs font-bold text-slate-500">Published Lessons</div>
              <div className="mt-1 text-2xl font-extrabold text-brand">
                {analytics.published_lessons_total}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-paper p-3.5">
              <div className="text-xs font-bold text-slate-500">Active Classes</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {analytics.classes_total}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-paper p-3.5">
              <div className="text-xs font-bold text-slate-500">Enrolled Students</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {analytics.enrolled_students_total}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Workspace Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "lessons", label: "My Lessons & Publishing", icon: Edit3 },
          { id: "ai_generator", label: "Lesson Generator", icon: Layers },
          { id: "classes", label: "Classes & Courses", icon: Users },
          { id: "question_bank", label: "Question Bank", icon: HelpCircle },
          { id: "analytics", label: "Measured Analytics", icon: BarChart3 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border-2 px-3.5 py-2 text-xs font-bold ${
                activeTab === t.id
                  ? "border-brand bg-brand text-white"
                  : "border-slate-200 bg-white text-slate-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-teal-300 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-900">
          {statusMsg}
        </div>
      )}

      {/* TAB 1: My Lessons & Publishing Controls */}
      {activeTab === "lessons" && (
        <div className="space-y-3">
          {myLessons.length === 0 ? (
            <Card className="space-y-3 text-center">
              <p className="text-sm text-slate-700">
                You have not authored any lessons yet. Use the AI Lesson Studio or Blank Lesson Editor to create your first structured lesson.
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
                className="flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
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
                    <Badge tone="teal">
                      {les.curriculum_code} • Grade {les.grade} • v{les.current_version_number}
                    </Badge>
                    <span className="text-xs text-slate-500">{les.subject_name_en}</span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900">{les.title}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/teacher/studio/${les.id}`}>
                    <Button size="sm" variant="outline">
                      <Edit3 className="h-4 w-4" />
                      Edit & Preview
                    </Button>
                  </Link>
                  <Link href={`/teacher/video/${les.id}`}>
                    <Button size="sm" variant="outline">
                      <Video className="h-4 w-4" />
                      Video Timeline
                    </Button>
                  </Link>
                  <Button size="sm" variant="outline" onClick={() => void handleDuplicate(les.id)}>
                    <Copy className="h-4 w-4" />
                    Duplicate
                  </Button>
                  {les.status !== "published" ? (
                    <Button
                      size="sm"
                      onClick={() => void handleStatusChange(les.id, "published")}
                      data-testid={`publish-lesson-btn-${les.id}`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve & Publish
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
                      onClick={() => void handleStatusChange(les.id, "archived")}
                    >
                      <Archive className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 2: 14-Step AI Lesson Generation Studio */}
      {activeTab === "ai_generator" && (
        <div className="grid gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <h2 className="text-lg font-extrabold text-slate-900">
              AI Structured Lesson Generator
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Generates multi-scene visual lessons with approved 2D/3D assets, quiz questions, and answer keys. Always saved as an editable DRAFT requiring explicit teacher approval before students can see it.
            </p>

            <form onSubmit={handleGenerateAILesson} className="mt-4 space-y-3">
              <div>
                <label htmlFor="ai-topic" className="block text-xs font-bold text-slate-800">
                  Lesson Topic
                </label>
                <input
                  id="ai-topic"
                  type="text"
                  required
                  placeholder="e.g., Monsoon Clouds and Condensation"
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 px-3 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="ai-curr" className="block text-xs font-bold text-slate-800">
                    Curriculum
                  </label>
                  <select
                    id="ai-curr"
                    value={genCurr}
                    onChange={(e) => setGenCurr(e.target.value as "CBSE" | "KERALA_STATE")}
                    className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 bg-white px-3 text-sm"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="KERALA_STATE">Kerala State</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ai-grade" className="block text-xs font-bold text-slate-800">
                    Grade
                  </label>
                  <select
                    id="ai-grade"
                    value={genGrade}
                    onChange={(e) => setGenGrade(Number(e.target.value))}
                    className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 bg-white px-3 text-sm"
                  >
                    {[3, 4, 5, 6, 7, 8].map((g) => (
                      <option key={g} value={g}>
                        Class {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ai-lang" className="block text-xs font-bold text-slate-800">
                    Language
                  </label>
                  <select
                    id="ai-lang"
                    value={genLang}
                    onChange={(e) => setGenLang(e.target.value as "en" | "ml")}
                    className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 bg-white px-3 text-sm"
                  >
                    <option value="en">English</option>
                    <option value="ml">മലയാളം (Malayalam)</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label htmlFor="ai-subject" className="block text-xs font-bold text-slate-800">
                    Subject
                  </label>
                  <select
                    id="ai-subject"
                    value={genSubjectId}
                    onChange={(e) => setGenSubjectId(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 bg-white px-3 text-sm"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name_en} (G{s.grade})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ai-diff" className="block text-xs font-bold text-slate-800">
                    Difficulty
                  </label>
                  <select
                    id="ai-diff"
                    value={genDifficulty}
                    onChange={(e) =>
                      setGenDifficulty(e.target.value as "foundation" | "standard" | "challenge")
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 bg-white px-3 text-sm"
                  >
                    <option value="foundation">Foundation</option>
                    <option value="standard">Standard</option>
                    <option value="challenge">Challenge</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ai-dur" className="block text-xs font-bold text-slate-800">
                    Duration (mins)
                  </label>
                  <input
                    id="ai-dur"
                    type="number"
                    min={5}
                    max={60}
                    value={genDuration}
                    onChange={(e) => setGenDuration(Number(e.target.value))}
                    className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ai-obj" className="block text-xs font-bold text-slate-800">
                  Learning Objectives (one per line)
                </label>
                <textarea
                  id="ai-obj"
                  rows={3}
                  value={genObjectivesText}
                  onChange={(e) => setGenObjectivesText(e.target.value)}
                  className="mt-1 w-full rounded-lg border-2 border-slate-300 p-3 text-sm"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={generating || !effectiveSubjectId}
              >
                <Layers className="h-4 w-4" />
                {generating
                  ? "Generating & Validating Lesson Draft..."
                  : !effectiveSubjectId
                  ? "Loading Curriculum Catalog..."
                  : "Generate Lesson Draft"}
              </Button>
            </form>
          </Card>

          <Card className="space-y-3 lg:col-span-5">
            <h3 className="text-base font-bold text-slate-900">
              Validation & Review Pipeline Status
            </h3>
            {pipelineReport.length === 0 ? (
              <p className="text-xs text-slate-600">
                Submit the generator form to run curriculum grounding, scene generation, 2D/3D asset matching, answer key creation, and schema verification.
              </p>
            ) : (
              <div className="space-y-2">
                {pipelineReport.map((st) => (
                  <div
                    key={st.step}
                    className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs"
                  >
                    <span className="font-semibold text-slate-800">
                      {st.step}. {st.name.replace(/_/g, " ")}
                    </span>
                    <Badge tone="emerald">{st.status}</Badge>
                  </div>
                ))}

                {generatedLessonId && (
                  <div className="pt-2">
                    <Link href={`/teacher/studio/${generatedLessonId}`}>
                      <Button className="w-full" data-testid="review-generated-draft-btn">
                        Open Draft in Lesson Studio to Edit & Approve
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
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-3">
            <h3 className="text-base font-bold text-slate-900">Create Classroom & Invite Code</h3>
            <form onSubmit={handleCreateClass} className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="e.g. Class 5-A Science"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                className="min-h-[42px] flex-1 rounded-lg border-2 border-slate-300 px-3 text-sm"
              />
              <select
                value={newClassGrade}
                onChange={(e) => setNewClassGrade(Number(e.target.value))}
                className="min-h-[42px] rounded-lg border-2 border-slate-300 bg-white px-2.5 text-sm"
              >
                {[3, 4, 5, 6, 7, 8].map((g) => (
                  <option key={g} value={g}>
                    G{g}
                  </option>
                ))}
              </select>
              <Button type="submit">Create Class</Button>
            </form>

            <div className="space-y-2 pt-2">
              {classes.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {c.name} (Grade {c.grade})
                    </div>
                    <div className="text-slate-600">{c.student_count} enrolled students</div>
                  </div>
                  <Badge tone="teal">Invite: {c.invite_code}</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <FolderPlus className="h-5 w-5 text-brand" />
              Create Course Unit
            </h3>
            <form onSubmit={handleCreateCourse} className="space-y-2.5">
              <input
                type="text"
                placeholder="Course Title (e.g., Monsoon Ecology & Water)"
                value={newCourseTitle}
                onChange={(e) => setNewCourseTitle(e.target.value)}
                className="min-h-[42px] w-full rounded-lg border-2 border-slate-300 px-3 text-sm"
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
          <h3 className="text-base font-bold text-slate-900">
            Curriculum & Teacher Question Bank ({questionBank.length})
          </h3>
          <div className="space-y-2">
            {questionBank.map((q) => (
              <div
                key={q.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
              >
                <span className="font-semibold text-slate-900">{q.prompt_text}</span>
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
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-3">
            <h3 className="text-base font-bold text-slate-900">Lesson Engagement & Accuracy</h3>
            {analytics.lesson_metrics.length === 0 ? (
              <p className="text-xs text-slate-600">No authored lessons yet.</p>
            ) : (
              analytics.lesson_metrics.map((m) => (
                <div key={m.lesson_id} className="rounded-lg border border-slate-200 p-3 text-xs">
                  <div className="font-bold text-slate-900">
                    {m.title} (v{m.version} • {m.status})
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 text-slate-600">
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
            <h3 className="text-base font-bold text-slate-900">Enrolled Student Learning Evidence</h3>
            {analytics.student_summaries.length === 0 ? (
              <p className="text-xs text-slate-600">
                Share a classroom invite code with students to monitor their concept mastery here.
              </p>
            ) : (
              analytics.student_summaries.map((st) => (
                <div key={st.student_id} className="rounded-lg border border-slate-200 p-3 text-xs">
                  <div className="font-bold text-slate-900">
                    {st.display_name} ({st.class_name})
                  </div>
                  <div className="mt-1 text-slate-600">
                    Completed Lessons: {st.completed_lessons} • Concepts Assessed: {st.concepts_tracked}
                  </div>
                  {st.needs_practice_concepts.length > 0 && (
                    <div className="mt-1 text-amber-800">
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
