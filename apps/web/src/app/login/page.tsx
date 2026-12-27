"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { apiFetch, setClientSessionTokens } from "@/lib/api";
import { type AuthenticatedUser, useAppStore } from "@/store/useAppStore";
import { Button, Card } from "@/components/ui/Primitives";
import { EduxLogo } from "@/components/ui/EduxLogo";

export default function LoginPage() {
  const router = useRouter();
  const setUser = useAppStore((s) => s.setUser);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<{
        user: AuthenticatedUser;
        access_token: string;
        csrf_token: string;
      }>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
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

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="overflow-hidden rounded-[22px] bg-[#6E2CF4] p-[5px]">
        <div className="flex items-center gap-3 px-5 py-3.5 text-white">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
            <EduxLogo size={24} />
          </span>
          <div>
            <div className="text-xs font-medium text-white/80">EduX Account</div>
            <h1 className="text-[22px] font-bold tracking-[-0.03em]">Sign in to EduX</h1>
          </div>
        </div>
        <div className="rounded-[17px] bg-white p-5 sm:p-6">
          <p className="text-xs leading-relaxed text-[#575550]">
            Students sign in with their username; parents and teachers can use username or email.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="login-identifier" className="block text-xs font-semibold text-[#141413]">
                Username or Email
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] px-3.5 text-sm text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#141413]">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] px-3.5 text-sm text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              <LogIn className="h-4 w-4" />
              Sign In
            </Button>
          </form>

          <div className="mt-5 rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3 text-[11px] text-[#575550]">
            <span className="font-mono font-semibold text-[#141413]">Admin CMS (Dev):</span>{" "}
            username <code className="rounded bg-white px-1 py-0.5 font-mono text-[#141413]">admin</code> · password{" "}
            <code className="rounded bg-white px-1 py-0.5 font-mono text-[#141413]">AdminEduX123!</code>
          </div>

          <p className="mt-4 text-center text-xs text-[#575550]">
            New to EduX?{" "}
            <Link href="/register" className="font-semibold text-[#6E2CF4] underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
