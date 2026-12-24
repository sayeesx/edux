"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart2,
  Check,
  Clock,
  Globe,
  Layers,
  Play,
  Sparkles,
  Volume2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";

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
  learning_objectives: string[];
  lessons: Array<{
    id: string;
    title: string;
    title_ml: string;
    summary: string;
    language: "en" | "ml";
    grade: number;
    difficulty: string;
    estimated_minutes: number;
  }>;
}

export default function CourseDetailPage() {
  const params = useParams<{ courseId: string }>();
  const router = useRouter();
  const { user, language } = useAppStore();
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
      <div className="rounded-2xl border border-[#0F172A]/[0.08] bg-white p-8 text-sm text-[#5D6378]">
        Loading course details...
      </div>
    );
  }
  if (!course) {
    return (
      <div className="rounded-2xl border border-[#0F172A]/[0.08] bg-white p-8 text-sm text-[#5D6378]">
        Course not found. <Link href="/courses" className="font-semibold text-[#5B4CF0]">Back to Courses</Link>
      </div>
    );
  }

  const firstLesson = course.lessons[0];
  const launchLesson = (lessonId: string) => {
    if (!user) {
      router.push("/register");
      return;
    }
    router.push(`/student/lessons/${lessonId}`);
  };

  const isMl = course.lessons.some((l) => l.language === "ml");

  return (
    <div className="space-y-6">
      {/* Eduzere-Style Rounded Course Hero Banner */}
      <section
        className="relative overflow-hidden rounded-[22px] p-7 text-white md:p-10"
        style={{
          background:
            "radial-gradient(circle at 82% 28%, rgba(91,76,240,0.58) 0%, transparent 50%), radial-gradient(circle at 18% 85%, rgba(14,116,144,0.45) 0%, transparent 48%), linear-gradient(135deg, #131636 0%, #1B184B 55%, #0F142B 100%)",
        }}
      >
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Courses
        </Link>

        <div className="mt-5 flex flex-wrap gap-2">
          <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
            {course.subject_name_en}
          </span>
          <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
            {course.curriculum_code === "KERALA_STATE" ? "Kerala SCERT" : "CBSE"} · Class {course.grade}
          </span>
        </div>

        <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-[1.12] tracking-[-0.03em] sm:text-[40px]">
          {language === "ml" && course.title_ml ? course.title_ml : course.title_en}
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/80">
          {course.description}
        </p>

        <div className="mt-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#5B4CF0] text-sm font-bold text-white">
            EX
          </span>
          <div>
            <div className="text-sm font-semibold text-white">EduX AI Teacher</div>
            <div className="text-xs text-white/65">
              Indic Tiny TTS · Interactive 2D/3D Labs
            </div>
          </div>
        </div>

        {firstLesson && (
          <div className="mt-7">
            <button
              type="button"
              onClick={() => launchLesson(firstLesson.id)}
              className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-white px-6 text-sm font-semibold text-[#101426] shadow-lg transition-transform hover:scale-[1.01] hover:bg-slate-50"
            >
              <Play className="h-4 w-4 fill-current text-[#101426]" />
              Start the course
            </button>
          </div>
        )}
      </section>

      {/* 4-Column Unified Stats Strip */}
      <section className="grid grid-cols-2 divide-y divide-[#0F172A]/[0.07] rounded-[16px] border border-[#0F172A]/[0.09] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          {
            icon: Layers,
            title: `${course.lesson_count} ${course.lesson_count === 1 ? "class" : "classes"}`,
            sub: "Interactive scenes",
          },
          {
            icon: Clock,
            title: `${course.total_minutes} min`,
            sub: "of interactive video",
          },
          {
            icon: BarChart2,
            title: `Class ${course.grade}`,
            sub: course.curriculum_code === "KERALA_STATE" ? "Kerala SCERT" : "CBSE NCERT",
          },
          {
            icon: Globe,
            title: isMl ? "മലയാളം" : "English",
            sub: "EN ↔ മലയാളം live voice",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className="flex items-center gap-3.5 px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5B4CF0]/[0.09] text-[#5B4CF0]">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-semibold text-[#101426]">{stat.title}</div>
                <div className="text-xs text-[#5D6378]">{stat.sub}</div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main 2-Column Content: What You'll Learn + Syllabus | Sticky Start Card */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {course.learning_objectives.length > 0 && (
            <div className="rounded-[18px] border border-[#0F172A]/[0.09] bg-white p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.02em] text-[#101426]">
                <span className="text-[#5B4CF0]">◎</span> What you&apos;ll learn
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {course.learning_objectives.map((obj) => (
                  <div key={obj} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[#101426]">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{obj}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Classes / Curriculum List */}
          <div className="rounded-[18px] border border-[#0F172A]/[0.09] bg-white p-6">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#101426]">
              Classes in this course
            </h2>
            <div className="mt-4 divide-y divide-[#0F172A]/[0.07]">
              {course.lessons.map((les, idx) => (
                <button
                  key={les.id}
                  type="button"
                  onClick={() => launchLesson(les.id)}
                  className="group flex w-full items-center justify-between gap-4 py-3.5 text-left transition-colors hover:bg-[#F5F6FA] sm:px-3 sm:rounded-xl"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#5B4CF0]/[0.10] text-xs font-bold text-[#5B4CF0] group-hover:bg-[#5B4CF0] group-hover:text-white">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#101426] group-hover:text-[#5B4CF0]">
                        {language === "ml" && les.title_ml ? les.title_ml : les.title}
                      </div>
                      <div className="truncate text-xs text-[#5D6378]">{les.summary}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-xs text-[#5D6378]">{les.estimated_minutes} min</span>
                    <Play className="h-4 w-4 text-[#5B4CF0]" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Right Action Card */}
        <aside className="rounded-[18px] border border-[#0F172A]/[0.09] bg-white p-6 lg:sticky lg:top-6 lg:col-span-4">
          <h3 className="text-lg font-semibold tracking-[-0.02em] text-[#101426]">
            Start learning today
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#5D6378]">
            Short interactive video classes at your own pace. Tap any diagram to zoom in, or ask the AI tutor anytime.
          </p>
          {firstLesson && (
            <button
              type="button"
              onClick={() => launchLesson(firstLesson.id)}
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#5B4CF0] text-sm font-semibold text-white shadow-sm hover:bg-[#4B3CE0]"
            >
              <Play className="h-4 w-4 fill-current" />
              Start the course
            </button>
          )}

          <div className="mt-6 border-t border-[#0F172A]/[0.07] pt-5">
            <div className="text-xs font-semibold text-[#101426]">This course includes</div>
            <ul className="mt-3 space-y-2.5 text-xs text-[#5D6378]">
              <li className="flex items-center gap-2">
                <Play className="h-3.5 w-3.5 text-[#5B4CF0]" />
                {course.lesson_count} interactive video-style classes
              </li>
              <li className="flex items-center gap-2">
                <Volume2 className="h-3.5 w-3.5 text-[#5B4CF0]" />
                Local Indic Tiny TTS (Indian English &amp; മലയാളം)
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#5B4CF0]" />
                Interactive 2D physics, 3D labs &amp; live AI tutor
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
