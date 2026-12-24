"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { apiFetch, setClientSessionTokens } from "@/lib/api";
import { type AuthenticatedUser, useAppStore } from "@/store/useAppStore";
import { Button, Card } from "@/components/ui/Primitives";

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
    <div className="mx-auto max-w-md py-10">
      <Card className="p-6">
        <div className="font-mono text-[11px] font-medium uppercase tracking-wider text-zinc-400">
          EduX Account
        </div>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-zinc-950">
          Sign in to EduX
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
          Students sign in with their username; parents and teachers can use username or email.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-identifier" className="block text-xs font-medium text-zinc-700">
              Username or Email
            </label>
            <input
              id="login-identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-zinc-700">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            <LogIn className="h-4 w-4" />
            {loading ? "Signing In..." : "Sign In"}
          </Button>
        </form>

        <div className="mt-5 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-[11px] text-zinc-600">
          <span className="font-mono font-semibold text-zinc-900">Admin CMS (Dev):</span>{" "}
          username <code className="rounded bg-white px-1 py-0.5 font-mono text-zinc-900">admin</code> · password{" "}
          <code className="rounded bg-white px-1 py-0.5 font-mono text-zinc-900">AdminEduX123!</code>
        </div>

        <p className="mt-4 text-center text-xs text-zinc-600">
          New to EduX?{" "}
          <Link href="/register" className="font-medium text-zinc-950 underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}
