"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Volume2,
} from "lucide-react";
import { DIAGRAM_LIBRARY } from "@edux/visual-engine";
import { apiFetch } from "@/lib/api";
import { InteractiveDiagramLayer } from "@/components/canvas/InteractiveDiagramLayer";
import { CourseThumbnail } from "@/components/courses/CourseThumbnail";
import { Button } from "@/components/ui/Primitives";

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

export default function HomePage() {
  const [courses, setCourses] = useState<PublicCourse[]>([]);
  const [category, setCategory] = useState<"ALL" | "MATHS" | "SCIENCE" | "MALAYALAM">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [heroTemp, setHeroTemp] = useState<number>(30);
  const [previewId, setPreviewId] = useState<"fraction-bars" | "water-cycle" | "photosynthesis">(
    "fraction-bars"
  );

  useEffect(() => {
    void apiFetch<{ courses: PublicCourse[] }>("/api/v1/catalog/courses")
      .then((res) => setCourses(res.courses))
      .catch(() => undefined);
  }, []);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      const isMath = c.subject_code.includes("MATH");
      const isMl =
        c.curriculum_code === "KERALA_STATE" || c.lessons.some((l) => l.language === "ml");
      if (category === "MATHS" && !isMath) return false;
      if (category === "SCIENCE" && isMath) return false;
      if (category === "MALAYALAM" && !isMl) return false;
      if (q) {
        const hay = `${c.title_en} ${c.title_ml} ${c.description} ${c.subject_name_en} ${c.lessons
          .map((l) => `${l.title} ${l.title_ml}`)
          .join(" ")}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [courses, category, searchQuery]);

  const totalLessons = courses.reduce((sum, c) => sum + c.lesson_count, 0);

  return (
    <div className="space-y-14 py-4">
      {/* PREMIUM COURSERA / UDEMY × GEIST BRUTALIST HERO */}
      <section className="overflow-hidden rounded-2xl border-2 border-zinc-950 bg-zinc-950 text-white shadow-[8px_8px_0px_0px_#10B981]">
        <div className="grid items-center gap-8 p-7 md:p-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="space-y-6 lg:col-span-7"
          >
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[11px] font-medium text-emerald-300">
              <span>🎓 CBSE &amp; Kerala SCERT</span>
              <span className="text-white/30">·</span>
              <span>🗣️ On-Device Indian English &amp; മലയാളം</span>
            </div>

            <h1 className="text-3xl font-semibold leading-[1.05] tracking-[-0.04em] text-white sm:text-5xl">
              Master Maths &amp; Science with interactive video courses that respond to you.
            </h1>

            <p className="max-w-xl text-[15px] leading-relaxed text-zinc-300">
              Every lesson plays like a crisp narrated class—then pauses for your choices, zooms in on whatever you tap, spins live 3D labs, and speaks naturally with local Indic Tiny TTS.
            </p>

            {/* Udemy/Coursera-style instant search bar */}
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Fractions, 3D Solids, Water Cycle, മലയാളം..."
                  aria-label="Search courses"
                  className="h-12 w-full rounded-xl border-2 border-white/20 bg-white pl-10 pr-4 text-sm font-medium text-zinc-950 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <Link href="/register">
                <Button
                  size="lg"
                  className="h-12 w-full border-2 border-emerald-400 bg-emerald-400 px-6 text-sm font-semibold text-zinc-950 hover:bg-emerald-300 sm:w-auto"
                >
                  Start Free Learning
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 font-mono text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5 text-zinc-200">
                <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
                {courses.length || 6} Structured Courses
              </span>
              <span className="inline-flex items-center gap-1.5 text-zinc-200">
                <Play className="h-3.5 w-3.5 text-emerald-400" />
                {totalLessons || 10}+ Interactive Video Lessons
              </span>
              <span className="inline-flex items-center gap-1.5 text-zinc-200">
                <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                Local Indic Tiny TTS (24 kHz)
              </span>
              <span className="inline-flex items-center gap-1.5 text-zinc-200">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                DPDP Child-Safe
              </span>
            </div>
          </motion.div>

          {/* Hero Feature Proof Card */}
          <div className="space-y-3 rounded-xl border border-white/15 bg-white/[0.04] p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-emerald-300">
                Inside Every Course
              </span>
              <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                LIVE ENGINE
              </span>
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                {
                  emoji: "🎬",
                  title: "Live HTML-as-Video Classroom",
                  desc: "Single clock, karaoke captions, dynamic branching on every tap.",
                },
                {
                  emoji: "🧮",
                  title: "Full Mathematics Curriculum",
                  desc: "Fractions, Decimals, Perimeter & Area, Factors, and 3D Solids.",
                },
                {
                  emoji: "🗣️",
                  title: "Natural Local Voice on Your PC",
                  desc: "Conversational Indian English & Malayalam via Indic Tiny TTS.",
                },
                {
                  emoji: "🛠️",
                  title: "Teacher & Admin Content Studios",
                  desc: "Create courses, author scenes, edit video timelines, and publish.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-lg border border-white/10 bg-black/30 p-3"
                >
                  <span className="text-lg leading-none" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <div>
                    <div className="font-semibold text-white">{item.title}</div>
                    <div className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
                      {item.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* REAL COURSERA / UDEMY COURSE CATALOG SHOWCASE */}
      <section className="space-y-5" data-testid="home-courses-catalog">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
              Curriculum Catalog
            </div>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-3xl">
              Explore Interactive Courses
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "ALL", label: "All Courses" },
                { id: "MATHS", label: "🧮 Mathematics" },
                { id: "SCIENCE", label: "🔬 Science" },
                { id: "MALAYALAM", label: "🌴 മലയാളം SCERT" },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-lg border-2 px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  category === cat.id
                    ? "border-zinc-950 bg-zinc-950 text-white shadow-[3px_3px_0px_0px_#10B981]"
                    : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950 hover:text-zinc-950"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((co) => (
            <div
              key={co.id}
              data-testid={`home-course-card-${co.id}`}
              className="group flex flex-col overflow-hidden rounded-xl border-2 border-zinc-950 bg-white shadow-[4px_4px_0px_0px_#09090B] transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#09090B]"
            >
              <CourseThumbnail
                title={co.title_en}
                subjectCode={co.subject_code}
                curriculumCode={co.curriculum_code}
                grade={co.grade}
                language={co.lessons[0]?.language}
              />
              <div className="flex flex-1 flex-col justify-between p-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between font-mono text-[11px] font-medium text-zinc-500">
                    <span>{co.subject_name_en}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {co.total_minutes}m · {co.lesson_count}{" "}
                      {co.lesson_count === 1 ? "lesson" : "lessons"}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold leading-snug tracking-[-0.02em] text-zinc-950">
                    {co.title_en}
                  </h3>
                  <p className="text-xs leading-relaxed text-zinc-600">{co.description}</p>

                  {co.lessons.length > 0 && (
                    <ul className="space-y-1 border-t border-zinc-100 pt-2.5 text-[11px] text-zinc-600">
                      {co.lessons.slice(0, 3).map((l) => (
                        <li key={l.id} className="flex items-center gap-1.5 truncate">
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                          <span className="truncate">{l.title}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-5 pt-2">
                  <Link href="/register" className="block">
                    <Button className="w-full justify-between" variant="primary">
                      <span>Enroll &amp; Start Course</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* INTERACTIVE LIVE SANDBOX SHOWCASE */}
      <section className="rounded-2xl border-2 border-zinc-950 bg-white p-5 shadow-[6px_6px_0px_0px_#09090B] md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Try an Interactive Lab Right Now
            </div>
            <h2 className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-zinc-950">
              Tap, drag, and experiment before you even sign up
            </h2>
          </div>

          <div className="inline-flex rounded-lg border-2 border-zinc-950 bg-zinc-100 p-0.5 text-xs font-semibold">
            {(
              [
                { id: "fraction-bars", label: "🧮 Fractions" },
                { id: "water-cycle", label: "💧 Water Cycle" },
                { id: "photosynthesis", label: "🌱 Photosynthesis" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPreviewId(tab.id)}
                className={`rounded-md px-3 py-1.5 transition-colors ${
                  previewId === tab.id
                    ? "bg-zinc-950 text-white"
                    : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <InteractiveDiagramLayer
          diagram={DIAGRAM_LIBRARY[previewId]}
          language="en"
          highlightedTargetId={null}
          annotations={[]}
          parameterValue={heroTemp}
          onParameterChange={(_, val) => setHeroTemp(val)}
        />
      </section>

      {/* FOUR-ROLE PLATFORM ARCHITECTURE */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          {
            idx: "01 / STUDENTS",
            emoji: "🎬",
            title: "Interactive Video Classes",
            body: "Branching choices, zoom-in diagrams, 3D labs, expressive AI teacher, and live Q&A.",
            href: "/register",
            cta: "Student Portal",
          },
          {
            idx: "02 / TEACHERS",
            emoji: "🧪",
            title: "Lesson & Video Studio",
            body: "AI-assisted multi-scene authoring, video timeline checkpoints, and approval controls.",
            href: "/register",
            cta: "Teacher Studio",
          },
          {
            idx: "03 / PARENTS",
            emoji: "🛡️",
            title: "DPDP Privacy & Evidence",
            body: "Measured study time, verified concept mastery, mic/tutor toggles, and instant erasure.",
            href: "/register",
            cta: "Parent Dashboard",
          },
          {
            idx: "04 / ADMINS",
            emoji: "⚡",
            title: "Full Curriculum CMS",
            body: "Publish new courses, add multi-scene lessons, manage question banks, and audit logs.",
            href: "/login",
            cta: "Admin CMS",
          },
        ].map((role) => (
          <div
            key={role.idx}
            className="flex flex-col justify-between rounded-xl border-2 border-zinc-950 bg-white p-5 shadow-[4px_4px_0px_0px_#09090B]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold text-zinc-500">
                  {role.idx}
                </span>
                <span className="text-xl" aria-hidden="true">
                  {role.emoji}
                </span>
              </div>
              <h3 className="mt-3 text-base font-semibold tracking-[-0.02em] text-zinc-950">
                {role.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">{role.body}</p>
            </div>
            <Link
              href={role.href}
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-zinc-950 underline underline-offset-4 hover:text-emerald-700"
            >
              {role.cta} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </section>
    </div>
  );
}
