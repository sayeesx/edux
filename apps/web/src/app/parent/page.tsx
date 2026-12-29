"use client";
import { Glyph } from "@/components/ui/EduxIcons";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Badge, Button, Card } from "@/components/ui/Primitives";

interface ChildSummary {
  student_id: string;
  username: string;
  display_name: string;
  preferred_language: "en" | "ml";
  grade: number;
  age_years: number;
  curriculum_code: "CBSE" | "KERALA_STATE";
  daily_limit_minutes: number;
  microphone_allowed: boolean;
  ai_tutor_allowed: boolean;
  consents: Record<string, boolean>;
  measured_summary: {
    completed_lessons: number;
    total_study_minutes: number;
    total_question_attempts: number;
    correct_question_attempts: number;
    measured_accuracy_pct: number | null;
  };
}

interface ChildActivityDetail {
  lessons_activity: Array<{
    lesson_id: string;
    lesson_title: string;
    status: string;
    completion_pct: number;
    time_spent_seconds: number;
  }>;
  learning_states: Array<{
    subject_name: string;
    concept_tag: string;
    mastery_status: string;
    evidence_accuracy_pct: number;
  }>;
  tutor_sessions_count: number;
}

export default function ParentDashboardPage() {
  const router = useRouter();
  const [children, setChildren] = useState<ChildSummary[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [activityDetail, setActivityDetail] = useState<ChildActivityDetail | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [childName, setChildName] = useState("");
  const [childUsername, setChildUsername] = useState("");
  const [childPassword, setChildPassword] = useState("");
  const [childGrade, setChildGrade] = useState(5);
  const [childAge] = useState(10);
  const [childCurr, setChildCurr] = useState<"CBSE" | "KERALA_STATE">("CBSE");
  const [childLang, setChildLang] = useState<"en" | "ml">("en");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [banner, setBanner] = useState("");

  const loadChildren = async () => {
    try {
      const res = await apiFetch<{ children: ChildSummary[] }>("/api/v1/parent/children");
      setChildren(res.children);
      if (res.children[0] && !selectedChildId) {
        setSelectedChildId(res.children[0].student_id);
      }
    } catch {
      router.push("/login");
    }
  };

  useEffect(() => {
    void loadChildren();
  }, []);

  useEffect(() => {
    if (!selectedChildId) {
      setActivityDetail(null);
      return;
    }
    apiFetch<ChildActivityDetail>(`/api/v1/parent/children/${selectedChildId}/activity`)
      .then(setActivityDetail)
      .catch(() => setActivityDetail(null));
  }, [selectedChildId]);

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner("");
    try {
      const res = await apiFetch<{ student_id: string }>("/api/v1/parent/children", {
        method: "POST",
        body: JSON.stringify({
          username: childUsername.trim(),
          password: childPassword,
          display_name: childName.trim(),
          grade: childGrade,
          age_years: childAge,
          curriculum_code: childCurr,
          preferred_language: childLang,
          consent_granted: true,
        }),
      });
      setChildName("");
      setChildUsername("");
      setChildPassword("");
      setShowAddForm(false);
      setSelectedChildId(res.student_id);
      setBanner("Child profile created with verifiable parental consent.");
      await loadChildren();
    } catch (err) {
      setBanner(err instanceof Error ? err.message : "Failed to create child profile.");
    }
  };

  const toggleConsent = async (
    studentId: string,
    consentType: "ai_tutor" | "voice_microphone" | "progress_analytics",
    granted: boolean
  ) => {
    await apiFetch(`/api/v1/parent/children/${studentId}/consent`, {
      method: "PUT",
      body: JSON.stringify({ consent_type: consentType, granted }),
    });
    setBanner(`Updated ${consentType.replace(/_/g, " ")} permission.`);
    await loadChildren();
  };

  const updateChildLimitOrLang = async (
    studentId: string,
    patch: Record<string, unknown>
  ) => {
    await apiFetch(`/api/v1/parent/children/${studentId}/controls`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setBanner("Updated child controls.");
    await loadChildren();
  };

  const deleteChildPermanently = async (studentId: string) => {
    await apiFetch(`/api/v1/parent/children/${studentId}`, { method: "DELETE" });
    setConfirmDeleteId(null);
    setSelectedChildId(null);
    setBanner("Child account and all associated learning data permanently deleted.");
    await loadChildren();
  };

  const activeChild = children.find((c) => c.student_id === selectedChildId) ?? null;

  return (
    <div className="space-y-7">
      {/* Clay University Family & Privacy Header */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#057A4B]">
              <Glyph name="bi-shield-check" className="inline-block h-4 w-4" aria-hidden="true"  />
              Parent Monitoring &amp; DPDP Privacy Controls
            </p>
            <h1 className="mt-0.5 text-[26px] font-bold tracking-[-0.03em] text-[#141413] sm:text-[32px]">
              Family Learning &amp; Child Safety
            </h1>
          </div>
          <Button onClick={() => setShowAddForm((s) => !s)} data-testid="add-child-toggle-btn">
            <Glyph name={showAddForm ? "bi-x-lg" : "bi-person-plus-fill"} className="inline-block h-4 w-4" aria-hidden="true"  />
            {showAddForm ? "Close Form" : "Add Child Profile"}
          </Button>
        </div>

        {banner && (
          <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-semibold text-[#065F46]">
            {banner}
          </div>
        )}
      </section>

      {showAddForm && (
        <div className="overflow-hidden rounded-[22px] bg-[#057A4B] p-[5px]">
          <div className="rounded-[17px] bg-white p-5">
            <h2 className="text-[17px] font-bold text-[#141413]">
              Create Parent-Managed Child Profile
            </h2>
            <p className="mt-1 text-xs text-[#6E6C66]">
              Verifiable parental consent is recorded automatically and can be adjusted or revoked
              anytime.
            </p>
            <form onSubmit={handleAddChild} className="mt-4 grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Child Display Name"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                className="h-11 rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] px-3 text-sm focus:border-[#141413] focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                required
                placeholder="Child Username"
                value={childUsername}
                onChange={(e) => setChildUsername(e.target.value)}
                className="h-11 rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] px-3 text-sm focus:border-[#141413] focus:bg-white focus:outline-none"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Child Password (min 6 chars)"
                value={childPassword}
                onChange={(e) => setChildPassword(e.target.value)}
                className="h-11 rounded-xl border border-[#DFDDD6] bg-[#FAF9F6] px-3 text-sm focus:border-[#141413] focus:bg-white focus:outline-none"
              />
              <select
                value={childCurr}
                onChange={(e) => setChildCurr(e.target.value as "CBSE" | "KERALA_STATE")}
                className="h-11 rounded-xl border border-[#DFDDD6] bg-white px-3 text-sm"
              >
                <option value="CBSE">CBSE</option>
                <option value="KERALA_STATE">Kerala State</option>
              </select>
              <select
                value={childGrade}
                onChange={(e) => setChildGrade(Number(e.target.value))}
                className="h-11 rounded-xl border border-[#DFDDD6] bg-white px-3 text-sm"
              >
                {[3, 4, 5, 6, 7, 8].map((g) => (
                  <option key={g} value={g}>
                    Class {g}
                  </option>
                ))}
              </select>
              <select
                value={childLang}
                onChange={(e) => setChildLang(e.target.value as "en" | "ml")}
                className="h-11 rounded-xl border border-[#DFDDD6] bg-white px-3 text-sm"
              >
                <option value="en">English</option>
                <option value="ml">SCERT Track</option>
              </select>
              <div className="sm:col-span-3">
                <Button type="submit" data-testid="submit-create-child-btn">
                  Authorize &amp; Create Child Account
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {children.length === 0 ? (
        <Card className="py-8 text-center text-sm text-[#575550]">
          No child profiles linked yet. Click &ldquo;Add Child Profile&rdquo; above to create one.
        </Card>
      ) : (
        <>
          <div className="edux-thin-scroll flex items-center gap-2 overflow-x-auto pb-1">
            {children.map((c) => (
              <button
                key={c.student_id}
                type="button"
                onClick={() => setSelectedChildId(c.student_id)}
                className={`shrink-0 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                  selectedChildId === c.student_id
                    ? "border-[#141413] bg-[#141413] text-white"
                    : "border-[#E6E4DF] bg-white text-[#3F3E3A] hover:bg-[#FAF9F6]"
                }`}
              >
                {c.display_name} (@{c.username} · Class {c.grade})
              </button>
            ))}
          </div>

          {activeChild && (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Left Column: Measured Learning Activity (Cobalt Frame) */}
              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-[22px] bg-[#0052CC] p-[5px]">
                  <div className="flex items-center justify-between px-4 py-3 text-white">
                    <div>
                      <div className="text-xs font-medium text-white/80">Measured Activity</div>
                      <h2 className="text-[19px] font-bold tracking-[-0.02em]">
                        {activeChild.display_name}&apos;s Real Progress
                      </h2>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#0052CC]">
                      <Glyph name="bi-activity" className="inline-block h-4 w-4 text-[16px]" aria-hidden="true"  />
                    </span>
                  </div>

                  <div className="space-y-4 rounded-[17px] bg-white p-4 sm:p-5">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3.5">
                        <div className="text-[11px] font-semibold text-[#6E6C66]">
                          Completed Lessons
                        </div>
                        <div className="mt-1 font-mono text-2xl font-bold text-[#057A4B]">
                          {activeChild.measured_summary.completed_lessons}
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3.5">
                        <div className="text-[11px] font-semibold text-[#6E6C66]">
                          Measured Study Time
                        </div>
                        <div className="mt-1 font-mono text-2xl font-bold text-[#141413]">
                          {activeChild.measured_summary.total_study_minutes}m
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3.5">
                        <div className="text-[11px] font-semibold text-[#6E6C66]">
                          Question Accuracy
                        </div>
                        <div className="mt-1 font-mono text-2xl font-bold text-[#0052CC]">
                          {activeChild.measured_summary.measured_accuracy_pct !== null
                            ? `${activeChild.measured_summary.measured_accuracy_pct}%`
                            : "—"}
                        </div>
                      </div>
                    </div>

                    {activityDetail && (
                      <div className="space-y-2 pt-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A7872]">
                          Lesson History ({activityDetail.lessons_activity.length}) · Tutor Sessions:{" "}
                          {activityDetail.tutor_sessions_count}
                        </div>
                        {activityDetail.lessons_activity.length === 0 ? (
                          <p className="text-xs text-[#6E6C66]">
                            No completed lessons recorded yet for this profile.
                          </p>
                        ) : (
                          activityDetail.lessons_activity.map((la) => (
                            <div
                              key={la.lesson_id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] px-3.5 py-2.5 text-xs"
                            >
                              <span className="font-semibold text-[#141413]">
                                {la.lesson_title}
                              </span>
                              <Badge tone={la.status === "completed" ? "emerald" : "amber"}>
                                {la.completion_pct}% ({la.status})
                              </Badge>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Safety, Consent & Erasure */}
              <div className="lg:col-span-5">
                <Card className="space-y-3.5">
                  <h2 className="text-[17px] font-bold text-[#141413]">
                    Safety, Consent &amp; Session Controls
                  </h2>

                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-bold text-[#141413]">
                        <Glyph name={
                            activeChild.microphone_allowed
                              ? "bi-mic-fill text-[#057A4B]"
                              : "bi-mic-mute-fill text-[#7A7872]"
                          } className="inline-block h-4 w-4"
                          aria-hidden="true"
                         />
                        Voice Microphone Access
                      </div>
                      <p className="text-xs text-[#6E6C66]">
                        Ephemeral speech recognition (no audio stored)
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={activeChild.microphone_allowed ? "primary" : "outline"}
                      data-testid="toggle-mic-consent-btn"
                      onClick={() =>
                        void toggleConsent(
                          activeChild.student_id,
                          "voice_microphone",
                          !activeChild.microphone_allowed
                        )
                      }
                    >
                      {activeChild.microphone_allowed ? "Allowed" : "Blocked"}
                    </Button>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3.5">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#141413]">AI Tutor Access</div>
                      <p className="text-xs text-[#6E6C66]">
                        Context-aware moderated Socratic AI tutor
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={activeChild.ai_tutor_allowed ? "primary" : "outline"}
                      onClick={() =>
                        void toggleConsent(
                          activeChild.student_id,
                          "ai_tutor",
                          !activeChild.ai_tutor_allowed
                        )
                      }
                    >
                      {activeChild.ai_tutor_allowed ? "Enabled" : "Paused"}
                    </Button>
                  </div>

                  <div className="rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3.5">
                    <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#141413]">
                      <span className="inline-flex items-center gap-1.5">
                        <Glyph name="bi-clock" className="inline-block h-4 w-4 text-[#0052CC]" aria-hidden="true"  />
                        Daily Session Limit
                      </span>
                      <select
                        value={activeChild.daily_limit_minutes}
                        onChange={(e) =>
                          void updateChildLimitOrLang(activeChild.student_id, {
                            daily_limit_minutes: Number(e.target.value),
                          })
                        }
                        className="rounded-lg border border-[#DFDDD6] bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        {[30, 45, 60, 90, 120].map((m) => (
                          <option key={m} value={m}>
                            {m} mins
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="rounded-xl border border-[#EAE8E3] bg-[#FAF9F6] p-3.5">
                    <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#141413]">
                      <span className="inline-flex items-center gap-1.5">
                        <Glyph name="bi-translate" className="inline-block h-4 w-4 text-[#057A4B]" aria-hidden="true"  />
                        Child Learning Language
                      </span>
                      <select
                        value={activeChild.preferred_language}
                        onChange={(e) =>
                          void updateChildLimitOrLang(activeChild.student_id, {
                            preferred_language: e.target.value,
                          })
                        }
                        className="rounded-lg border border-[#DFDDD6] bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="en">English</option>
                        <option value="ml">SCERT Track</option>
                      </select>
                    </label>
                  </div>

                  {/* DPDP Right to Erasure */}
                  <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5">
                    <div className="text-xs font-bold text-red-900">
                      Parent-Controlled Account &amp; Data Deletion
                    </div>
                    <p className="mt-1 text-xs text-red-800/90">
                      Permanently erases this child account, assessment attempts, progress, and
                      tutor transcripts.
                    </p>
                    {confirmDeleteId === activeChild.student_id ? (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="danger"
                          data-testid="confirm-delete-child-btn"
                          onClick={() => void deleteChildPermanently(activeChild.student_id)}
                        >
                          Confirm Permanent Deletion
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="danger"
                        className="mt-2.5"
                        data-testid="request-delete-child-btn"
                        onClick={() => setConfirmDeleteId(activeChild.student_id)}
                      >
                        <Glyph name="bi-trash3-fill" className="inline-block h-4 w-4" aria-hidden="true"  />
                        Delete Child Account &amp; Data
                      </Button>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
