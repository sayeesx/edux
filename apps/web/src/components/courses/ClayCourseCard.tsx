"use client";
import { Glyph } from "@/components/ui/EduxIcons";

import React from "react";
import Link from "next/link";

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

const PALETTES = [
  { frame: "#035D44", soft: "#EFF6F2", img: "/images/photosynthesis/people/ch01-botanist-student-field.jpg" },
];

export function pickCourseArtwork(title: string, subjectCode: string, _index: number) {
  const s = `${title} ${subjectCode}`.toLowerCase();
  if (/(toy joy|3d shape|maths mela|math-g3|geometry)/.test(s)) {
    return { frame: "#1D4ED8", img: "/images/landing/bento-3dlab.jpg" };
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
 * Restored signature colored-frame course card with real glossy 3D cover image,
 * white top-right arrow button, and crisp white rounded inner card with clickable chapter rows.
 */
export function ClayCourseCard({
  course,
  index,
  language = "en",
  selected = false,
  onSelect,
}: {
  course: ClayCourseCardData;
  index: number;
  language?: "en" | "ml";
  selected?: boolean;
  onSelect?: () => void;
}) {
  const { frame, img } = pickCourseArtwork(course.title_en, course.subject_code, index);
  const title = course.title_en;
  const isToyJoy = /toy joy/i.test(course.title_en);
  const levelLabel = isToyJoy
    ? `NCERT Class ${course.grade} · Maths Mela Ch. 2 · ${course.lesson_count} ${
        course.lesson_count === 1 ? "section" : "sections"
      }`
    : `NCERT Class ${course.grade} · ${course.subject_name_en} · ${course.lesson_count} ${
        course.lesson_count === 1 ? "section" : "sections"
      }`;

  return (
    <div
      data-testid={`course-card-${course.id}`}
      style={{ backgroundColor: frame }}
      className={`group flex flex-col overflow-hidden rounded-2xl p-[5px] transition-colors ${
        selected ? "ring-2 ring-[#1F1B16] ring-offset-2" : ""
      }`}
    >
      {/* Colored Header Band */}
      <div className="flex items-start justify-between gap-3 px-4 pb-3.5 pt-3.5 text-white">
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
          <h3 className="truncate text-[18px] font-bold leading-snug tracking-[-0.025em] sm:text-[20px]">
            {title}
          </h3>
          <p className="mt-0.5 text-[12.5px] font-medium text-white/85">
            {levelLabel} · {course.total_minutes} min
          </p>
        </div>

        <Link
          href={`/courses/${course.id}`}
          aria-label={`Open ${title} syllabus`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#141413] shadow-sm transition-colors hover:bg-[#F5F4F0]"
        >
          <Glyph name="bi-arrow-up-right" className="inline-block h-4 w-4 text-[15px]" aria-hidden="true"  />
        </Link>
      </div>

      {/* Rounded White Inner Card Body with Glossy Cover Image */}
      <div className="grid flex-1 gap-4 rounded-[17px] bg-white p-3.5 sm:grid-cols-12 sm:p-4">
        <Link
          href={`/courses/${course.id}`}
          className="relative overflow-hidden rounded-xl sm:col-span-5"
        >
          <img
            src={img}
            alt={title}
            className="aspect-[4/3] h-full w-full object-cover object-top sm:aspect-auto sm:min-h-[210px]"
          />
        </Link>

        <div className="flex min-w-0 flex-col justify-between gap-3 sm:col-span-7">
          <p className="line-clamp-3 text-[13.5px] leading-relaxed text-[#4E4C47]">
            {course.description}
          </p>

          <div className="space-y-2">
            {course.lessons.slice(0, 3).map((les, li) => (
              <Link
                key={les.id}
                href={`/student/lessons/${les.id}`}
                className="flex items-center justify-between gap-2.5 rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] px-3 py-2.5 text-left transition-colors hover:border-[#D4D1C9] hover:bg-[#F2F0EB]"
              >
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-[#141413]">
                    {les.title}
                  </div>
                  <div className="text-[11px] text-[#7A7872]">
                    Section {li + 1} of {course.lesson_count}
                    {les.estimated_minutes ? ` · ${les.estimated_minutes} min` : ""}
                  </div>
                </div>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E2E0DA] bg-white text-[#141413]">
                  <Glyph name="bi-play-fill" className="inline-block h-3.5 w-3.5 ml-0.5 text-[12px]" aria-hidden="true"  />
                </span>
              </Link>
            ))}

            {course.lessons.length === 0 && (
              <Link
                href={`/courses/${course.id}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#057A4B] hover:underline"
              >
                Explore syllabus <Glyph name="bi-arrow-right" className="inline-block h-4 w-4"  />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
