"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Box,
  CheckCircle2,
  Clock,
  Play,
  Sparkles,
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
  { frame: "#057A4B", img: "/images/dashboard/course-science.jpg", tag: "3D Living Plant" },
  { frame: "#0284C7", img: "/images/landing/pillar-interactive.jpg", tag: "Water Journey 3D" },
  { frame: "#15803D", img: "/images/landing/bento-3dlab.jpg", tag: "Inside a Leaf 3D" },
  { frame: "#0D9488", img: "/images/dashboard/course-science.jpg", tag: "3D Chloroplast" },
  { frame: "#D97706", img: "/images/landing/pillar-courses.jpg", tag: "Sunlight Colors Lab" },
  { frame: "#0F766E", img: "/images/landing/pillar-connected.jpg", tag: "3D Stomata Pores" },
  { frame: "#6E2CF4", img: "/images/landing/bento-3dlab.jpg", tag: "Light + Calvin Stages" },
  { frame: "#9C3D0E", img: "/images/dashboard/mastery-badge.jpg", tag: "How Sugar Helps Plants" },
  { frame: "#0052CC", img: "/images/landing/pillar-studio.jpg", tag: "4-Factor Plant Lab" },
  { frame: "#184E3B", img: "/images/dashboard/course-science.jpg", tag: "Full Plant Journey" },
];

