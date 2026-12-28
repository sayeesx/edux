"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { apiFetch, clearClientSessionTokens } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { EduxLogo } from "@/components/ui/EduxLogo";

interface SidebarCourse {
  id: string;
  title_en: string;
  title_ml: string;
  subject_code: string;
  curriculum_code: string;
  grade: number;
}

function courseIcon(subjectCode: string, title: string): string {
  const s = `${subjectCode} ${title}`.toLowerCase();
  if (/(fraction|decimal|ഭിന്ന)/.test(s)) return "bi-pie-chart";
  if (/(geometry|solid|3d|area|ജ്യാമിത)/.test(s)) return "bi-box";
  if (/(factor|prime|number|math)/.test(s)) return "bi-123";
  if (/(water|rain|monsoon)/.test(s)) return "bi-droplet";
  if (/(plant|photo|leaf|bio)/.test(s)) return "bi-flower1";
  return "bi-book";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    language,
    highContrast,
    largeTextMode,
    setUser,
    setLanguage,
    setAccessibility,
  } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [sidebarCourses, setSidebarCourses] = useState<SidebarCourse[]>([]);

  const isPublicFullBleed =
    pathname === "/" || pathname?.startsWith("/student/lessons/");

  useEffect(() => {
    if (isPublicFullBleed) return;
    apiFetch<{ courses: SidebarCourse[] }>("/api/v1/catalog/courses")
      .then((r) => setSidebarCourses(r.courses || []))
      .catch(() => undefined);
  }, [isPublicFullBleed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (isPublicFullBleed) {
    return <div className="min-h-screen bg-[#FEFDFB]">{children}</div>;
  }

  const toggleLanguage = () => {
    const nextLang = language === "en" ? "ml" : "en";
    setLanguage(nextLang);
    if (user) {
      void apiFetch("/api/v1/auth/preferences", {
        method: "PATCH",
        body: JSON.stringify({ preferred_language: nextLang }),
      }).catch(() => undefined);
    }
  };

  const handleLogout = async () => {
    await apiFetch("/api/v1/auth/logout", { method: "POST" }).catch(() => undefined);
    clearClientSessionTokens();
    setUser(null);
    router.push("/login");
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) {
      router.push("/courses");
      return;
    }
    router.push(`/ask?q=${encodeURIComponent(q)}`);
  };

  const portalLabel = pathname?.startsWith("/teacher")
    ? "studio"
    : pathname?.startsWith("/parent")
    ? "family"
    : pathname?.startsWith("/admin")
    ? "admin"
    : "learn";

  const dashboardHref =
    user?.role === "teacher"
      ? "/teacher"
      : user?.role === "parent"
      ? "/parent"
      : user?.role === "admin"
      ? "/admin"
      : "/student";

  const primaryNav: Array<{ href: string; label: string; bi: string; externalStyle?: boolean }> = [
    { href: dashboardHref, label: language === "ml" ? "ഹോം" : "Overview", bi: "bi-grid-1x2-fill" },
    { href: "/courses", label: language === "ml" ? "പ്രകാശസംശ്ലേഷണം" : "Photosynthesis", bi: "bi-flower1" },
    { href: "/ask", label: language === "ml" ? "AI അധ്യാപകൻ" : "AI Teacher", bi: "bi-stars" },
    ...(user?.role === "teacher" || user?.role === "admin" || !user
      ? [{ href: "/teacher", label: language === "ml" ? "ടീച്ചർ സ്റ്റുഡിയോ" : "Teacher Studio", bi: "bi-easel2" }]
      : []),
    ...(user?.role === "parent" || user?.role === "admin" || !user
      ? [{ href: "/parent", label: language === "ml" ? "രക്ഷിതാക്കൾ" : "Parent Controls", bi: "bi-shield-check" }]
      : []),
    ...(user?.role === "admin"
      ? [{ href: "/admin", label: "Admin CMS", bi: "bi-sliders2" }]
      : []),
    { href: "/", label: "EduX.com", bi: "bi-arrow-up-right", externalStyle: true },
  ];

  const isNavActive = (href: string, label: string) => {
    if (href === "/") return false;
    if (label === "Overview" && pathname === dashboardHref) return true;
    if (href === dashboardHref && label !== "Overview") return false;
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  const initial = (user?.display_name || "E").trim().charAt(0).toUpperCase();

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <nav aria-label="Primary sidebar" className="space-y-0.5 px-3 pt-3">
        {primaryNav.map((item) => {
          const active = isNavActive(item.href, item.label);
          return (
            <Link
              key={`${item.href}-${item.label}`}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium transition-all ${
                active
                  ? "border border-[#E5E3DD] bg-white font-semibold text-[#141413] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                  : "border border-transparent text-[#3F3E3A] hover:bg-[#F0EFEA] hover:text-[#141413]"
              }`}
            >
              <i
                className={`bi ${item.bi} text-[14px] ${
                  active ? "text-[#0052CC]" : "text-[#6E6C66]"
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Dynamic Courses List matching Clay University sidebar */}
      {sidebarCourses.length > 0 && (
        <div className="edux-thin-scroll mt-5 flex-1 overflow-y-auto px-3 pb-4">
          <div className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8A8882]">
            Courses
          </div>
          <div className="space-y-0.5">
            {sidebarCourses.map((co) => {
              const activeCourse = pathname === `/courses/${co.id}`;
              return (
                <Link
                  key={co.id}
                  href={`/courses/${co.id}`}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    activeCourse
                      ? "border border-[#E5E3DD] bg-white font-semibold text-[#141413] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                      : "text-[#3F3E3A] hover:bg-[#F0EFEA] hover:text-[#141413]"
                  }`}
                >
                  <i
                    className={`bi ${courseIcon(co.subject_code, co.title_en)} text-[13px] text-[#6E6C66]`}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {language === "ml" && co.title_ml ? co.title_ml : co.title_en}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Accessibility & Account Footer */}
      <div className="mt-auto space-y-2 border-t border-[#E6E4DF] p-3">
        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Language switch"
            className="inline-flex h-8 flex-1 items-center rounded-lg border border-[#E5E3DD] bg-[#F4F2EC] p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => {
                if (language !== "en") void toggleLanguage();
              }}
              data-testid="sidebar-lang-en"
              className={`h-7 flex-1 rounded-md transition-colors ${
                language === "en"
                  ? "bg-[#14241E] text-white"
                  : "text-[#575550] hover:text-[#141413]"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => {
                if (language !== "ml") void toggleLanguage();
              }}
              data-testid="sidebar-lang-ml"
              className={`h-7 flex-1 rounded-md transition-colors ${
                language === "ml"
                  ? "bg-[#14241E] text-white"
                  : "text-[#575550] hover:text-[#141413]"
              }`}
            >
              മലയാളം
            </button>
          </div>
          <button
            type="button"
            aria-label="Toggle high contrast accessibility mode"
            onClick={() => setAccessibility({ highContrast: !highContrast })}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs transition-colors ${
              highContrast
                ? "border-[#141413] bg-[#141413] text-white"
                : "border-[#E5E3DD] bg-white text-[#575550] hover:text-[#141413]"
            }`}
          >
            <i className="bi bi-eye" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Toggle large readable text"
            onClick={() => setAccessibility({ largeTextMode: !largeTextMode })}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-[11px] font-semibold transition-colors ${
              largeTextMode
                ? "border-[#141413] bg-[#141413] text-white"
                : "border-[#E5E3DD] bg-white text-[#575550] hover:text-[#141413]"
            }`}
          >
            A+
          </button>
        </div>

        {user && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E3DD] bg-white px-2.5 py-2">
            <Link
              href={dashboardHref}
              onClick={() => setMobileOpen(false)}
              className="flex min-w-0 items-center gap-2"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#141413] text-[11px] font-bold text-white">
                {initial}
              </span>
              <div className="min-w-0">
                <div className="truncate text-[12.5px] font-semibold text-[#141413]">
                  {user.display_name}
                </div>
                <div className="truncate text-[10.5px] capitalize text-[#6E6C66]">
                  {user.role}
                </div>
              </div>
            </Link>
            <button
              type="button"
              aria-label="Sign Out"
              title="Sign Out"
              onClick={() => void handleLogout()}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#6E6C66] hover:bg-red-50 hover:text-red-600"
            >
              <i className="bi bi-box-arrow-right text-[14px]" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#FAF9F6] text-[#141413]">
      {/* Clay University-Style Sticky Clean White Top Bar */}
      <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between gap-3 border-b border-[#E6E4DF] bg-white px-3 sm:px-5">
        <div className="flex items-center gap-2.5 lg:w-[228px] lg:shrink-0">
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E4DF] bg-[#FAF9F6] text-[#141413] lg:hidden"
          >
            <i className={`bi ${mobileOpen ? "bi-x-lg" : "bi-list"} text-[18px]`} aria-hidden="true" />
          </button>
          <Link href="/" className="flex items-center gap-2">
            <EduxLogo size={28} />
            <span className="text-[16px] font-bold tracking-[-0.03em] text-[#141413]">
              EduX
            </span>
            <span className="text-[15px] font-normal tracking-[-0.02em] text-[#8A8882]">
              {portalLabel}
            </span>
          </Link>
        </div>

        {/* Center Search Input Pill */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden max-w-[540px] flex-1 items-center sm:flex"
        >
          <div className="relative flex w-full items-center">
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search EduX courses or ask AI. Learn your way."
              aria-label="Search EduX courses or ask AI"
              className="h-9 w-full rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] pl-3.5 pr-16 text-[13px] text-[#141413] placeholder:text-[#8A8882] transition-colors focus:border-[#141413] focus:bg-white focus:outline-none"
            />
            <span className="pointer-events-none absolute right-9 hidden items-center gap-1 md:inline-flex">
              <kbd className="rounded border border-[#E2E0DA] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#6E6C66]">
                ⌘
              </kbd>
              <kbd className="rounded border border-[#E2E0DA] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#6E6C66]">
                K
              </kbd>
            </span>
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-2 flex h-6 w-6 items-center justify-center rounded-md text-[#6E6C66] hover:text-[#141413]"
            >
              <i className="bi bi-search text-[13px]" aria-hidden="true" />
            </button>
          </div>
        </form>

        {/* Right Compact Action Buttons */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleLanguage()}
            aria-label="Switch language between English and Malayalam"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6E4DF] bg-[#FAF9F6] px-2.5 text-xs font-medium text-[#141413] hover:bg-[#F0EFEA] lg:hidden"
          >
            <i className="bi bi-translate text-[#035D44]" aria-hidden="true" />
            {language === "en" ? "CBSE" : "SCERT"}
          </button>

          {user ? (
            <>
              <Link
                href="/ask"
                className="hidden h-9 items-center gap-1.5 rounded-lg border border-[#E6E4DF] bg-[#FAF9F6] px-3 text-xs font-semibold text-[#141413] hover:bg-[#F0EFEA] sm:inline-flex"
              >
                <i className="bi bi-stars text-[#0052CC]" aria-hidden="true" />
                Ask AI
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 text-xs font-semibold text-white hover:bg-[#2C2B28]"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-lg bg-[#141413] px-3.5 text-xs font-semibold text-white hover:bg-[#2C2B28]"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="hidden h-9 items-center rounded-lg bg-[#141413] px-3.5 text-xs font-semibold text-white hover:bg-[#2C2B28] sm:inline-flex"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[280px] max-w-[84vw] flex-col bg-[#FAF9F6] shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-[#E6E4DF] bg-white px-4">
              <div className="flex items-center gap-2">
                <EduxLogo size={24} />
                <span className="text-sm font-bold text-[#141413]">EduX Navigation</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0EFEA] text-[#141413]"
              >
                <i className="bi bi-x-lg text-sm" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSearchSubmit} className="border-b border-[#E6E4DF] p-3">
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search courses or ask AI..."
                className="h-9 w-full rounded-lg border border-[#E6E4DF] bg-white px-3 text-xs text-[#141413]"
              />
            </form>
            <div className="min-h-0 flex-1 overflow-y-auto">{renderSidebarContent()}</div>
          </aside>
        </div>
      )}

      {/* Body Grid: Main first in DOM (mobile/a11y first!) + Left Sidebar via lg:order-1 */}
      <div className="flex min-h-[calc(100vh-56px)] flex-1">
        <div className="min-w-0 flex-1 bg-[#FAF9F6] p-0 lg:order-2 lg:p-3 lg:pb-6">
          <main className="mx-auto min-h-full w-full max-w-[1160px] bg-white px-4 py-6 sm:px-6 md:px-8 lg:rounded-2xl lg:border lg:border-[#E6E4DF] lg:px-10 lg:py-8">
            {children}
          </main>
        </div>

        <aside className="sticky top-14 hidden h-[calc(100vh-56px)] w-[244px] shrink-0 border-r border-[#E6E4DF] bg-[#FAF9F6] lg:order-1 lg:block">
          {renderSidebarContent()}
        </aside>
      </div>
    </div>
  );
}
