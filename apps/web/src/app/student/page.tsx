"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box,
  CheckCircle2,
  Clock,
  Film,
  Play,
  SlidersHorizontal,
  Sparkles, Glyph } from "@/components/ui/EduxIcons";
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
  { img: "/images/photosynthesis/people/ch01-botanist-student-field.jpg", tag: "11.1 Starch & KOH Lab", fig: "Foundations" },
  { img: "/images/photosynthesis/people/ch02-priestley-1770-lab.jpg", tag: "11.2 Priestley & Engelmann", fig: "Fig. 11.1" },
  { img: "/images/photosynthesis/people/ch03-cell-biologist-microscope.jpg", tag: "11.3 Chloroplast Ultrastructure", fig: "Fig. 11.2" },
  { img: "/images/photosynthesis/people/ch04-chromatography-chemist.jpg", tag: "11.4 Pigments & Spectra", fig: "Fig. 11.3a–c" },
  { img: "/images/photosynthesis/chloroplast-tem.png", tag: "11.5 LHC P680 & P700", fig: "Fig. 11.4" },
  { img: "/images/photosynthesis/people/ch06-biophysicist-thylakoid.jpg", tag: "11.6 Z-Scheme & Chemiosmosis", fig: "Fig. 11.5–11.7" },
  { img: "/images/photosynthesis/people/ch07-melvin-calvin-lollipop.jpg", tag: "11.7 Calvin Cycle", fig: "Fig. 11.8" },
  { img: "/images/photosynthesis/people/ch08-agronomist-maize-field.jpg", tag: "11.8 C₄ & Kranz Anatomy", fig: "Fig. 11.9" },
  { img: "/images/photosynthesis/leaf-cross-section-plate.jpg", tag: "11.9 Photorespiration & Table 11.1", fig: "Table 11.1" },
  { img: "/images/photosynthesis/people/ch10-blackman-glasshouse.jpg", tag: "11.10 Blackman's Law", fig: "Fig. 11.10" },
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

  const photoCourse =
    courses.find((c) => /photosynthesis/i.test(c.title_en)) ?? courses[0] ?? null;
  const q = searchQuery.trim().toLowerCase();
  const visibleChapters = lessons.filter((les) => {
    const isPhoto = photoCourse ? les.course_id === photoCourse.id : true;
    if (!isPhoto) return false;
    if (!q) return true;
    return `${les.title} ${les.summary}`.toLowerCase().includes(q);
  });

  const resumeItem = dashboard?.continue_learning[0] ?? null;
  const startLessonId = resumeItem?.lesson_id ?? lessons[0]?.id ?? null;
  const resumeLessonIdx = resumeItem
    ? lessons.findIndex((les) => les.id === resumeItem.lesson_id)
    : -1;
  const heroArt =
    CHAPTER_CARD_ART[
      resumeLessonIdx >= 0 ? resumeLessonIdx % CHAPTER_CARD_ART.length : 0
    ]!;
  const heroImg = heroArt.img.includes("/people/")
    ? heroArt.img
    : "/images/photosynthesis/people/ch01-botanist-student-field.jpg";
  const heroAlt = resumeItem
    ? `${resumeItem.title} — ${heroArt.tag}`
    : "Photosynthesis in Higher Plants — botanist and student observing sunlit leaves in the field";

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
            <p className="text-[13px] font-normal text-[#7B7266]">
              NCERT Class XI Biology · Chapter 11
            </p>
            <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-[-0.025em] text-[#1F1B16] sm:text-[32px]">
              Photosynthesis in Higher Plants
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/student/overview"
              data-testid="launch-master-overview-film-btn"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1F1B16] px-3.5 text-[13px] font-medium text-[#FDFBF7] transition-colors hover:bg-[#0A5C43]"
            >
              <Film className="h-4 w-4" />
              Chapter film
            </Link>

            <Link
              href="/settings"
              data-testid="dashboard-settings-btn"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#1F1B16]/10 bg-[#FDFBF7] px-3 text-[13px] font-medium text-[#5E554A] transition-colors hover:border-[#1F1B16]/25 hover:text-[#1F1B16]"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#7B7266]" />
              Settings
            </Link>

            <button
              type="button"
              onClick={() => setShowBotanicalLab((s) => !s)}
              data-testid="toggle-3d-botanical-lab-btn"
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors ${
                showBotanicalLab
                  ? "border-[#0A5C43] bg-[#EFF6F2] text-[#0A5C43]"
                  : "border-[#1F1B16]/10 bg-[#FDFBF7] text-[#5E554A] hover:border-[#1F1B16]/25 hover:text-[#1F1B16]"
              }`}
            >
              <Box className="h-4 w-4 text-[#7B7266]" />
              {showBotanicalLab ? "Hide 3D lab" : "3D lab"}
            </button>

            <div className="relative w-full sm:w-52">
              <Glyph name="bi-search" className="inline-block h-4 w-4 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7B7266]"
                aria-hidden="true"
               />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sections"
                aria-label="Search Photosynthesis sections"
                className="h-9 w-full rounded-lg border border-[#1F1B16]/10 bg-[#FDFBF7] pl-9 pr-3 text-[13px] text-[#1F1B16] placeholder:text-[#7B7266] focus:border-[#1F1B16]/35 focus:bg-white focus:outline-none"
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
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#141413] transition-colors hover:bg-[#F5F4F0]"
                >
                  <Glyph name="bi-arrow-up-right" className="inline-block h-4 w-4 text-[16px]" aria-hidden="true"  />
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
                  src={heroImg}
                  alt={heroAlt}
                  className="aspect-[16/9] w-full object-cover object-top"
                />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#141413]/90 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                  <Glyph name="bi-play-fill" className="inline-block h-4 w-4 text-[#C5E000]" aria-hidden="true"  />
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
              className="group flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#1F1B16]/10 bg-[#FDFBF7] p-6 transition-colors hover:border-[#1F1B16]/25"
            >
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <h3 className="text-lg font-semibold tracking-[-0.02em] text-[#1F1B16]">
                    Ask a question
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#5E554A]">
                    Ask about chemiosmosis, Kranz anatomy, or Table 11.1 by voice or text.
                  </p>
                </div>
                <div className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0A5C43]">
                  Open tutor
                  <Glyph name="bi-arrow-right" className="inline-block h-4 w-4" aria-hidden="true" />
                </div>
              </div>
            </Link>

            <div className="overflow-hidden rounded-2xl border border-[#1F1B16]/10 bg-[#FDFBF7] p-6">
              <form onSubmit={handleJoinClass} className="space-y-3">
                <label
                  htmlFor="class-invite-input"
                  className="block text-[13px] font-medium text-[#1F1B16]"
                >
                  Classroom code
                </label>
                <div className="flex gap-2">
                  <input
                    id="class-invite-input"
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="EDX-XXXXXX"
                    className="h-9 flex-1 rounded-lg border border-[#1F1B16]/15 bg-white px-3 font-mono text-[13px] text-[#1F1B16] focus:border-[#0A5C43] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-[#0A5C43] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#084A36]"
                  >
                    Join
                  </button>
                </div>
                {enrolMsg && <p className="text-xs font-medium text-[#0A5C43]">{enrolMsg}</p>}
              </form>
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

      {/* Published Courses (Clay Image Card UI) */}
      {courses.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-[#141413]">
            {courses.length === 1 ? "Your Course" : "Your Courses"}
          </h2>
          <div className="space-y-5">
            {courses.map((c, idx) => (
              <ClayCourseCard key={c.id} course={c} index={idx} language="en" />
            ))}
          </div>
        </section>
      )}

      {/* All 10 Sections (NCERT 11.1 – 11.10) — Image-Backed Colored-Frame Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.025em] text-[#141413]">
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
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#1F1B16]/10 bg-[#FDFBF7] transition-colors hover:border-[#1F1B16]/25"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#1F1B16]/10 bg-[#F7F4EE] px-4 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono text-xs font-medium tabular-nums text-[#0A5C43]">
                      {done ? <CheckCircle2 className="h-4 w-4 text-[#0A5C43]" /> : `11.${idx + 1}`}
                    </span>
                    <span className="truncate text-[13px] font-medium text-[#1F1B16]">{art.tag.replace(/^11\.\d+\s+/, "")}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 font-mono text-xs tabular-nums text-[#7B7266]">
                    <span>{art.fig}</span>
                    <span>{les.estimated_minutes} min</span>
                  </div>
                </div>

                <div className="grid flex-1 gap-4 p-4 sm:grid-cols-12">
                  <Link
                    href={`/student/lessons/${les.id}`}
                    className="relative overflow-hidden rounded-xl border border-[#1F1B16]/10 bg-[#F7F4EE] sm:col-span-5"
                  >
                    <img
                      src={art.img}
                      alt={les.title}
                      className="aspect-[16/10] h-full w-full object-cover object-top"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-col justify-between gap-3 sm:col-span-7">
                    <div>
                      <h3 className="text-[15px] font-semibold leading-snug text-[#1F1B16] group-hover:text-[#0A5C43]">
                        <Link href={`/student/lessons/${les.id}`}>{les.title}</Link>
                      </h3>
                      <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#5E554A]">
                        {les.summary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-xs tabular-nums text-[#7B7266]">
                        {pct > 0 ? `${pct}%` : ""}
                      </span>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/student/lessons/${les.id}?mode=practice`}
                          className="rounded-lg border border-[#1F1B16]/15 bg-[#F7F4EE] px-3 py-1.5 text-xs font-medium text-[#1F1B16] transition-colors hover:bg-[#EFE9DF]"
                        >
                          Workbook
                        </Link>
                        <Link
                          href={`/student/lessons/${les.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A5C43] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#084A36]"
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
