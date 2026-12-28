"use client";

import React, { useEffect, useRef } from "react";

/**
 * Anti-copy protection wrapper for all course pages, lessons, transcripts, and interactive drills.
 * Prevents text selection, right-click copy, drag-copy, and Ctrl/Cmd+C/X/A while preserving
 * normal typing inside interactive <input> and <textarea> elements.
 */
export function ProtectedContent({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const isEditable = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (isEditable(ev.target)) return;
      const mod = ev.ctrlKey || ev.metaKey;
      const key = ev.key.toLowerCase();
      if (mod && (key === "c" || key === "x" || key === "a" || key === "s" || key === "u")) {
        ev.preventDefault();
      }
    };

    const onCopyOrCut = (ev: ClipboardEvent) => {
      if (isEditable(ev.target)) return;
      ev.preventDefault();
    };

    el.addEventListener("keydown", onKeyDown, true);
    el.addEventListener("copy", onCopyOrCut, true);
    el.addEventListener("cut", onCopyOrCut, true);
    return () => {
      el.removeEventListener("keydown", onKeyDown, true);
      el.removeEventListener("copy", onCopyOrCut, true);
      el.removeEventListener("cut", onCopyOrCut, true);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-testid="protected-course-content"
      className={`edux-no-copy select-none ${className}`}
      onCopy={(e) => {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") e.preventDefault();
      }}
      onCut={(e) => {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") e.preventDefault();
      }}
      onContextMenu={(e) => {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") e.preventDefault();
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      {children}
    </div>
  );
}
