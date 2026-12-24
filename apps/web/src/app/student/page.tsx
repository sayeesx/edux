"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Play,
  Search,
  Sparkles,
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

function greetingLabel(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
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
    return `${co.title_en} ${co.title_ml} ${co.description} ${co.subject_name_en}`
      .toLowerCase()
      .includes(q);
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
  const resumeItem = dashboard?.continue_learning[0] ?? null;
  const heroCourse =
    courses.find((c) => c.title_en.toLowerCase().includes("fractions")) ?? courses[0] ?? null;
  const heroLessonId = resumeItem?.lesson_id ?? heroCourse?.lessons[0]?.id ?? lessons[0]?.id ?? null;

  return (
    <div className="space-y-8">
      {/* Eduzere Greeting Header + Search */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[13px] font-medium text-[#5D6378]">
            {greetingLabel()} · Class {user?.student_profile?.grade ?? dashboard?.grade ?? 5} ·{" "}
            {user?.student_profile?.curriculum_code ?? "CBSE"}
          </div>
          <h1 className="mt-0.5 text-[28px] font-semibold tracking-[-0.03em] text-[#101426]">
            {language === "ml"
              ? `നമസ്കാരം, ${dashboard?.student_name ?? user?.display_name ?? ""}`
              : `Welcome back, ${dashboard?.student_name ?? user?.display_name ?? "Explorer"}`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D6378]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses & lessons..."
              aria-label="Search courses and lessons"
              className="h-10 w-56 rounded-xl border border-[#0F172A]/[0.10] bg-white pl-9 pr-3 text-xs text-[#101426] placeholder:text-[#5D6378] focus:border-[#5B4CF0] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowOpenTutor((s) => !s)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-colors ${
              showOpenTutor
                ? "border border-[#0F172A]/[0.12] bg-white text-[#101426]"
                : "bg-[#5B4CF0] text-white hover:bg-[#4B3CE0]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {showOpenTutor ? "Close Lab" : "Open Sandbox & Tutor"}
          </button>
        </div>
      </div>

      {/* Eduzere Featured START / CONTINUE LEARNING Split Card */}
      {heroLessonId && (
        <section className="grid overflow-hidden rounded-[20px] border border-[#0F172A]/[0.09] bg-white shadow-[0_6px_24px_rgba(16,20,38,0.05)] md:grid-cols-12">
          <div className="relative min-h-[185px] md:col-span-5">
            <CourseThumbnail
              title={resumeItem?.title ?? heroCourse?.title_en ?? "Fractions & Decimals"}
              subjectCode={heroCourse?.subject_code ?? "CBSE-MATH-5"}
              curriculumCode={heroCourse?.curriculum_code ?? "CBSE"}
              grade={heroCourse?.grade ?? 5}
              eduzereStyle
            />
            <Link
              href={`/student/lessons/${heroLessonId}`}
              aria-label="Play featured class"
              className="absolute bottom-4 left-4 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#5B4CF0] shadow-lg transition-transform hover:scale-105"
            >
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </Link>
          </div>

          <div className="flex flex-col justify-between p-6 md:col-span-7 md:p-7">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5B4CF0]">
                {resumeItem ? "CONTINUE LEARNING" : "START LEARNING"}
              </div>
              <h2 className="mt-1.5 text-[20px] font-semibold tracking-[-0.025em] text-[#101426]">
                {resumeItem
                  ? language === "ml" && resumeItem.title_ml
                    ? resumeItem.title_ml
                    : resumeItem.title
                  : heroCourse
                  ? language === "ml" && heroCourse.title_ml
                    ? heroCourse.title_ml
                    : heroCourse.title_en
                  : "Interactive Learning"}
              </h2>
              <p className="mt-1 text-[13px] text-[#5D6378]">
                {resumeItem
                  ? `Scene ${resumeItem.current_scene_index + 1} · ${resumeItem.completion_pct}% complete`
                  : heroCourse?.lessons[0]
                  ? `Class 1: ${heroCourse.lessons[0].title}`
                  : "Interactive 2D/3D video class with local voice"}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-[180px] flex-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEEF5]">
                  <div
                    className="h-full rounded-full bg-[#5B4CF0] transition-all"
                    style={{ width: `${resumeItem?.completion_pct ?? 0}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center gap-4 text-xs text-[#5D6378]">
                  <span>
                    {dashboard?.completed_lessons_count ?? 0} completed ·{" "}
                    {dashboard?.correct_question_attempts ?? 0}/
                    {dashboard?.total_question_attempts ?? 0} verified
                  </span>
                  <span>
                    {dashboard?.study_minutes_total ?? 0}m / {dashboard?.daily_limit_minutes ?? 60}m
                  </span>
                </div>
              </div>
              <Link
                href={`/student/lessons/${heroLessonId}`}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#5B4CF0] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#4B3CE0]"
              >
                {resumeItem ? "Continue" : "Start"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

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

      {/* Courses Section (Exact Eduzere 3-Column Grid) */}
      {visibleCourses.length > 0 && (
        <section className="space-y-4" data-testid="courses-section">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#101426]">Courses</h2>
            <div className="flex items-center gap-3">
              {selectedCourseId !== "ALL" && (
                <button
                  type="button"
                  onClick={() => setSelectedCourseId("ALL")}
                  className="text-xs font-semibold text-[#5D6378] hover:text-[#101426]"
                >
                  Clear filter
                </button>
              )}
              <Link href="/courses" className="text-xs font-semibold text-[#5B4CF0] hover:underline">
                See all
              </Link>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                  className={`group flex cursor-pointer flex-col overflow-hidden rounded-[16px] border bg-white transition-all hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(16,20,38,0.06)] ${
                    isSelected
                      ? "border-[#5B4CF0] ring-2 ring-[#5B4CF0]/20"
                      : "border-[#0F172A]/[0.09] hover:border-[#5B4CF0]/40"
                  }`}
                >
                  <CourseThumbnail
                    title={co.title_en}
                    subjectCode={co.subject_code}
                    curriculumCode={co.curriculum_code}
                    grade={co.grade}
                    language={co.lessons[0]?.language}
                    compact
                    eduzereStyle
                  />
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="text-[15.5px] font-semibold leading-snug tracking-[-0.02em] text-[#101426] group-hover:text-[#5B4CF0]">
                        {language === "ml" && co.title_ml ? co.title_ml : co.title_en}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#5D6378]">
                        {co.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between pt-2 text-[12px] text-[#5D6378]">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3.5 w-3.5" />
                          {co.lesson_count} {co.lesson_count === 1 ? "class" : "classes"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {co.total_minutes} min
                        </span>
                      </div>
                      <Link
                        href={`/courses/${co.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-md bg-[#F0F2F7] px-2.5 py-1 text-[11px] font-semibold text-[#5B4CF0] hover:bg-[#5B4CF0] hover:text-white"
                      >
                        {isSelected ? "Filtering" : "Syllabus"}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Interactive Classes / Lessons List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#101426]">
              {activeCourse
                ? language === "ml" && activeCourse.title_ml
                  ? activeCourse.title_ml
                  : activeCourse.title_en
                : copy.availableLessons}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[#0F172A]/[0.09] bg-white p-1 text-xs font-medium">
              {(["ALL", "CBSE", "KERALA_STATE"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => void handleCurriculumSwitch(c)}
                  className={`rounded-lg px-3 py-1 transition-colors ${
                    curriculumFilter === c
                      ? "bg-[#5B4CF0] text-white"
                      : "text-[#5D6378] hover:text-[#101426]"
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
              className="h-9 rounded-xl border border-[#0F172A]/[0.09] bg-white px-3 text-xs font-medium text-[#101426]"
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
              className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedSubjectId === "ALL" && selectedCourseId === "ALL"
                  ? "border-[#5B4CF0] bg-[#5B4CF0]/[0.10] text-[#5B4CF0]"
                  : "border-[#0F172A]/[0.09] bg-white text-[#5D6378] hover:text-[#101426]"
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
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedSubjectId === sub.id
                    ? "border-[#5B4CF0] bg-[#5B4CF0]/[0.10] text-[#5B4CF0]"
                    : "border-[#0F172A]/[0.09] bg-white text-[#5D6378] hover:text-[#101426]"
                }`}
              >
                {language === "ml" ? sub.name_ml : sub.name_en} · G{sub.grade}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <Card className="text-sm text-[#5D6378]">Loading lessons...</Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleLessons.map((les) => (
              <div
                key={les.id}
                data-testid={`lesson-card-${les.id}`}
                className="flex h-full flex-col justify-between gap-4 rounded-[16px] border border-[#0F172A]/[0.09] bg-white p-5 transition-all hover:border-[#5B4CF0]/35 hover:shadow-[0_8px_24px_rgba(16,20,38,0.05)]"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="slate">
                      {les.curriculum_code === "KERALA_STATE" ? "Kerala SCERT" : "CBSE"} · Class{" "}
                      {les.grade}
                    </Badge>
                    <Badge
                      tone={les.subject_name_en.toLowerCase().includes("math") ? "amber" : "teal"}
                    >
                      {les.subject_name_en.toLowerCase().includes("math") ? "🧮 " : "🔬 "}
                      {language === "ml" ? les.subject_name_ml : les.subject_name_en}
                    </Badge>
                    {les.language === "ml" && <Badge tone="blue">മലയാളം</Badge>}
                  </div>

                  <h3 className="text-[15.5px] font-semibold tracking-[-0.02em] text-[#101426]">
                    {language === "ml" && les.title_ml ? les.title_ml : les.title}
                  </h3>
                  <p className="text-[13px] leading-relaxed text-[#5D6378]">{les.summary}</p>
                </div>

                <div className="space-y-3 border-t border-[#0F172A]/[0.06] pt-3.5">
                  <div className="flex items-center justify-between text-xs text-[#5D6378]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {les.estimated_minutes} min interactive class
                    </span>
                    {les.progress?.status === "completed" && (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Completed
                      </span>
                    )}
                  </div>

                  {les.progress && <ProgressBar value={les.progress.completion_pct} />}

                  <Link href={`/student/lessons/${les.id}`} className="block">
                    <Button
                      className="w-full justify-between rounded-xl bg-[#5B4CF0] text-white hover:bg-[#4B3CE0]"
                      variant="primary"
                    >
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
            ))}
          </div>
        )}
      </section>

      {/* Bottom Ask AI Card + Evidence & Classroom Strip */}
      <section className="grid gap-4 md:grid-cols-3">
        <Card className="space-y-2.5 rounded-[16px] border-[#0F172A]/[0.09]">
          <h3 className="text-sm font-semibold text-[#101426]">🏆 Milestones</h3>
          {dashboard?.achievements.length ? (
            <div className="space-y-2">
              {dashboard.achievements.map((ach) => (
                <div key={ach.code} className="rounded-xl bg-[#F5F6FA] p-2.5">
                  <div className="text-xs font-semibold text-[#101426]">
                    {language === "ml" ? ach.title_ml : ach.title_en}
                  </div>
                  <div className="text-xs text-[#5D6378]">{ach.description}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[#5D6378]">
              Complete interactive scenes and concept checks to unlock verified learning milestones.
            </p>
          )}
        </Card>

        <Card className="space-y-2.5 rounded-[16px] border-[#0F172A]/[0.09]">
          <h3 className="text-sm font-semibold text-[#101426]">📊 Concept Mastery</h3>
          {dashboard?.learning_states.length ? (
            <div className="space-y-2">
              {dashboard.learning_states.map((ls) => (
                <div
                  key={ls.concept_tag}
                  className="flex items-center justify-between rounded-xl bg-[#F5F6FA] px-3 py-2 text-xs"
                >
                  <span className="font-medium capitalize text-[#101426]">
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
            <p className="text-xs leading-relaxed text-[#5D6378]">
              Concept mastery is calculated strictly from your verified question attempts.
            </p>
          )}
        </Card>

        <Card className="space-y-2.5 rounded-[16px] border-[#0F172A]/[0.09]">
          <h3 className="text-sm font-semibold text-[#101426]">🏫 Join School Classroom</h3>
          <p className="text-xs leading-relaxed text-[#5D6378]">
            Enter the invite code shared by your teacher:
          </p>
          <form onSubmit={handleJoinClass} className="flex gap-2">
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="EDX-XXXXXX"
              aria-label="Class invite code"
              className="h-9 flex-1 rounded-xl border border-[#0F172A]/[0.12] px-3 font-mono text-xs uppercase focus:border-[#5B4CF0] focus:outline-none"
            />
            <Button type="submit" size="sm" className="rounded-xl bg-[#5B4CF0] hover:bg-[#4B3CE0]">
              Join
            </Button>
          </form>
          {enrolMsg && <p className="text-xs font-semibold text-emerald-700">{enrolMsg}</p>}
        </Card>
      </section>
    </div>
  );
}
