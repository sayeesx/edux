"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UI_COPY } from "@edux/schemas";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { LiveTutorPanel } from "@/components/tutor/LiveTutorPanel";
import { TeachingCanvas } from "@/components/canvas/TeachingCanvas";
import { ClayCourseCard, type ClayCourseCardData } from "@/components/courses/ClayCourseCard";
import { Badge, Button, Card, ProgressBar } from "@/components/ui/Primitives";
import { EduxPageLoader } from "@/components/ui/EduxLoader";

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
  const [courses, setCourses] = useState<ClayCourseCardData[]>([]);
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
        apiFetch<{ courses: ClayCourseCardData[] }>(`/api/v1/catalog/courses${qs}`),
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
    <div className="space-y-9">
      {/* Clay University-Style Hero Title & Quick Filter Pills */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[12.5px] font-medium text-[#7A7872]">
              {dashboard?.student_name ?? user?.display_name ?? "Explorer"} · Class{" "}
              {user?.student_profile?.grade ?? dashboard?.grade ?? 5} ·{" "}
              {user?.student_profile?.curriculum_code === "KERALA_STATE" ? "Kerala SCERT" : "CBSE"}
            </p>
            <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-[-0.03em] text-[#141413] sm:text-[32px]">
              {language === "ml"
                ? "ഇന്ന് എന്താണ് പഠിക്കാൻ ആഗ്രഹിക്കുന്നത്?"
                : "What are you looking to explore today?"}
            </h1>
          </div>

          <div className="relative w-full sm:w-64">
            <i
              className="bi bi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#7A7872]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter courses & lessons..."
              aria-label="Search courses and lessons"
              className="h-9 w-full rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] pl-8 pr-3 text-xs text-[#141413] placeholder:text-[#8A8882] focus:border-[#141413] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="edux-thin-scroll flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: "ALL", label: "All Boards" },
              { id: "CBSE", label: "CBSE" },
              { id: "KERALA_STATE", label: "Kerala SCERT" },
            ] as const
          ).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => void handleCurriculumSwitch(b.id)}
              className={`shrink-0 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                curriculumFilter === b.id
                  ? "border-[#141413] bg-[#141413] text-white"
                  : "border-[#E6E4DF] bg-white text-[#3F3E3A] hover:border-[#CFCBC2] hover:bg-[#FAF9F6]"
              }`}
            >
              {b.label}
            </button>
          ))}

          <select
            aria-label="Filter by Class Grade"
            value={gradeFilter}
            onChange={(e) =>
              setGradeFilter(e.target.value === "ALL" ? "ALL" : Number(e.target.value))
            }
            className="h-[34px] shrink-0 rounded-xl border border-[#E6E4DF] bg-white px-3 text-xs font-semibold text-[#3F3E3A]"
          >
            <option value="ALL">All Classes</option>
            {[4, 5, 6, 7].map((g) => (
              <option key={g} value={g}>
                Class {g}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowOpenTutor((s) => !s)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              showOpenTutor
                ? "border-[#0052CC] bg-[#EEF4FF] text-[#0052CC]"
                : "border-[#E6E4DF] bg-white text-[#3F3E3A] hover:bg-[#FAF9F6]"
            }`}
          >
            <i className="bi bi-stars text-[#0052CC]" aria-hidden="true" />
            {showOpenTutor ? "Hide 2D/3D Lab" : "2D/3D Discovery Lab"}
          </button>
        </div>

        {/* Clay University Asymmetric Bento Hero Grid */}
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left Cobalt Featured Card */}
          <div className="flex flex-col overflow-hidden rounded-[22px] bg-[#0052CC] p-[5px] lg:col-span-6">
            <div className="flex items-start justify-between gap-3 px-4 pb-3.5 pt-3.5 text-white">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-white/80">
                  {resumeItem ? "Continue learning" : "Start learning EduX with"}
                </div>
                <h2 className="mt-0.5 text-[22px] font-bold leading-snug tracking-[-0.025em] sm:text-[26px]">
                  {resumeItem
                    ? language === "ml" && resumeItem.title_ml
                      ? resumeItem.title_ml
                      : resumeItem.title
                    : heroCourse
                    ? language === "ml" && heroCourse.title_ml
                      ? heroCourse.title_ml
                      : heroCourse.title_en
                    : "Fractions & Decimals"}
                </h2>
              </div>
              {heroLessonId && (
                <Link
                  href={`/student/lessons/${heroLessonId}`}
                  aria-label="Open featured lesson"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#141413] transition-transform hover:scale-105"
                >
                  <i className="bi bi-arrow-up-right text-[16px]" aria-hidden="true" />
                </Link>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4 rounded-[17px] bg-white p-4">
              <Link
                href={heroLessonId ? `/student/lessons/${heroLessonId}` : "/courses"}
                className="group relative overflow-hidden rounded-[14px]"
              >
                <img
                  src="/images/dashboard/course-fractions.jpg"
                  alt="Featured interactive visual lesson"
                  className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#141413]/90 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
                  <i className="bi bi-play-fill text-[#C5E000]" aria-hidden="true" />
                  {resumeItem ? `Resume (${resumeItem.completion_pct}%)` : "Play Interactive Class"}
                </span>
              </Link>

              <div className="space-y-2.5">
                <p className="text-[14.5px] leading-snug text-[#3F3E3A]">
                  {resumeItem
                    ? `Pick up right at Scene ${resumeItem.current_scene_index + 1} with live voice narration and visual checks.`
                    : "Learn visually through guided scenes, interactive diagrams, 3D simulations, and instant practice checks."}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7A7872]">
                  <span>
                    {dashboard?.completed_lessons_count ?? 0} completed ·{" "}
                    {dashboard?.correct_question_attempts ?? 0}/
                    {dashboard?.total_question_attempts ?? 0} verified answers
                  </span>
                  <span className="font-mono font-medium text-[#141413]">
                    {dashboard?.study_minutes_total ?? 0}m / {dashboard?.daily_limit_minutes ?? 60}m
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Stacked Bento Cards */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            {/* Top Magenta Card: Ask AI Tutor */}
            <Link
              href="/ask"
              className="group flex flex-1 flex-col overflow-hidden rounded-[22px] bg-[#C8007B] p-[5px] transition-transform hover:-translate-y-0.5"
            >
              <div className="flex-1 rounded-[17px] bg-white p-5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8007B]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C8007B]" />
                  Bilingual AI Tutor
                </div>
                <h3 className="mt-1.5 text-[21px] font-bold tracking-[-0.025em] text-[#141413] sm:text-[23px]">
                  Ask EduX AI Anything
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#575550]">
                  Speak or type doubts in English or മലയാളം. Your personal teacher draws live
                  diagrams, gives step-by-step hints, and adapts to your pace.
                </p>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 text-sm font-semibold text-white">
                <span>Start a live tutoring session</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#141413] transition-transform group-hover:translate-x-0.5">
                  <i className="bi bi-arrow-right text-[14px]" aria-hidden="true" />
                </span>
              </div>
            </Link>

            {/* Bottom 2-Column Split: Cobalt 3D Lab + Emerald Join Classroom */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col overflow-hidden rounded-[22px] bg-[#0052CC] p-[5px]">
                <div className="flex-1 rounded-[17px] bg-white p-4">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0052CC]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0052CC]" />
                    Interactive Lab
                  </div>
                  <h3 className="mt-1 text-[17px] font-bold tracking-[-0.02em] text-[#141413]">
                    2D &amp; 3D Discovery Board
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#575550]">
                    Explore fractions, geometry solids, and water cycle simulations directly in
                    browser.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOpenTutor((s) => !s)}
                  className="flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-white"
                >
                  <span>{showOpenTutor ? "Close visual board" : "Open visual board"}</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#141413]">
                    <i className="bi bi-arrow-right text-[13px]" aria-hidden="true" />
                  </span>
                </button>
              </div>

              <div className="flex flex-col overflow-hidden rounded-[22px] bg-[#057A4B] p-[5px]">
                <div className="flex-1 rounded-[17px] bg-white p-4">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#057A4B]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#057A4B]" />
                    School Classroom
                  </div>
                  <h3 className="mt-1 text-[17px] font-bold tracking-[-0.02em] text-[#141413]">
                    Join with Invite Code
                  </h3>
                  <form onSubmit={handleJoinClass} className="mt-2.5 flex gap-1.5">
                    <input
                      type="text"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      placeholder="EDX-XXXXXX"
                      aria-label="Class invite code"
                      className="h-8 min-w-0 flex-1 rounded-lg border border-[#E2E0DA] bg-[#FAF9F6] px-2.5 font-mono text-xs uppercase focus:border-[#057A4B] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="h-8 shrink-0 rounded-lg bg-[#057A4B] px-3 text-xs font-semibold text-white hover:bg-[#04633D]"
                    >
                      Join
                    </button>
                  </form>
                  {enrolMsg && (
                    <p className="mt-1.5 text-[11.5px] font-semibold text-[#057A4B]">{enrolMsg}</p>
                  )}
                </div>
                <Link
                  href="/courses"
                  className="flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-white"
                >
                  <span>Browse all courses</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#141413]">
                    <i className="bi bi-arrow-right text-[13px]" aria-hidden="true" />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Expandable Live 2D/3D Teaching Canvas + AI Tutor */}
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

      {/* Comprehensive Courses Section (Clay University Colored-Frame Cards) */}
      {visibleCourses.length > 0 && (
        <section className="space-y-4" data-testid="courses-section">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-3 py-1 text-[11.5px] font-semibold text-white hover:bg-[#2C2B28]"
              >
                All courses <i className="bi bi-arrow-up-right text-[11px]" aria-hidden="true" />
              </Link>
              <h2 className="mt-2 text-[22px] font-bold tracking-[-0.025em] text-[#141413] sm:text-[26px]">
                Get started with our comprehensive courses
              </h2>
            </div>

            {selectedCourseId !== "ALL" && (
              <button
                type="button"
                onClick={() => setSelectedCourseId("ALL")}
                className="rounded-lg border border-[#E6E4DF] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#141413] hover:bg-[#F0EFEA]"
              >
                Clear course filter
              </button>
            )}
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            {visibleCourses.map((co, idx) => (
              <ClayCourseCard
                key={co.id}
                course={co}
                index={idx}
                language={language}
                selected={selectedCourseId === co.id}
                onSelect={() => {
                  setSelectedCourseId(selectedCourseId === co.id ? "ALL" : co.id);
                  setSelectedSubjectId("ALL");
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* Available Interactive Classes */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[20px] font-bold tracking-[-0.025em] text-[#141413] sm:text-[22px]">
            {activeCourse
              ? language === "ml" && activeCourse.title_ml
                ? activeCourse.title_ml
                : activeCourse.title_en
              : copy.availableLessons}
          </h2>

          {subjects.length > 0 && (
            <div className="edux-thin-scroll flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedSubjectId("ALL");
                  setSelectedCourseId("ALL");
                }}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedSubjectId === "ALL" && selectedCourseId === "ALL"
                    ? "border-[#141413] bg-[#141413] text-white"
                    : "border-[#E6E4DF] bg-white text-[#575550] hover:bg-[#FAF9F6]"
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
                  className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selectedSubjectId === sub.id
                      ? "border-[#141413] bg-[#141413] text-white"
                      : "border-[#E6E4DF] bg-white text-[#575550] hover:bg-[#FAF9F6]"
                  }`}
                >
                  {language === "ml" ? sub.name_ml : sub.name_en} · G{sub.grade}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <Card>
            <EduxPageLoader size={56} label="Loading lessons..." />
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleLessons.map((les) => (
              <div
                key={les.id}
                data-testid={`lesson-card-${les.id}`}
                className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#E6E4DF] bg-white p-5 transition-all hover:border-[#CFCBC2] hover:shadow-[0_8px_24px_rgba(20,20,19,0.05)]"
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
                      <i
                        className={`bi ${
                          les.subject_name_en.toLowerCase().includes("math")
                            ? "bi-calculator-fill"
                            : "bi-compass-fill"
                        }`}
                        aria-hidden="true"
                      />
                      {language === "ml" ? les.subject_name_ml : les.subject_name_en}
                    </Badge>
                    {les.language === "ml" && <Badge tone="blue">മലയാളം</Badge>}
                  </div>

                  <h3 className="text-[16px] font-bold tracking-[-0.02em] text-[#141413]">
                    {language === "ml" && les.title_ml ? les.title_ml : les.title}
                  </h3>
                  <p className="text-[13px] leading-relaxed text-[#575550]">{les.summary}</p>
                </div>

                <div className="space-y-3 border-t border-[#EFECE6] pt-3.5">
                  <div className="flex items-center justify-between text-xs text-[#6E6C66]">
                    <span className="inline-flex items-center gap-1.5">
                      <i className="bi bi-clock" aria-hidden="true" />
                      {les.estimated_minutes} min interactive class
                    </span>
                    {les.progress?.status === "completed" && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#057A4B]">
                        <i className="bi bi-check-circle-fill" aria-hidden="true" />
                        Completed
                      </span>
                    )}
                  </div>

                  {les.progress && <ProgressBar value={les.progress.completion_pct} />}

                  <Link href={`/student/lessons/${les.id}`} className="block">
                    <Button className="w-full justify-between rounded-xl" variant="primary">
                      <span className="inline-flex items-center gap-2">
                        <i className="bi bi-play-circle-fill" aria-hidden="true" />
                        {les.progress
                          ? les.progress.status === "completed"
                            ? "Review Lesson"
                            : "Continue Lesson"
                          : "Start Interactive Lesson"}
                      </span>
                      <i className="bi bi-arrow-right" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Clay University Magenta-Framed Mastery & Milestones Spotlight */}
      <section className="overflow-hidden rounded-[24px] border-[4px] border-[#C8007B] bg-white p-5 sm:p-7">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-3 py-1 text-xs font-semibold text-white">
              Verified Progress <i className="bi bi-arrow-up-right text-[11px]" aria-hidden="true" />
            </span>
            <h2 className="text-[26px] font-bold leading-tight tracking-[-0.03em] text-[#141413] sm:text-[32px]">
              Real mastery, earned step by step
            </h2>
            <p className="text-[14.5px] leading-relaxed text-[#575550]">
              Every milestone and mastery badge is calculated strictly from your real completed
              scenes and graded practice attempts — never guessed.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#141413]">
                  <i className="bi bi-trophy-fill text-[#D97706]" aria-hidden="true" />
                  Milestones ({dashboard?.achievements.length ?? 0})
                </div>
                {dashboard?.achievements.length ? (
                  <div className="mt-2 space-y-1.5">
                    {dashboard.achievements.slice(0, 3).map((ach) => (
                      <div key={ach.code} className="text-xs text-[#4E4C47]">
                        <strong className="text-[#141413]">
                          {language === "ml" ? ach.title_ml : ach.title_en}
                        </strong>{" "}
                        — {ach.description}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-[#6E6C66]">
                    Finish interactive classes and concept checks to unlock verified badges.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#141413]">
                  <i className="bi bi-bar-chart-line-fill text-[#0052CC]" aria-hidden="true" />
                  Concept Mastery ({dashboard?.learning_states.length ?? 0})
                </div>
                {dashboard?.learning_states.length ? (
                  <div className="mt-2 space-y-1.5">
                    {dashboard.learning_states.slice(0, 3).map((ls) => (
                      <div
                        key={ls.concept_tag}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="truncate font-medium capitalize text-[#141413]">
                          {ls.concept_tag.replace(/_/g, " ")}
                        </span>
                        <Badge
                          tone={
                            ls.mastery_status === "mastered" || ls.mastery_status === "proficient"
                              ? "emerald"
                              : "amber"
                          }
                        >
                          {ls.evidence_accuracy_pct}%
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-[#6E6C66]">
                    Answer lesson quizzes to track mastery across CBSE &amp; Kerala SCERT concepts.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-[18px]">
              <img
                src="/images/dashboard/mastery-badge.jpg"
                alt="EduX Verified Student Mastery Badge"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
