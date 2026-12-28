"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileText,
  Layers,
  Loader2,
  Send,
  UserCheck,
  X,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import { useLiveSync } from "@/lib/use-live-sync";
import { Button } from "@/components/ui/Button";
import { formatInternshipPlanName, money, paymentLabels, type PaymentView } from "@/lib/payments";
import {
  DEFAULT_INTERNSHIP_PLANS,
  normalizePaymentMode,
  normalizePlanCode,
  type InternshipPlanCode,
  type PaymentMode,
  type PublicPlanDTO,
} from "@/lib/plans";
import type { PublicProgrammeDTO, PublicProgrammeResponse } from "@/components/internship/LiveProgrammeSection";
import { CandidateSlotPicker, type CandidateSlotItem } from "@/components/internship/CandidateSlotPicker";
import { PlanComparisonCards } from "@/components/internship/PlanComparisonCards";

type ApplicationTrackDTO = {
  id: string;
  slug: string;
  title: string;
  short_title: string;
  is_primary: boolean;
};

type ApplicationDTO = {
  id: string;
  cohort_id: string;
  cohort_code: string;
  cohort_name: string;
  programme_id: string;
  programme_code: string;
  programme_name: string;
  application_status: string;
  onboarding_stage: string;
  internship_plan?: InternshipPlanCode;
  payment_mode?: PaymentMode;
  submitted_at?: string | null;
  tracks: ApplicationTrackDTO[];
  created_at: string;
  updated_at: string;
};

type RegistrationSummary = {
  candidate: {
    user_id: string;
    email: string;
    name: string;
    status: string;
  };
  profile: {
    id: string;
    intern_code: string;
    college: string;
    degree: string;
    city: string;
    resume_file_id?: { Valid?: boolean } | string | null;
  } | null;
  applications: ApplicationDTO[];
  documents: Array<{
    id: string;
    original_filename: string;
    upload_status: string;
    scan_status: string;
  }>;
  next_stages_available: Record<string, boolean>;
};

type PublicSlotDTO = {
  id: string;
  day_id: string;
  cohort_id: string;
  interview_date: string;
  day_label: string;
  starts_at: string;
  ends_at: string;
  duration_minutes: number;
  available_seats: number;
  is_booked?: boolean;
};

