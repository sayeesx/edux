"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock, Layers, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { CourseThumbnail } from "@/components/courses/CourseThumbnail";

interface CatalogCourse {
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
  lessons: Array<{ id: string; title: string; language: "en" | "ml" }>;
}

export default function CoursesIndexPage() {
  const { language } = useAppStore();
  const [courses, setCourses] = useState<CatalogCourse[]>([]);
  const [filter, setFilter] = useState<"ALL" | "MATHS" | "SCIENCE" | "MALAYALAM">("ALL");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void apiFetch<{ courses: CatalogCourse[] }>("/api/v1/catalog/courses")
      .then((r) => setCourses(r.courses))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return courses.filter((c) => {
      const isMath = c.subject_code.includes("MATH");
      const isMl = c.curriculum_code === "KERALA_STATE" || c.lessons.some((l) => l.language === "ml");
      if (filter === "MATHS" && !isMath) return false;
      if (filter === "SCIENCE" && isMath) return false;
      if (filter === "MALAYALAM" && !isMl) return false;
      if (term) {
        return `${c.title_en} ${c.title_ml} ${c.description} ${c.subject_name_en}`
          .toLowerCase()
          .includes(term);
      }
      return true;
    });
  }, [courses, filter, q]);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#5D6378]">CBSE &amp; Kerala State Syllabus</p>
          <h1 className="mt-0.5 text-[28px] font-semibold tracking-[-0.03em] text-[#101426]">
            Courses
          </h1>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D6378]" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Maths, Science, മലയാളം..."
            className="h-10 w-full rounded-xl border border-[#0F172A]/[0.10] bg-white pl-10 pr-4 text-sm text-[#101426] placeholder:text-[#5D6378] focus:border-[#5B4CF0] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "ALL", label: "All Courses" },
            { id: "MATHS", label: "🧮 Mathematics" },
            { id: "SCIENCE", label: "🔬 Science" },
            { id: "MALAYALAM", label: "🌴 മലയാളം SCERT" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              filter === tab.id
                ? "bg-[#5B4CF0] text-white shadow-sm"
                : "border border-[#0F172A]/[0.09] bg-white text-[#5D6378] hover:text-[#101426]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#0F172A]/[0.08] bg-white p-8 text-sm text-[#5D6378]">
          Loading courses...
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((co) => (
            <Link
              key={co.id}
              href={`/courses/${co.id}`}
              className="group flex flex-col overflow-hidden rounded-[16px] border border-[#0F172A]/[0.09] bg-white transition-all hover:-translate-y-0.5 hover:border-[#5B4CF0]/40 hover:shadow-[0_10px_30px_rgba(16,20,38,0.07)]"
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
                  <h2 className="text-[16px] font-semibold leading-snug tracking-[-0.02em] text-[#101426] group-hover:text-[#5B4CF0]">
                    {language === "ml" && co.title_ml ? co.title_ml : co.title_en}
                  </h2>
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
      )}
    </div>
  );
}
