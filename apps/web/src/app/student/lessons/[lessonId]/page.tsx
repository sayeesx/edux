"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import type { LessonQuestion, LessonScene, VideoInteractionItem } from "@edux/schemas";
import { apiFetch } from "@/lib/api";
import { type LessonMeta, SceneLessonPlayer } from "@/components/lesson/SceneLessonPlayer";
import { InteractiveHtmlLessonPlayer } from "@/components/lesson/InteractiveHtmlLessonPlayer";
import type { LessonDocumentaryPayload } from "@/lib/documentary";
import { Button, Card } from "@/components/ui/Primitives";

export default function StudentLessonPage() {
  const params = useParams<{ lessonId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const lessonId = params.lessonId;
  const initialMode = searchParams?.get("mode") === "practice" ? "practice" : "video";

  const [bundle, setBundle] = useState<{
    lesson: LessonMeta & { course_id?: string | null };
    scenes: LessonScene[];
    questions: LessonQuestion[];
    video_interactions: VideoInteractionItem[];
    progress: {
      current_scene_index?: number;
      completed_scene_ids?: string[];
      completed_video_interaction_ids?: string[];
      saved_answers?: Record<string, unknown>;
      last_video_position_ms?: number;
    } | null;
    documentary?: LessonDocumentaryPayload | null;
  } | null>(null);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!lessonId) return;
    setBundle(null);
    apiFetch<NonNullable<typeof bundle>>(`/api/v1/lessons/${lessonId}`)
      .then(setBundle)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load lesson."));
  }, [lessonId]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { source?: string; type?: string; nextLessonId?: string } | null;
      if (d?.source === "edux-lesson" && d.type === "next" && typeof d.nextLessonId === "string" && d.nextLessonId) {
        router.push(`/student/lessons/${d.nextLessonId}`);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <Card className="space-y-3 border-2 border-red-200 bg-red-50">
          <p className="text-sm font-bold text-red-900">{error}</p>
          <Link href="/student">
            <Button variant="outline">Back to My Learning</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#F7F8FA] text-[#111827]">
        <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white px-8 py-6 text-center shadow-sm">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#111827] border-t-transparent" />
          <p className="text-sm font-medium text-[#374151]">Loading lesson...</p>
        </div>
      </div>
    );
  }

  const interactiveHtmlUrl = bundle.scenes
    .map((s) => s.content?.interactive_html_url)
    .find((u): u is string => typeof u === "string" && u.startsWith("/"));

  if (interactiveHtmlUrl && initialMode !== "practice") {
    return (
      <div className="fixed inset-0 z-40">
        <InteractiveHtmlLessonPlayer
          lesson={bundle.lesson}
          interactiveUrl={interactiveHtmlUrl}
          hasWorkbook={bundle.questions.length > 0}
          onOpenWorkbook={() => router.push(`/student/lessons/${lessonId}?mode=practice`)}
        />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#F7F8FA]">
      <SceneLessonPlayer
        lesson={bundle.lesson}
        scenes={bundle.scenes}
        questions={bundle.questions}
        videoInteractions={bundle.video_interactions}
        initialProgress={bundle.progress}
        documentary={bundle.documentary ?? null}
        initialMode={initialMode}
      />
    </div>
  );
}
