"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Clock, Leaf, Play, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { ClayCourseCard, type ClayCourseCardData } from "@/components/courses/ClayCourseCard";
import { EduxPageLoader } from "@/components/ui/EduxLoader";
import { ProtectedContent } from "@/components/ui/ProtectedContent";

export default function CoursesIndexPage() {
  const { language } = useAppStore();
  const isMl = language === "ml";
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
      `${les.title} ${les.title_ml ?? ""}`.toLowerCase().includes(term)
    );
  }, [primaryCourse, q]);

  return (
    <ProtectedContent className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDE5DF] pb-5">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#184E3B]">
            <Leaf className="h-3.5 w-3.5" />
            {isMl ? "സമ്പൂർണ്ണ ജീവശാസ്ത്ര പാഠപുസ്തകം" : "Interactive Biological Science Monograph"}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#14241E] sm:text-3xl">
            {isMl
              ? "പ്രകാശസംശ്ലേഷണം: സസ്യങ്ങളുടെ രഹസ്യജീവിതം"
              : "Photosynthesis: The Secret Life of Plants"}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#4D5A53]">
            {isMl
              ? "3D സസ്യ മാതൃകകൾ, ആനിമേറ്റഡ് ജൈവ ലാബുകൾ, AI അധ്യാപകൻ എന്നിവയോടുകൂടിയ 10 അധ്യായങ്ങൾ."
              : "One complete, scientifically verified 10-chapter course featuring real-time 3D botanical models, anatomical cutaways, molecular simulations, and an interactive AI biology teacher."}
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
            placeholder={isMl ? "അധ്യായങ്ങൾ തിരയുക..." : "Search Photosynthesis chapters..."}
            aria-label="Search Photosynthesis chapters"
            className="h-10 w-full rounded-xl border border-[#D4DFD7] bg-white pl-9 pr-4 text-sm text-[#14241E] placeholder:text-[#7E8C84] focus:border-[#184E3B] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#DCE5DF] bg-[#FCFBF8] p-6">
          <EduxPageLoader
            size={52}
            label={isMl ? "കോഴ്സ് ലോഡ് ചെയ്യുന്നു..." : "Loading Photosynthesis course..."}
          />
        </div>
      ) : primaryCourse ? (
        <div className="space-y-6">
          <ClayCourseCard course={primaryCourse} index={0} language={language} />

          <section className="rounded-2xl border border-[#DCE5DF] bg-[#FCFBF8] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#14241E]">
                  {isMl ? "10 അധ്യായങ്ങളുടെ പട്ടിക" : "Complete 10-Chapter Curriculum"}
                </h2>
                <p className="text-xs text-[#596860]">
                  OpenStax Biology 2e · Biology LibreTexts · Interactive 3D &amp; Molecular Labs
                </p>
              </div>
              <Link
                href={`/courses/${primaryCourse.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#14241E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3B30]"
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
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[#E0E7E2] bg-white px-4 py-3.5 transition-all hover:border-[#184E3B] hover:shadow-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF5F0] font-mono text-xs font-bold text-[#184E3B]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[#14241E] group-hover:text-[#184E3B]">
                        {isMl && les.title_ml ? les.title_ml : les.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#6B7A72]">
                        <Clock className="h-3 w-3" />
                        <span>{les.estimated_minutes ?? 15} min</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-[#184E3B]">
                          <Sparkles className="h-3 w-3" />
                          3D &amp; Lab
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#14241E] text-white transition-transform group-hover:scale-105">
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#DCE5DF] bg-[#FCFBF8] p-8 text-center text-sm text-[#596860]">
          No active courses available.
        </div>
      )}
    </ProtectedContent>
  );
}
