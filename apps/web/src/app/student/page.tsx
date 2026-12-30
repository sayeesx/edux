"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Box,
  ChevronRight,
  Play,
  SlidersHorizontal,
  Glyph,
} from "@/components/ui/EduxIcons";
import { apiFetch } from "@/lib/api";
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

export default function StudentDashboardPage() {
  const router = useRouter();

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

  const q = searchQuery.trim().toLowerCase();
  const visibleCourses = courses.filter((c) => {
    if (!q) return true;
    return (
      c.title_en.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.lessons.some((l) => l.title.toLowerCase().includes(q))
    );
  });

  const startLessonId = dashboard?.continue_learning[0]?.lesson_id ?? lessons[0]?.id ?? null;

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E6E4DF] bg-[#FAF9F6] p-10">
        <EduxPageLoader size={56} label="Preparing your learning studio..." />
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
              Welcome back{dashboard?.student_name ? `, ${dashboard.student_name}` : ""}
            </p>
            <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-[-0.025em] text-[#1F1B16] sm:text-[32px]">
              Your Learning Studio
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              <Glyph
                name="bi-search"
                className="pointer-events-none absolute left-3 top-1/2 inline-block h-4 w-4 -translate-y-1/2 text-[#7B7266]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses"
                aria-label="Search courses"
                className="h-9 w-full rounded-lg border border-[#1F1B16]/10 bg-[#FDFBF7] pl-9 pr-3 text-[13px] text-[#1F1B16] placeholder:text-[#7B7266] focus:border-[#1F1B16]/35 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Asymmetric Bento Hero Grid: Single Unified Photosynthesis Chapter Video + Tutor & Join Class */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="flex flex-col overflow-hidden rounded-[22px] bg-[#035D44] p-[5px] lg:col-span-7">
            <div className="flex items-start justify-between gap-3 px-4 pb-3.5 pt-3.5 text-white">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-white/85">
                  NCERT Class XI Biology · Complete Chapter Video
                </div>
                <h2 className="mt-0.5 text-[21px] font-semibold leading-snug tracking-[-0.025em] sm:text-[24px]">
                  Photosynthesis in Higher Plants
                </h2>
              </div>
              <Link
                href="/student/overview"
                aria-label="Open complete Photosynthesis chapter video"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#141413] transition-colors hover:bg-[#F5F4F0]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4 rounded-[17px] bg-white p-4">
              <Link
                href="/student/overview"
                data-testid="hero-start-photosynthesis-btn"
                className="group relative overflow-hidden rounded-[14px]"
              >
                <img
                  src="/images/photosynthesis/people/ch01-botanist-student-field.jpg"
                  alt="Photosynthesis in Higher Plants — complete interactive chapter video"
                  className="aspect-[16/9] w-full object-cover object-top"
                />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#141413]/90 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                  <Play className="h-3.5 w-3.5 fill-current text-[#C5E000]" aria-hidden="true" />
                  Play Complete Chapter Video
                </span>
              </Link>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6860]">
                <span>
                  Solar water-splitting, 3D chloroplast &amp; ATP turbine, Calvin cycle, C₄ Kranz anatomy, and Blackman&apos;s law in one continuous interactive chapter video.
                </span>
              </div>
            </div>
          </div>

          {/* Right Stacked Cards: Course Catalog + Classroom Code */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            <Link
              href="/courses"
              className="group flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#1F1B16]/10 bg-[#FDFBF7] p-6 transition-colors hover:border-[#1F1B16]/25"
            >
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <h3 className="text-lg font-semibold tracking-[-0.02em] text-[#1F1B16]">
                    Explore All Courses
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#5E554A]">
                    Browse interactive 3D lessons, educational documentaries, and hands-on practice labs.
                  </p>
                </div>
                <div className="mt-6 inline-flex items-center gap-1 text-[13px] font-medium text-[#0A5C43]">
                  Browse courses
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
            </Link>

            <div className="overflow-hidden rounded-2xl border border-[#1F1B16]/10 bg-[#FDFBF7] p-6">
              <form onSubmit={handleJoinClass} className="space-y-3">
                <label
                  htmlFor="class-invite-input"
                  className="block text-[13px] font-medium text-[#1F1B16]"
                >
                  Join a classroom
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

      {/* Expandable 3D Lab + Tutor */}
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

      {/* Published Courses */}
      {visibleCourses.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold tracking-tight text-[#141413]">
            {visibleCourses.length === 1 ? "Your Course" : "Your Courses"}
          </h2>
          <div className="space-y-5">
            {visibleCourses.map((c, idx) => (
              <ClayCourseCard key={c.id} course={c} index={idx} language="en" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
