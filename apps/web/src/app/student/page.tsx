"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Box,
  CheckCircle2,
  Clock,
  Play,
  SlidersHorizontal,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { LiveTutorPanel } from "@/components/tutor/LiveTutorPanel";
import { TeachingCanvas } from "@/components/canvas/TeachingCanvas";
import { ClayCourseCard, type ClayCourseCardData } from "@/components/courses/ClayCourseCard";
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
}

const CHAPTER_CARD_ART = [
  { frame: "#035D44", img: "/images/dashboard/course-science.jpg", tag: "11.1 Starch & KOH Lab" },
  { frame: "#0284C7", img: "/images/landing/pillar-interactive.jpg", tag: "11.2 Priestley & Engelmann" },
  { frame: "#15803D", img: "/images/landing/bento-3dlab.jpg", tag: "11.3 3D Chloroplast (Fig. 11.2)" },
  { frame: "#0D9488", img: "/images/dashboard/course-science.jpg", tag: "11.4 Pigments & Spectra" },
  { frame: "#D97706", img: "/images/landing/pillar-courses.jpg", tag: "11.5 LHC P680 & P700" },
  { frame: "#0F766E", img: "/images/landing/pillar-connected.jpg", tag: "11.6 Z-Scheme & Chemiosmosis" },
  { frame: "#6E2CF4", img: "/images/landing/bento-3dlab.jpg", tag: "11.7 Calvin Cycle (Fig. 11.8)" },
  { frame: "#9C3D0E", img: "/images/dashboard/mastery-badge.jpg", tag: "11.8 C4 & Kranz Anatomy" },
  { frame: "#0052CC", img: "/images/landing/pillar-studio.jpg", tag: "11.9 Photorespiration & Table 11.1" },
  { frame: "#184E3B", img: "/images/dashboard/course-science.jpg", tag: "11.10 Blackman's Law" },
];

