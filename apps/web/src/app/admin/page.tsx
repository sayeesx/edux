"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EduxPageLoader } from "@/components/ui/EduxLoader";
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FolderPlus,
  HelpCircle,
  Layers,
  Play,
  Plus,
  Shield,
  Trash2,
  Users,
  Volume2,
} from "@/components/ui/EduxIcons";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { Badge, Button, Card } from "@/components/ui/Primitives";

interface AdminOverview {
  counts: {
    curricula: number;
    subjects: number;
    chapters: number;
    courses: number;
    lessons_total: number;
    lessons_published: number;
    questions: number;
    media_assets: number;
  };
  users_by_role: Record<string, number>;
  approved_diagrams: string[];
  approved_3d_assets: string[];
  recent_audit_logs: Array<{
    id: string;
    actor_role: string;
    action: string;
    target_type: string;
    target_id: string;
    created_at: string;
  }>;
}

interface AdminCourse {
  id: string;
  curriculum_code: string;
  subject_id: string;
  subject_name_en: string;
  grade: number;
  title_en: string;
  title_ml: string;
  description: string;
  status: "draft" | "published" | "archived";
  lesson_count: number;
}

interface AdminLesson {
  id: string;
  title: string;
  title_ml: string;
  summary: string;
  language: "en" | "ml";
  grade: number;
  status: "draft" | "published" | "archived";
  estimated_minutes: number;
  curriculum_code: string;
  subject_id: string;
  subject_name_en: string;
  course_id: string | null;
  course_title: string | null;
  scene_count: number;
}

interface SubjectRow {
  id: string;
  code: string;
  grade: number;
  name_en: string;
  name_ml: string;
}

interface AdminUserRow {
  id: string;
  username: string;
  email: string | null;
  role: string;
  display_name: string;
  preferred_language: string;
  is_active: boolean;
  created_at: string;
}

interface DraftScene {
  scene_type: string;
  title: string;
  learning_objective: string;
  narration_text: string;
  body_text: string;
  formula_latex: string;
  diagram_id: string;
  asset_3d_id: string;
}

