"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Layers, Play, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { CourseThumbnail } from "@/components/courses/CourseThumbnail";

interface PublicCourse {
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
  lessons: Array<{
    id: string;
    title: string;
    title_ml: string;
    language: "en" | "ml";
    estimated_minutes: number;
  }>;
}

function timeGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function HomePage() {
  const router = useRouter();
  const { user, language } = useAppStore();
  const [courses, setCourses] = useState<PublicCourse[]>([]);

  useEffect(() => {
    void apiFetch<{ courses: PublicCourse[] }>("/api/v1/catalog/courses")
      .then((res) => setCourses(res.courses))
      .catch(() => undefined);
  }, []);

  const featured = useMemo(() => {
    return (
      courses.find((c) => c.title_en.toLowerCase().includes("fractions")) ?? courses[0] ?? null
    );
  }, [courses]);

  const startFeatured = () => {
    if (!featured) {
      router.push("/courses");
      return;
    }
    if (user && featured.lessons[0]) {
      router.push(`/student/lessons/${featured.lessons[0].id}`);
    } else {
      router.push(`/courses/${featured.id}`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Greeting Header (Exact Eduzere hierarchy, Geist typography) */}
      <div>
        <div className="text-[13px] font-medium text-[#5D6378]">{timeGreeting()}</div>
        <h1 className="mt-0.5 text-[28px] font-semibold tracking-[-0.03em] text-[#101426]">
          {user ? `Welcome back, ${user.display_name.split(" ")[0]}` : "Welcome to EduX"}
        </h1>
      </div>

      {/* Featured Horizontal START LEARNING Split Card */}
      {featured && (
        <section
          data-testid="home-featured-card"
          className="grid overflow-hidden rounded-[20px] border border-[#0F172A]/[0.09] bg-white shadow-[0_6px_24px_rgba(16,20,38,0.05)] md:grid-cols-12"
        >
          <div className="relative min-h-[190px] md:col-span-5">
            <div className="h-full">
              <CourseThumbnail
                title={featured.title_en}
                subjectCode={featured.subject_code}
                curriculumCode={featured.curriculum_code}
                grade={featured.grade}
                language={featured.lessons[0]?.language}
                eduzereStyle
              />
            </div>
            <button
              type="button"
              aria-label="Start featured course"
              onClick={startFeatured}
              className="absolute bottom-4 left-4 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#5B4CF0] shadow-lg transition-transform hover:scale-105"
            >
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </button>
          </div>

          <div className="flex flex-col justify-between p-6 md:col-span-7 md:p-7">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5B4CF0]">
                START LEARNING
              </div>
              <h2 className="mt-1.5 text-[20px] font-semibold tracking-[-0.025em] text-[#101426]">
                {language === "ml" && featured.title_ml ? featured.title_ml : featured.title_en}
              </h2>
              <p className="mt-1 text-[13.5px] text-[#5D6378]">
                {featured.lessons[0]
                  ? `Class 1: ${
                      language === "ml" && featured.lessons[0].title_ml
                        ? featured.lessons[0].title_ml
                        : featured.lessons[0].title
                    }`
                  : featured.description}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-[180px] flex-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEEF5]">
                  <div className="h-full w-0 rounded-full bg-[#5B4CF0]" />
                </div>
                <div className="mt-2 text-xs text-[#5D6378]">
                  0 of {featured.lesson_count} {featured.lesson_count === 1 ? "class" : "classes"} done
                </div>
              </div>
              <button
                type="button"
                onClick={startFeatured}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#5B4CF0] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#4B3CE0]"
              >
                Start
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Courses Section (3-Column Eduzere Clean Cards) */}
      <section className="space-y-4" data-testid="home-courses-catalog">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#101426]">Courses</h2>
          <Link href="/courses" className="text-xs font-semibold text-[#5B4CF0] hover:underline">
            See all
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((co) => (
            <Link
              key={co.id}
              href={`/courses/${co.id}`}
              data-testid={`home-course-card-${co.id}`}
              className="group flex flex-col overflow-hidden rounded-[16px] border border-[#0F172A]/[0.09] bg-white transition-all hover:-translate-y-0.5 hover:border-[#5B4CF0]/35 hover:shadow-[0_10px_28px_rgba(16,20,38,0.06)]"
            >
              <CourseThumbnail
                title={co.title_en}
                subjectCode={co.subject_code}
                curriculumCode={co.curriculum_code}
                grade={co.grade}
                language={co.lessons[0]?.language}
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

                <div className="mt-5 flex items-center justify-between pt-2 text-[12px] text-[#5D6378]">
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
                  <span className="rounded-md bg-[#F0F2F7] px-2.5 py-1 text-[11px] font-medium text-[#101426]">
                    Class {co.grade}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Bottom Ask AI Callout Card (Matches Eduzere "Stuck on something?") */}
      <Link
        href="/ask"
        className="flex items-center justify-between gap-4 rounded-[16px] border border-[#0F172A]/[0.09] bg-white p-5 transition-all hover:border-[#5B4CF0]/40 hover:shadow-sm"
      >
        <div className="flex items-center gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5B4CF0]/[0.10] text-[#5B4CF0]">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <div className="text-[15px] font-semibold text-[#101426]">Stuck on something?</div>
            <div className="text-[13px] text-[#5D6378]">
              Ask your AI tutor in English or മലയാളം. Speak naturally or open the interactive 2D/3D board.
            </div>
          </div>
        </div>
        <ArrowRight className="h-5 w-5 shrink-0 text-[#5B4CF0]" />
      </Link>
    </div>
  );
}
