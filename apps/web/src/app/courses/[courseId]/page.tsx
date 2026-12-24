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
      <div className="rounded-[20px] border border-[#E6E3DC] bg-[#FEFDFB] p-8 text-sm text-[#6B6860]">
        Loading course details...
      </div>
    );
  }
  if (!course) {
    return (
      <div className="rounded-[20px] border border-[#E6E3DC] bg-[#FEFDFB] p-8 text-sm text-[#6B6860]">
        Course not found.{" "}
        <Link href="/courses" className="font-semibold text-[#035D44]">
          Back to Courses
        </Link>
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
      {/* Emerald Forest Hero Banner matching EduX Main Landing Page */}
      <section
        className="relative overflow-hidden rounded-[24px] p-7 text-white md:p-10"
        style={{
          background:
            "radial-gradient(circle at 82% 24%, rgba(197,224,0,0.28) 0%, transparent 48%), radial-gradient(circle at 18% 85%, rgba(16,185,129,0.28) 0%, transparent 46%), linear-gradient(135deg, #034533 0%, #035D44 55%, #07382C 100%)",
        }}
      >
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Courses
        </Link>

        <div className="mt-5 flex flex-wrap gap-2">
          <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
            {course.subject_name_en}
          </span>
          <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
            {course.curriculum_code === "KERALA_STATE" ? "Kerala SCERT" : "CBSE"} · Class {course.grade}
          </span>
        </div>

        <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-[1.12] tracking-[-0.03em] sm:text-[40px]">
          {language === "ml" && course.title_ml ? course.title_ml : course.title_en}
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/85">
          {course.description}
        </p>

        <div className="mt-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#C5E000] text-sm font-extrabold text-[#1B1A18]">
            EX
          </span>
          <div>
            <div className="text-sm font-semibold text-white">EduX AI Teacher</div>
            <div className="text-xs text-white/75">
              Natural Bilingual Voice · Interactive 2D &amp; 3D Labs
            </div>
          </div>
        </div>

        {firstLesson && (
          <div className="mt-7">
            <button
              type="button"
              onClick={() => launchLesson(firstLesson.id)}
              className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-[#C5E000] px-6 text-sm font-semibold text-[#1B1A18] shadow-lg transition-transform hover:scale-[1.01] hover:brightness-105"
            >
              <Play className="h-4 w-4 fill-current text-[#1B1A18]" />
              Start the course
            </button>
          </div>
        )}
      </section>

      {/* 4-Column Unified Stats Strip */}
      <section className="grid grid-cols-2 divide-y divide-[#E6E3DC] rounded-[20px] border border-[#E6E3DC] bg-[#FEFDFB] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          {
            icon: Layers,
            title: `${course.lesson_count} ${course.lesson_count === 1 ? "class" : "classes"}`,
            sub: "Interactive visual lessons",
          },
          {
            icon: Clock,
            title: `${course.total_minutes} min`,
            sub: "of guided learning",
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
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4EF] text-[#035D44]">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-semibold text-[#1B1A18]">{stat.title}</div>
                <div className="text-xs text-[#6B6860]">{stat.sub}</div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main 2-Column Content: What You'll Learn + Syllabus | Sticky Start Card */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {course.learning_objectives.length > 0 && (
            <div className="rounded-[20px] border border-[#E6E3DC] bg-[#FEFDFB] p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.02em] text-[#1B1A18]">
                <span className="text-[#035D44]">◎</span> What you&apos;ll learn
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {course.learning_objectives.map((obj) => (
                  <div key={obj} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[#1B1A18]">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-[#035D44]" />
                    <span>{obj}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Classes / Curriculum List */}
          <div className="rounded-[20px] border border-[#E6E3DC] bg-[#FEFDFB] p-6">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#1B1A18]">
              Classes in this course
            </h2>
            <div className="mt-4 divide-y divide-[#ECE9E2]">
              {course.lessons.map((les, idx) => (
                <button
                  key={les.id}
                  type="button"
                  onClick={() => launchLesson(les.id)}
                  className="group flex w-full items-center justify-between gap-4 py-3.5 text-left transition-colors hover:bg-[#F4F3F0] sm:rounded-xl sm:px-3"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E6F4EF] text-xs font-bold text-[#035D44] group-hover:bg-[#035D44] group-hover:text-white">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#1B1A18] group-hover:text-[#035D44]">
                        {language === "ml" && les.title_ml ? les.title_ml : les.title}
                      </div>
                      <div className="truncate text-xs text-[#6B6860]">{les.summary}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-xs text-[#6B6860]">{les.estimated_minutes} min</span>
                    <Play className="h-4 w-4 text-[#035D44]" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Right Action Card */}
        <aside className="rounded-[20px] border border-[#E6E3DC] bg-[#FEFDFB] p-6 lg:sticky lg:top-6 lg:col-span-4">
          <h3 className="text-lg font-semibold tracking-[-0.02em] text-[#1B1A18]">
            Start learning today
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6B6860]">
            Short interactive classes at your own pace. Tap any diagram to zoom in, or ask the AI
            tutor anytime.
          </p>
          {firstLesson && (
            <button
              type="button"
              onClick={() => launchLesson(firstLesson.id)}
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#035D44] text-sm font-semibold text-white shadow-sm hover:bg-[#024B37]"
            >
              <Play className="h-4 w-4 fill-current" />
              Start the course
            </button>
          )}

          <div className="mt-6 border-t border-[#ECE9E2] pt-5">
            <div className="text-xs font-semibold text-[#1B1A18]">This course includes</div>
            <ul className="mt-3 space-y-2.5 text-xs text-[#6B6860]">
              <li className="flex items-center gap-2">
                <Play className="h-3.5 w-3.5 text-[#035D44]" />
                {course.lesson_count} interactive visual classes
              </li>
              <li className="flex items-center gap-2">
                <Volume2 className="h-3.5 w-3.5 text-[#035D44]" />
                Natural Indian English &amp; മലയാളം voice
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#035D44]" />
                Interactive 2D diagrams, 3D labs &amp; live AI tutor
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