type CandidateInterviewStatus = {
  eligible_for_booking: boolean;
  enrollment_id?: string | null;
  application_status?: string | null;
  onboarding_stage?: string | null;
  active_booking?: {
    id: string;
    slot_id: string;
    status: string;
    assignment_source: string;
    interviewer_name?: string | null;
    meeting_provider?: string | null;
    meeting_join_url?: string | null;
    reschedule_reason?: string | null;
    starts_at: string;
    ends_at: string;
    duration_minutes: number;
    day_label: string;
  } | null;
  booking_history: Array<{
    id: string;
    status: string;
    starts_at: string;
    day_label: string;
    reschedule_reason?: string | null;
  }>;
  selection_decision?: {
    decision: string;
    decided_at: string;
  } | null;
  seat_reservation?: {
    status: string;
    payment_eligible: boolean;
    reserved_at: string;
  } | null;
  payment_eligibility: {
    eligible: boolean;
    payment_available: boolean;
    reason: string;
  };
};

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [reg, setReg] = useState<RegistrationSummary | null>(null);
  const [interviewStatus, setInterviewStatus] = useState<CandidateInterviewStatus | null>(null);
  const [payments, setPayments] = useState<PaymentView[] | null>(null);
  const [availableSlots, setAvailableSlots] = useState<PublicSlotDTO[]>([]);
  const [bookingBusyId, setBookingBusyId] = useState("");
  const [dismissedGuide, setDismissedGuide] = useState(false);
  const [programmes, setProgrammes] = useState<PublicProgrammeDTO[]>([]);
  const [plans, setPlans] = useState<PublicPlanDTO[]>(DEFAULT_INTERNSHIP_PLANS);
  const [selectedProgrammeId, setSelectedProgrammeId] = useState("");
  const [selectedCohortId, setSelectedCohortId] = useState("");
  const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<InternshipPlanCode>("standard");
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<PaymentMode>("installments");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  useAutoDismiss(success, () => setSuccess(""));
  const applicationSectionRef = useRef<HTMLDivElement | null>(null);
  const interviewSectionRef = useRef<HTMLDivElement | null>(null);
  const submitSectionRef = useRef<HTMLDivElement | null>(null);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError("");
    }
    try {
      const [regRes, progRes, intRes] = await Promise.all([
        apiFetch<RegistrationSummary>("/student/registration"),
        apiFetch<PublicProgrammeResponse>("/public/programme"),
        apiFetch<CandidateInterviewStatus>("/student/interviews"),
      ]);
      setReg(regRes);
      setInterviewStatus(intRes);
      try {
        const result = await apiFetch<{ payments: PaymentView[] }>("/student/payments");
        setPayments(result.payments);
      } catch {
        if (!silent) setPayments(null);
      }
      if (intRes.eligible_for_booking && !intRes.active_booking) {
        try {
          const slotsRes = await apiFetch<{ slots: PublicSlotDTO[] }>("/student/interviews/slots");
          setAvailableSlots(slotsRes.slots || []);
        } catch {
          if (!silent) setAvailableSlots([]);
        }
      } else {
        setAvailableSlots([]);
      }
      const progs = progRes.programmes || [];
      setProgrammes(progs);
      if (progRes.plans && progRes.plans.length > 0) {
        setPlans(progRes.plans);
      }

      if (!silent) {
        const existingApp = (regRes.applications || [])[0];
        if (existingApp) {
          setSelectedProgrammeId(existingApp.programme_id);
          setSelectedCohortId(existingApp.cohort_id);
          setSelectedTrackIds((existingApp.tracks || []).map((t) => t.id));
          const appPlan = normalizePlanCode(existingApp.internship_plan);
          setSelectedPlan(appPlan);
          setSelectedPaymentMode(normalizePaymentMode(appPlan, existingApp.payment_mode));
        } else if (progs.length > 0) {
          const firstOpenProg = progs.find((p) => (p.cohorts || []).some((c) => c.status === "open" && c.registration_open)) || progs[0];
          setSelectedProgrammeId(firstOpenProg.id);
          const firstCohort = (firstOpenProg.cohorts || []).find((c) => c.status === "open" && c.registration_open);
          setSelectedCohortId(firstCohort?.id || "");
          setSelectedTrackIds([]);
          if (typeof window !== "undefined") {
            const prefPlan = window.sessionStorage.getItem("pmrg_preferred_plan");
            const prefMode = window.sessionStorage.getItem("pmrg_preferred_mode");
            if (prefPlan) {
              const pCode = normalizePlanCode(prefPlan);
              setSelectedPlan(pCode);
              setSelectedPaymentMode(normalizePaymentMode(pCode, prefMode));
            }
          }
        }
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof ApiError ? err.message : "Unable to load your registration dashboard.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useLiveSync(() => loadData(true), {
    pauseWhen: busy || Boolean(bookingBusyId),
  });

  const activeProg = programmes.find((p) => p.id === selectedProgrammeId) || programmes[0] || null;
  const openCohorts = (activeProg?.cohorts || []).filter((c) => c.status === "open" && c.registration_open);
  const availableTracks = activeProg?.tracks || [];
  const maxTracks = activeProg?.max_tracks_selectable ?? null;
  const currentApp = (reg?.applications || [])[0] || null;
  const isSubmitted = currentApp?.application_status === "submitted" || currentApp?.application_status === "under_review";

  const cleanResume = (reg?.documents || []).find((d) => d.upload_status === "uploaded" && d.scan_status === "clean");
  const latestDoc = (reg?.documents || [])[0] || null;
  const stagePastInterview =
    Boolean(interviewStatus?.selection_decision) ||
    currentApp?.onboarding_stage === "selected" ||
    currentApp?.onboarding_stage === "paid_awaiting_email" ||
    currentApp?.onboarding_stage === "onboarded" ||
    currentApp?.onboarding_stage === "completed";
  const needsOnboardingGuide =
    !dismissedGuide && Boolean(reg) && !stagePastInterview && (!reg?.profile || !cleanResume || !isSubmitted);

  function toggleTrack(trackId: string) {
    if (isSubmitted) return;
    setError("");
    setSelectedTrackIds((prev) => {
      if (prev.includes(trackId)) {
        return prev.filter((id) => id !== trackId);
      }
      if (maxTracks && prev.length >= maxTracks) {
        setError(`You can select at most ${maxTracks} track${maxTracks > 1 ? "s" : ""} for ${activeProg?.name || "this programme"}.`);
        return prev;
      }
      return [...prev, trackId];
    });
  }

  async function handleCreateDraft() {
    if (busy) return;
    setError("");
    setSuccess("");
    if (!selectedCohortId) {
      setError("Please select an open batch.");
      return;
    }
    if (selectedTrackIds.length === 0) {
      setError("Please select at least one track.");
      return;
    }
    setBusy(true);
    try {
      await apiFetch("/student/applications", {
        method: "POST",
        body: {
          cohort_id: selectedCohortId,
          track_ids: selectedTrackIds,
          internship_plan: selectedPlan,
          payment_mode: normalizePaymentMode(selectedPlan, selectedPaymentMode),
        },
      });
      setSuccess("Draft application created. Now select an available interview slot below.");
      await loadData();
      window.setTimeout(() => {
        interviewSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create draft application.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateDraft() {
    if (busy || !currentApp) return;
    setError("");
    setSuccess("");
    if (selectedTrackIds.length === 0) {
      setError("Please select at least one track.");
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/student/applications/${currentApp.id}`, {
        method: "PATCH",
        body: {
          track_ids: selectedTrackIds,
          internship_plan: selectedPlan,
          payment_mode: normalizePaymentMode(selectedPlan, selectedPaymentMode),
        },
      });
      setSuccess("Draft application plan and tracks updated.");
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update draft application.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitApplication() {
    if (busy || !currentApp) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch(`/student/applications/${currentApp.id}/submit`, {
        method: "POST",
        body: {},
      });
      setSuccess("Application submitted successfully! Zero batch seats were consumed.");
      await loadData();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to submit application.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-[#0A132A] p-8 text-sm text-fg-muted">
        <Loader2 className="h-5 w-5 animate-spin text-brand-cyan" />
        Loading your authoritative registration status...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {(error || success) && (
        <div className="fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:right-5 sm:w-full sm:max-w-sm">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-500/50 bg-[#1A0E18]/95 px-4 py-3 text-xs font-medium text-rose-200 shadow-2xl backdrop-blur-md"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span className="flex-1">{error}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setError("")}
                className="text-rose-300/70 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          {success && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/50 bg-[#0A1F1C]/95 px-4 py-3 text-xs font-medium text-emerald-200 shadow-2xl backdrop-blur-md">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span className="flex-1">{success}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setSuccess("")}
                className="text-emerald-300/70 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
      {needsOnboardingGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Complete your onboarding steps"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-3xl border border-brand-cyan/35 bg-gradient-to-b from-[#0F1E42] via-[#0A142E] to-[#060D20] p-6 text-white shadow-[0_24px_60px_rgba(2,6,23,0.95)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
                  Action Required · Next Steps
                </span>
                <h2 className="mt-1 text-xl font-bold text-white">
                  {!reg?.profile || !cleanResume
                    ? "Complete your profile & resume to continue"
                    : !currentApp
                    ? "Profile complete! Now select your Track(s)"
                    : !interviewStatus?.active_booking
                    ? "Tracks saved! Now select your Interview Slot"
                    : "Interview slot confirmed! Submit your application"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close onboarding popup"
                onClick={() => setDismissedGuide(true)}
                className="rounded-lg p-1.5 text-fg-muted hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${reg?.profile && cleanResume ? "text-emerald-400" : "text-amber-400"}`} />
                  <div>
                    <p className="font-semibold text-white">1. Profile &amp; Resume Upload</p>
                    <p className="mt-0.5 text-fg-muted">
                      {!reg?.profile
                        ? "Add your college, degree, graduation year, and city."
                        : !cleanResume
                        ? "Upload your PDF resume (antivirus scanned)."
                        : "Profile and resume are complete."}
                    </p>
                  </div>
                </div>
                {(!reg?.profile || !cleanResume) && (
                  <Link
                    href="/profile"
                    onClick={() => setDismissedGuide(true)}
                    className="shrink-0 rounded-lg bg-brand/25 px-3 py-1.5 font-semibold text-brand-cyan hover:bg-brand/40"
                  >
                    Go to Profile
                  </Link>
                )}
              </div>

              <div className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${currentApp ? "text-emerald-400" : "text-amber-400"}`} />
                  <div>
                    <p className="font-semibold text-white">2. Select Track(s) &amp; Save Draft</p>
                    <p className="mt-0.5 text-fg-muted">
                      {currentApp
                        ? "Track draft saved."
                        : "Choose your internship batch and specialization track(s) on this dashboard, then save draft."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                <CalendarClock className={`mt-0.5 h-4 w-4 shrink-0 ${interviewStatus?.active_booking ? "text-emerald-400" : "text-brand-cyan"}`} />
                <div>
                  <p className="font-semibold text-white">3. Book Interaction Slot &amp; Submit Application</p>
                  <p className="mt-0.5 text-fg-muted">
                    Pick an available interaction time slot, then click Submit Application.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <Button type="button" variant="secondary" size="sm" onClick={() => setDismissedGuide(true)}>
                Continue to Dashboard
              </Button>
              {!reg?.profile || !cleanResume ? (
                <Link href="/profile" onClick={() => setDismissedGuide(true)}>
                  <Button type="button" size="sm">
                    Complete Profile &amp; Resume <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              ) : !currentApp ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setDismissedGuide(true);
                    window.setTimeout(() => {
                      applicationSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 50);
                  }}
                >
                  Select Track(s) Now <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              ) : !interviewStatus?.active_booking ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setDismissedGuide(true);
                    window.setTimeout(() => {
                      interviewSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 50);
                  }}
                >
                  Select Interview Slot <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setDismissedGuide(true);
                    window.setTimeout(() => {
                      submitSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }, 50);
                  }}
                >
                  Review &amp; Submit Application <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
          Candidate Registration Dashboard
        </span>
        <h1 className="mt-1 text-2xl font-bold text-white">
          Welcome, {reg?.candidate.name || "Candidate"}
        </h1>
        <p className="mt-1 text-xs text-fg-muted">
          Account status: <strong className="text-white">{reg?.candidate.status}</strong> · Email:{" "}
          <strong className="text-white">{reg?.candidate.email}</strong>
        </p>
      </div>

      {/* Checklist Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-line bg-[#0A132A] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-fg-muted">1. Candidate Profile</span>
            <UserCheck className={`h-4 w-4 ${reg?.profile ? "text-emerald-400" : "text-amber-400"}`} />
          </div>
          <p className="mt-2 text-lg font-bold text-white">
            {reg?.profile ? reg.profile.intern_code : "Incomplete"}
          </p>
          <p className="mt-1 text-xs text-fg-muted">
            {reg?.profile ? `${reg.profile.college} · ${reg.profile.city}` : "Complete your profile before applying."}
          </p>
          <Link href="/profile" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-cyan hover:underline">
            {reg?.profile ? "Edit Profile" : "Complete Profile"} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-line bg-[#0A132A] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-fg-muted">2. Resume Document</span>
            <FileText className={`h-4 w-4 ${cleanResume ? "text-emerald-400" : "text-amber-400"}`} />
          </div>
          <p className="mt-2 text-lg font-bold text-white">
            {cleanResume ? "Scanned Clean" : latestDoc ? `Status: ${latestDoc.scan_status}` : "Not Uploaded"}
          </p>
          <p className="mt-1 truncate text-xs text-fg-muted">
            {cleanResume?.original_filename || latestDoc?.original_filename || "Upload a PDF/DOCX resume in My Profile."}
          </p>
          <Link href="/profile" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-cyan hover:underline">
            Manage Resume <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-line bg-[#0A132A] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-fg-muted">3. Application Status</span>
            <Layers className={`h-4 w-4 ${isSubmitted ? "text-emerald-400" : "text-brand-cyan"}`} />
          </div>
          <p className="mt-2 text-lg font-bold uppercase text-white">
            {currentApp ? currentApp.application_status : "Not Started"}
          </p>
          <p className="mt-1 text-xs text-fg-muted">
            {currentApp?.submitted_at
              ? `Submitted ${new Date(currentApp.submitted_at).toLocaleString()}`
              : currentApp
              ? "Draft saved — submit when ready."
              : "Select an internship batch and tracks below."}
          </p>
        </div>
      </div>

      {/* Application Form / Read-Only View */}
      <div
        id="application-step"
        ref={applicationSectionRef}
        className="scroll-mt-24 rounded-2xl border border-line bg-[#0A132A] p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              {currentApp ? `Application · ${currentApp.cohort_name}` : "Create Internship Application"}
            </h2>
            <p className="mt-0.5 text-xs text-fg-muted">
              {maxTracks
                ? `Maximum ${maxTracks} track${maxTracks > 1 ? "s" : ""} selectable for ${activeProg?.name}.`
                : "Programme track-selection limit is not configured yet."}
            </p>
          </div>
          {currentApp && (
            <span
              data-testid="application-status-badge"
              className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold uppercase ${
                isSubmitted
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                  : "border-amber-400/40 bg-amber-500/15 text-amber-200"
              }`}
            >
              {currentApp.application_status}
            </span>
          )}
        </div>

        {!currentApp && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="app-programme" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                Programme
              </label>
              <select
                id="app-programme"
                value={selectedProgrammeId}
                onChange={(e) => {
                  const pid = e.target.value;
                  setSelectedProgrammeId(pid);
                  const p = programmes.find((x) => x.id === pid);
                  const c = (p?.cohorts || []).find((x) => x.status === "open" && x.registration_open);
                  setSelectedCohortId(c?.id || "");
                  setSelectedTrackIds([]);
                }}
                className="w-full rounded-xl border border-white/15 bg-[#060D1E] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
              >
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="app-cohort" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                Internship Batch
              </label>
              <select
                id="app-cohort"
                value={selectedCohortId}
                onChange={(e) => setSelectedCohortId(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#060D1E] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
              >
                {openCohorts.length === 0 ? (
                  <option value="">No open batches</option>
                ) : (
                  openCohorts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-semibold text-fg-muted">
            {isSubmitted ? "Selected Internship Plan" : "Choose Your Internship Plan & Payment Schedule"}
          </p>
          <PlanComparisonCards
            mode={isSubmitted ? "compact" : "selector"}
            plans={plans}
            selectedPlan={selectedPlan}
            paymentMode={selectedPaymentMode}
            disabled={busy || isSubmitted}
            onSelectPlan={(plan, mode) => {
              setSelectedPlan(plan);
              setSelectedPaymentMode(mode);
            }}
            onChangePaymentMode={(mode) => {
              setSelectedPaymentMode(normalizePaymentMode(selectedPlan, mode));
            }}
          />
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-fg-muted">
            Select Technical Tracks ({selectedTrackIds.length}
            {maxTracks ? ` / ${maxTracks}` : ""} selected)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {availableTracks.map((t) => {
              const checked = selectedTrackIds.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={isSubmitted}
                  onClick={() => toggleTrack(t.id)}
                  className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
                    checked
                      ? "border-brand-cyan bg-brand/20 text-white"
                      : "border-white/10 bg-white/[0.02] text-fg-muted hover:border-white/25 hover:text-white"
                  } ${isSubmitted ? "cursor-not-allowed opacity-80" : ""}`}
                >
                  <span className="font-mono text-[10px] uppercase tracking-wider text-brand-cyan">
                    {t.short_title}
                  </span>
                  <span className="mt-1 text-sm font-bold">{t.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {!isSubmitted && (
          <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
            {!currentApp ? (
              <Button type="button" onClick={handleCreateDraft} disabled={busy || !reg?.profile || !selectedCohortId}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Create Draft Application
              </Button>
            ) : (
              <>
                <Button type="button" variant="secondary" onClick={handleUpdateDraft} disabled={busy}>
                  Save Draft Plan &amp; Tracks
                </Button>
                <button
                  type="button"
                  onClick={() => submitSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
                  className="text-xs font-semibold text-brand-cyan hover:underline"
                >
                  {interviewStatus?.active_booking
                    ? "Slot selected — jump to final Submit below ↓"
                    : availableSlots.some((s) => !s.is_booked && s.available_seats > 0)
                    ? "Next: select an interview slot below, then submit at the bottom ↓"
                    : "Jump to Submit Application below ↓"}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Interview Scheduling, Selection & Seat Reservation (Sprint A3) */}
      <div
        id="interview-step"
        ref={interviewSectionRef}
        className="scroll-mt-24 rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-brand-cyan" /> Interview &amp; Selection Status
          </h2>
          {interviewStatus?.onboarding_stage && (
            <span className="rounded-full border border-brand-cyan/35 bg-brand/20 px-3 py-0.5 font-mono text-[11px] uppercase text-brand-cyan">
              Stage: {interviewStatus.onboarding_stage}
            </span>
          )}
        </div>

        {!interviewStatus?.eligible_for_booking ? (
          <p className="text-xs text-fg-muted">
            Select your tracks and click &ldquo;Create Draft Application&rdquo; above to unlock interaction slot booking.
          </p>
        ) : interviewStatus.active_booking ? (
          <div
            className={`rounded-xl border p-4 space-y-2 text-xs ${
              isSubmitted
                ? "border-brand-cyan/35 bg-[#060C1D]"
                : "border-amber-400/50 bg-amber-500/10"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-white">
                {isSubmitted
                  ? `Confirmed Interview · ${interviewStatus.active_booking.day_label}`
                  : `Interview Slot Held (Draft) · ${interviewStatus.active_booking.day_label}`}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                  isSubmitted
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-400/50 bg-amber-500/15 text-amber-200"
                }`}
              >
                {isSubmitted ? interviewStatus.active_booking.status : "Pending Submit"}
              </span>
            </div>
            <p className="text-fg-muted">
              Time: <strong className="text-white">{new Date(interviewStatus.active_booking.starts_at).toLocaleString()}</strong> ({interviewStatus.active_booking.duration_minutes} min)
            </p>
            <p className="text-fg-muted">
              Scheduling Source: <strong className="text-white">{interviewStatus.active_booking.assignment_source}</strong>
              {interviewStatus.active_booking.interviewer_name && (
                <> · Interviewer: <strong className="text-white">{interviewStatus.active_booking.interviewer_name}</strong></>
              )}
            </p>
            {interviewStatus.active_booking.reschedule_reason && (
              <p className="text-amber-300">
                Rescheduled by Admin: {interviewStatus.active_booking.reschedule_reason}
              </p>
            )}
            {!isSubmitted ? (
              <div className="mt-2 rounded-lg border border-amber-400/40 bg-[#0A132A] p-3 text-amber-200">
                <strong>Action Required:</strong> Your application is still a <strong>draft</strong> and is not submitted yet. Click{" "}
                <button
                  type="button"
                  onClick={() => submitSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
                  className="font-bold text-brand-cyan underline"
                >
                  Submit Application
                </button>{" "}
                below to complete registration and reveal your interview meeting link.
              </div>
            ) : interviewStatus.active_booking.meeting_join_url && interviewStatus.active_booking.status === "confirmed" ? (
              <div className="space-y-2 pt-1">
                <p className="text-fg-muted break-all">
                  Meeting Link:{" "}
                  <a
                    href={interviewStatus.active_booking.meeting_join_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-brand-cyan underline"
                  >
                    {interviewStatus.active_booking.meeting_join_url}
                  </a>
                </p>
                <div>
                  <a
                    href={interviewStatus.active_booking.meeting_join_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-cyan/40 bg-brand/25 px-3 py-2 text-xs font-medium text-brand-cyan hover:bg-brand/35"
                  >
                    Join Online Interview <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ) : interviewStatus.active_booking.status === "confirmed" ? (
              <p className="text-fg-subtle">
                Meeting Link: Pending (will appear here and be emailed once configured by an administrator).
              </p>
            ) : null}
          </div>
        ) : (
          <CandidateSlotPicker
            slots={availableSlots}
            bookingBusyId={bookingBusyId}
            cohortName={currentApp?.cohort_name}
            onBookSlot={async (slotId) => {
              if (bookingBusyId) return;
              setError("");
              setSuccess("");
              setBookingBusyId(slotId);
              try {
                await apiFetch("/student/slots/book", { method: "POST", body: { slot_id: slotId } });
                setSuccess(
                  isSubmitted
                    ? "Interview slot booked and confirmed."
                    : "Interview slot held! Now click Submit Application below to finish."
                );
                await loadData();
                if (!isSubmitted) {
                  window.setTimeout(() => {
                    submitSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }, 120);
                }
              } catch (err) {
                setError(err instanceof ApiError ? err.message : "Unable to book slot. Refreshing availability...");
                await loadData();
              } finally {
                setBookingBusyId("");
              }
            }}
          />
        )}

        {interviewStatus?.selection_decision && (
          <div
            className={`rounded-xl border p-4 text-xs space-y-1.5 ${
              interviewStatus.selection_decision.decision === "selected"
                ? "border-emerald-500/40 bg-emerald-500/10"
                : "border-rose-500/40 bg-rose-500/10"
            }`}
          >
            <p className="font-bold text-white">
              Final Selection Decision:{" "}
              <span className={interviewStatus.selection_decision.decision === "selected" ? "text-emerald-300" : "text-rose-300"}>
                {interviewStatus.selection_decision.decision === "selected" ? "SELECTED" : "NOT SELECTED"}
              </span>
            </p>
            {interviewStatus.seat_reservation && (
              <p className="text-emerald-200">
                Batch Seat Reservation: <strong>{interviewStatus.seat_reservation.status.toUpperCase()}</strong>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Final Step: Submit Application (positioned below Slot Picker for natural 1 -> 2 -> 3 completion) */}
      {currentApp && !isSubmitted && (
        <div
          id="submit-step"
          ref={submitSectionRef}
          className="scroll-mt-24 rounded-2xl border-2 border-brand-cyan/50 bg-gradient-to-r from-[#0F2046] via-[#0A1634] to-[#081229] p-6 shadow-[0_12px_40px_rgba(37,99,235,0.2)] space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-cyan">
                Final Step · Submission Required
              </span>
              <h2 className="mt-1 text-xl font-bold text-white">
                {interviewStatus?.active_booking
                  ? "Slot Selected — Now Submit Your Application"
                  : "Review & Submit Your Application"}
              </h2>
              <p className="mt-1 text-xs text-fg-muted">
                {interviewStatus?.active_booking
                  ? "Your interview slot is held, but your registration is still in DRAFT until you submit below. Once submitted, your meeting link unlocks automatically."
                  : "Confirm your tracks and clean resume below to finalize your registration (zero batch seats consumed)."}
              </p>
            </div>
            <span className="rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase text-amber-200">
              Draft · Not Submitted
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <span className="text-fg-muted">Resume:</span>{" "}
              <strong className={cleanResume ? "text-emerald-300" : "text-amber-300"}>
                {cleanResume ? "Scanned Clean ✓" : "Required — upload in Profile"}
              </strong>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <span className="text-fg-muted">Tracks:</span>{" "}
              <strong className="text-emerald-300">{selectedTrackIds.length} selected ✓</strong>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <span className="text-fg-muted">Interview Slot:</span>{" "}
              <strong className={interviewStatus?.active_booking ? "text-emerald-300" : "text-fg-muted"}>
                {interviewStatus?.active_booking
                  ? `${interviewStatus.active_booking.day_label} ✓`
                  : "Optional (Admin can assign)"}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Button
              type="button"
              size="lg"
              onClick={handleSubmitApplication}
              disabled={busy || !cleanResume}
              className="shadow-[0_0_24px_rgba(56,189,248,0.35)]"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit Application
            </Button>
            {!cleanResume && (
              <Link href="/profile" className="text-xs font-semibold text-amber-300 hover:underline">
                Upload a scanned-clean resume in My Profile to enable submission →
              </Link>
            )}
          </div>
        </div>
      )}

      <section className="space-y-3 rounded-2xl border border-white/10 bg-[#0A132A]/70 p-5">
        <h2 className="font-bold text-white">Admission payment</h2>
        {payments === null && <p className="text-sm text-fg-muted">Payment status is temporarily unavailable.</p>}
        {payments?.length === 0 && <p className="text-sm text-fg-muted">Payment becomes available after final selection and seat reservation.</p>}
        {payments?.map((p) => (
          <p key={p.enrollment_id} className="text-sm text-fg-muted">
            {p.cohort}
            {p.internship_plan ? ` · ${formatInternshipPlanName(p.internship_plan)}` : ""} ·{" "}
            <strong className="text-white">{paymentLabels[p.status] ?? p.status}</strong>
            {p.obligation && ` · ${money(p.obligation.amount_paise, p.obligation.currency)}`}
            {p.reservation === "confirmed" && " · Seat confirmed"}
          </p>
        ))}
        <Button href="/payments" variant="secondary" size="sm">View payments</Button>
      </section>
    </div>
  );
}
