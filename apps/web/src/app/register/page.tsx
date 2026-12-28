"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck, UserPlus } from "lucide-react";
import { apiFetch, setClientSessionTokens } from "@/lib/api";
import { type AuthenticatedUser, useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/Primitives";
import { EduxLogo } from "@/components/ui/EduxLogo";

/**
 * Unified Sign-Up UI matching the exact Sign-In card aesthetic (`max-w-md`),
 * with Parent / Guardian Authorization opening cleanly as a separate Step 2
 * for Student registration.
 */
export default function RegisterPage() {
  const router = useRouter();
  const setUser = useAppStore((s) => s.setUser);

  const [tab, setTab] = useState<"student" | "parent" | "teacher" | "admin">("student");
  // Step 1 = Learner / Role details; Step 2 = Dedicated Parent Authorization step (for student signup)
  const [step, setStep] = useState<1 | 2>(1);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [grade, setGrade] = useState(5);
  const [ageYears, setAgeYears] = useState(10);
  const [curriculumCode, setCurriculumCode] = useState<"CBSE" | "KERALA_STATE">("CBSE");
  const [preferredLanguage, setPreferredLanguage] = useState<"en" | "ml">("en");
  const [specialization, setSpecialization] = useState("Science & Mathematics");

  // Step 2: Dedicated Parent / Guardian Authorization fields
  const [parentEmail, setParentEmail] = useState("");
  const [parentDisplayName, setParentDisplayName] = useState("");
  const [parentPassword, setParentPassword] = useState("");
  const [showParentPassword, setShowParentPassword] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const inputClass =
    "mt-1.5 h-11 w-full rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] px-3.5 text-sm text-[#141413] placeholder:text-[#9A968E] focus:border-[#14241E] focus:bg-white focus:outline-none";

  const handleContinueToParentStep = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (displayName.trim().length < 2) {
      setError("Please enter the student's name (at least 2 characters).");
      return;
    }
    if (!/^[a-zA-Z0-9_.-]{3,48}$/.test(username.trim())) {
      setError("Username must be 3–48 characters using letters, numbers, dots, hyphens, or underscores.");
      return;
    }
    if (password.length < 6) {
      setError("Student password must be at least 6 characters.");
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === "student" && step === 1) {
      handleContinueToParentStep(e);
      return;
    }
    if (tab === "student" && !consentAccepted) {
      setError("Please confirm parental consent to create the student account.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      let endpoint = "/api/v1/auth/register/student";
      let body: Record<string, unknown> = {};

      if (tab === "student") {
        endpoint = "/api/v1/auth/register/student";
        body = {
          username: username.trim(),
          password,
          display_name: displayName.trim(),
          grade,
          age_years: ageYears,
          curriculum_code: curriculumCode,
          preferred_language: preferredLanguage,
          parent_email: parentEmail.trim(),
          parent_display_name: parentDisplayName.trim(),
          parent_password: parentPassword,
          parental_consent_accepted: consentAccepted,
        };
      } else if (tab === "parent") {
        endpoint = "/api/v1/auth/register/parent";
        body = {
          email: email.trim(),
          username: username.trim(),
          password,
          display_name: displayName.trim(),
          preferred_language: preferredLanguage,
        };
      } else if (tab === "admin") {
        endpoint = "/api/v1/auth/register/admin";
        body = {
          email: email.trim(),
          username: username.trim(),
          password,
          display_name: displayName.trim(),
          preferred_language: preferredLanguage,
        };
      } else {
        endpoint = "/api/v1/auth/register/teacher";
        body = {
          email: email.trim(),
          username: username.trim(),
          password,
          display_name: displayName.trim(),
          specialization: specialization.trim(),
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

  const isParentStep = tab === "student" && step === 2;

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="overflow-hidden rounded-[22px] bg-[#14241E] p-[5px] shadow-sm">
        {/* Identical Header Bar to Sign In */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
              <EduxLogo size={24} />
            </span>
            <div>
              <div className="text-xs font-medium text-white/75">
                {tab === "student"
                  ? isParentStep
                    ? "Step 2 of 2 · Parent Sign-Up"
                    : "Step 1 of 2 · Student Details"
                  : "EduX Account"}
              </div>
              <h1 className="text-[22px] font-bold tracking-[-0.03em]">
                {isParentStep ? "Parent Verification" : "Create your account"}
              </h1>
            </div>
          </div>

          {tab === "student" && (
            <div className="flex items-center gap-1.5" aria-label={`Step ${step} of 2`}>
              <span
                className={`h-2 w-6 rounded-full transition-colors ${
                  step === 1 ? "bg-white" : "bg-emerald-400"
                }`}
              />
              <span
                className={`h-2 w-6 rounded-full transition-colors ${
                  step === 2 ? "bg-white" : "bg-white/25"
                }`}
              />
            </div>
          )}
        </div>

        <div className="rounded-[17px] bg-white p-5 sm:p-6">
          {/* Step 1: Role Switcher + Account Fields */}
          {!isParentStep ? (
            <>
              <p className="text-xs leading-relaxed text-[#575550]">
                {tab === "student"
                  ? "Enter student details first. Parent sign-up and consent open on the next step."
                  : "Fill in your account details below to get started on EduX."}
              </p>

              <div
                className="mt-4 grid grid-cols-4 gap-1.5 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] p-1"
                role="tablist"
                aria-label="Account role"
              >
                {(["student", "parent", "teacher", "admin"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="tab"
                    aria-selected={tab === r}
                    data-testid={`role-tab-${r}`}
                    onClick={() => {
                      setTab(r);
                      setStep(1);
                      setError("");
                    }}
                    className={`h-9 rounded-lg text-xs font-semibold capitalize transition-all ${
                      tab === r
                        ? "bg-[#14241E] text-white shadow-xs"
                        : "text-[#575550] hover:text-[#141413]"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-semibold text-[#141413]">
                    {tab === "student" ? "Student Name" : "Full Name"}
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={tab === "student" ? "e.g. Meera" : "Your full name"}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="reg-username" className="block text-xs font-semibold text-[#141413]">
                    Username
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. meera_5"
                    className={inputClass}
                  />
                </div>

                {tab !== "student" && (
                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-semibold text-[#141413]">
                      Email Address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={inputClass}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="reg-password" className="block text-xs font-semibold text-[#141413]">
                    Password ({tab === "student" ? "min 6 chars" : "min 8 chars"})
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="reg-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={tab === "student" ? 6 : 8}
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

                {tab === "teacher" && (
                  <div>
                    <label htmlFor="reg-spec" className="block text-xs font-semibold text-[#141413]">
                      Subject Specialization
                    </label>
                    <input
                      id="reg-spec"
                      type="text"
                      required
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                )}

                {tab === "student" ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="reg-curr" className="block text-xs font-semibold text-[#141413]">
                        Curriculum
                      </label>
                      <select
                        id="reg-curr"
                        value={curriculumCode}
                        onChange={(e) => setCurriculumCode(e.target.value as "CBSE" | "KERALA_STATE")}
                        className={inputClass}
                      >
                        <option value="CBSE">CBSE</option>
                        <option value="KERALA_STATE">Kerala SCERT</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="reg-lang" className="block text-xs font-semibold text-[#141413]">
                        Language
                      </label>
                      <select
                        id="reg-lang"
                        value={preferredLanguage}
                        onChange={(e) => setPreferredLanguage(e.target.value as "en" | "ml")}
                        className={inputClass}
                      >
                        <option value="en">English</option>
                        <option value="ml">മലയാളം</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="reg-grade" className="block text-xs font-semibold text-[#141413]">
                        Class / Grade
                      </label>
                      <select
                        id="reg-grade"
                        value={grade}
                        onChange={(e) => setGrade(Number(e.target.value))}
                        className={inputClass}
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
                          <option key={g} value={g}>
                            Class {g}{g === 1 ? " (1st Standard)" : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="reg-age" className="block text-xs font-semibold text-[#141413]">
                        Age (Years)
                      </label>
                      <input
                        id="reg-age"
                        type="number"
                        min={5}
                        max={16}
                        value={ageYears}
                        onChange={(e) => setAgeYears(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="reg-lang" className="block text-xs font-semibold text-[#141413]">
                      Preferred Language
                    </label>
                    <select
                      id="reg-lang"
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value as "en" | "ml")}
                      className={inputClass}
                    >
                      <option value="en">English</option>
                      <option value="ml">മലയാളം</option>
                    </select>
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
                    {error}
                  </div>
                )}

                {tab === "student" ? (
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    data-testid="next-parent-step-btn"
                  >
                    Continue to Parent Sign-Up
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button type="submit" size="lg" className="w-full" loading={loading}>
                    <UserPlus className="h-4 w-4" />
                    Create {tab.charAt(0).toUpperCase() + tab.slice(1)} Account
                  </Button>
                )}
              </form>
            </>
          ) : (
            /* Step 2: Dedicated Parent / Guardian Sign-Up Step */
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E2D9] bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-[#141413]">
                    Student: {displayName} (@{username.trim()})
                  </div>
                  <div className="text-[11px] text-[#6B6860]">
                    {curriculumCode === "KERALA_STATE" ? "Kerala SCERT" : "CBSE"} · Class {grade}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setError("");
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D4CFC4] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#141413] hover:bg-[#F3EFE6]"
                >
                  <ArrowLeft className="h-3 w-3" />
                  Edit
                </button>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-[#CFE3D9] bg-[#EEF4F0] p-3 text-xs text-[#14241E]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#184E3B]" />
                <span>
                  Student accounts collect zero child email addresses. Create or link a Parent account to authorize access and manage safety controls.
                </span>
              </div>

              <div>
                <label htmlFor="reg-p-name" className="block text-xs font-semibold text-[#141413]">
                  Parent / Guardian Name
                </label>
                <input
                  id="reg-p-name"
                  type="text"
                  required
                  value={parentDisplayName}
                  onChange={(e) => setParentDisplayName(e.target.value)}
                  placeholder="Parent full name"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="reg-p-email" className="block text-xs font-semibold text-[#141413]">
                  Parent Email Address
                </label>
                <input
                  id="reg-p-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={parentEmail}
                  onChange={(e) => setParentEmail(e.target.value)}
                  placeholder="parent@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="reg-p-pass" className="block text-xs font-semibold text-[#141413]">
                  Parent Portal Password (min 8 chars)
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="reg-p-pass"
                    type={showParentPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={parentPassword}
                    onChange={(e) => setParentPassword(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] pl-3.5 pr-10 text-sm text-[#141413] focus:border-[#14241E] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowParentPassword((s) => !s)}
                    aria-label={showParentPassword ? "Hide parent password" : "Show parent password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6B6860] hover:text-[#141413]"
                  >
                    {showParentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] p-3 text-xs leading-relaxed text-[#3F3E3A]">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  data-testid="parent-consent-checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#184E3B]"
                />
                <span>
                  I am the parent or legal guardian and grant verifiable DPDP consent for this child&apos;s EduX learning account.
                </span>
              </label>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                loading={loading}
                data-testid="complete-student-signup-btn"
              >
                <UserPlus className="h-4 w-4" />
                Complete Sign Up
              </Button>
            </form>
          )}

          <p className="mt-5 text-center text-xs text-[#575550]">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-[#184E3B] underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
