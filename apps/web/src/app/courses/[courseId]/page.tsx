"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  FileText,
  Play,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { ProtectedContent } from "@/components/ui/ProtectedContent";

interface LessonItem {
  id: string;
  unit_number?: number;
  title: string;
  title_ml: string;
  summary: string;
  language: "en" | "ml";
  grade: number;
  difficulty: string;
  bloom_level?: string;
  estimated_minutes: number;
  learning_objectives?: string[];
  scene_count?: number;
  question_count?: number;
  drill_count?: number;
  scenes_preview?: Array<{ title: string; scene_type: string }>;
}

interface CourseDetailData {
  id: string;
  curriculum_code: string;
  subject_code: string;
  subject_name_en: string;
  subject_name_ml: string;
  grade: number;
  title_en: string;
  title_ml: string;
  description: string;
  lesson_count: number;
  total_minutes: number;
  total_questions?: number;
  total_drills?: number;
  learning_objectives: string[];
  verified_facts?: string[];
  lessons: LessonItem[];
}

/**
 * EduX Original Editorial Textbook Monograph & Syllabus Page.
 * Warm archival paper surface, deep forest ink, numbered chapters, verified curriculum axioms,
 * full English / Malayalam switching, and non-copyable protected content.
 */
export default function CourseDetailPage() {
  const params = useParams<{ courseId: string }>();
  const router = useRouter();
  const { user, language } = useAppStore();
  const isMl = language === "ml";
  const [course, setCourse] = useState<CourseDetailData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.courseId) return;
    void apiFetch<{ course: CourseDetailData }>(`/api/v1/catalog/courses/${params.courseId}`)
      .then((res) => setCourse(res.course))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [params?.courseId]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-8 text-sm text-[#6B6860]">
        {isMl ? "പാഠ്യപദ്ധതി ലോഡ് ചെയ്യുന്നു..." : "Loading course syllabus..."}
      </div>
    );
  }
  if (!course) {
    return (
      <div className="rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-8 text-sm text-[#6B6860]">
        {isMl ? "കോഴ്സ് കണ്ടെത്താനായില്ല." : "Course not found."}{" "}
        <Link href="/courses" className="font-semibold text-[#184E3B] underline">
          {isMl ? "കോഴ്സുകളിലേക്ക് മടങ്ങുക" : "Back to Course Library"}
        </Link>
      </div>
    );
  }

  const firstLesson = course.lessons[0];
  const openLesson = (lessonId: string, mode: "video" | "practice" = "video") => {
    if (!user) {
      router.push("/register");
      return;
    }
    router.push(`/student/lessons/${lessonId}?mode=${mode}`);
  };

  const title = isMl && course.title_ml ? course.title_ml : course.title_en;
  const subjectName = isMl && course.subject_name_ml ? course.subject_name_ml : course.subject_name_en;
  const boardName = course.curriculum_code === "KERALA_STATE" ? "Kerala SCERT" : "CBSE NCERT";

  return (
    <ProtectedContent className="space-y-8">
      {/* Archival Monograph Header */}
      <section className="rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE8DF] pb-4">
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#575550] hover:text-[#161816]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isMl ? "എല്ലാ കോഴ്സുകളും" : "Course Library"}
          </Link>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#184E3B]">
            <span className="rounded-md bg-[#EEF4F0] px-2.5 py-1">
              {boardName} · {isMl ? `ക്ലാസ് ${course.grade}` : `Class ${course.grade}`}
            </span>
            <span className="rounded-md bg-[#F4F1EA] px-2.5 py-1 text-[#575550]">{subjectName}</span>
          </div>
        </div>

        <div className="mt-6 grid items-end gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <h1 className="text-2xl font-bold leading-[1.15] tracking-[-0.03em] text-[#161816] sm:text-4xl">
              {title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#575550]">{course.description}</p>
          </div>

          {firstLesson && (
            <div className="flex flex-wrap gap-2.5 lg:col-span-4 lg:justify-end">
              <button
                type="button"
                data-testid="start-course-lesson-btn"
                onClick={() => openLesson(firstLesson.id, "video")}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#14241E] px-5 text-sm font-semibold text-white hover:bg-[#1E352D]"
              >
                <Play className="h-4 w-4 fill-current" />
                {isMl ? "അധ്യായം 1 ആരംഭിക്കുക" : "Begin Chapter 1"}
              </button>
              <button
                type="button"
                onClick={() => openLesson(firstLesson.id, "practice")}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D4CFC4] bg-white px-4 text-sm font-semibold text-[#161816] hover:bg-[#F4F1EA]"
              >
                <FileText className="h-4 w-4 text-[#184E3B]" />
                {isMl ? "വർക്ക്ബുക്ക്" : "Workbook"}
              </button>
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#ECE8DF] pt-5 sm:grid-cols-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A756B]">
              {isMl ? "അധ്യായങ്ങൾ" : "Chapters"}
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#161816]">
              {course.lesson_count}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A756B]">
              {isMl ? "പഠന സമയം" : "Study Time"}
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#161816]">
              {course.total_minutes} {isMl ? "മിനിറ്റ്" : "min"}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A756B]">
              {isMl ? "പരിശീലന ചോദ്യങ്ങൾ" : "Exercises"}
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#161816]">
              {course.total_drills ?? course.total_questions ?? 0}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A756B]">
              {isMl ? "ഭാഷാ പിന്തുണ" : "Voice & Text"}
            </div>
            <div className="mt-0.5 text-sm font-bold text-[#184E3B]">English &amp; മലയാളം</div>
          </div>
        </div>
      </section>

      {/* Two-Column Editorial Layout: Chapter Syllabus + Course Reference Notes */}
      <div className="grid items-start gap-7 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Numbered Chapter Table of Contents */}
          <div className="rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-6">
            <h2 className="text-base font-bold tracking-tight text-[#161816]">
              {isMl ? "അധ്യായങ്ങളുടെ പട്ടിക" : "Chapters & Syllabus"}
            </h2>
            <div className="mt-4 divide-y divide-[#ECE8DF]">
              {course.lessons.map((les, idx) => (
                <div key={les.id} className="py-5 first:pt-2 last:pb-1">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      <span className="mt-0.5 font-mono text-sm font-bold text-[#184E3B]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[#161816]">
                          {isMl && les.title_ml ? les.title_ml : les.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#575550]">{les.summary}</p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#7A756B]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {les.estimated_minutes} {isMl ? "മിനിറ്റ്" : "min"}
                          </span>
                          <span>·</span>
                          <span>
                            {les.scene_count ?? 4} {isMl ? "ഭാഗങ്ങൾ" : "sections"}
                          </span>
                          <span>·</span>
                          <span>
                            {les.drill_count ?? les.question_count ?? 2} {isMl ? "ചോദ്യങ്ങൾ" : "exercises"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openLesson(les.id, "video")}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#14241E] px-3.5 text-xs font-semibold text-white hover:bg-[#1E352D]"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        {isMl ? "പഠിക്കുക" : "Open Lesson"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openLesson(les.id, "practice")}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4CFC4] bg-white px-3 text-xs font-semibold text-[#161816] hover:bg-[#F4F1EA]"
                      >
                        {isMl ? "പരിശീലനം" : "Workbook"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Learning Outcomes */}
          {course.learning_objectives.length > 0 && (
            <div className="rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-6">
              <h2 className="text-base font-bold tracking-tight text-[#161816]">
                {isMl ? "പഠന ലക്ഷ്യങ്ങൾ" : "Learning Objectives"}
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {course.learning_objectives.map((obj) => (
                  <li key={obj} className="flex items-start gap-2.5 text-xs leading-relaxed text-[#3F3E3A]">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#184E3B]" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right Reference Margin Sheet */}
        <aside className="space-y-4 lg:sticky lg:top-6 lg:col-span-4">
          {course.verified_facts && course.verified_facts.length > 0 && (
            <div className="rounded-2xl border border-[#DFDBD2] bg-[#F4F1EA] p-5">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-[#184E3B]">
                <ShieldCheck className="h-4 w-4" />
                {isMl ? "അംഗീകൃത പാഠ്യവസ്തുതകൾ" : "Verified Curriculum Reference"}
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#3F3E3A]">
                {course.verified_facts.map((fact) => (
                  <li key={fact} className="border-l-2 border-[#184E3B]/40 pl-3">
                    {fact}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-5 text-xs text-[#575550]">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <Volume2 className="h-4 w-4 text-[#184E3B]" />
                <span>
                  {isMl
                    ? "മലയാളം & ഇംഗ്ലീഷ് നാച്ചുറൽ വോയ്സ് നറേഷൻ"
                    : "Bilingual English & Malayalam neural voice narration"}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 text-[#184E3B]" />
                <span>
                  {isMl
                    ? "കൃത്യമായ 2D ശാസ്ത്ര-ഗണിത ഡയഗ്രമുകൾ"
                    : "Scientifically accurate 2D diagrams & guided exercises"}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </ProtectedContent>
  );
}