export default function AdminPortalPage() {
  const router = useRouter();
  const { user } = useAppStore();

  const [tab, setTab] = useState<"overview" | "courses" | "lessons" | "catalog" | "users">("courses");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [lessons, setLessons] = useState<AdminLesson[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Course creation state
  const [cCurr, setCCurr] = useState<"CBSE" | "KERALA_STATE">("CBSE");
  const [cSubj, setCSubj] = useState("");
  const [cGrade, setCGrade] = useState(5);
  const [cTitleEn, setCTitleEn] = useState("");
  const [cTitleMl, setCTitleMl] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cStatus, setCStatus] = useState<"published" | "draft">("published");

  // Lesson creation state
  const [lCurr, setLCurr] = useState<"CBSE" | "KERALA_STATE">("CBSE");
  const [lSubj, setLSubj] = useState("");
  const [lCourse, setLCourse] = useState("");
  const [lTitle, setLTitle] = useState("");
  const [lTitleMl, setLTitleMl] = useState("");
  const [lSummary, setLSummary] = useState("");
  const [lLang, setLLang] = useState<"en" | "ml">("en");
  const [lGrade, setLGrade] = useState(5);
  const [lMinutes, setLMinutes] = useState(12);
  const [lStatus, setLStatus] = useState<"published" | "draft">("published");
  const [lScenes, setLScenes] = useState<DraftScene[]>([
    {
      scene_type: "introduction",
      title: "Introduction & Real-World Hook",
      learning_objective: "Understand the core concept visually",
      narration_text: "Let us explore this concept step by step with visual examples.",
      body_text: "Every big mathematical or scientific idea starts with an everyday observation you already know.",
      formula_latex: "",
      diagram_id: "fraction-bars",
      asset_3d_id: "",
    },
    {
      scene_type: "mathematics",
      title: "Worked Example & Formula",
      learning_objective: "Apply the rule accurately",
      narration_text: "Watch how each step builds cleanly from the previous one.",
      body_text: "Follow each step carefully and test yourself in the quick check.",
      formula_latex: "\\frac{1}{2} + \\frac{1}{4} = \\frac{3}{4}",
      diagram_id: "",
      asset_3d_id: "",
    },
  ]);

  // Subject & Chapter creation state
  const [sCurr, setSCurr] = useState<"CBSE" | "KERALA_STATE">("CBSE");
  const [sCode, setSCode] = useState("");
  const [sGrade, setSGrade] = useState(5);
  const [sNameEn, setSNameEn] = useState("");
  const [sNameMl, setSNameMl] = useState("");

  const [chSubj, setChSubj] = useState("");
  const [chTitleEn, setChTitleEn] = useState("");
  const [chTitleMl, setChTitleMl] = useState("");
  const [chFacts, setChFacts] = useState("");

  // Question creation state
  const [qLessonId, setQLessonId] = useState("");
  const [qPrompt, setQPrompt] = useState("");
  const [qConcept, setQConcept] = useState("core_concept");
  const [qOptA, setQOptA] = useState("");
  const [qOptB, setQOptB] = useState("");
  const [qOptC, setQOptC] = useState("");
  const [qHint, setQHint] = useState("");
  const [qExplain, setQExplain] = useState("");

  // Local Indic Tiny TTS tester state
  const [ttsText, setTtsText] = useState("One half plus one quarter equals three quarters.");
  const [ttsLang, setTtsLang] = useState<"en" | "ml">("en");
  const [ttsVoice, setTtsVoice] = useState<"female" | "male">("female");
  const [ttsBusy, setTtsBusy] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const [ov, co, le, su, us] = await Promise.all([
        apiFetch<AdminOverview>("/api/v1/admin/overview"),
        apiFetch<{ courses: AdminCourse[] }>("/api/v1/admin/courses"),
        apiFetch<{ lessons: AdminLesson[] }>("/api/v1/admin/lessons"),
        apiFetch<{ subjects: SubjectRow[] }>("/api/v1/catalog/subjects"),
        apiFetch<{ users: AdminUserRow[] }>("/api/v1/admin/users"),
      ]);
      setOverview(ov);
      setCourses(co.courses);
      setLessons(le.lessons);
      setSubjects(su.subjects);
      setUsers(us.users);
      if (su.subjects.length > 0) {
        setCSubj((prev) => prev || su.subjects[0]!.id);
        setLSubj((prev) => prev || su.subjects[0]!.id);
        setChSubj((prev) => prev || su.subjects[0]!.id);
      }
      if (le.lessons.length > 0) {
        setQLessonId((prev) => prev || le.lessons[0]!.id);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Admin authorization required.";
      setError(msg);
      if (msg.toLowerCase().includes("authentication") || msg.toLowerCase().includes("denied")) {
        router.push("/login");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    setError("");
    setTimeout(() => setNotice(""), 5000);
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiFetch<{ id: string; title_en: string }>("/api/v1/admin/courses", {
        method: "POST",
        body: JSON.stringify({
          curriculum_code: cCurr,
          subject_id: cSubj,
          grade: cGrade,
          title_en: cTitleEn,
          title_ml: cTitleMl || cTitleEn,
          description: cDesc,
          status: cStatus,
        }),
      });
      setCTitleEn("");
      setCTitleMl("");
      setCDesc("");
      flash(`Course "${res.title_en}" created.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create course.");
    }
  };

  const handleDeleteCourse = async (id: string) => {
    try {
      await apiFetch(`/api/v1/admin/courses/${id}`, { method: "DELETE" });
      flash("Course removed (lessons preserved).");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete course.");
    }
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiFetch<{ id: string; title: string }>("/api/v1/admin/lessons", {
        method: "POST",
        body: JSON.stringify({
          curriculum_code: lCurr,
          subject_id: lSubj,
          course_id: lCourse || null,
          title: lTitle,
          title_ml: lTitleMl || lTitle,
          summary: lSummary,
          language: lLang,
          grade: lGrade,
          estimated_minutes: lMinutes,
          status: lStatus,
          learning_objectives: lScenes.map((s) => s.learning_objective).filter(Boolean),
          scenes: lScenes.map((s) => ({
            scene_type: s.scene_type,
            title: s.title,
            learning_objective: s.learning_objective,
            narration_text: s.narration_text,
            body_text: s.body_text,
            formula_latex: s.formula_latex,
            diagram_id: s.diagram_id || null,
            asset_3d_id: s.asset_3d_id || null,
          })),
        }),
      });
      setLTitle("");
      setLTitleMl("");
      setLSummary("");
      flash(`Lesson "${res.title}" created with ${lScenes.length} scenes.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create lesson.");
    }
  };

  const handlePatchLesson = async (id: string, patch: { status?: string; course_id?: string }) => {
    try {
      await apiFetch(`/api/v1/admin/lessons/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      flash("Lesson updated.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update lesson.");
    }
  };

  const handleDeleteLesson = async (id: string) => {
    try {
      await apiFetch(`/api/v1/admin/lessons/${id}`, { method: "DELETE" });
      flash("Lesson deleted.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete lesson.");
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/v1/admin/subjects", {
        method: "POST",
        body: JSON.stringify({
          curriculum_code: sCurr,
          code: sCode,
          grade: sGrade,
          name_en: sNameEn,
          name_ml: sNameMl || sNameEn,
        }),
      });
      setSCode("");
      setSNameEn("");
      setSNameMl("");
      flash("Subject created.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create subject.");
    }
  };

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/v1/admin/chapters", {
        method: "POST",
        body: JSON.stringify({
          subject_id: chSubj,
          title_en: chTitleEn,
          title_ml: chTitleMl || chTitleEn,
          approved_facts: chFacts.split("\n").map((s) => s.trim()).filter(Boolean),
        }),
      });
      setChTitleEn("");
      setChTitleMl("");
      setChFacts("");
      flash("Chapter & verified curriculum facts added.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create chapter.");
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const les = lessons.find((l) => l.id === qLessonId);
    if (!les) return;
    try {
      await apiFetch("/api/v1/admin/questions", {
        method: "POST",
        body: JSON.stringify({
          subject_id: les.subject_id,
          lesson_id: les.id,
          question_type: "mcq",
          language: les.language,
          concept_tag: qConcept,
          prompt_text: qPrompt,
          options: [
            { id: "a", label: qOptA },
            { id: "b", label: qOptB },
            { id: "c", label: qOptC },
          ],
          correct_answer: { selected_id: "a" },
          hints: qHint ? [qHint] : [],
          explanation_text: qExplain || qOptA,
        }),
      });
      setQPrompt("");
      setQOptA("");
      setQOptB("");
      setQOptC("");
      setQHint("");
      setQExplain("");
      flash("Graded question added to lesson.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add question.");
    }
  };

  const handleTestVoice = async () => {
    setTtsBusy(true);
    setError("");
    try {
      const res = await apiFetch<{ audio_base64: string | null; mime_type: string | null; provider: string }>(
        "/api/v1/ai/tts",
        {
          method: "POST",
          body: JSON.stringify({ text: ttsText, language: ttsLang, voice: ttsVoice }),
        }
      );
      if (res.audio_base64) {
        const audio = new Audio(`data:${res.mime_type || "audio/wav"};base64,${res.audio_base64}`);
        await audio.play();
        flash(`Played ${res.provider} (${ttsLang.toUpperCase()} / ${ttsVoice}) audio.`);
      } else {
        setError("TTS returned no audio.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "TTS test failed.");
    } finally {
      setTtsBusy(false);
    }
  };

  const handleToggleActive = async (u: AdminUserRow) => {
    try {
      await apiFetch(`/api/v1/admin/users/${u.id}/active`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !u.is_active }),
      });
      flash(`Updated ${u.username}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update user.");
    }
  };

  if (loading && !overview) {
    return (
      <Card>
        <EduxPageLoader fullScreen size={64} label="Loading EduX Admin Studio..." />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Admin CMS Header */}
      <section className="overflow-hidden rounded-2xl bg-[#14241E] p-1">
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 text-white sm:px-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80">
              <Shield className="h-3.5 w-3.5" />
              Admin Content Studio · {user?.display_name ?? "Administrator"}
            </div>
            <h1 className="mt-0.5 text-[22px] font-semibold tracking-[-0.03em] sm:text-[26px]">
              Courses, Lessons &amp; Curriculum CMS
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/documentary">
              <Button size="sm" className="bg-emerald-400 text-[#090C10] hover:bg-emerald-300">
                <Play className="h-3.5 w-3.5" />
                Documentary Studio
              </Button>
            </Link>
            <Link href="/student">
              <Button variant="outline" size="sm" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
                Student Catalog
              </Button>
            </Link>
            <Link href="/teacher/studio/new">
              <Button size="sm" className="bg-white text-[#141413] hover:bg-[#FAF9F6]">
                <Plus className="h-3.5 w-3.5" />
                Scene Studio
              </Button>
            </Link>
          </div>
        </div>

        <div className="rounded-xl bg-white p-4 sm:p-5">
          <p className="text-xs text-[#575550]">
            Create courses, author interactive multi-scene lessons, attach 2D/3D labs, manage
            questions, and test local Indic Tiny TTS voices.
          </p>
          {overview && (
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "Courses", val: overview.counts.courses },
                { label: "Published", val: `${overview.counts.lessons_published}/${overview.counts.lessons_total}` },
                { label: "Subjects", val: overview.counts.subjects },
                { label: "Chapters", val: overview.counts.chapters },
                { label: "Questions", val: overview.counts.questions },
                { label: "Users", val: Object.values(overview.users_by_role).reduce((a, b) => a + b, 0) },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] px-3 py-2.5">
                  <div className="text-[11px] font-medium text-[#6E6C66]">{m.label}</div>
                  <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#141413]">
                    {m.val}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-semibold text-[#065F46]">
          <CheckCircle2 className="h-4 w-4 text-[#057A4B]" />
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="edux-thin-scroll flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: "courses", label: "Courses", icon: Layers },
            { id: "lessons", label: "Lessons & Content", icon: BookOpen },
            { id: "catalog", label: "Subjects, Chapters & Quiz", icon: FolderPlus },
            { id: "overview", label: "Local Voice & Audit Log", icon: Volume2 },
            { id: "users", label: "Users", icon: Users },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`admin-tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === t.id
                  ? "border-[#14241E] bg-[#14241E] text-white"
                  : "border-[#E6E4DF] bg-white text-[#575550] hover:bg-[#FAF9F6] hover:text-[#141413]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: COURSES MANAGER */}
      {tab === "courses" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="border border-[#E6E4DF] lg:col-span-5">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950">
              Create New Course
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Published courses appear immediately on the Home showcase and Student Dashboard.
            </p>
            <form onSubmit={handleCreateCourse} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600">Curriculum</label>
                  <select
                    value={cCurr}
                    onChange={(e) => setCCurr(e.target.value as "CBSE" | "KERALA_STATE")}
                    className="mt-1 h-9 w-full rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="KERALA_STATE">Kerala SCERT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600">Class / Grade</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={cGrade}
                    onChange={(e) => setCGrade(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-lg border border-zinc-300 px-2.5 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-600">Subject</label>
                <select
                  value={cSubj}
                  onChange={(e) => setCSubj(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name_en} (G{s.grade})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-600">Course Title (English)</label>
                <input
                  required
                  data-testid="admin-course-title-input"
                  value={cTitleEn}
                  onChange={(e) => setCTitleEn(e.target.value)}
                  placeholder="e.g., Vedic Mental Maths & Speed Tricks"
                  className="mt-1 h-9 w-full rounded-lg border border-zinc-300 px-3 text-xs focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-600">Course Title (Malayalam - optional)</label>
                <input
                  value={cTitleMl}
                  onChange={(e) => setCTitleMl(e.target.value)}
                  placeholder="Course title"
                  className="mt-1 h-9 w-full rounded-lg border border-zinc-300 px-3 text-xs focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-600">Description</label>
                <textarea
                  rows={3}
                  value={cDesc}
                  onChange={(e) => setCDesc(e.target.value)}
                  placeholder="What will students master in this course?"
                  className="mt-1 w-full rounded-lg border border-zinc-300 p-2.5 text-xs focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-600">Visibility</label>
                <select
                  value={cStatus}
                  onChange={(e) => setCStatus(e.target.value as "published" | "draft")}
                  className="mt-1 h-9 w-full rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium"
                >
                  <option value="published">Published (Live for students)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>

              <Button type="submit" data-testid="admin-create-course-btn" className="w-full">
                <Plus className="h-4 w-4" />
                Create Course
              </Button>
            </form>
          </Card>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950">
              All Courses ({courses.length})
            </h2>
            {courses.map((co) => (
              <Card key={co.id} className="flex flex-wrap items-start justify-between gap-4 border-zinc-200">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="slate">{co.curriculum_code} · G{co.grade}</Badge>
                    <Badge tone="amber">{co.subject_name_en}</Badge>
                    <Badge tone={co.status === "published" ? "emerald" : "slate"}>{co.status}</Badge>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {co.lesson_count} lesson(s)
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-950">{co.title_en}</h3>
                  {co.title_ml && co.title_ml !== co.title_en && (
                    <div className="text-xs text-zinc-500">{co.title_ml}</div>
                  )}
                  <p className="text-xs text-zinc-600">{co.description}</p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void handleDeleteCourse(co.id)}
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: LESSONS & SCENE BUILDER */}
      {tab === "lessons" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="border border-[#E6E4DF] lg:col-span-6">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950">
              Create Interactive Lesson &amp; Scenes
            </h2>
            <form onSubmit={handleCreateLesson} className="mt-4 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600">Board</label>
                  <select
                    value={lCurr}
                    onChange={(e) => setLCurr(e.target.value as "CBSE" | "KERALA_STATE")}
                    className="mt-1 h-9 w-full rounded-lg border border-zinc-300 bg-white px-2 text-xs"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="KERALA_STATE">Kerala SCERT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600">Language</label>
                  <select
                    value={lLang}
                    onChange={(e) => setLLang(e.target.value as "en" | "ml")}
                    className="mt-1 h-9 w-full rounded-lg border border-zinc-300 bg-white px-2 text-xs"
                  >
                    <option value="en">English</option>
                    <option value="ml">SCERT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600">Grade / Min</label>
                  <div className="mt-1 flex gap-1">
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={lGrade}
                      onChange={(e) => setLGrade(Number(e.target.value))}
                      className="h-9 w-1/2 rounded-lg border border-zinc-300 px-2 font-mono text-xs"
                    />
                    <input
                      type="number"
                      min={3}
                      max={120}
                      value={lMinutes}
                      onChange={(e) => setLMinutes(Number(e.target.value))}
                      className="h-9 w-1/2 rounded-lg border border-zinc-300 px-2 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600">Subject</label>
                  <select
                    value={lSubj}
                    onChange={(e) => setLSubj(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-zinc-300 bg-white px-2 text-xs"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name_en} (G{s.grade})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600">Attach to Course</label>
                  <select
                    value={lCourse}
                    onChange={(e) => setLCourse(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-zinc-300 bg-white px-2 text-xs"
                  >
                    <option value="">Standalone (No Course)</option>
                    {courses.map((co) => (
                      <option key={co.id} value={co.id}>
                        {co.title_en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <input
                required
                data-testid="admin-lesson-title-input"
                value={lTitle}
                onChange={(e) => setLTitle(e.target.value)}
                placeholder="Lesson Title (e.g., Symmetry & Mirror Patterns)"
                className="h-9 w-full rounded-lg border border-zinc-300 px-3 text-xs"
              />
              <input
                value={lTitleMl}
                onChange={(e) => setLTitleMl(e.target.value)}
                placeholder="Malayalam Title (optional)"
                className="h-9 w-full rounded-lg border border-zinc-300 px-3 text-xs"
              />
              <textarea
                rows={2}
                value={lSummary}
                onChange={(e) => setLSummary(e.target.value)}
                placeholder="Short summary for students..."
                className="w-full rounded-lg border border-zinc-300 p-2.5 text-xs"
              />

              <div className="space-y-2.5 border-t border-[#E6E4DF] pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-medium tabular-nums text-[#575550]">
                    Scenes ({lScenes.length})
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setLScenes((prev) => [
                        ...prev,
                        {
                          scene_type: "diagram",
                          title: `Scene ${prev.length + 1}`,
                          learning_objective: "",
                          narration_text: "",
                          body_text: "",
                          formula_latex: "",
                          diagram_id: "",
                          asset_3d_id: "",
                        },
                      ])
                    }
                  >
                    <Plus className="h-3 w-3" /> Add Scene
                  </Button>
                </div>

                {lScenes.map((sc, idx) => (
                  <div key={idx} className="space-y-2 rounded-lg border border-[#E6E4DF] bg-[#FAF9F6] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[#575550]">
                        Scene {idx + 1}
                      </span>
                      <select
                        value={sc.scene_type}
                        onChange={(e) =>
                          setLScenes((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, scene_type: e.target.value } : x))
                          )
                        }
                        className="h-7 rounded border border-zinc-300 bg-white px-2 text-[11px]"
                      >
                        {["introduction", "mathematics", "diagram", "interactive_3d", "comparison", "revision", "quiz"].map(
                          (st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                    <input
                      required
                      value={sc.title}
                      onChange={(e) =>
                        setLScenes((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                        )
                      }
                      placeholder="Scene title"
                      className="h-8 w-full rounded border border-zinc-300 bg-white px-2.5 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={sc.narration_text}
                      onChange={(e) =>
                        setLScenes((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, narration_text: e.target.value } : x))
                        )
                      }
                      placeholder="Spoken voice narration script (spoken aloud by Indic Tiny TTS)..."
                      className="w-full rounded border border-zinc-300 bg-white p-2 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={sc.diagram_id}
                        onChange={(e) =>
                          setLScenes((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, diagram_id: e.target.value } : x))
                          )
                        }
                        className="h-8 rounded border border-zinc-300 bg-white px-2 text-[11px]"
                      >
                        <option value="">No 2D Diagram</option>
                        {(overview?.approved_diagrams ?? []).map((d) => (
                          <option key={d} value={d}>
                            2D: {d}
                          </option>
                        ))}
                      </select>
                      <select
                        value={sc.asset_3d_id}
                        onChange={(e) =>
                          setLScenes((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, asset_3d_id: e.target.value } : x))
                          )
                        }
                        className="h-8 rounded border border-zinc-300 bg-white px-2 text-[11px]"
                      >
                        <option value="">No 3D Model</option>
                        {(overview?.approved_3d_assets ?? []).map((a) => (
                          <option key={a} value={a}>
                            3D: {a}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      value={sc.formula_latex}
                      onChange={(e) =>
                        setLScenes((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, formula_latex: e.target.value } : x))
                        )
                      }
                      placeholder="Optional LaTeX formula (e.g., A = l \times b)"
                      className="h-8 w-full rounded border border-zinc-300 bg-white px-2.5 font-mono text-[11px]"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <select
                  value={lStatus}
                  onChange={(e) => setLStatus(e.target.value as "published" | "draft")}
                  className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium"
                >
                  <option value="published">Publish Immediately</option>
                  <option value="draft">Save as Draft</option>
                </select>
                <Button type="submit" data-testid="admin-create-lesson-btn" className="flex-1">
                  <Plus className="h-4 w-4" />
                  Create Lesson
                </Button>
              </div>
            </form>
          </Card>

          <div className="space-y-3 lg:col-span-6">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950">
              All Lessons ({lessons.length})
            </h2>
            {lessons.map((les) => (
              <Card key={les.id} className="space-y-2.5 border-zinc-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={les.status === "published" ? "emerald" : "amber"}>{les.status}</Badge>
                      <Badge tone="slate">{les.curriculum_code} G{les.grade}</Badge>
                      <Badge tone="blue">{les.language.toUpperCase()}</Badge>
                      <span className="font-mono text-[11px] tabular-nums text-zinc-500">{les.scene_count} scenes</span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-zinc-950">{les.title}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <Link href={`/student/lessons/${les.id}`}>
                      <Button size="sm" variant="outline" title="Watch video lesson">
                        <Play className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <Link href={`/teacher/studio/${les.id}`}>
                      <Button size="sm" variant="outline" title="Open visual scene studio">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleDeleteLesson(les.id)}
                      className="text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-2.5">
                  <select
                    aria-label="Assign course"
                    value={les.course_id ?? ""}
                    onChange={(e) => void handlePatchLesson(les.id, { course_id: e.target.value })}
                    className="h-8 flex-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 text-[11px] font-medium"
                  >
                    <option value="">Unassigned Course</option>
                    {courses.map((co) => (
                      <option key={co.id} value={co.id}>
                        Course: {co.title_en}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void handlePatchLesson(les.id, {
                        status: les.status === "published" ? "draft" : "published",
                      })
                    }
                  >
                    {les.status === "published" ? "Unpublish" : "Publish"}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SUBJECTS, CHAPTERS & QUESTION BANK */}
      {tab === "catalog" && (
        <div className="grid gap-5 md:grid-cols-3">
          <Card className="border border-[#E6E4DF]">
            <h2 className="text-sm font-semibold text-zinc-950">Add Subject</h2>
            <form onSubmit={handleCreateSubject} className="mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={sCurr}
                  onChange={(e) => setSCurr(e.target.value as "CBSE" | "KERALA_STATE")}
                  className="h-9 rounded-lg border border-zinc-300 bg-white px-2 text-xs"
                >
                  <option value="CBSE">CBSE</option>
                  <option value="KERALA_STATE">Kerala SCERT</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={sGrade}
                  onChange={(e) => setSGrade(Number(e.target.value))}
                  className="h-9 rounded-lg border border-zinc-300 px-2 font-mono text-xs"
                />
              </div>
              <input
                required
                value={sCode}
                onChange={(e) => setSCode(e.target.value)}
                placeholder="Subject Code (e.g. CBSE-MATH-6)"
                className="h-9 w-full rounded-lg border border-zinc-300 px-3 font-mono text-xs uppercase"
              />
              <input
                required
                value={sNameEn}
                onChange={(e) => setSNameEn(e.target.value)}
                placeholder="Subject Name (English)"
                className="h-9 w-full rounded-lg border border-zinc-300 px-3 text-xs"
              />
              <input
                value={sNameMl}
                onChange={(e) => setSNameMl(e.target.value)}
                placeholder="Subject Name (Malayalam)"
                className="h-9 w-full rounded-lg border border-zinc-300 px-3 text-xs"
              />
              <Button type="submit" size="sm" className="w-full">
                Create Subject
              </Button>
            </form>
          </Card>

          <Card className="border border-[#E6E4DF]">
            <h2 className="text-sm font-semibold text-zinc-950">Add Approved Chapter</h2>
            <form onSubmit={handleCreateChapter} className="mt-3 space-y-2.5">
              <select
                value={chSubj}
                onChange={(e) => setChSubj(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-300 bg-white px-2 text-xs"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name_en} (G{s.grade})
                  </option>
                ))}
              </select>
              <input
                required
                value={chTitleEn}
                onChange={(e) => setChTitleEn(e.target.value)}
                placeholder="Chapter Title (English)"
                className="h-9 w-full rounded-lg border border-zinc-300 px-3 text-xs"
              />
              <input
                value={chTitleMl}
                onChange={(e) => setChTitleMl(e.target.value)}
                placeholder="Chapter Title (Malayalam)"
                className="h-9 w-full rounded-lg border border-zinc-300 px-3 text-xs"
              />
              <textarea
                rows={4}
                value={chFacts}
                onChange={(e) => setChFacts(e.target.value)}
                placeholder="Verified curriculum facts (one per line for AI Tutor grounding)"
                className="w-full rounded-lg border border-zinc-300 p-2.5 text-xs"
              />
              <Button type="submit" size="sm" className="w-full">
                Add Chapter
              </Button>
            </form>
          </Card>

          <Card className="border border-[#E6E4DF]">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-zinc-950">
              <HelpCircle className="h-4 w-4" />
              Add Quiz Question to Lesson
            </h2>
            <form onSubmit={handleCreateQuestion} className="mt-3 space-y-2">
              <select
                value={qLessonId}
                onChange={(e) => setQLessonId(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-300 bg-white px-2 text-xs"
              >
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title}
                  </option>
                ))}
              </select>
              <input
                required
                value={qConcept}
                onChange={(e) => setQConcept(e.target.value)}
                placeholder="Concept tag (e.g. symmetry_lines)"
                className="h-8 w-full rounded-lg border border-zinc-300 px-2.5 font-mono text-xs"
              />
              <textarea
                required
                rows={2}
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                placeholder="Question prompt..."
                className="w-full rounded-lg border border-zinc-300 p-2 text-xs"
              />
              <input
                required
                value={qOptA}
                onChange={(e) => setQOptA(e.target.value)}
                placeholder="Option A (Correct Answer)"
                className="h-8 w-full rounded-lg border border-emerald-400 bg-emerald-50/40 px-2.5 text-xs"
              />
              <input
                required
                value={qOptB}
                onChange={(e) => setQOptB(e.target.value)}
                placeholder="Option B (Distractor)"
                className="h-8 w-full rounded-lg border border-zinc-300 px-2.5 text-xs"
              />
              <input
                required
                value={qOptC}
                onChange={(e) => setQOptC(e.target.value)}
                placeholder="Option C (Distractor)"
                className="h-8 w-full rounded-lg border border-zinc-300 px-2.5 text-xs"
              />
              <input
                value={qHint}
                onChange={(e) => setQHint(e.target.value)}
                placeholder="Hint (optional)"
                className="h-8 w-full rounded-lg border border-zinc-300 px-2.5 text-xs"
              />
              <input
                value={qExplain}
                onChange={(e) => setQExplain(e.target.value)}
                placeholder="Explanation shown after answering"
                className="h-8 w-full rounded-lg border border-zinc-300 px-2.5 text-xs"
              />
              <Button type="submit" size="sm" className="w-full">
                Add Question
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* TAB 4: LOCAL INDIC TINY TTS STUDIO TESTER + AUDIT LOGS */}
      {tab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="border border-[#E6E4DF] lg:col-span-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-950">
              <Volume2 className="h-4 w-4 text-emerald-700" />
              Local Indic Tiny TTS Lab
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Test natural 10-step conversational Indian English &amp; Malayalam narration directly from your PC CPU.
            </p>
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={ttsLang}
                  onChange={(e) => {
                    const next = e.target.value as "en" | "ml";
                    setTtsLang(next);
                    if (next === "ml") {
                      setTtsText("Today we will learn fractions and 3D shapes together.");
                    } else {
                      setTtsText("One half plus one quarter equals three quarters.");
                    }
                  }}
                  className="h-9 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium"
                >
                  <option value="en">Indian English</option>
                  <option value="ml">English (SCERT)</option>
                </select>
                <select
                  value={ttsVoice}
                  onChange={(e) => setTtsVoice(e.target.value as "female" | "male")}
                  className="h-9 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-medium"
                >
                  <option value="female">Female Teacher</option>
                  <option value="male">Male Teacher</option>
                </select>
              </div>
              <textarea
                rows={4}
                value={ttsText}
                onChange={(e) => setTtsText(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 p-3 text-xs"
              />
              <Button onClick={() => void handleTestVoice()} loading={ttsBusy} className="w-full">
                <Play className="h-4 w-4" />
                Speak with Indic Tiny TTS
              </Button>
            </div>
          </Card>

          <Card className="lg:col-span-7">
            <h2 className="text-base font-semibold text-zinc-950">Recent Security &amp; Content Audit Log</h2>
            <div className="mt-3 divide-y divide-zinc-100">
              {(overview?.recent_audit_logs ?? []).map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                  <div>
                    <span className="font-semibold text-zinc-900">{a.action}</span>{" "}
                    <span className="text-zinc-500">
                      ({a.actor_role} · {a.target_type || "system"})
                    </span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                    {new Date(a.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 5: USERS DIRECTORY */}
      {tab === "users" && (
        <Card>
          <h2 className="text-base font-semibold text-zinc-950">Registered Platform Users ({users.length})</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E6E4DF] text-xs font-medium text-[#6B6860]">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Username</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-3 font-medium text-zinc-900">{u.display_name}</td>
                    <td className="py-2.5 pr-3 text-zinc-600">{u.username}</td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={u.role === "admin" ? "amber" : u.role === "teacher" ? "teal" : "slate"}>
                        {u.role}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={u.is_active ? "emerald" : "red"}>
                        {u.is_active ? "Active" : "Disabled"}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right">
                      {u.id !== user?.id && (
                        <Button size="sm" variant="outline" onClick={() => void handleToggleActive(u)}>
                          {u.is_active ? "Disable" : "Re-enable"}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
