"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Glyph } from "@/components/ui/EduxIcons";
import { apiFetch } from "@/lib/api";
import { ClayCourseCard, type ClayCourseCardData } from "@/components/courses/ClayCourseCard";
import { EduxPageLoader } from "@/components/ui/EduxLoader";
import { ProtectedContent } from "@/components/ui/ProtectedContent";

export default function CoursesIndexPage() {
  const [courses, setCourses] = useState<ClayCourseCardData[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void apiFetch<{ courses: ClayCourseCardData[] }>("/api/v1/catalog/courses")
      .then((r) => setCourses(r.courses))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const filteredCourses = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return courses;
    return courses.filter(
      (c) =>
        c.title_en.toLowerCase().includes(term) ||
        c.description.toLowerCase().includes(term) ||
        c.lessons.some((l) => l.title.toLowerCase().includes(term))
    );
  }, [courses, q]);

  return (
    <ProtectedContent className="mx-auto max-w-[1160px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EAECEF] pb-5">
        <div>
          <p className="text-[12.5px] font-medium text-[#6B7280]">
            EduX Curriculum · {courses.length} Courses Available
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em] text-[#111827] sm:text-3xl">
            Courses
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#6B7280]">
            Interactive 3D lessons, animated visual shorts, and hands-on chapter workbooks.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Glyph
            name="bi-search"
            className="pointer-events-none absolute left-3 top-1/2 inline-block h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search courses or lessons..."
            aria-label="Search courses"
            className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white pl-9 pr-4 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#111827] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#EAECEF] bg-white p-8">
          <EduxPageLoader size={48} label="Loading courses..." />
        </div>
      ) : filteredCourses.length > 0 ? (
        <div className="space-y-4">
          {filteredCourses.map((courseItem, idx) => (
            <ClayCourseCard
              key={courseItem.id}
              course={courseItem}
              index={idx}
              language="en"
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#EAECEF] bg-white p-10 text-center text-sm text-[#6B7280]">
          No matching courses found.
        </div>
      )}
    </ProtectedContent>
  );
}
