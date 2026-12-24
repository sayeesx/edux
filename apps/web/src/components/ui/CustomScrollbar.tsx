"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * Ultra-thin, simple custom floating scrollbar replacing the native HTML OS scrollbar.
 * Auto-hides cleanly on touch-only mobile devices and when the page has no vertical overflow.
 */
export function CustomScrollbar() {
  const [thumb, setThumb] = useState({ height: 0, top: 0, visible: false });
  const [active, setActive] = useState(false);
  const [dragging, setDragging] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragState = useRef<{ startY: number; startScroll: number } | null>(null);

  useEffect(() => {
    // Only render on fine-pointer desktop/laptop viewports
    if (typeof window === "undefined") return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const update = () => {
      const doc = document.documentElement;
      const scrollHeight = doc.scrollHeight;
      const clientHeight = window.innerHeight;
      if (scrollHeight <= clientHeight + 8) {
        setThumb({ height: 0, top: 0, visible: false });
        return;
      }
      const trackPad = 6;
      const trackH = clientHeight - trackPad * 2;
      const thumbH = Math.max(36, Math.min(140, (clientHeight / scrollHeight) * trackH));
      const maxScroll = Math.max(1, scrollHeight - clientHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const top = trackPad + ratio * (trackH - thumbH);
      setThumb({ height: thumbH, top, visible: true });
    };

    const onScroll = () => {
      update();
      setActive(true);
      if (hideTimer.current) clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => setActive(false), 1100);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(document.body);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", update);
      ro.disconnect();
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      if (!dragState.current) return;
      const doc = document.documentElement;
      const clientHeight = window.innerHeight;
      const maxScroll = Math.max(1, doc.scrollHeight - clientHeight);
      const trackH = clientHeight - 12 - thumb.height;
      if (trackH <= 0) return;
      const dy = e.clientY - dragState.current.startY;
      window.scrollTo({
        top: dragState.current.startScroll + (dy / trackH) * maxScroll,
        behavior: "instant" as ScrollBehavior,
      });
    };
    const onUp = () => {
      setDragging(false);
      dragState.current = null;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, thumb.height]);

  if (!thumb.visible) return null;

  return (
    <div
      aria-hidden="true"
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => {
        if (!dragging) setActive(false);
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const doc = document.documentElement;
        const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
        const ratio = Math.min(1, Math.max(0, e.clientY / window.innerHeight));
        window.scrollTo({ top: ratio * maxScroll, behavior: "smooth" });
      }}
      className="fixed top-0 right-0 z-[90] hidden h-full w-3 select-none md:block"
    >
      <div
        onMouseDown={(e) => {
          e.preventDefault();
          dragState.current = { startY: e.clientY, startScroll: window.scrollY };
          setDragging(true);
        }}
        style={{
          height: `${thumb.height}px`,
          transform: `translate3d(0, ${thumb.top}px, 0)`,
        }}
        className={`ml-auto mr-[3px] cursor-pointer rounded-full transition-[width,background-color,opacity] duration-150 ${
          dragging
            ? "w-[5px] bg-[#1b1a18]/65 opacity-100"
            : active
            ? "w-[4px] bg-[#1b1a18]/38 opacity-100 hover:w-[5px] hover:bg-[#1b1a18]/55"
            : "w-[3px] bg-[#1b1a18]/20 opacity-65 hover:w-[5px] hover:bg-[#1b1a18]/48 hover:opacity-100"
        }`}
      />
    </div>
  );
}
