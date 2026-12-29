"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LogIn } from "@/components/ui/EduxIcons";
import { apiFetch, setClientSessionTokens } from "@/lib/api";
import { type AuthenticatedUser, useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/Primitives";
import { EduxLogo } from "@/components/ui/EduxLogo";

export default function LoginPage() {
  const router = useRouter();
  const setUser = useAppStore((s) => s.setUser);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const performLogin = async (ident: string, pass: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<{
        user: AuthenticatedUser;
        access_token: string;
        csrf_token: string;
      }>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier: ident.trim(), password: pass }),
      });
      setClientSessionTokens(res.access_token, res.csrf_token);
      setUser(res.user);
      if (res.user.role === "admin") router.push("/admin");
      else if (res.user.role === "teacher") router.push("/teacher");
      else if (res.user.role === "parent") router.push("/parent");
      else router.push("/student");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(identifier, password);
  };

  const quickAccounts = [
    { role: "Student", username: "student", password: "StudentEduX123!", testId: "quick-login-student" },
    { role: "Teacher", username: "teacher", password: "TeacherEduX123!", testId: "quick-login-teacher" },
    { role: "Parent", username: "parent", password: "ParentEduX123!", testId: "quick-login-parent" },
    { role: "Admin", username: "admin", password: "AdminEduX123!", testId: "quick-login-admin" },
  ] as const;

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="overflow-hidden rounded-[22px] bg-[#14241E] p-[5px] shadow-sm">
        <div className="flex items-center gap-3 px-5 py-3.5 text-white">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
            <EduxLogo size={24} />
          </span>
          <div>
            <div className="text-xs font-medium text-white/75">EduX Account</div>
            <h1 className="text-[22px] font-bold tracking-[-0.03em]">Sign in to EduX</h1>
          </div>
        </div>

        <div className="rounded-[17px] bg-white p-5 sm:p-6">
          <p className="text-xs leading-relaxed text-[#575550]">
            Students sign in with their username; parents, teachers, and admins can use username or email.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="login-identifier" className="block text-xs font-semibold text-[#141413]">
                Username or Email
              </label>
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. admin or your username"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] px-3.5 text-sm text-[#141413] placeholder:text-[#9A968E] focus:border-[#14241E] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#141413]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] pl-3.5 pr-10 text-sm text-[#141413] focus:border-[#14241E] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6B6860] hover:text-[#141413]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                <p className="font-semibold">{error}</p>
                <p className="mt-1 text-[11px] text-red-700">
                  Don&apos;t have an account yet?{" "}
                  <Link href="/register" className="font-bold underline">
                    Create an account first
                  </Link>
                  .
                </p>
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              <LogIn className="h-4 w-4" />
              Sign In
            </Button>
          </form>

          <div className="mt-5 rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3 text-[11px] text-[#575550]">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-semibold text-[#141413]">Quick Test Login (Dev)</span>
              <span className="text-[10.5px] text-[#7A7872]">1-click sign in</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {quickAccounts.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  disabled={loading}
                  data-testid={acc.testId}
                  onClick={() => {
                    setIdentifier(acc.username);
                    setPassword(acc.password);
                    void performLogin(acc.username, acc.password);
                  }}
                  className="flex flex-col items-start rounded-lg border border-[#D4CFC4] bg-white px-2.5 py-1.5 text-left transition-colors hover:border-[#14241E] hover:bg-[#F3EFE6] disabled:opacity-60"
                >
                  <span className="text-[11px] font-bold text-[#14241E]">{acc.role}</span>
                  <span className="font-mono text-[10px] text-[#6B6860]">{acc.username}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-[#575550]">
            New to EduX?{" "}
            <Link href="/register" className="font-semibold text-[#184E3B] underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
