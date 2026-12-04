"use client";

import { useCallback, useEffect, useState } from "react";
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
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { money, paymentLabels, type PaymentView } from "@/lib/payments";
import type { PublicProgrammeDTO, PublicProgrammeResponse } from "@/components/internship/LiveProgrammeSection";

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
  const [programmes, setProgrammes] = useState<PublicProgrammeDTO[]>([]);
  const [selectedProgrammeId, setSelectedProgrammeId] = useState("");
  const [selectedCohortId, setSelectedCohortId] = useState("");
  const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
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
        setPayments(null);
      }
      if (intRes.eligible_for_booking && !intRes.active_booking) {
        try {
          const slotsRes = await apiFetch<{ slots: PublicSlotDTO[] }>("/student/interviews/slots");
          setAvailableSlots(slotsRes.slots || []);
        } catch {
          setAvailableSlots([]);
        }
      } else {
        setAvailableSlots([]);
      }
      const progs = progRes.programmes || [];
      setProgrammes(progs);

      const existingApp = (regRes.applications || [])[0];
      if (existingApp) {
        setSelectedProgrammeId(existingApp.programme_id);
        setSelectedCohortId(existingApp.cohort_id);
        setSelectedTrackIds((existingApp.tracks || []).map((t) => t.id));
      } else if (progs.length > 0) {
        const firstOpenProg = progs.find((p) => (p.cohorts || []).some((c) => c.status === "open" && c.registration_open)) || progs[0];
        setSelectedProgrammeId(firstOpenProg.id);
        const firstCohort = (firstOpenProg.cohorts || []).find((c) => c.status === "open" && c.registration_open);
        setSelectedCohortId(firstCohort?.id || "");
        setSelectedTrackIds([]);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load your registration dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeProg = programmes.find((p) => p.id === selectedProgrammeId) || programmes[0] || null;
  const openCohorts = (activeProg?.cohorts || []).filter((c) => c.status === "open" && c.registration_open);
  const availableTracks = activeProg?.tracks || [];
  const maxTracks = activeProg?.max_tracks_selectable ?? null;
  const currentApp = (reg?.applications || [])[0] || null;
  const isSubmitted = currentApp?.application_status === "submitted" || currentApp?.application_status === "under_review";

  const cleanResume = (reg?.documents || []).find((d) => d.upload_status === "uploaded" && d.scan_status === "clean");
  const latestDoc = (reg?.documents || [])[0] || null;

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
      setError("Please select an open cohort.");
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
        body: { cohort_id: selectedCohortId, track_ids: selectedTrackIds },
      });
      setSuccess("Draft application created.");
      await loadData();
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
        body: { track_ids: selectedTrackIds },
      });
      setSuccess("Draft application tracks updated.");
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
      setSuccess("Application submitted successfully! Zero cohort seats were consumed.");
      await loadData();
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

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>{success}</span>
        </div>
      )}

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
              : "Select a cohort and tracks below."}
          </p>
        </div>
      </div>

      {/* Application Form / Read-Only View */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-5">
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
                Open Cohort
              </label>
              <select
                id="app-cohort"
                value={selectedCohortId}
                onChange={(e) => setSelectedCohortId(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#060D1E] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
              >
                {openCohorts.length === 0 ? (
                  <option value="">No open cohorts</option>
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
                  Update Draft Tracks
                </Button>
                <Button type="button" onClick={handleSubmitApplication} disabled={busy || !cleanResume}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Submit Application
                </Button>
                {!cleanResume && (
                  <span className="text-xs text-amber-300">
                    A scanned-clean resume is required before submission.
                  </span>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Interview Scheduling, Selection & Seat Reservation (Sprint A3) */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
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
            Submit your application above to unlock interview slot booking. Draft applications and unsubmitted registrations cannot book interview slots.
          </p>
        ) : interviewStatus.active_booking ? (
          <div className="rounded-xl border border-brand-cyan/35 bg-[#060C1D] p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-white">
                Confirmed Interview · {interviewStatus.active_booking.day_label}
              </span>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
                {interviewStatus.active_booking.status}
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
            {interviewStatus.active_booking.meeting_join_url && interviewStatus.active_booking.status === "confirmed" && (
              <div className="pt-1">
                <a
                  href={interviewStatus.active_booking.meeting_join_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-brand-cyan/40 bg-brand/25 px-3 py-2 text-xs font-medium text-brand-cyan hover:bg-brand/35"
                >
                  Join Online Interview <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-fg-muted">
              Select one available interview slot below. Slots are 1:1 and confirmed immediately upon booking.
            </p>
            {availableSlots.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#060C1D] p-4 text-xs text-fg-muted">
                No open interview slots are currently available for your cohort. Please check back later or wait for an administrator to assign a slot.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {availableSlots.map((slot) => (
                  <div key={slot.id} className="rounded-xl border border-white/15 bg-[#060C1D] p-4 space-y-2 text-xs">
                    <div className="font-semibold text-white">{slot.day_label}</div>
                    <div className="text-fg-muted">{new Date(slot.starts_at).toLocaleString()}</div>
                    <div className="font-mono text-[11px] text-brand-cyan">{slot.duration_minutes} minutes · 1:1 Online</div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={bookingBusyId === slot.id}
                      onClick={async () => {
                        if (bookingBusyId) return;
                        setError("");
                        setSuccess("");
                        setBookingBusyId(slot.id);
                        try {
                          await apiFetch("/student/slots/book", { method: "POST", body: { slot_id: slot.id } });
                          setSuccess("Interview slot booked and confirmed.");
                          await loadData();
                        } catch (err) {
                          setError(err instanceof ApiError ? err.message : "Unable to book slot. Refreshing availability...");
                          await loadData();
                        } finally {
                          setBookingBusyId("");
                        }
                      }}
                    >
                      {bookingBusyId === slot.id ? "Booking..." : "Book Interview Slot"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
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
                Cohort Seat Reservation: <strong>{interviewStatus.seat_reservation.status.toUpperCase()}</strong>
              </p>
            )}
          </div>
        )}
      </div>

      <section className="space-y-3 rounded-2xl border border-white/10 bg-[#0A132A]/70 p-5">
        <h2 className="font-bold text-white">Admission payment</h2>
        {payments === null && <p className="text-sm text-fg-muted">Payment status is temporarily unavailable.</p>}
        {payments?.length === 0 && <p className="text-sm text-fg-muted">Payment becomes available after final selection and seat reservation.</p>}
        {payments?.map((p) => (
          <p key={p.enrollment_id} className="text-sm text-fg-muted">
            {p.cohort} · <strong className="text-white">{paymentLabels[p.status] ?? p.status}</strong>
            {p.obligation && ` · ${money(p.obligation.amount_paise, p.obligation.currency)}`}
            {p.reservation === "confirmed" && " · Seat confirmed"}
          </p>
        ))}
        <Button href="/payments" variant="secondary" size="sm">View payments</Button>
      </section>
    </div>
  );
}
