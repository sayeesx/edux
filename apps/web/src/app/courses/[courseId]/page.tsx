"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Play,
  ShieldCheck,
} from "@/components/ui/EduxIcons";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { ProtectedContent } from "@/components/ui/ProtectedContent";
import { pickCourseArtwork } from "@/components/courses/ClayCourseCard";

interface LessonItem {
  id: string;
  unit_number?: number;
  title: string;
  title_ml: string;
  summary: string;
  language: "en" | "ml";
  grade: number;
  difficulty: string;
  estimated_minutes: number;
  learning_objectives?: string[];
  scene_count?: number;
  question_count?: number;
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
  learning_objectives: string[];
  verified_facts?: string[];
  lessons: LessonItem[];
}

/**
 * Simple Modern SaaS Course Details Page.
 */
export default function CourseDetailPage() {
  const params = useParams<{ courseId: string }>();
  const router = useRouter();
  const { user } = useAppStore();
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
      <div className="mx-auto max-w-[1160px] rounded-2xl border border-[#EAECEF] bg-white p-8 text-sm text-[#6B7280]">
        Loading course details...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="mx-auto max-w-[1160px] rounded-2xl border border-[#EAECEF] bg-white p-8 text-sm text-[#6B7280]">
        Course not found.{" "}
        <Link href="/courses" className="font-semibold text-[#111827] underline">
          Back to Courses
        </Link>
      </div>
    );
  }

  const isPhoto = /photosynthesis/i.test(course.title_en);
  const isDigestion = /digestion/i.test(course.title_en);
  const { img } = pickCourseArtwork(course.title_en, course.subject_code, 0);
  const firstLesson = course.lessons[0];

  const openLesson = (lessonId: string, mode: "video" | "practice" = "video") => {
    if (!user) {
      router.push("/register");
      return;
    }
    router.push(`/student/lessons/${lessonId}?mode=${mode}`);
  };

  const handlePrimaryStart = () => {
    if (isPhoto) {
      router.push("/student/overview");
      return;
    }
    if (firstLesson) {
      openLesson(firstLesson.id, "video");
    }
  };

  return (
    <ProtectedContent className="mx-auto max-w-[1160px] space-y-6">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B7280] transition-colors hover:text-[#111827]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Back to Courses
        </Link>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full border border-[#EAECEF] bg-white px-3 py-1 font-medium text-[#374151]">
            {course.curriculum_code === "KERALA_STATE" ? "Kerala SCERT" : "CBSE NCERT"} · Class {course.grade}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-1 font-medium text-[#065F46]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified
          </span>
        </div>
      </div>

      {/* Simple Modern SaaS Hero Card */}
      <section className="overflow-hidden rounded-2xl border border-[#EAECEF] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)] sm:p-8">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6B7280]">
              <span className="rounded-md bg-[#F3F4F6] px-2.5 py-1 text-[#111827]">
                {course.subject_name_en}
              </span>
              <span className="rounded-md bg-[#F3F4F6] px-2.5 py-1 text-[#374151]">
                {isDigestion
                  ? "16:9 3D Video Lesson"
                  : isPhoto
                  ? "Documentary Film"
                  : `${course.lesson_count} Interactive Lessons`}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#F3F4F6] px-2.5 py-1 text-[#374151]">
                <Clock className="h-3.5 w-3.5" />
                {course.total_minutes} min
              </span>
            </div>

            <h1 className="text-3xl font-semibold leading-tight tracking-[-0.025em] text-[#111827] sm:text-4xl">
              {course.title_en}
            </h1>

            <p className="max-w-xl text-[15px] leading-relaxed text-[#4B5563]">
              {course.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handlePrimaryStart}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#111827] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>
                  {isPhoto ? "Watch Chapter Film" : isDigestion ? "Watch 3D Short" : "Start Course"}
                </span>
              </button>

              {!isPhoto && firstLesson && (
                <button
                  type="button"
                  onClick={() => openLesson(firstLesson.id, "practice")}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
                >
                  <BookOpen className="h-4 w-4 text-[#6B7280]" />
                  <span>Open Workbook</span>
                </button>
              )}
            </div>
          </div>

          {/* Clean Preview Visual */}
          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="group relative block w-full overflow-hidden rounded-2xl border border-[#EAECEF] bg-[#F5F6F8] text-left"
            >
              <img
                src={img}
                alt={course.title_en}
                className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#111827] shadow-sm">
                <Play className="h-3.5 w-3.5 fill-current" />
                Preview
              </span>
            </button>
          </div>
        </div>

        {/* Compact SaaS Metrics Strip */}
        <div className="mt-7 grid grid-cols-2 gap-3 border-t border-[#F3F4F6] pt-6 sm:grid-cols-4">
          <div className="rounded-xl bg-[#F9FAFB] px-4 py-3">
            <p className="text-[11.5px] font-medium text-[#6B7280]">Lessons</p>
            <p className="mt-0.5 text-lg font-semibold text-[#111827]">
              {isPhoto ? "1 Film" : course.lesson_count}
            </p>
          </div>
          <div className="rounded-xl bg-[#F9FAFB] px-4 py-3">
            <p className="text-[11.5px] font-medium text-[#6B7280]">Duration</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-[#111827]">
              {course.total_minutes} min
            </p>
          </div>
          <div className="rounded-xl bg-[#F9FAFB] px-4 py-3">
            <p className="text-[11.5px] font-medium text-[#6B7280]">Level</p>
            <p className="mt-0.5 text-lg font-semibold text-[#111827]">Class {course.grade}</p>
          </div>
          <div className="rounded-xl bg-[#F9FAFB] px-4 py-3">
            <p className="text-[11.5px] font-medium text-[#6B7280]">Format</p>
            <p className="mt-0.5 text-lg font-semibold text-[#111827]">3D + Quiz</p>
          </div>
        </div>
      </section>

      {/* Main Content Split: Curriculum Lessons List + Learning Outcomes */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Curriculum / All Lessons List */}
        <section className="rounded-2xl border border-[#EAECEF] bg-white lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#F3F4F6] px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#111827]">Course Curriculum</h2>
              <p className="text-xs text-[#6B7280]">
                {isPhoto
                  ? "Complete interactive documentary chapter"
                  : `${course.lessons.length} ${course.lessons.length === 1 ? "lesson" : "lessons"} with 3D visuals and checks`}
              </p>
            </div>
            <span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 font-mono text-xs font-medium text-[#374151]">
              {course.total_minutes} min total
            </span>
          </div>

          <div className="divide-y divide-[#F3F4F6]">
            {isPhoto && (
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[#FAFAFB]">
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#111827] text-white">
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#111827]">
                      Complete Photosynthesis Documentary Film
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#6B7280]">
                      Light reactions, 3D chloroplast ultrastructure, Z-scheme electron transport, ATP synthase, Calvin cycle, and C₄ anatomy in one film.
                    </p>
                  </div>
                </div>
                <Link
                  href="/student/overview"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 text-xs font-medium text-white hover:bg-[#1F2937]"
                >
                  <span>Play Film</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {course.lessons.map((les, idx) => (
              <div
                key={les.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[#FAFAFB]"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] font-mono text-xs font-semibold text-[#374151]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#111827]">{les.title}</h3>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#6B7280]">
                        <Clock className="h-3 w-3" />
                        {les.estimated_minutes} min
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#6B7280]">
                      {les.summary}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openLesson(les.id, "practice")}
                    className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F3F4F6]"
                  >
                    Workbook
                  </button>
                  <button
                    type="button"
                    onClick={() => openLesson(les.id, "video")}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#1F2937]"
                  >
                    <span>Start</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right Column: What You'll Learn */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-[#EAECEF] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#111827]">What you&apos;ll learn</h2>
            <ul className="mt-4 space-y-3">
              {(course.learning_objectives.length > 0
                ? course.learning_objectives.slice(0, 6)
                : [
                    "Visual step-by-step understanding with interactive 3D models",
                    "Synchronized neural narration and pop-in captions",
                    "Instant knowledge checks and replayable chapter notes",
                  ]
              ).map((obj, idx) => (
                <li key={`${obj}-${idx}`} className="flex items-start gap-2.5 text-xs leading-relaxed text-[#4B5563]">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-[#059669]">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </ProtectedContent>
  );
}
