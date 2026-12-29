"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Eye, Type, SlidersHorizontal } from "@/components/ui/EduxIcons";
import { apiFetch, clearClientSessionTokens } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/Primitives";
import { EduxLogo } from "@/components/ui/EduxLogo";

export function TopNav() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    user,
    highContrast,
    largeTextMode,
    setUser,
    setAccessibility,
  } = useAppStore();

  if (pathname?.startsWith("/student/lessons/")) {
    return null;
  }

  const handleLogout = async () => {
    await apiFetch("/api/v1/auth/logout", { method: "POST" }).catch(() => undefined);
    clearClientSessionTokens();
    setUser(null);
    router.push("/login");
  };

  const homeHref =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "teacher"
      ? "/teacher"
      : user?.role === "parent"
      ? "/parent"
      : user?.role === "student"
      ? "/student"
      : "/";

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 md:px-6">
        <Link href={homeHref} className="flex items-center gap-2.5 text-zinc-950">
          <EduxLogo size={26} />
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-semibold tracking-[-0.025em]">EduX</span>
            <span className="hidden rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 sm:inline">
              Photosynthesis · Interactive Biology
            </span>
          </div>
        </Link>

        <nav aria-label="Main controls" className="flex flex-wrap items-center gap-1.5">
          <Link
            href="/settings"
            data-testid="topnav-settings-link"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Settings</span>
          </Link>

          <button
            type="button"
            aria-label="Toggle high contrast accessibility mode"
            onClick={() => setAccessibility({ highContrast: !highContrast })}
            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              highContrast
                ? "border-zinc-950 bg-zinc-950 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Contrast</span>
          </button>

          <button
            type="button"
            aria-label="Toggle large readable text"
            onClick={() => setAccessibility({ largeTextMode: !largeTextMode })}
            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              largeTextMode
                ? "border-zinc-950 bg-zinc-950 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
            }`}
          >
            <Type className="h-3.5 w-3.5" />
            <span>A+</span>
          </button>

          {user ? (
            <div className="ml-1 flex items-center gap-1.5">
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className="inline-flex h-8 items-center rounded-lg border border-zinc-950 bg-zinc-950 px-2.5 text-xs font-medium text-white hover:bg-zinc-800"
                >
                  Admin Studio
                </Link>
              )}
              <Link
                href={homeHref}
                className="inline-flex h-8 items-center rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
              >
                {user.display_name}
              </Link>
              <Button size="sm" variant="ghost" onClick={() => void handleLogout()}>
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </div>
          ) : (
            <div className="ml-1 flex items-center gap-1.5">
              <Link href="/login">
                <Button size="sm" variant="ghost">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
