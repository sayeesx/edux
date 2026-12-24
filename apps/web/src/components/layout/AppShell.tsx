"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Eye,
  Globe,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { apiFetch, clearClientSessionTokens } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";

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

  // Full-bleed public landing page and interactive cinema routes hide the dashboard sidebar
  if (pathname === "/" || pathname?.startsWith("/student/lessons/")) {
    return <div className="min-h-screen bg-[#FEFDFB]">{children}</div>;
  }

  const toggleLanguage = async () => {
    const nextLang = language === "en" ? "ml" : "en";
    setLanguage(nextLang);
    if (user) {
      await apiFetch("/api/v1/auth/preferences", {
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

  const dashboardHref =
    user?.role === "student"
      ? "/student"
      : user?.role === "teacher"
      ? "/teacher"
      : user?.role === "parent"
      ? "/parent"
      : user?.role === "admin"
      ? "/admin"
      : "/student";

  const navItems: Array<{ href: string; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { href: "/", label: "Website", icon: Home },
    { href: dashboardHref, label: "Dashboard", icon: LayoutDashboard },
    { href: "/courses", label: "Courses", icon: BookOpen },
    { href: "/ask", label: "Ask AI", icon: Sparkles },
  ];

  if (user?.role === "teacher" || user?.role === "admin") {
    navItems.push({ href: "/teacher", label: "Studio", icon: GraduationCap });
  }
  if (user?.role === "admin") {
    navItems.push({ href: "/admin", label: "Admin", icon: Shield });
  }
  if (user?.role === "parent") {
    navItems.push({ href: "/parent", label: "Family", icon: Users });
  }
  if (!user) {
    navItems.push({ href: "/login", label: "Sign In", icon: LogIn });
  } else {
    navItems.push({ href: dashboardHref, label: "Profile", icon: User });
  }

  const isActive = (href: string, label: string) => {
    if (label === "Profile" && user) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  const initial = (user?.display_name || "E").trim().charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen bg-[#F7F6F2] text-[#1B1A18]">
      {/* Main Column (first in DOM so mobile/a11y queries hit visible page content before desktop sidebar) */}
      <div className="flex min-w-0 flex-1 flex-col lg:order-2">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E6E3DC] bg-[#FEFDFB]/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#035D44] text-[11px] font-extrabold text-[#C5E000]">
              EX
            </span>
            <span className="text-base font-bold tracking-[-0.03em] text-[#1B1A18]">EduX</span>
          </Link>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void toggleLanguage()}
              aria-label="Switch language between English and Malayalam"
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#E6E3DC] bg-[#F4F3F0] px-2.5 text-xs font-medium text-[#1B1A18]"
            >
              <Globe className="h-3.5 w-3.5 text-[#035D44]" />
              {language === "en" ? "മലയാളം" : "EN"}
            </button>
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen((o) => !o)}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] text-[#1B1A18]"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {mobileOpen && (
          <div className="border-b border-[#E6E3DC] bg-[#FEFDFB] px-4 py-3 lg:hidden">
            <nav aria-label="Main controls" className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={`m-${item.href}-${item.label}`}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl bg-[#F4F3F0] px-3 py-2 text-xs font-semibold text-[#1B1A18]"
                  >
                    <Icon className="h-4 w-4 text-[#035D44]" />
                    {item.label}
                  </Link>
                );
              })}
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void handleLogout();
                  }}
                  className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              )}
            </nav>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1140px] flex-1 px-5 py-7 md:px-10 md:py-9">
          {children}
        </main>
      </div>

      {/* Fixed Warm Tactile Left Sidebar matching EduX Main Landing Page */}
      <aside className="sticky top-0 hidden h-screen w-[236px] shrink-0 flex-col border-r border-[#E6E3DC] bg-[#FEFDFB] lg:order-1 lg:flex">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#035D44] text-xs font-extrabold text-[#C5E000] shadow-sm">
              EX
            </span>
            <span className="text-[18px] font-bold tracking-[-0.03em] text-[#1B1A18]">
              EduX
            </span>
          </Link>
        </div>

        <nav aria-label="Primary sidebar" className="flex-1 space-y-1 px-3 py-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.label);
            return (
              <Link
                key={`${item.href}-${item.label}`}
                href={item.href}
                className={`flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] font-medium transition-colors ${
                  active
                    ? "bg-[#035D44]/[0.10] font-semibold text-[#035D44]"
                    : "text-[#6B6860] hover:bg-[#F4F3F0] hover:text-[#1B1A18]"
                }`}
              >
                <Icon className={`h-[18px] w-[18px] ${active ? "text-[#035D44]" : "text-[#6B6860]"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Compact Language & Accessibility Utilities */}
        <div className="space-y-2 border-t border-[#E6E3DC] px-3 py-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void toggleLanguage()}
              aria-label="Switch language between English and Malayalam"
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-[#F4F3F0] px-2 text-xs font-medium text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              <Globe className="h-3.5 w-3.5 text-[#035D44]" />
              {language === "en" ? "മലയാളം" : "English"}
            </button>
            <button
              type="button"
              aria-label="Toggle high contrast accessibility mode"
              onClick={() => setAccessibility({ highContrast: !highContrast })}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                highContrast
                  ? "border-[#035D44] bg-[#035D44] text-white"
                  : "border-[#E6E3DC] bg-[#F4F3F0] text-[#6B6860] hover:text-[#1B1A18]"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Toggle large readable text"
              onClick={() => setAccessibility({ largeTextMode: !largeTextMode })}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border text-[11px] font-semibold transition-colors ${
                largeTextMode
                  ? "border-[#035D44] bg-[#035D44] text-white"
                  : "border-[#E6E3DC] bg-[#F4F3F0] text-[#6B6860] hover:text-[#1B1A18]"
              }`}
            >
              A+
            </button>
          </div>
        </div>

        {/* Bottom Pinned User Account Card */}
        <div className="border-t border-[#E6E3DC] p-3">
          {user ? (
            <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-2 hover:bg-[#F4F3F0]">
              <Link href={dashboardHref} className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#035D44] text-sm font-bold text-[#C5E000]">
                  {initial}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-[#1B1A18]">
                    {user.display_name}
                  </div>
                  <div className="truncate font-mono text-[11px] text-[#6B6860]">
                    {user.role} · {user.username}
                  </div>
                </div>
              </Link>
              <button
                type="button"
                aria-label="Sign Out"
                title="Sign Out"
                onClick={() => void handleLogout()}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6B6860] hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Link
                href="/login"
                className="flex h-9 flex-1 items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] text-xs font-semibold text-[#1B1A18] hover:bg-[#F4F3F0]"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="flex h-9 flex-1 items-center justify-center rounded-xl bg-[#035D44] text-xs font-semibold text-white hover:bg-[#024A36]"
              >
                Start Free
              </Link>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
