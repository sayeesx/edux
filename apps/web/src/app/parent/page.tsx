"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Mic,
  MicOff,
  ShieldCheck,
  Trash2,
  UserPlus,
  Clock,
  Activity,
} from "lucide-react";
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

  // Add Child Form
  const [showAddForm, setShowAddForm] = useState(false);
  const [childName, setChildName] = useState("");
  const [childUsername, setChildUsername] = useState("");
  const [childPassword, setChildPassword] = useState("");
  const [childGrade, setChildGrade] = useState(5);
  const [childAge, setChildAge] = useState(10);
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
    <div className="space-y-6">
      <section className="rounded-2xl border-2 border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="teal">
              <ShieldCheck className="h-3.5 w-3.5" />
              Parent Monitoring & DPDP Privacy Controls
            </Badge>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              Family Learning & Child Safety Portal
            </h1>
            <p className="text-sm text-slate-600">
              Review measured study progress, manage microphone & AI tutor permissions, set daily limits, or delete child records anytime.
            </p>
          </div>
          <Button onClick={() => setShowAddForm((s) => !s)} data-testid="add-child-toggle-btn">
            <UserPlus className="h-4 w-4" />
            {showAddForm ? "Close Form" : "Add Child Profile"}
          </Button>
        </div>

        {banner && (
          <div className="mt-4 rounded-xl border border-teal-300 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-950">
            {banner}
          </div>
        )}
      </section>

      {showAddForm && (
        <Card className="border-2 border-teal-300">
          <h2 className="text-base font-extrabold text-slate-900">
            Create Parent-Managed Child Profile
          </h2>
          <form onSubmit={handleAddChild} className="mt-3 grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Child Display Name"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              className="min-h-[42px] rounded-lg border border-slate-300 px-3 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Child Username"
              value={childUsername}
              onChange={(e) => setChildUsername(e.target.value)}
              className="min-h-[42px] rounded-lg border border-slate-300 px-3 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Child Password (min 6 chars)"
              value={childPassword}
              onChange={(e) => setChildPassword(e.target.value)}
              className="min-h-[42px] rounded-lg border border-slate-300 px-3 text-sm"
            />
            <select
              value={childCurr}
              onChange={(e) => setChildCurr(e.target.value as "CBSE" | "KERALA_STATE")}
              className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="CBSE">CBSE</option>
              <option value="KERALA_STATE">Kerala State</option>
            </select>
            <select
              value={childGrade}
              onChange={(e) => setChildGrade(Number(e.target.value))}
              className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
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
              className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="en">English</option>
              <option value="ml">മലയാളം</option>
            </select>
            <div className="sm:col-span-3">
              <Button type="submit" data-testid="submit-create-child-btn">
                Authorize & Create Child Account
              </Button>
            </div>
          </form>
        </Card>
      )}

      {children.length === 0 ? (
        <Card>
          No child profiles linked yet. Click &ldquo;Add Child Profile&rdquo; above to create one.
        </Card>
      ) : (
        <>
          {/* Child Selector Pills */}
          <div className="flex flex-wrap gap-2">
            {children.map((c) => (
              <button
                key={c.student_id}
                type="button"
                onClick={() => setSelectedChildId(c.student_id)}
                className={`min-h-[44px] rounded-xl border-2 px-4 py-2 text-sm font-bold ${
                  selectedChildId === c.student_id
                    ? "border-brand bg-brand text-white"
                    : "border-slate-200 bg-white text-slate-800"
                }`}
              >
                {c.display_name} (@{c.username} • Class {c.grade})
              </button>
            ))}
          </div>

          {activeChild && (
            <div className="grid gap-4 lg:grid-cols-12">
              {/* Measured Activity Column */}
              <div className="space-y-4 lg:col-span-7">
                <Card className="space-y-3">
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                    <Activity className="h-5 w-5 text-brand" />
                    Measured Learning Activity — {activeChild.display_name}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 bg-paper p-3">
                      <div className="text-xs font-bold text-slate-500">Completed Lessons</div>
                      <div className="mt-1 text-xl font-extrabold text-brand">
                        {activeChild.measured_summary.completed_lessons}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-paper p-3">
                      <div className="text-xs font-bold text-slate-500">Measured Study Time</div>
                      <div className="mt-1 text-xl font-extrabold text-slate-900">
                        {activeChild.measured_summary.total_study_minutes} mins
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-paper p-3">
                      <div className="text-xs font-bold text-slate-500">Question Accuracy</div>
                      <div className="mt-1 text-xl font-extrabold text-slate-900">
                        {activeChild.measured_summary.measured_accuracy_pct !== null
                          ? `${activeChild.measured_summary.measured_accuracy_pct}%`
                          : "No attempts yet"}
                      </div>
                    </div>
                  </div>

                  {activityDetail && (
                    <div className="space-y-2 pt-2">
                      <div className="text-xs font-bold uppercase text-slate-500">
                        Lesson History ({activityDetail.lessons_activity.length}) • Tutor Sessions:{" "}
                        {activityDetail.tutor_sessions_count}
                      </div>
                      {activityDetail.lessons_activity.map((la) => (
                        <div
                          key={la.lesson_id}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-slate-800">{la.lesson_title}</span>
                          <Badge tone={la.status === "completed" ? "emerald" : "amber"}>
                            {la.completion_pct}% ({la.status})
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>

              {/* Privacy, Consent, Microphone & Deletion Controls */}
              <div className="space-y-4 lg:col-span-5">
                <Card className="space-y-4">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Safety, Consent & Session Controls
                  </h2>

                  {/* Microphone Access Switch */}
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                        {activeChild.microphone_allowed ? (
                          <Mic className="h-4 w-4 text-brand" />
                        ) : (
                          <MicOff className="h-4 w-4 text-slate-500" />
                        )}
                        Voice Microphone Access
                      </div>
                      <p className="text-xs text-slate-600">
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

                  {/* AI Tutor Access Switch */}
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">AI Tutor Access</div>
                      <p className="text-xs text-slate-600">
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

                  {/* Daily Study Session Limit */}
                  <div className="rounded-lg border border-slate-200 p-3">
                    <label className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-4 w-4 text-brand" />
                        Daily Session Limit (Minutes)
                      </span>
                      <select
                        value={activeChild.daily_limit_minutes}
                        onChange={(e) =>
                          void updateChildLimitOrLang(activeChild.student_id, {
                            daily_limit_minutes: Number(e.target.value),
                          })
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        {[30, 45, 60, 90, 120].map((m) => (
                          <option key={m} value={m}>
                            {m} mins
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Language Preference */}
                  <div className="rounded-lg border border-slate-200 p-3">
                    <label className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>Child Learning Language</span>
                      <select
                        value={activeChild.preferred_language}
                        onChange={(e) =>
                          void updateChildLimitOrLang(activeChild.student_id, {
                            preferred_language: e.target.value,
                          })
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        <option value="en">English</option>
                        <option value="ml">മലയാളം (Malayalam)</option>
                      </select>
                    </label>
                  </div>

                  {/* DPDP Right to Erasure */}
                  <div className="rounded-xl border-2 border-red-200 bg-red-50/50 p-3">
                    <div className="text-xs font-bold text-red-950">
                      Parent-Controlled Account & Data Deletion
                    </div>
                    <p className="mt-1 text-xs text-red-900">
                      Permanently erases this child account, assessment attempts, progress, and tutor transcripts.
                    </p>
                    {confirmDeleteId === activeChild.student_id ? (
                      <div className="mt-2 flex gap-2">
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
                        className="mt-2"
                        data-testid="request-delete-child-btn"
                        onClick={() => setConfirmDeleteId(activeChild.student_id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete Child Account & Data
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
