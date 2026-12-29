"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Clock, Leaf, Play } from "lucide-react";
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

  const primaryCourse = courses[0] ?? null;

  const matchingChapters = useMemo(() => {
    if (!primaryCourse) return [];
    const term = q.trim().toLowerCase();
    if (!term) return primaryCourse.lessons;
    return primaryCourse.lessons.filter((les) =>
      les.title.toLowerCase().includes(term)
    );
  }, [primaryCourse, q]);

  return (
    <ProtectedContent className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6E3DC] pb-5">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#035D44]">
            <Leaf className="h-3.5 w-3.5" />
            NCERT Class XI Biology · Unit 4: Plant Physiology · Chapter 11
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#1B1A18] sm:text-3xl">
            Photosynthesis in Higher Plants
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#57534E]">
            Complete 10-section interactive textbook covering Sections 11.1 through 11.10 with
            hyperrealistic 3D botanical specimens, animated physiological experiments, and NCERT exercises.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <i
            className="bi bi-search pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-[#7A756B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search sections 11.1 – 11.10..."
            aria-label="Search Photosynthesis sections"
            className="h-10 w-full rounded-xl border border-[#E6E3DC] bg-white pl-9 pr-4 text-sm text-[#1B1A18] placeholder:text-[#8A8882] focus:border-[#035D44] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#E6E3DC] bg-[#FEFDFB] p-6">
          <EduxPageLoader size={52} label="Loading Photosynthesis in Higher Plants..." />
        </div>
      ) : primaryCourse ? (
        <div className="space-y-6">
          <ClayCourseCard course={primaryCourse} index={0} language="en" />

          <section className="rounded-2xl border border-[#E6E3DC] bg-[#FEFDFB] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#1B1A18]">
                  Complete 10-Section NCERT Curriculum
                </h2>
                <p className="text-xs text-[#6B6860]">
                  Sections 11.1 – 11.10 · Figures 11.1 – 11.10 · Table 11.1 · Interactive 3D &amp; Animated Labs
                </p>
              </div>
              <Link
                href={`/courses/${primaryCourse.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B1A18] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3A3832]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                View Full Syllabus
              </Link>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {matchingChapters.map((les, idx) => (
                <Link
                  key={les.id}
                  href={`/student/lessons/${les.id}`}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-white px-4 py-3.5 transition-all hover:border-[#035D44] hover:shadow-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6F2] font-mono text-xs font-bold text-[#035D44]">
                      11.{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[#1B1A18] group-hover:text-[#035D44]">
                        {les.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#6B6860]">
                        <Clock className="h-3 w-3" />
                        <span>{les.estimated_minutes ?? 14} min</span>
                        <span>·</span>
                        <span className="font-medium text-[#035D44]">3D &amp; Lab</span>
                      </div>
                    </div>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1B1A18] text-white transition-transform group-hover:scale-105">
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E6E3DC] bg-[#FEFDFB] p-8 text-center text-sm text-[#6B6860]">
          No active courses available.
        </div>
      )}
    </ProtectedContent>
  );
}
