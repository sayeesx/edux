"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Play,
  Search,
  Trophy,
} from "lucide-react";
import { UI_COPY } from "@edux/schemas";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { LiveTutorPanel } from "@/components/tutor/LiveTutorPanel";
import { TeachingCanvas } from "@/components/canvas/TeachingCanvas";
import { CourseThumbnail } from "@/components/courses/CourseThumbnail";
import { Badge, Button, Card, ProgressBar } from "@/components/ui/Primitives";

interface LessonListItem {
  id: string;
  course_id: string | null;
  title: string;
  title_ml: string;
  summary: string;
  language: "en" | "ml";
  grade: number;
  estimated_minutes: number;
  is_sample_content: boolean;
  subject_id: string;
  subject_name_en: string;
  subject_name_ml: string;
  curriculum_code: string;
  progress: {
    status: string;
    completion_pct: number;
    current_scene_index: number;
  } | null;
}

interface CourseItem {
  id: string;
  curriculum_code: string;
  subject_id: string;
  subject_code: string;
  subject_name_en: string;
  subject_name_ml: string;
  grade: number;
  title_en: string;
  title_ml: string;
  description: string;
  lesson_count: number;
  total_minutes: number;
  lessons: Array<{
    id: string;
    title: string;
    title_ml: string;
    language: "en" | "ml";
    estimated_minutes: number;
  }>;
}

interface StudentDashboardData {
  student_name: string;
  grade: number;
  daily_limit_minutes: number;
  study_minutes_total: number;
  completed_lessons_count: number;
  total_question_attempts: number;
  correct_question_attempts: number;
  continue_learning: Array<{
    lesson_id: string;
    title: string;
    title_ml: string;
    completion_pct: number;
    current_scene_index: number;
  }>;
  learning_states: Array<{
    concept_tag: string;
    mastery_status: string;
    evidence_accuracy_pct: number;
    subject_name_en: string;
  }>;
  achievements: Array<{
    code: string;
    title_en: string;
    title_ml: string;
    description: string;
  }>;
}