export default function StudentDashboardPage() {
  const router = useRouter();
  const { user } = useAppStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [courses, setCourses] = useState<ClayCourseCardData[]>([]);
  const [lessons, setLessons] = useState<LessonListItem[]>([]);
  const [showBotanicalLab, setShowBotanicalLab] = useState<boolean>(false);
  const [inviteCode, setInviteCode] = useState<string>("");
  const [enrolMsg, setEnrolMsg] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    setLoading(true);
    void Promise.all([
      apiFetch<StudentDashboardData>("/api/v1/assessments/student/dashboard"),
      apiFetch<{ lessons: LessonListItem[] }>("/api/v1/lessons"),
      apiFetch<{ courses: ClayCourseCardData[] }>("/api/v1/catalog/courses"),
    ])
      .then(([dashRes, lesRes, courseRes]) => {
        setDashboard(dashRes);
        setLessons(lesRes.lessons);
        setCourses(courseRes.courses);
      })
      .catch(() => {
        router.push("/login");
      })
      .finally(() => setLoading(false));
  }, [router]);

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

  const course = courses[0] ?? null;
  const q = searchQuery.trim().toLowerCase();
  const visibleChapters = lessons.filter((les) => {
    if (!q) return true;
    return `${les.title} ${les.summary}`.toLowerCase().includes(q);
  });

  const resumeItem = dashboard?.continue_learning[0] ?? null;
  const startLessonId = resumeItem?.lesson_id ?? lessons[0]?.id ?? null;

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E6E4DF] bg-[#FAF9F6] p-10">
        <EduxPageLoader size={56} label="Preparing Photosynthesis in Higher Plants..." />
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="photosynthesis-student-dashboard">
      {/* Greeting + Controls */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[12.5px] font-medium text-[#7A7872]">
              {dashboard?.student_name ?? user?.display_name ?? "Student"} · NCERT Unit 4 · Plant Physiology · Chapter 11
            </p>
            <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-[-0.03em] text-[#141413] sm:text-[32px]">
              Photosynthesis in Higher Plants
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/settings"
              data-testid="dashboard-settings-btn"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6E4DF] bg-white px-3 text-xs font-semibold text-[#3F3E3A] hover:bg-[#FAF9F6]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#035D44]" />
              Voice &amp; Teacher Settings
            </Link>

            <button
              type="button"
              onClick={() => setShowBotanicalLab((s) => !s)}
              data-testid="toggle-3d-botanical-lab-btn"
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                showBotanicalLab
                  ? "border-[#035D44] bg-[#EFF6F2] text-[#035D44]"
                  : "border-[#E6E4DF] bg-white text-[#3F3E3A] hover:bg-[#FAF9F6]"
              }`}
            >
              <Box className="h-3.5 w-3.5 text-[#035D44]" />
              {showBotanicalLab ? "Hide 3D Plant Lab" : "Open 3D Plant Lab"}
            </button>

            <div className="relative w-full sm:w-56">
              <i
                className="bi bi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#7A7872]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sections 11.1 – 11.10..."
                aria-label="Search Photosynthesis sections"
                className="h-9 w-full rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] pl-8 pr-3 text-xs text-[#141413] placeholder:text-[#8A8882] focus:border-[#141413] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Restored Asymmetric Image Bento Hero Grid */}
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left Featured Course Card with Glossy Image */}
          <div className="flex flex-col overflow-hidden rounded-[22px] bg-[#035D44] p-[5px] lg:col-span-7">
            <div className="flex items-start justify-between gap-3 px-4 pb-3.5 pt-3.5 text-white">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-white/85">
                  {resumeItem ? "Continue studying" : "Begin Chapter 11"}
                </div>
                <h2 className="mt-0.5 text-[21px] font-bold leading-snug tracking-[-0.025em] sm:text-[24px]">
                  {resumeItem ? resumeItem.title : "11.1 What Do We Know?"}
                </h2>
              </div>
              {startLessonId && (
                <Link
                  href={`/student/lessons/${startLessonId}`}
                  aria-label="Open featured section"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#141413] transition-transform hover:scale-105"
                >
                  <i className="bi bi-arrow-up-right text-[16px]" aria-hidden="true" />
                </Link>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4 rounded-[17px] bg-white p-4">
              <Link
                href={startLessonId ? `/student/lessons/${startLessonId}` : "/courses"}
                data-testid="hero-start-photosynthesis-btn"
                className="group relative overflow-hidden rounded-[14px]"
              >
                <img
                  src="/images/dashboard/course-science.jpg"
                  alt="Photosynthesis in Higher Plants"
                  className="aspect-[16/9] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#141413]/90 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
                  <i className="bi bi-play-fill text-[#C5E000]" aria-hidden="true" />
                  {resumeItem ? `Resume (${resumeItem.completion_pct}%)` : "Start Section 11.1"}
                </span>
              </Link>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6860]">
                <span>
                  Explore hyperrealistic 3D specimens, Priestley &amp; Engelmann labs, Z-scheme, Calvin cycle, C4 pathway &amp; Blackman&apos;s Law.
                </span>
                <span className="font-mono font-semibold text-[#141413]">
                  {dashboard?.completed_lessons_count ?? 0} / {lessons.length || 10} done
                </span>
              </div>
            </div>
          </div>

          {/* Right Stacked Cards: Study Tutor + Classroom Code */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            <Link
              href="/ask"
              className="group flex flex-1 flex-col overflow-hidden rounded-[22px] bg-[#C8007B] p-[5px] transition-transform hover:-translate-y-0.5"
            >
              <div className="flex flex-1 flex-col justify-between rounded-[17px] bg-white p-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8007B]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C8007B]" />
                    Plant Physiology Tutor
                  </div>
                  <h3 className="mt-1.5 text-xl font-bold tracking-tight text-[#141413]">
                    Ask a question anytime
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#575550]">
                    Stuck on chemiosmosis, Kranz anatomy, or NCERT Table 11.1? Ask by voice or text—your saved Settings voice and teacher style apply automatically.
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#C8007B]">
                  Open Study Tutor
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </div>
              </div>
            </Link>

            <div className="overflow-hidden rounded-[22px] bg-[#9C3D0E] p-[5px]">
              <div className="rounded-[17px] bg-white p-4">
                <form onSubmit={handleJoinClass} className="space-y-2">
                  <label
                    htmlFor="class-invite-input"
                    className="block text-xs font-bold text-[#141413]"
                  >
                    Have a Classroom Code?
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="class-invite-input"
                      type="text"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      placeholder="EDX-XXXXXX"
                      className="h-9 flex-1 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] px-3 font-mono text-xs text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="h-9 rounded-xl bg-[#141413] px-3.5 text-xs font-bold text-white hover:bg-[#2A2A28]"
                    >
                      Join
                    </button>
                  </div>
                  {enrolMsg && <p className="text-[11px] font-semibold text-[#035D44]">{enrolMsg}</p>}
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Expandable 3D Botanical Lab + Tutor */}
      {showBotanicalLab && (
        <section className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <TeachingCanvas />
          </div>
          <div className="lg:col-span-4">
            <LiveTutorPanel lessonId={startLessonId ?? undefined} />
          </div>
        </section>
      )}

      {/* Main Course Card (Restored Clay Image Card UI) */}
      {course && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight text-[#141413]">Your Course</h2>
          <ClayCourseCard course={course} index={0} language="en" />
        </section>
      )}

      {/* All 10 Sections (NCERT 11.1 – 11.10) — Image-Backed Colored-Frame Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold tracking-[-0.025em] text-[#141413]">
              All 10 Sections (NCERT 11.1 – 11.10)
            </h2>
            <p className="text-xs text-[#6B6860]">
              Each section pairs hyperrealistic auto-rotating 3D specimens, interactive physiological animations, and NCERT checks.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {visibleChapters.map((les, idx) => {
            const art = CHAPTER_CARD_ART[idx % CHAPTER_CARD_ART.length]!;
            const done = les.progress?.status === "completed";
            const pct = les.progress?.completion_pct ?? 0;
            return (
              <article
                key={les.id}
                data-testid={`chapter-card-${idx + 1}`}
                style={{ backgroundColor: art.frame }}
                className="group flex flex-col overflow-hidden rounded-[22px] p-[4px] transition-all hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-white">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/20 font-mono text-[11px] font-extrabold">
                      {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="truncate text-xs font-bold">{art.tag}</span>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-white/90">
                    <Clock className="h-3 w-3" />
                    {les.estimated_minutes}m
                  </span>
                </div>

                <div className="grid flex-1 gap-3.5 rounded-[18px] bg-white p-3.5 sm:grid-cols-12">
                  <Link
                    href={`/student/lessons/${les.id}`}
                    className="relative overflow-hidden rounded-xl sm:col-span-4"
                  >
                    <img
                      src={art.img}
                      alt={les.title}
                      className="aspect-[4/3] h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:aspect-auto sm:min-h-[120px]"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-col justify-between gap-2.5 sm:col-span-8">
                    <div>
                      <h3 className="text-[15px] font-bold leading-snug text-[#141413] group-hover:text-[#035D44]">
                        <Link href={`/student/lessons/${les.id}`}>{les.title}</Link>
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#575550]">
                        {les.summary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-semibold text-[#6B6860]">
                        {pct > 0 ? `${pct}% done` : "3D · Lab · Check"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/student/lessons/${les.id}?mode=practice`}
                          className="rounded-lg border border-[#E2E0DA] bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] font-semibold text-[#141413] hover:bg-[#F0EFEA]"
                        >
                          Workbook
                        </Link>
                        <Link
                          href={`/student/lessons/${les.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#141413] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#2A2A28]"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          {pct > 0 && !done ? "Resume" : "Explore"}
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
