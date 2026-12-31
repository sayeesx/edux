"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Clock, Play } from "@/components/ui/EduxIcons";

export interface ClayCourseCardData {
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
    title_ml?: string;
    language?: "en" | "ml";
    estimated_minutes?: number;
  }>;
}

export function pickCourseArtwork(title: string, subjectCode: string, _index: number) {
  const s = `${title} ${subjectCode}`.toLowerCase();
  if (/(keyboard|switch|keycap|miniature|hw-g8)/.test(s)) {
    return { frame: "#0F172A", img: "/images/mechanical-keyboard-poster.jpg" };
  }
  if (/(motion|pendulum|speedometer|phy-g7|blueprint)/.test(s)) {
    return { frame: "#18336B", img: "/images/motion-and-time-poster.jpg" };
  }
  if (/(digestion|digestive|stomach|intestine)/.test(s)) {
    return { frame: "#111827", img: "/images/digestion-zackd-poster.jpg" };
  }
  if (/(toy joy|3d shape|maths mela|math-g3|geometry)/.test(s)) {
    return { frame: "#1D4ED8", img: "/images/toy-joy/story-01-animal-crafts.png" };
  }
  if (/(chloroplast|organelle|grana)/.test(s)) {
    return { frame: "#035D44", img: "/images/photosynthesis/ch03-chloroplast-cutaway.jpg" };
  }
  if (/(leaf|stomata|cross|anatomy)/.test(s)) {
    return { frame: "#035D44", img: "/images/photosynthesis/leaf-cross-section-plate.jpg" };
  }
  return { frame: "#035D44", img: "/images/photosynthesis/people/ch01-botanist-student-field.jpg" };
}

/**
 * Simple Modern SaaS Course Card (clean white surface, hairline border, crisp hierarchy).
 */
export function ClayCourseCard({
  course,
  index,
  selected = false,
  onSelect,
}: {
  course: ClayCourseCardData;
  index: number;
  language?: "en" | "ml";
  selected?: boolean;
  onSelect?: () => void;
}) {
  const { img } = pickCourseArtwork(course.title_en, course.subject_code, index);
  const title = course.title_en;
  const isPhoto = /photosynthesis/i.test(course.title_en);
  const isDigestion = /digestion/i.test(course.title_en);
  const isMotion = /motion|blueprint/i.test(course.title_en);
  const isKeyboard = /keyboard|miniature/i.test(course.title_en);
  const badgeLabel = isKeyboard
    ? "Live 3D & Miniature"
    : isMotion
    ? "Live HTML · Blueprint"
    : isDigestion
    ? "3D Visual Short"
    : isPhoto
    ? "Documentary Film"
    : "Interactive 3D";

  return (
    <div
      data-testid={`course-card-${course.id}`}
      className={`group overflow-hidden rounded-2xl border bg-white transition-colors ${
        selected ? "border-[#111827] ring-1 ring-[#111827]" : "border-[#EAECEF] hover:border-[#D1D5DB]"
      }`}
    >
      <div className="grid gap-5 p-4 sm:grid-cols-12 sm:p-5">
        {/* Clean Thumbnail */}
        <Link
          href={`/courses/${course.id}`}
          className="relative overflow-hidden rounded-xl border border-[#F0F1F3] bg-[#F5F6F8] sm:col-span-4"
        >
          <img
            src={img}
            alt={title}
            className="aspect-[16/10] h-full w-full object-cover object-top sm:aspect-auto sm:min-h-[200px]"
          />
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#111827] shadow-sm backdrop-blur-sm">
            {badgeLabel}
          </span>
        </Link>

        {/* Course Info + Lesson Rows */}
        <div className="flex min-w-0 flex-col justify-between gap-4 sm:col-span-8">
          <div className="flex items-start justify-between gap-3">
            <div
              className="min-w-0 flex-1 cursor-pointer"
              onClick={onSelect}
              role={onSelect ? "button" : undefined}
              tabIndex={onSelect ? 0 : undefined}
              onKeyDown={(e) => {
                if (onSelect && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  onSelect();
                }
              }}
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                <span className="rounded-md bg-[#F3F4F6] px-2 py-0.5 font-medium text-[#374151]">
                  Class {course.grade}
                </span>
                <span>{course.subject_name_en}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {course.total_minutes} min
                </span>
                <span>·</span>
                <span>
                  {course.lesson_count} {course.lesson_count === 1 ? "lesson" : "lessons"}
                </span>
              </div>

              <Link href={`/courses/${course.id}`} className="mt-2 block">
                <h3 className="truncate text-[19px] font-semibold tracking-[-0.02em] text-[#111827] group-hover:text-[#374151]">
                  {title}
                </h3>
              </Link>
              <p className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-[#6B7280]">
                {course.description}
              </p>
            </div>

            <Link
              href={`/courses/${course.id}`}
              aria-label={`Open ${title}`}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#111827] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#1F2937]"
            >
              <span>View Course</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Direct Lesson Links */}
          <div className="divide-y divide-[#F3F4F6] rounded-xl border border-[#EAECEF] bg-[#FAFAFB]">
            {isPhoto ? (
              <Link
                href="/student/overview"
                data-testid="photosynthesis-single-chapter-video-link"
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[#F3F4F6]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#111827] text-white">
                    <Play className="h-3 w-3 fill-current" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium text-[#111827]">
                      Watch Complete Photosynthesis Chapter Film
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
              </Link>
            ) : (
              course.lessons.slice(0, 3).map((les, li) => (
                <Link
                  key={les.id}
                  href={`/student/lessons/${les.id}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[#F3F4F6]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white font-mono text-[11px] font-semibold text-[#374151] ring-1 ring-[#E5E7EB]">
                      0{li + 1}
                    </span>
                    <span className="truncate text-[13px] font-medium text-[#111827]">
                      {les.title}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs text-[#6B7280]">
                    {les.estimated_minutes ? <span>{les.estimated_minutes} min</span> : null}
                    <ChevronRight className="h-4 w-4 text-[#9CA3AF]" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