export default function StudentDashboardPage() {
  const router = useRouter();
  const { user, language, setUser } = useAppStore();
  const copy = UI_COPY[language];

  const [curriculumFilter, setCurriculumFilter] = useState<"ALL" | "CBSE" | "KERALA_STATE">("ALL");
  const [gradeFilter, setGradeFilter] = useState<number | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("ALL");
  const [lessons, setLessons] = useState<LessonListItem[]>([]);
  const [subjects, setSubjects] = useState<
    Array<{ id: string; name_en: string; name_ml: string; grade: number }>
  >([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("ALL");
  const [inviteCode, setInviteCode] = useState<string>("");
  const [enrolMsg, setEnrolMsg] = useState<string>("");
  const [showOpenTutor, setShowOpenTutor] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const loadStudentWorkspace = async (curr: string, grd: number | "ALL") => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (curr !== "ALL") params.set("curriculum_code", curr);
      if (grd !== "ALL") params.set("grade", String(grd));
      const qs = params.toString() ? `?${params.toString()}` : "";

      const [dashRes, lesRes, subRes, courseRes] = await Promise.all([
        apiFetch<StudentDashboardData>("/api/v1/assessments/student/dashboard"),
        apiFetch<{ lessons: LessonListItem[] }>(`/api/v1/lessons${qs}`),
        apiFetch<{ subjects: Array<{ id: string; name_en: string; name_ml: string; grade: number }> }>(
          `/api/v1/catalog/subjects${qs}`
        ),
        apiFetch<{ courses: CourseItem[] }>(`/api/v1/catalog/courses${qs}`),
      ]);
      setDashboard(dashRes);
      setLessons(lesRes.lessons);
      setSubjects(subRes.subjects);
      setCourses(courseRes.courses);
    } catch {
      router.push("/login");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStudentWorkspace(curriculumFilter, gradeFilter);
  }, [curriculumFilter, gradeFilter]);

  const handleCurriculumSwitch = async (nextCurr: "ALL" | "CBSE" | "KERALA_STATE") => {
    setCurriculumFilter(nextCurr);
    setSelectedSubjectId("ALL");
    setSelectedCourseId("ALL");
    if (nextCurr !== "ALL" && user?.role === "student") {
      const res = await apiFetch<{ user: typeof user }>("/api/v1/auth/preferences", {
        method: "PATCH",
        body: JSON.stringify({ curriculum_code: nextCurr }),
      }).catch(() => null);
      if (res?.user) setUser(res.user);
    }
  };

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    try {
      const res = await apiFetch<{ class_name: string; status: string }>(
        "/api/v1/catalog/classes/enrol",
        {
          method: "POST",
          body: JSON.stringify({ invite_code: inviteCode.trim() }),
        }
      );
      setEnrolMsg(`Joined ${res.class_name}`);
      setInviteCode("");
    } catch (err) {
      setEnrolMsg(err instanceof Error ? err.message : "Invalid invite code.");
    }
  };

  const q = searchQuery.trim().toLowerCase();

  const visibleCourses = courses.filter((co) => {
    if (!q) return true;
    const hay = `${co.title_en} ${co.title_ml} ${co.description} ${co.subject_name_en} ${co.lessons
      .map((l) => l.title)
      .join(" ")}`.toLowerCase();
    return hay.includes(q);
  });

  const visibleLessons = lessons.filter((l) => {
    if (selectedCourseId !== "ALL" && l.course_id !== selectedCourseId) return false;
    if (selectedSubjectId !== "ALL" && l.subject_id !== selectedSubjectId) return false;
    if (q) {
      const hay = `${l.title} ${l.title_ml} ${l.summary} ${l.subject_name_en}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const activeCourse = courses.find((c) => c.id === selectedCourseId) ?? null;

  return (
    <div className="space-y-9">
      {/* COURSERA "MY LEARNING" × GEIST BRUTALIST HERO BANNER */}
      <section className="rounded-2xl border-2 border-zinc-950 bg-zinc-950 p-6 text-white shadow-[7px_7px_0px_0px_#10B981]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-300">
              <span>🎓 MY LEARNING</span>
              <span className="text-white/30">·</span>
              <span>
                CLASS {user?.student_profile?.grade ?? dashboard?.grade ?? 5} ·{" "}
                {user?.student_profile?.curriculum_code ?? "CBSE"}
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
              {language === "ml"
                ? `👋 നമസ്കാരം, ${dashboard?.student_name ?? user?.display_name ?? ""}`
                : `👋 Welcome back, ${dashboard?.student_name ?? user?.display_name ?? "Explorer"}`}
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Pick a Mathematics or Science course below — every class plays like an interactive video with local voice narration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses & lessons..."
                aria-label="Search courses and lessons"
                className="h-10 w-56 rounded-lg border border-white/20 bg-white/10 pl-8 pr-3 text-xs text-white placeholder:text-zinc-400 focus:border-emerald-400 focus:bg-white/15 focus:outline-none"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setShowOpenTutor((s) => !s)}
              className="border-emerald-400 bg-emerald-400 font-semibold text-zinc-950 hover:bg-emerald-300"
            >
              {showOpenTutor ? "Close Open Lab" : "🤖 Interactive Sandbox & Tutor"}
            </Button>
          </div>
        </div>

        {dashboard && (
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 sm:grid-cols-4">
            <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3">
              <div className="font-mono text-[10px] uppercase text-zinc-400">Completed Lessons</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                {dashboard.completed_lessons_count}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3">
              <div className="font-mono text-[10px] uppercase text-zinc-400">Verified Answers</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                {dashboard.correct_question_attempts}
                <span className="text-sm font-normal text-zinc-400">
                  {" "}
                  / {dashboard.total_question_attempts}
                </span>
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3">
              <div className="font-mono text-[10px] uppercase text-zinc-400">Study Time</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                {dashboard.study_minutes_total}m
                <span className="text-xs font-normal text-zinc-400">
                  {" "}
                  / {dashboard.daily_limit_minutes}m
                </span>
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3">
              <div className="font-mono text-[10px] uppercase text-zinc-400">Milestones</div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-2xl font-semibold tabular-nums text-emerald-400">
                <Trophy className="h-5 w-5" />
                {dashboard.achievements.length}
              </div>
            </div>
          </div>
        )}
      </section>

      {showOpenTutor && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <TeachingCanvas />
          </div>
          <div className="lg:col-span-4">
            <LiveTutorPanel />
          </div>
        </div>
      )}

      {/* CONTINUE LEARNING */}
      {dashboard && dashboard.continue_learning.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-zinc-500">
            ▶ {copy.continueLearning}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {dashboard.continue_learning.map((item) => (
              <div
                key={item.lesson_id}
                className="flex items-center justify-between gap-4 rounded-xl border-2 border-zinc-950 bg-white p-4 shadow-[4px_4px_0px_0px_#09090B]"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <h3 className="truncate text-sm font-semibold tracking-[-0.015em] text-zinc-950">
                    {language === "ml" && item.title_ml ? item.title_ml : item.title}
                  </h3>
                  <ProgressBar
                    value={item.completion_pct}
                    label={`Scene ${item.current_scene_index + 1}`}
                  />
                </div>
                <Link href={`/student/lessons/${item.lesson_id}`}>
                  <Button size="sm">
                    <Play className="h-3.5 w-3.5" />
                    Resume
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* COURSERA / UDEMY STYLE STRUCTURED COURSES GRID */}
      {visibleCourses.length > 0 && (
        <section className="space-y-4" data-testid="courses-section">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
                Structured Learning Paths
              </div>
              <h2 className="mt-0.5 text-xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-2xl">
                {language === "ml"
                  ? "ഗണിതവും ശാസ്ത്രവും കോഴ്സുകൾ"
                  : "Mathematics & Science Courses"}
              </h2>
            </div>
            {selectedCourseId !== "ALL" && (
              <Button size="sm" variant="outline" onClick={() => setSelectedCourseId("ALL")}>
                Show All Courses
              </Button>
            )}
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleCourses.map((co) => {
              const isSelected = selectedCourseId === co.id;
              return (
                <div
                  key={co.id}
                  data-testid={`course-card-${co.id}`}
                  onClick={() => {
                    setSelectedCourseId(isSelected ? "ALL" : co.id);
                    setSelectedSubjectId("ALL");
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedCourseId(isSelected ? "ALL" : co.id);
                      setSelectedSubjectId("ALL");
                    }
                  }}
                  className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border-2 transition-all duration-150 ${
                    isSelected
                      ? "border-emerald-500 bg-zinc-950 text-white shadow-[5px_5px_0px_0px_#10B981]"
                      : "border-zinc-950 bg-white text-zinc-950 shadow-[4px_4px_0px_0px_#09090B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#09090B]"
                  }`}
                >
                  <CourseThumbnail
                    title={co.title_en}
                    subjectCode={co.subject_code}
                    curriculumCode={co.curriculum_code}
                    grade={co.grade}
                    language={co.lessons[0]?.language}
                    compact
                  />
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className={isSelected ? "text-emerald-300" : "text-zinc-500"}>
                          {language === "ml" ? co.subject_name_ml : co.subject_name_en}
                        </span>
                        <span className={isSelected ? "text-zinc-300" : "text-zinc-500"}>
                          {co.lesson_count} {co.lesson_count === 1 ? "lesson" : "lessons"} ·{" "}
                          {co.total_minutes}m
                        </span>
                      </div>
                      <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.02em]">
                        {language === "ml" && co.title_ml ? co.title_ml : co.title_en}
                      </h3>
                      <p
                        className={`text-xs leading-relaxed ${
                          isSelected ? "text-zinc-300" : "text-zinc-600"
                        }`}
                      >
                        {co.description}
                      </p>
                      {co.lessons.length > 0 && (
                        <ul
                          className={`space-y-1 border-t pt-2 text-[11px] ${
                            isSelected
                              ? "border-white/10 text-zinc-300"
                              : "border-zinc-100 text-zinc-600"
                          }`}
                        >
                          {co.lessons.slice(0, 2).map((l) => (
                            <li key={l.id} className="truncate">
                              • {language === "ml" && l.title_ml ? l.title_ml : l.title}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div
                      className={`mt-4 flex items-center justify-between border-t pt-3 text-xs font-semibold ${
                        isSelected
                          ? "border-white/15 text-emerald-300"
                          : "border-zinc-100 text-zinc-950"
                      }`}
                    >
                      <span>{isSelected ? "✓ Showing course lessons" : "Filter course lessons"}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* INTERACTIVE LESSONS CATALOG */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.025em] text-zinc-950">
              {activeCourse
                ? language === "ml" && activeCourse.title_ml
                  ? activeCourse.title_ml
                  : activeCourse.title_en
                : copy.availableLessons}
            </h2>
            {activeCourse && (
              <p className="text-xs text-zinc-500">
                Showing {visibleLessons.length} lesson(s) inside this course
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border-2 border-zinc-950 bg-white p-0.5 text-xs font-semibold">
              {(["ALL", "CBSE", "KERALA_STATE"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => void handleCurriculumSwitch(c)}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    curriculumFilter === c
                      ? "bg-zinc-950 text-white"
                      : "text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  {c === "ALL" ? "All Boards" : c === "CBSE" ? "CBSE" : "Kerala SCERT"}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by Class Grade"
              value={gradeFilter}
              onChange={(e) =>
                setGradeFilter(e.target.value === "ALL" ? "ALL" : Number(e.target.value))
              }
              className="h-8 rounded-lg border-2 border-zinc-950 bg-white px-2.5 text-xs font-semibold text-zinc-800"
            >
              <option value="ALL">All Classes</option>
              {[4, 5, 6, 7].map((g) => (
                <option key={g} value={g}>
                  Class {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        {subjects.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedSubjectId("ALL");
                setSelectedCourseId("ALL");
              }}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                selectedSubjectId === "ALL" && selectedCourseId === "ALL"
                  ? "border-zinc-950 bg-zinc-950 text-white"
                  : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-950"
              }`}
            >
              All Subjects
            </button>
            {subjects.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  setSelectedSubjectId(sub.id);
                  setSelectedCourseId("ALL");
                }}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  selectedSubjectId === sub.id
                    ? "border-zinc-950 bg-zinc-950 text-white"
                    : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-950"
                }`}
              >
                {language === "ml" ? sub.name_ml : sub.name_en} · G{sub.grade}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <Card className="text-sm text-zinc-500">Loading lessons...</Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleLessons.map((les, idx) => (
              <motion.div
                key={les.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.2) }}
              >
                <div
                  data-testid={`lesson-card-${les.id}`}
                  className="flex h-full flex-col justify-between gap-5 rounded-xl border-2 border-zinc-950 bg-white p-5 shadow-[3px_3px_0px_0px_#09090B] transition-all hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_0px_#09090B]"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="slate">
                        {les.curriculum_code === "KERALA_STATE" ? "Kerala SCERT" : "CBSE"} · Class{" "}
                        {les.grade}
                      </Badge>
                      <Badge
                        tone={
                          les.subject_name_en.toLowerCase().includes("math") ? "amber" : "teal"
                        }
                      >
                        {les.subject_name_en.toLowerCase().includes("math") ? "🧮 " : "🔬 "}
                        {language === "ml" ? les.subject_name_ml : les.subject_name_en}
                      </Badge>
                      {les.language === "ml" && <Badge tone="blue">മലയാളം</Badge>}
                    </div>

                    <h3 className="text-base font-semibold tracking-[-0.02em] text-zinc-950">
                      {language === "ml" && les.title_ml ? les.title_ml : les.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-zinc-600">{les.summary}</p>
                  </div>

                  <div className="space-y-3 border-t border-zinc-100 pt-3.5">
                    <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        <Clock className="h-3.5 w-3.5" />
                        {les.estimated_minutes} min interactive video class
                      </span>
                      {les.progress?.status === "completed" && (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Completed
                        </span>
                      )}
                    </div>

                    {les.progress && <ProgressBar value={les.progress.completion_pct} />}

                    <Link href={`/student/lessons/${les.id}`} className="block">
                      <Button className="w-full justify-between" variant="primary">
                        <span className="inline-flex items-center gap-2">
                          <BookOpen className="h-4 w-4" />
                          {les.progress
                            ? les.progress.status === "completed"
                              ? "Review Lesson"
                              : "Continue Lesson"
                            : "Start Interactive Lesson"}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* EARNED EVIDENCE & CLASSROOM ENROLMENT */}
      <section className="grid gap-4 md:grid-cols-3">
        <Card className="space-y-2.5 border-2 border-zinc-950">
          <h3 className="text-sm font-semibold tracking-[-0.015em] text-zinc-950">🏆 Milestones</h3>
          {dashboard?.achievements.length ? (
            <div className="space-y-2">
              {dashboard.achievements.map((ach) => (
                <div key={ach.code} className="rounded-lg border border-zinc-200 bg-zinc-50 p-2.5">
                  <div className="text-xs font-semibold text-zinc-900">
                    {language === "ml" ? ach.title_ml : ach.title_en}
                  </div>
                  <div className="text-xs text-zinc-600">{ach.description}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-zinc-500">
              Complete interactive scenes and concept checks to unlock verified learning milestones.
            </p>
          )}
        </Card>

        <Card className="space-y-2.5 border-2 border-zinc-950">
          <h3 className="text-sm font-semibold tracking-[-0.015em] text-zinc-950">📊 Concept Mastery</h3>
          {dashboard?.learning_states.length ? (
            <div className="space-y-2">
              {dashboard.learning_states.map((ls) => (
                <div
                  key={ls.concept_tag}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                >
                  <span className="font-medium capitalize text-zinc-800">
                    {ls.concept_tag.replace(/_/g, " ")}
                  </span>
                  <Badge
                    tone={
                      ls.mastery_status === "mastered" || ls.mastery_status === "proficient"
                        ? "emerald"
                        : "amber"
                    }
                  >
                    {ls.mastery_status.replace(/_/g, " ")} · {ls.evidence_accuracy_pct}%
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-zinc-500">
              Concept mastery is calculated strictly from your verified question attempts.
            </p>
          )}
        </Card>

        <Card className="space-y-2.5 border-2 border-zinc-950">
          <h3 className="text-sm font-semibold tracking-[-0.015em] text-zinc-950">
            🏫 Join School Classroom
          </h3>
          <p className="text-xs leading-relaxed text-zinc-500">
            Enter the invite code shared by your teacher:
          </p>
          <form onSubmit={handleJoinClass} className="flex gap-2">
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="EDX-XXXXXX"
              aria-label="Class invite code"
              className="h-9 flex-1 rounded-lg border-2 border-zinc-950 px-3 font-mono text-xs uppercase focus:outline-none"
            />
            <Button type="submit" size="sm">
              Join
            </Button>
          </form>
          {enrolMsg && <p className="text-xs font-semibold text-emerald-700">{enrolMsg}</p>}
        </Card>
      </section>
    </div>
  );
}
