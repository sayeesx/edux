"use client";

import { useEffect, useState } from "react";

/**
 * SSR-safe hook tracking OS prefers-reduced-motion.
 * Allows GSAP timelines, Motion transitions, and 3D loops to simplify cleanly
 * while keeping every element visible in its final readable state.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (ev: MediaQueryListEvent) => setReduced(ev.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}
