"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Clock, Film, Leaf, Play, Sparkles, Glyph } from "@/components/ui/EduxIcons";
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

  const primaryCourse =
    courses.find((c) => /photosynthesis/i.test(c.title_en)) ?? courses[0] ?? null;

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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1F1B16]/10 pb-5">
        <div>
          <p className="text-[13px] font-normal text-[#7B7266]">
            CBSE NCERT Interactive Curriculum · Class 3 &amp; Class 11
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em] text-[#1F1B16] sm:text-3xl">
            Course Library
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#5E554A]">
            Explore interactive 3D lessons, tactile labs, and animated films — from Class 3 Maths Mela Toy Joy to Class 11 Plant Physiology.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Glyph name="bi-search" className="inline-block h-4 w-4 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7B7266]"
            aria-hidden="true"
           />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search sections"
            aria-label="Search Photosynthesis sections"
            className="h-10 w-full rounded-lg border border-[#1F1B16]/15 bg-[#FDFBF7] pl-9 pr-4 text-sm text-[#1F1B16] placeholder:text-[#7B7266] focus:border-[#0A5C43] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#E6E3DC] bg-[#FEFDFB] p-6">
          <EduxPageLoader size={52} label="Loading Photosynthesis in Higher Plants..." />
        </div>
      ) : primaryCourse ? (
        <div className="space-y-6">
          {/* Editorial Single-Take Chapter Film Banner (Unslopped dark graphite) */}
          <Link
            href="/student/overview"
            data-testid="courses-launch-master-film"
            className="group flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl border border-white/10 bg-[#141415] p-6 text-[#EDEDED] transition-colors hover:border-white/20"
          >
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-[#85858B]">
                Chapter 11 overview · 8 acts
              </p>
              <h2 className="mt-1.5 text-xl font-medium tracking-[-0.02em] text-[#EDEDED]">
                Photosynthesis: Every breath you take is plant exhaust
              </h2>
              <p className="mt-1.5 text-sm text-[#A1A1A6]">
                From solar water-splitting and the 9,000 rpm ATP turbine to C₄ Kranz anatomy and Blackman&apos;s law in one interactive film.
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#EDEDED] px-4 py-2.5 text-[13px] font-medium text-[#141415] transition-colors group-hover:bg-white">
              <Play className="h-3.5 w-3.5 fill-current" />
              Play film
            </span>
          </Link>

          <div className="space-y-5">
            {filteredCourses.map((courseItem, idx) => (
              <ClayCourseCard
                key={courseItem.id}
                course={courseItem}
                index={idx}
                language="en"
              />
            ))}
          </div>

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
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-white px-4 py-3.5 transition-colors hover:border-[#035D44]"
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
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1B1A18] text-white transition-colors group-hover:bg-[#035D44]">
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
