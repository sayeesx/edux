"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutGrid, Sparkles } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { LiveTutorPanel } from "@/components/tutor/LiveTutorPanel";
import { TeachingCanvas } from "@/components/canvas/TeachingCanvas";

export default function AskAIPage() {
  const { user } = useAppStore();
  const [showBoard, setShowBoard] = useState(false);
  const [initialQuestion, setInitialQuestion] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setInitialQuestion(q);
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5B4CF0]/[0.12] text-[#5B4CF0]">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-[-0.025em] text-[#101426]">Ask AI</h1>
            <p className="text-xs text-[#5D6378]">
              Your personal bilingual AI teacher for Maths &amp; Science. Tap the mic and talk, or type a question.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowBoard((b) => !b)}
          className={`inline-flex h-9 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
            showBoard
              ? "border-[#5B4CF0] bg-[#5B4CF0] text-white"
              : "border-[#0F172A]/[0.10] bg-white text-[#101426] hover:bg-[#F0F2F7]"
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          {showBoard ? "Hide 2D/3D Board" : "Open 2D/3D Teaching Board"}
        </button>
      </div>

      {initialQuestion && (
        <div className="rounded-xl border border-[#5B4CF0]/25 bg-[#5B4CF0]/[0.06] px-4 py-3 text-xs text-[#101426]">
          <span className="font-semibold text-[#5B4CF0]">Your question: </span>
          {initialQuestion}
        </div>
      )}

      {!user ? (
        <div className="flex min-h-[460px] flex-col items-center justify-center rounded-[18px] border border-[#0F172A]/[0.09] bg-white p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#5B4CF0]/[0.12] text-[#5B4CF0]">
            <Sparkles className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-[#101426]">Ask me anything</h2>
          <p className="mt-1.5 max-w-sm text-sm text-[#5D6378]">
            Sign in with a student account to start a live voice or text tutoring session with interactive diagrams and 3D models.
          </p>
          <div className="mt-5 flex gap-2.5">
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-xl bg-[#5B4CF0] px-5 text-xs font-semibold text-white hover:bg-[#4B3CE0]"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="inline-flex h-10 items-center rounded-xl border border-[#0F172A]/[0.12] bg-white px-5 text-xs font-semibold text-[#101426] hover:bg-[#F5F6FA]"
            >
              Create Student Account
            </Link>
          </div>
        </div>
      ) : (
        <div className={`grid gap-5 ${showBoard ? "lg:grid-cols-12" : ""}`}>
          <div className={showBoard ? "lg:col-span-5" : "mx-auto w-full max-w-3xl"}>
            <LiveTutorPanel />
          </div>
          {showBoard && (
            <div className="lg:col-span-7">
              <TeachingCanvas />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
