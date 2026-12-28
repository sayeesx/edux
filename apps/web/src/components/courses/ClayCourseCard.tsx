"use client";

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
  { frame: "#057A4B", soft: "#ECFDF5", img: "/images/dashboard/course-science.jpg" },
  { frame: "#9C3D0E", soft: "#FFF2EB", img: "/images/dashboard/course-science.jpg" },
  { frame: "#6E2CF4", soft: "#F3EDFF", img: "/images/dashboard/course-fractions.jpg" },
  { frame: "#7E0C5E", soft: "#FDF0F9", img: "/images/dashboard/course-geometry.jpg" },
  { frame: "#0052CC", soft: "#EEF4FF", img: "/images/dashboard/mastery-badge.jpg" },
];

export function pickCourseArtwork(title: string, subjectCode: string, index: number) {
  const s = `${title} ${subjectCode}`.toLowerCase();
  if (/(photo|plant|leaf|bio|science|water)/.test(s)) {
    return { frame: "#057A4B", img: "/images/dashboard/course-science.jpg" };
  }
  if (/(fraction|decimal|ഭിന്ന)/.test(s)) {
    return { frame: "#6E2CF4", img: "/images/dashboard/course-fractions.jpg" };
  }
  if (/(geometry|solid|3d|area|ജ്യാമിത)/.test(s)) {
    return { frame: "#7E0C5E", img: "/images/dashboard/course-geometry.jpg" };
  }
  if (/(factor|prime|number)/.test(s)) {
    return { frame: "#0052CC", img: "/images/dashboard/mastery-badge.jpg" };
  }
  return PALETTES[index % PALETTES.length]!;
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
  const title = language === "ml" && course.title_ml ? course.title_ml : course.title_en;
  const levelLabel =
    language === "ml"
      ? `സസ്യ ജീവശാസ്ത്രം · ${course.lesson_count} അധ്യായങ്ങൾ`
      : `Plant Biology · ${course.lesson_count} ${course.lesson_count === 1 ? "chapter" : "chapters"}`;

  return (
    <div
      data-testid={`course-card-${course.id}`}
      style={{ backgroundColor: frame }}
      className={`group flex flex-col overflow-hidden rounded-[22px] p-[5px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(20,20,19,0.10)] ${
        selected ? "ring-2 ring-[#141413] ring-offset-2" : ""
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
            {levelLabel} · {course.total_minutes} {language === "ml" ? "മിനിറ്റ്" : "min"}
          </p>
        </div>

        <Link
          href={`/courses/${course.id}`}
          aria-label={`Open ${title} syllabus`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#141413] shadow-xs transition-transform group-hover:scale-105"
        >
          <i className="bi bi-arrow-up-right text-[15px]" aria-hidden="true" />
        </Link>
      </div>

      {/* Rounded White Inner Card Body with Glossy Cover Image */}
      <div className="grid flex-1 gap-4 rounded-[17px] bg-white p-3.5 sm:grid-cols-12 sm:p-4">
        <Link
          href={`/courses/${course.id}`}
          className="relative overflow-hidden rounded-[13px] sm:col-span-5"
        >
          <img
            src={img}
            alt={title}
            className="aspect-[4/3] h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] sm:aspect-auto sm:min-h-[210px]"
          />
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#141413]/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
            <i className="bi bi-box-seam text-emerald-300" aria-hidden="true" />
            {language === "ml" ? "3D & ലാബ്" : "Interactive 3D Course"}
          </span>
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
                    {language === "ml" && les.title_ml ? les.title_ml : les.title}
                  </div>
                  <div className="text-[11px] text-[#7A7872]">
                    {language === "ml"
                      ? `അധ്യായം ${li + 1} / ${course.lesson_count}`
                      : `Chapter ${li + 1} of ${course.lesson_count}`}
                    {les.estimated_minutes
                      ? ` · ${les.estimated_minutes} ${language === "ml" ? "മിനിറ്റ്" : "min"}`
                      : ""}
                  </div>
                </div>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E2E0DA] bg-white text-[#141413]">
                  <i className="bi bi-play-fill ml-0.5 text-[12px]" aria-hidden="true" />
                </span>
              </Link>
            ))}

            {course.lessons.length === 0 && (
              <Link
                href={`/courses/${course.id}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#057A4B] hover:underline"
              >
                Explore syllabus <i className="bi bi-arrow-right" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
