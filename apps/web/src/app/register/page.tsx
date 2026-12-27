"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, UserPlus } from "lucide-react";
import { apiFetch, setClientSessionTokens } from "@/lib/api";
import { type AuthenticatedUser, useAppStore } from "@/store/useAppStore";
import { Button, Card } from "@/components/ui/Primitives";
import { EduxLogo } from "@/components/ui/EduxLogo";

export default function RegisterPage() {
  const router = useRouter();
  const setUser = useAppStore((s) => s.setUser);

  const [tab, setTab] = useState<"student" | "parent" | "teacher" | "admin">("student");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [grade, setGrade] = useState(5);
  const [ageYears, setAgeYears] = useState(10);
  const [curriculumCode, setCurriculumCode] = useState<"CBSE" | "KERALA_STATE">("CBSE");
  const [preferredLanguage, setPreferredLanguage] = useState<"en" | "ml">("en");
  const [specialization, setSpecialization] = useState("Science & Mathematics");

  // Verifiable parental consent fields for student signup
  const [parentEmail, setParentEmail] = useState("");
  const [parentDisplayName, setParentDisplayName] = useState("");
  const [parentPassword, setParentPassword] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      let endpoint = "/api/v1/auth/register/student";
      let body: Record<string, unknown> = {};

      if (tab === "student") {
        endpoint = "/api/v1/auth/register/student";
        body = {
          username,
          password,
          display_name: displayName,
          grade,
          age_years: ageYears,
          curriculum_code: curriculumCode,
          preferred_language: preferredLanguage,
          parent_email: parentEmail,
          parent_display_name: parentDisplayName,
          parent_password: parentPassword,
          parental_consent_accepted: consentAccepted,
        };
      } else if (tab === "parent") {
        endpoint = "/api/v1/auth/register/parent";
        body = {
          email,
          username,
          password,
          display_name: displayName,
          preferred_language: preferredLanguage,
        };
      } else if (tab === "admin") {
        endpoint = "/api/v1/auth/register/admin";
        body = {
          email,
          username,
          password,
          display_name: displayName,
          preferred_language: preferredLanguage,
        };
      } else {
        endpoint = "/api/v1/auth/register/teacher";
        body = {
          email,
          username,
          password,
          display_name: displayName,
          specialization,
          preferred_language: preferredLanguage,
        };
      }

      const res = await apiFetch<{
        user: AuthenticatedUser;
        access_token: string;
        csrf_token: string;
      }>(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
      });

      setClientSessionTokens(res.access_token, res.csrf_token);
      setUser(res.user);

      if (res.user.role === "admin") router.push("/admin");
      else if (res.user.role === "teacher") router.push("/teacher");
      else if (res.user.role === "parent") router.push("/parent");
      else router.push("/student");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl py-4 sm:py-6">
      <div className="overflow-hidden rounded-[22px] bg-[#0052CC] p-[5px]">
        <div className="flex items-center gap-3 px-5 py-3.5 text-white">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
            <EduxLogo size={24} />
          </span>
          <div>
            <div className="text-xs font-medium text-white/80">EduX Onboarding</div>
            <h1 className="text-[22px] font-bold tracking-[-0.03em] sm:text-[26px]">
              Create Your EduX Account
            </h1>
          </div>
        </div>
        <div className="rounded-[17px] bg-white p-5 sm:p-6">
        <p className="text-xs leading-relaxed text-[#575550]">
          Choose your role below. Student accounts require parent authorization and collect zero personal child email addresses.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist" aria-label="Account role">
          {(["student", "parent", "teacher", "admin"] as const).map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={tab === r}
              data-testid={`role-tab-${r}`}
              onClick={() => {
                setTab(r);
                setError("");
              }}
              className={`min-h-[40px] rounded-xl border text-xs font-semibold capitalize transition-all ${
                tab === r
                  ? "border-[#141413] bg-[#141413] text-white"
                  : "border-[#E6E4DF] bg-[#FAF9F6] text-[#3F3E3A] hover:border-[#141413]"
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-bold text-slate-800">
                {tab === "student" ? "Child's First / Display Name" : "Full Name"}
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-username" className="block text-xs font-bold text-slate-800">
                Username
              </label>
              <input
                id="reg-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 px-3 text-sm"
              />
            </div>
          </div>

          {tab !== "student" && (
            <div>
              <label htmlFor="reg-email" className="block text-xs font-bold text-slate-800">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 px-3 text-sm"
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="block text-xs font-bold text-slate-800">
                Password ({tab === "student" ? "min 6 chars" : "min 8 chars"})
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={tab === "student" ? 6 : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="reg-lang" className="block text-xs font-bold text-slate-800">
                Preferred Language
              </label>
              <select
                id="reg-lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as "en" | "ml")}
                className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 bg-white px-3 text-sm"
              >
                <option value="en">English</option>
                <option value="ml">മലയാളം (Malayalam)</option>
              </select>
            </div>
          </div>

          {tab === "teacher" && (
            <div>
              <label htmlFor="reg-spec" className="block text-xs font-bold text-slate-800">
                Subject Specialization
              </label>
              <input
                id="reg-spec"
                type="text"
                required
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 px-3 text-sm"
              />
            </div>
          )}

          {tab === "student" && (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="reg-curr" className="block text-xs font-bold text-slate-800">
                    Curriculum
                  </label>
                  <select
                    id="reg-curr"
                    value={curriculumCode}
                    onChange={(e) =>
                      setCurriculumCode(e.target.value as "CBSE" | "KERALA_STATE")
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 bg-white px-3 text-sm"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="KERALA_STATE">Kerala State (SCERT)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="reg-grade" className="block text-xs font-bold text-slate-800">
                    Class / Grade
                  </label>
                  <select
                    id="reg-grade"
                    value={grade}
                    onChange={(e) => setGrade(Number(e.target.value))}
                    className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 bg-white px-3 text-sm"
                  >
                    {[3, 4, 5, 6, 7, 8].map((g) => (
                      <option key={g} value={g}>
                        Class {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reg-age" className="block text-xs font-bold text-slate-800">
                    Age (Years)
                  </label>
                  <input
                    id="reg-age"
                    type="number"
                    min={8}
                    max={15}
                    value={ageYears}
                    onChange={(e) => setAgeYears(Number(e.target.value))}
                    className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border-2 border-teal-200 bg-teal-50/50 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-teal-950">
                  <ShieldCheck className="h-5 w-5 text-brand" />
                  Parent / Guardian Authorization (DPDP Child Safety)
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-p-name" className="block text-xs font-bold text-slate-800">
                      Parent Name
                    </label>
                    <input
                      id="reg-p-name"
                      type="text"
                      required
                      value={parentDisplayName}
                      onChange={(e) => setParentDisplayName(e.target.value)}
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-p-email" className="block text-xs font-bold text-slate-800">
                      Parent Email
                    </label>
                    <input
                      id="reg-p-email"
                      type="email"
                      required
                      value={parentEmail}
                      onChange={(e) => setParentEmail(e.target.value)}
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="reg-p-pass" className="block text-xs font-bold text-slate-800">
                    Parent Portal Password (min 8 chars — creates linked Parent Account)
                  </label>
                  <input
                    id="reg-p-pass"
                    type="password"
                    required
                    minLength={8}
                    value={parentPassword}
                    onChange={(e) => setParentPassword(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-800">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    data-testid="parental-consent-checkbox"
                    className="mt-0.5 h-4 w-4 accent-brand"
                  />
                  <span>
                    I am the parent or legal guardian and grant verifiable consent for this child learning profile, AI tutor assistance, and learning progress tracking. I understand raw microphone audio is never stored and I can revoke permissions or delete data anytime.
                  </span>
                </label>
              </div>
            </>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" loading={loading}>
            <UserPlus className="h-5 w-5" />
            {`Create ${tab} Account`}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-[#575550]">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-[#0052CC] underline">
            Sign in
          </Link>
        </p>
        </div>
      </div>
    </div>
  );
}