export default function StudentDashboardPage() {
  const router = useRouter();
  const { user, language } = useAppStore();
  const isMl = language === "ml";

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
    return `${les.title} ${les.title_ml} ${les.summary}`.toLowerCase().includes(q);
  });

  const resumeItem = dashboard?.continue_learning[0] ?? null;
  const startLessonId = resumeItem?.lesson_id ?? lessons[0]?.id ?? null;

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E6E4DF] bg-[#FAF9F6] p-10">
        <EduxPageLoader
          size={56}
          label={isMl ? "പാഠം തയ്യാറാക്കുന്നു..." : "Getting your plant adventure ready..."}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="photosynthesis-student-dashboard">
      {/* Greeting + Search Bar */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[12.5px] font-medium text-[#7A7872]">
              {dashboard?.student_name ?? user?.display_name ?? "Explorer"} ·{" "}
              {isMl ? "സസ്യ ജീവശാസ്ത്ര കോഴ്സ്" : "Interactive Plant Biology"}
            </p>
            <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-[-0.03em] text-[#141413] sm:text-[32px]">
              {isMl
                ? "പ്രകാശസംശ്ലേഷണം: സസ്യങ്ങളുടെ രഹസ്യജീവിതം"
                : "Photosynthesis: The Secret Life of Plants"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBotanicalLab((s) => !s)}
              data-testid="toggle-3d-botanical-lab-btn"
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                showBotanicalLab
                  ? "border-[#057A4B] bg-[#ECFDF5] text-[#057A4B]"
                  : "border-[#E6E4DF] bg-white text-[#3F3E3A] hover:bg-[#FAF9F6]"
              }`}
            >
              <Box className="h-3.5 w-3.5 text-[#057A4B]" />
              {showBotanicalLab
                ? isMl
                  ? "3D ലാബ് മറയ്ക്കുക"
                  : "Hide 3D Plant Lab"
                : isMl
                ? "3D സസ്യ ലാബ്"
                : "Open 3D Plant Lab"}
            </button>

            <div className="relative w-full sm:w-64">
              <i
                className="bi bi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#7A7872]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isMl ? "അധ്യായങ്ങൾ തിരയുക..." : "Search chapters..."}
                aria-label="Search Photosynthesis chapters"
                className="h-9 w-full rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] pl-8 pr-3 text-xs text-[#141413] placeholder:text-[#8A8882] focus:border-[#141413] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Restored Asymmetric Image Bento Hero Grid */}
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left Featured Course Card with Glossy Image */}
          <div className="flex flex-col overflow-hidden rounded-[22px] bg-[#057A4B] p-[5px] lg:col-span-7">
            <div className="flex items-start justify-between gap-3 px-4 pb-3.5 pt-3.5 text-white">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-white/85">
                  {resumeItem
                    ? isMl
                      ? "തുടർന്ന് പഠിക്കാം"
                      : "Keep exploring"
                    : isMl
                    ? "ആരംഭിക്കാം"
                    : "Start your plant adventure"}
                </div>
                <h2 className="mt-0.5 text-[21px] font-bold leading-snug tracking-[-0.025em] sm:text-[24px]">
                  {resumeItem
                    ? isMl && resumeItem.title_ml
                      ? resumeItem.title_ml
                      : resumeItem.title
                    : isMl
                    ? "അധ്യായം 01: ജീവനുള്ള സസ്യത്തെ പരിചയപ്പെടാം"
                    : "Chapter 01: Meet the Living Plant"}
                </h2>
              </div>
              {startLessonId && (
                <Link
                  href={`/student/lessons/${startLessonId}`}
                  aria-label="Open featured chapter"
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
                  alt="Photosynthesis: The Secret Life of Plants"
                  className="aspect-[16/9] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#141413]/90 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
                  <i className="bi bi-play-fill text-[#C5E000]" aria-hidden="true" />
                  {resumeItem
                    ? isMl
                      ? `തുടരുക (${resumeItem.completion_pct}%)`
                      : `Resume (${resumeItem.completion_pct}%)`
                    : isMl
                    ? "ക്ലാസ് തുടങ്ങുക"
                    : "Start Chapter 01"}
                </span>
              </Link>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6860]">
                <span>
                  {isMl
                    ? "സസ്യങ്ങൾ സൂര്യപ്രകാശവും വെള്ളവും വായുവും കൊണ്ട് എങ്ങനെ ആഹാരം ഉണ്ടാക്കുന്നു എന്ന് 3D-യിൽ കാണാം."
                    : "See how plants turn sunlight, water, and air into food with fun 3D models and hands-on labs."}
                </span>
                <span className="font-mono font-semibold text-[#141413]">
                  {dashboard?.completed_lessons_count ?? 0} / {lessons.length || 10}{" "}
                  {isMl ? "പൂർത്തിയായി" : "done"}
                </span>
              </div>
            </div>
          </div>

          {/* Right Stacked Cards: Ask AI Teacher + Course Card Preview */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            <Link
              href="/ask"
              className="group flex flex-1 flex-col overflow-hidden rounded-[22px] bg-[#C8007B] p-[5px] transition-transform hover:-translate-y-0.5"
            >
              <div className="flex flex-1 flex-col justify-between rounded-[17px] bg-white p-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8007B]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C8007B]" />
                    {isMl ? "AI ജീവശാസ്ത്ര അധ്യാപകൻ" : "AI Plant Teacher"}
                  </div>
                  <h3 className="mt-1.5 text-xl font-bold tracking-tight text-[#141413]">
                    {isMl ? "സംശയങ്ങൾ ചോദിക്കൂ" : "Ask your AI Teacher anything"}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#575550]">
                    {isMl
                      ? "ലളിതമായ മലയാളത്തിലോ ഇംഗ്ലീഷിലോ ചോദ്യങ്ങൾ ചോദിക്കാം, 3D ചിത്രങ്ങൾ കാണാം."
                      : "Stuck on a word or curious why leaves are green? Ask by voice or text for a simple answer."}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#C8007B]">
                  {isMl ? "ചോദിച്ചു തുടങ്ങുക" : "Open AI Teacher"}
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
                    {isMl ? "ക്ലാസ്സ് കോഡ് ചേർക്കുക" : "Have a Classroom Code?"}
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
                      {isMl ? "ചേരുക" : "Join"}
                    </button>
                  </div>
                  {enrolMsg && <p className="text-[11px] font-semibold text-[#057A4B]">{enrolMsg}</p>}
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Expandable 3D Botanical Lab + AI Teacher */}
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
          <h2 className="text-lg font-bold tracking-tight text-[#141413]">
            {isMl ? "നിങ്ങളുടെ കോഴ്സ്" : "Your Course"}
          </h2>
          <ClayCourseCard course={course} index={0} language={language} />
        </section>
      )}

      {/* All 10 Chapters — Image-Backed Colored-Frame Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold tracking-[-0.025em] text-[#141413]">
              {isMl ? "എല്ലാ 10 അധ്യായങ്ങളും" : "All 10 Chapters"}
            </h2>
            <p className="text-xs text-[#6B6860]">
              {isMl
                ? "ഓരോ അധ്യായത്തിലും 3D മാതൃകകളും ലളിതമായ പരീക്ഷണങ്ങളും ഉണ്ട്."
                : "Explore one chapter at a time with 3D plant models, animations, and fun quizzes."}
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
                      <h3 className="text-[15px] font-bold leading-snug text-[#141413] group-hover:text-[#057A4B]">
                        <Link href={`/student/lessons/${les.id}`}>
                          {isMl && les.title_ml ? les.title_ml : les.title}
                        </Link>
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#575550]">
                        {les.summary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B6860]">
                        <Sparkles className="h-3 w-3 text-[#057A4B]" />
                        {pct > 0 ? `${pct}% done` : "3D · Lab · Quiz"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/student/lessons/${les.id}?mode=practice`}
                          className="rounded-lg border border-[#E2E0DA] bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] font-semibold text-[#141413] hover:bg-[#F0EFEA]"
                        >
                          {isMl ? "പരിശീലനം" : "Workbook"}
                        </Link>
                        <Link
                          href={`/student/lessons/${les.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#141413] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#2A2A28]"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          {pct > 0 && !done
                            ? isMl
                              ? "തുടരുക"
                              : "Resume"
                            : isMl
                            ? "പഠിക്കുക"
                            : "Explore"}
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
