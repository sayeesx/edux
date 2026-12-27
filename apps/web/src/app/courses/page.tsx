"use client";

import React, { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { ClayCourseCard, type ClayCourseCardData } from "@/components/courses/ClayCourseCard";
import { EduxPageLoader } from "@/components/ui/EduxLoader";

export default function CoursesIndexPage() {
  const { language } = useAppStore();
  const [courses, setCourses] = useState<ClayCourseCardData[]>([]);
  const [filter, setFilter] = useState<"ALL" | "MATHS" | "SCIENCE" | "MALAYALAM">("ALL");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void apiFetch<{ courses: ClayCourseCardData[] }>("/api/v1/catalog/courses")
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] font-medium text-[#7A7872]">CBSE &amp; Kerala State Syllabus</p>
          <h1 className="mt-0.5 text-[26px] font-bold tracking-[-0.03em] text-[#141413] sm:text-[32px]">
            All courses
          </h1>
        </div>
        <div className="relative w-full sm:w-72">
          <i
            className="bi bi-search pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-[#7A7872]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Maths, Science, Geometry..."
            className="h-10 w-full rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] pl-9 pr-4 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#141413] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="edux-thin-scroll flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: "ALL", label: "All Courses", bi: "bi-grid-fill" },
            { id: "MATHS", label: "Mathematics", bi: "bi-calculator-fill" },
            { id: "SCIENCE", label: "Science", bi: "bi-compass-fill" },
            { id: "MALAYALAM", label: "Kerala SCERT", bi: "bi-award-fill" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              filter === tab.id
                ? "border-[#141413] bg-[#141413] text-white"
                : "border-[#E6E4DF] bg-white text-[#575550] hover:bg-[#FAF9F6] hover:text-[#141413]"
            }`}
          >
            <i className={`bi ${tab.bi}`} aria-hidden="true" />
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#E6E4DF] bg-[#FAF9F6] p-6">
          <EduxPageLoader size={56} label="Loading courses..." />
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {visible.map((co, idx) => (
            <ClayCourseCard key={co.id} course={co} index={idx} language={language} />
          ))}
        </div>
      )}
    </div>
  );
}
