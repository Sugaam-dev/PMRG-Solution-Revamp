"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Lock,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import { useLiveSync } from "@/lib/use-live-sync";
import { Button } from "@/components/ui/Button";
import { AdminAddStudentModal } from "@/components/internship/AdminAddStudentModal";
import { AdminCandidateSlotControls } from "@/components/internship/AdminCandidateSlotControls";
import { AdminPaymentPanel } from "@/components/internship/AdminPaymentPanel";

type TrackItem = {
  id: string;
  slug: string;
  title: string;
  short_title: string;
  is_primary: boolean;
};

type AdminStudentItem = {
  user_id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  user_status: string;
  email_verified: boolean;
  registered_at: string;
  profile_completed: boolean;
  intern_code?: string | null;
  college?: string | null;
  degree?: string | null;
  city?: string | null;
  enrollment_id: string | null;
  has_application: boolean;
  application_status: string | null;
  onboarding_stage: string | null;
  submitted_at?: string | null;
  programme_code?: string | null;
  programme_name?: string | null;
  cohort_code?: string | null;
  cohort_name?: string | null;
  internship_plan?: string | null;
  payment_mode?: string | null;
  tracks: TrackItem[];
  resume_file_id: string | null;
  document_status: string;
  resume_scan_status?: string | null;
};

type AdminListResponse = {
  students: AdminStudentItem[];
  page: number;
  page_size: number;
  total: number;
  sort_by: string;
  sort_order: string;
};

type StatsResponse = {
  summary: {
    total_registered_candidates: number;
    verified_identity_candidates: number;
    candidates_without_profile: number;
    candidates_without_application: number;
    candidates_with_draft_application: number;
    candidates_with_submitted_application: number;
    applications_total: number;
    applications_draft: number;
    applications_submitted: number;
    applications_with_incomplete_documents: number;
    applications_with_pending_document_scans: number;
    applications_with_quarantined_documents: number;
    applications_with_clean_documents: number;
  };
  breakdowns: {
    by_programme: Array<{
      programme_id: string;
      programme_code: string;
      programme_name: string;
      application_count: number;
      unique_candidate_count: number;
    }>;
    by_cohort: Array<{
      cohort_id: string;
      cohort_code: string;
      cohort_name: string;
      application_count: number;
      unique_candidate_count: number;
    }>;
    by_track: Array<{
      track_id: string;
      track_slug: string;
      track_title: string;
      application_count: number;
      primary_selection_count: number;
    }>;
  };
  future_stages: Record<string, { available: boolean; sprint: string }>;
};

type AdminDetailResponse = {
  candidate: {
    user_id: string;
    full_name: string;
    primary_email: string;
    phone?: string | null;
    user_status: string;
    email_verified: boolean;
    registered_at: string;
  };
  profile: {
    intern_code: string;
    date_of_birth: string;
    college: string;
    degree: string;
    graduation_year: number;
    city: string;
    github_url?: string | null;
    linkedin_url?: string | null;
  } | null;
  enrollment: {
    id: string;
    application_status: string;
    onboarding_stage: string;
    programme_name: string;
    cohort_name: string;
    internship_plan?: string | null;
    payment_mode?: string | null;
    submitted_at?: string | null;
    tracks: TrackItem[];
  } | null;
  applications?: Array<{
    id: string;
    application_status: string;
    cohort_name: string;
    programme_name: string;
    internship_plan?: string | null;
    payment_mode?: string | null;
    tracks: TrackItem[];
  }>;
  documents: Array<{
    file_id: string;
    purpose: string;
    original_filename: string;
    size_bytes: number;
    upload_status: string;
    scan_status: string;
    scan_detail?: string | null;
  }>;
  completeness: {
    email_verified: boolean;
    profile_completed: boolean;
    age_eligible_18_plus: boolean;
    resume_uploaded: boolean;
    resume_scan_clean: boolean;
    application_created: boolean;
    application_submitted: boolean;
    ready_for_submission: boolean;
    missing_requirements: string[];
  };
  review: {
    mode: string;
    review_workflow_approved: boolean;
    unresolved_note: string;
  };
};

type EnrollmentInterviewDetail = {
  enrollment_id: string;
  application_status: string;
  onboarding_stage: string;
  interaction_status: string;
  cohort: {
    id: string;
    name: string;
    max_seats: number;
    reserved_seats: number;
    confirmed_seats: number;
  };
  active_booking?: {
    id: string;
    status: string;
    starts_at: string;
    duration_minutes: number;
    day_label: string;
    interviewer_name?: string | null;
  } | null;
  evaluation?: {
    score: number;
    remarks: string;
    recommendation: string;
    evaluator_name: string;
  } | null;
  selection_decision?: {
    decision: string;
    selection_source?: string;
    decision_notes?: string | null;
    decided_by_name: string;
    decided_at: string;
  } | null;
  seat_reservation?: {
    status: string;
    payment_eligible: boolean;
    reserved_at: string;
  } | null;
  payment_eligible: boolean;
  payment_available: boolean;
};

export default function AdminRegistrationsPage() {
  const { isAdmin } = useAuth();
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [statsError, setStatsError] = useState("");
  const [listData, setListData] = useState<AdminListResponse | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");

  // Filters & pagination
  const [search, setSearch] = useState("");
  const [programme, setProgramme] = useState("");
  const [cohort, setCohort] = useState("");
  const [track, setTrack] = useState("");
  const [applicationStatus, setApplicationStatus] = useState("");
  const [documentStatus, setDocumentStatus] = useState("");
  const [registeredFrom, setRegisteredFrom] = useState("");
  const [registeredTo, setRegisteredTo] = useState("");
  const [sortBy, setSortBy] = useState("registered_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Detail state
  const [detail, setDetail] = useState<AdminDetailResponse | null>(null);
  const [interviewDetail, setInterviewDetail] = useState<EnrollmentInterviewDetail | null>(null);
  const [selectionNotes, setSelectionNotes] = useState("");
  const [pendingDecision, setPendingDecision] = useState<"selected" | "rejected" | null>(null);
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [decisionMsg, setDecisionMsg] = useState("");
  const [evalScore, setEvalScore] = useState("85");
  const [evalRec, setEvalRec] = useState<"recommend_select" | "recommend_reject" | "on_hold">("recommend_select");
  const [evalRemarks, setEvalRemarks] = useState("");
  const [evalBusy, setEvalBusy] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [docActionMsg, setDocActionMsg] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{
    userId: string;
    fullName: string;
    email: string;
    onboardingStage?: string | null;
  } | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteFeedback, setDeleteFeedback] = useState<{ type: "ok" | "err"; message: string } | null>(null);
  const [showAddStudent, setShowAddStudent] = useState(false);

  const listAbortRef = useRef<AbortController | null>(null);
  const detailPanelRef = useRef<HTMLDivElement | null>(null);

  useAutoDismiss(decisionMsg, () => setDecisionMsg(""), 6000);
  useAutoDismiss(docActionMsg, () => setDocActionMsg(""), 6000);
  useAutoDismiss(deleteFeedback?.type === "ok" ? deleteFeedback : null, () => setDeleteFeedback(null), 5000);

  const loadStats = useCallback(async (silent = false) => {
    if (!silent) setStatsError("");
    try {
      const res = await apiFetch<StatsResponse>("/admin/students/stats");
      setStats(res);
    } catch (err) {
      if (!silent) setStatsError(err instanceof ApiError ? err.message : "Unable to load registration statistics.");
    }
  }, []);

  const loadStudents = useCallback(async (silent = false) => {
    listAbortRef.current?.abort();
    const ctrl = new AbortController();
    listAbortRef.current = ctrl;

    if (!silent) {
      setListLoading(true);
      setListError("");
    }
    const qs = new URLSearchParams();
    qs.set("page", String(page));
    qs.set("page_size", String(pageSize));
    qs.set("sort_by", sortBy);
    qs.set("sort_order", sortOrder);
    if (search.trim()) qs.set("search", search.trim());
    if (programme) qs.set("programme", programme);
    if (cohort) qs.set("cohort", cohort);
    if (track) qs.set("track", track);
    if (applicationStatus) qs.set("application_status", applicationStatus);
    if (documentStatus) qs.set("document_status", documentStatus);
    if (registeredFrom) qs.set("registered_from", registeredFrom);
    if (registeredTo) qs.set("registered_to", registeredTo);

    try {
      const res = await apiFetch<AdminListResponse>(`/admin/students?${qs.toString()}`, {
        signal: ctrl.signal,
      });
      setListData(res);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (!silent) setListError(err instanceof ApiError ? err.message : "Failed to load registered candidates.");
    } finally {
      if (!silent) setListLoading(false);
    }
  }, [page, sortBy, sortOrder, search, programme, cohort, track, applicationStatus, documentStatus, registeredFrom, registeredTo]);

  useEffect(() => {
    void loadStats(false);
  }, [loadStats]);

  useEffect(() => {
    void loadStudents(false);
    return () => listAbortRef.current?.abort();
  }, [loadStudents]);

  useLiveSync(
    async () => {
      await Promise.all([loadStats(true), loadStudents(true)]);
    },
    { pauseWhen: decisionBusy || evalBusy || deleteBusy || Boolean(deleteTarget) || showAddStudent }
  );

  function clearFilters() {
    setSearch("");
    setProgramme("");
    setCohort("");
    setTrack("");
    setApplicationStatus("");
    setDocumentStatus("");
    setRegisteredFrom("");
    setRegisteredTo("");
    setSortBy("registered_at");
    setSortOrder("desc");
    setPage(1);
  }

  async function openDetail(item: AdminStudentItem) {
    setDetailLoading(true);
    setDetailError("");
    setDocActionMsg("");
    setInterviewDetail(null);
    setPendingDecision(null);
    setDecisionMsg("");
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        detailPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
    }
    try {
      const endpoint = item.enrollment_id
        ? `/admin/students/${item.enrollment_id}`
        : `/admin/candidates/${item.user_id}`;
      const res = await apiFetch<AdminDetailResponse>(endpoint);
      setDetail(res);
      if (item.enrollment_id) {
        try {
          const intRes = await apiFetch<EnrollmentInterviewDetail>(`/admin/enrollments/${item.enrollment_id}/interview`);
          setInterviewDetail(intRes);
        } catch {
          // Non-fatal if interview detail is unavailable
        }
      }
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : "Failed to load candidate details.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleInspectDocMetadata(fileId: string) {
    setDocActionMsg("");
    try {
      const meta = await apiFetch<{ original_filename: string; detected_mime_type?: string; sha256_hex?: string; scan_status: string }>(
        `/files/${fileId}/metadata`
      );
      setDocActionMsg(
        `Metadata verified: ${meta.original_filename} · MIME=${meta.detected_mime_type || "n/a"} · Scan=${meta.scan_status}`
      );
    } catch (err) {
      setDocActionMsg(err instanceof ApiError ? err.message : "Failed to load document metadata.");
    }
  }

  async function handleDownloadDoc(fileId: string) {
    setDocActionMsg("");
    try {
      const res = await apiFetch<{ download_url: string }>(`/files/${fileId}/download-url`);
      window.open(res.download_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setDocActionMsg(err instanceof ApiError ? err.message : "Document download blocked.");
    }
  }

  async function handleConfirmDeleteCandidate() {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteFeedback(null);
    try {
      await apiFetch(`/admin/candidates/${deleteTarget.userId}`, { method: "DELETE" });
      if (detail?.candidate.user_id === deleteTarget.userId) {
        setDetail(null);
        setInterviewDetail(null);
      }
      const deletedName = deleteTarget.fullName;
      setDeleteTarget(null);
      setDeleteFeedback({
        type: "ok",
        message: `Candidate "${deletedName}" deleted. Any booked interview slot and reserved batch seat were released.`,
      });
      await Promise.all([loadStats(), loadStudents()]);
    } catch (err) {
      setDeleteFeedback({
        type: "err",
        message: err instanceof ApiError ? err.message : "Failed to delete candidate.",
      });
    } finally {
      setDeleteBusy(false);
    }
  }

  const totalPages = listData ? Math.max(1, Math.ceil(listData.total / listData.page_size)) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-[#0A132A] p-6">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Admin Registration Management
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white">Candidate Registrations &amp; Applications</h1>
          <p className="mt-1 text-xs text-fg-muted">
            Click any candidate row to view their resume, confirm or change their interview slot, record selection, and activate payment.
          </p>
        </div>
        {isAdmin && (
          <Button type="button" size="sm" onClick={() => setShowAddStudent(true)}>
            <UserPlus className="mr-1.5 h-4 w-4" /> Add Student &amp; Payment Link
          </Button>
        )}
      </div>

      {/* Stats Summary */}
      {deleteFeedback && (
        <div
          role={deleteFeedback.type === "err" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            deleteFeedback.type === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
          }`}
        >
          <span>{deleteFeedback.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setDeleteFeedback(null)}
            className="text-white/70 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {statsError && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {statsError}
        </div>
      )}

      {stats && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Total Candidates", val: stats.summary.total_registered_candidates },
              { label: "Verified Email", val: stats.summary.verified_identity_candidates },
              { label: "No Profile", val: stats.summary.candidates_without_profile },
              { label: "No Application", val: stats.summary.candidates_without_application },
              { label: "Draft Apps", val: stats.summary.candidates_with_draft_application },
              { label: "Submitted Apps", val: stats.summary.candidates_with_submitted_application },
            ].map((kpi) => (
              <div key={kpi.label} data-testid={`stat-${kpi.label.toLowerCase().replace(/\s+/g, "-")}`} className="rounded-2xl border border-line bg-[#0A132A] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-fg-subtle">{kpi.label}</p>
                <p className="mt-1 font-display text-2xl font-bold text-white">{kpi.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-[#0A132A]/70 px-4 py-3 text-xs">
              <span className="text-fg-muted">Clean Docs:</span>{" "}
              <strong className="text-emerald-300">{stats.summary.applications_with_clean_documents}</strong>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0A132A]/70 px-4 py-3 text-xs">
              <span className="text-fg-muted">Pending Scans:</span>{" "}
              <strong className="text-amber-300">{stats.summary.applications_with_pending_document_scans}</strong>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0A132A]/70 px-4 py-3 text-xs">
              <span className="text-fg-muted">Quarantined Docs:</span>{" "}
              <strong className="text-rose-300">{stats.summary.applications_with_quarantined_documents}</strong>
            </div>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input
              aria-label="Search candidates"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, intern code, or ID..."
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-2.5 pl-10 pr-3 text-xs text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by programme"
            value={programme}
            onChange={(e) => {
              setProgramme(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#060D1E] px-3 py-2.5 text-xs text-white focus:border-brand-cyan focus:outline-none"
          >
            <option value="">All Programmes</option>
            {(stats?.breakdowns.by_programme || []).map((p) => (
              <option key={p.programme_id} value={p.programme_code}>
                {p.programme_name} ({p.unique_candidate_count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by batch"
            value={cohort}
            onChange={(e) => {
              setCohort(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#060D1E] px-3 py-2.5 text-xs text-white focus:border-brand-cyan focus:outline-none"
          >
            <option value="">All Batches</option>
            {(stats?.breakdowns.by_cohort || []).map((c) => (
              <option key={c.cohort_id} value={c.cohort_code}>
                {c.cohort_name} ({c.unique_candidate_count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by track"
            value={track}
            onChange={(e) => {
              setTrack(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#060D1E] px-3 py-2.5 text-xs text-white focus:border-brand-cyan focus:outline-none"
          >
            <option value="">All Tracks</option>
            {(stats?.breakdowns.by_track || []).map((t) => (
              <option key={t.track_id} value={t.track_slug}>
                {t.track_title} ({t.application_count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by application status"
            value={applicationStatus}
            onChange={(e) => {
              setApplicationStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#060D1E] px-3 py-2.5 text-xs text-white focus:border-brand-cyan focus:outline-none"
          >
            <option value="">All Application Statuses</option>
            <option value="none">No Application</option>
            <option value="draft">Draft</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="withdrawn">Withdrawn</option>
          </select>

          <select
            aria-label="Filter by document status"
            value={documentStatus}
            onChange={(e) => {
              setDocumentStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#060D1E] px-3 py-2.5 text-xs text-white focus:border-brand-cyan focus:outline-none"
          >
            <option value="">All Document Statuses</option>
            <option value="clean">Clean</option>
            <option value="pending">Pending Scan</option>
            <option value="infected">Quarantined (Infected)</option>
            <option value="missing">Missing</option>
          </select>

          <div className="flex items-center gap-2">
            <select
              aria-label="Sort by"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [sb, so] = e.target.value.split(":");
                setSortBy(sb);
                setSortOrder(so);
                setPage(1);
              }}
              className="w-full rounded-xl border border-white/15 bg-[#060D1E] px-3 py-2.5 text-xs text-white focus:border-brand-cyan focus:outline-none"
            >
              <option value="registered_at:desc">Newest Registered</option>
              <option value="registered_at:asc">Oldest Registered</option>
              <option value="submitted_at:desc">Recently Submitted</option>
              <option value="full_name:asc">Name (A–Z)</option>
              <option value="full_name:desc">Name (Z–A)</option>
            </select>
            <button
              type="button"
              onClick={clearFilters}
              className="shrink-0 rounded-xl border border-white/15 px-3 py-2.5 text-xs font-semibold text-fg-muted hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Candidate Table */}
      <div className="rounded-2xl border border-line bg-[#0A132A] overflow-hidden">
        {listError && (
          <div role="alert" className="m-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            {listError}
          </div>
        )}

        {listLoading ? (
          <div className="flex items-center gap-3 p-8 text-sm text-fg-muted">
            <Loader2 className="h-5 w-5 animate-spin text-brand-cyan" />
            Loading candidates...
          </div>
        ) : !listData || listData.students.length === 0 ? (
          <div className="p-8 text-center text-sm text-fg-muted">
            No registered candidates match the selected filters.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-white/[0.03] font-mono text-[10px] uppercase tracking-wider text-fg-subtle">
                  <tr>
                    <th className="px-4 py-3">Candidate</th>
                    <th className="px-4 py-3">Programme / Batch</th>
                    <th className="px-4 py-3">Tracks</th>
                    <th className="px-4 py-3">Application</th>
                    <th className="px-4 py-3">Document</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {listData.students.map((s) => (
                    <tr key={s.enrollment_id || s.user_id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-white">{s.full_name}</p>
                        <p className="text-fg-muted">{s.email}</p>
                        {s.intern_code && (
                          <span className="font-mono text-[10px] text-brand-cyan">{s.intern_code}</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-fg-muted">
                        {s.has_application ? (
                          <>
                            <p className="text-white">{s.programme_name}</p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[11px]">{s.cohort_code}</span>
                              {s.internship_plan && (
                                <span className="rounded border border-brand-cyan/30 bg-brand-cyan/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-brand-cyan">
                                  {s.internship_plan}
                                  {s.payment_mode === "one_time" ? " · 1x" : ""}
                                </span>
                              )}
                            </div>
                          </>
                        ) : (
                          <span className="text-fg-subtle">No application yet</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {s.tracks.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {s.tracks.map((t) => (
                              <span key={t.id} className="rounded-md border border-brand-cyan/30 bg-brand/15 px-2 py-0.5 font-mono text-[10px] text-brand-cyan">
                                {t.short_title}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-fg-subtle">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] uppercase text-white">
                          {s.application_status || "none"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                            s.document_status === "clean"
                              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                              : s.document_status === "infected"
                              ? "border-rose-500/40 bg-rose-500/15 text-rose-200"
                              : "border-amber-400/40 bg-amber-500/15 text-amber-200"
                          }`}
                        >
                          {s.document_status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Button type="button" variant="secondary" size="sm" onClick={() => openDetail(s)}>
                            Inspect
                          </Button>
                          {isAdmin && (
                            <button
                              type="button"
                              aria-label={`Delete candidate ${s.full_name}`}
                              title="Delete candidate"
                              onClick={() =>
                                setDeleteTarget({
                                  userId: s.user_id,
                                  fullName: s.full_name,
                                  email: s.email,
                                  onboardingStage: s.onboarding_stage,
                                })
                              }
                              className="inline-flex items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/10 p-2 text-rose-300 transition hover:bg-rose-500/20 hover:text-rose-200"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs text-fg-muted">
              <span>
                Showing page <strong className="text-white">{listData.page}</strong> of{" "}
                <strong className="text-white">{totalPages}</strong> ({listData.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-white disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-white disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Detail Panel */}
      {(detailLoading || detailError || detail) && (
        <div
          ref={detailPanelRef}
          className="scroll-mt-24 rounded-2xl border border-brand-cyan/40 bg-[#0A132A] p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-cyan">
                Candidate Registration Detail (Read-Only)
              </span>
              <h2 className="mt-1 text-xl font-bold text-white">
                {detail?.candidate.full_name || "Loading..."}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {isAdmin && detail && (
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({
                      userId: detail.candidate.user_id,
                      fullName: detail.candidate.full_name,
                      email: detail.candidate.primary_email,
                      onboardingStage:
                        detail.enrollment?.onboarding_stage ??
                        interviewDetail?.onboarding_stage ??
                        (interviewDetail?.selection_decision?.decision === "selected" ? "selected" : null),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Candidate
                </button>
              )}
              <button
                type="button"
                aria-label="Close detail panel"
                onClick={() => {
                  setDetail(null);
                  setDetailError("");
                }}
                className="rounded-lg border border-white/15 p-1.5 text-fg-muted hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {detailLoading && (
            <div className="flex items-center gap-2 text-sm text-fg-muted">
              <Loader2 className="h-4 w-4 animate-spin text-brand-cyan" /> Loading detail...
            </div>
          )}

          {detailError && (
            <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              {detailError}
            </div>
          )}

          {detail && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs space-y-1.5">
                  <p className="font-semibold text-white flex items-center gap-1.5">
                    <UserCheck className="h-4 w-4 text-brand-cyan" /> Identity &amp; Profile
                  </p>
                  <p className="text-fg-muted">Email: <strong className="text-white">{detail.candidate.primary_email}</strong> ({detail.candidate.email_verified ? "Verified" : "Unverified"})</p>
                  <p className="text-fg-muted">Status: <strong className="text-white">{detail.candidate.user_status}</strong></p>
                  {detail.profile ? (
                    <>
                      <p className="text-fg-muted">Intern Code: <strong className="text-brand-cyan">{detail.profile.intern_code}</strong></p>
                      <p className="text-fg-muted">
                        College: <strong className="text-white">{detail.profile.college || "—"}</strong>{" "}
                        {detail.profile.degree || detail.profile.graduation_year ? (
                          <>({detail.profile.degree || "—"}{detail.profile.graduation_year ? `, ${detail.profile.graduation_year}` : ""})</>
                        ) : null}
                      </p>
                      <p className="text-fg-muted">City: <strong className="text-white">{detail.profile.city || "—"}</strong></p>
                    </>
                  ) : (
                    <p className="text-amber-300">Profile not yet completed.</p>
                  )}
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs space-y-2">
                  <p className="font-semibold text-white">Registration Completeness</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: "Email Verified", ok: detail.completeness.email_verified },
                      { label: "Profile", ok: detail.completeness.profile_completed },
                      { label: "18+ Eligible", ok: detail.completeness.age_eligible_18_plus },
                      { label: "Resume Clean", ok: detail.completeness.resume_scan_clean },
                      { label: "Submitted", ok: detail.completeness.application_submitted },
                    ].map((c) => (
                      <span
                        key={c.label}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                          c.ok ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200" : "border-white/15 text-fg-subtle"
                        }`}
                      >
                        {c.ok && <CheckCircle2 className="h-3 w-3" />}
                        {c.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs space-y-2">
                  <p className="font-semibold text-white">Application &amp; Documents</p>
                  {detail.enrollment ? (
                    <>
                      <p className="text-fg-muted">
                        Programme: <strong className="text-white">{detail.enrollment.programme_name}</strong> · Cohort: <strong className="text-white">{detail.enrollment.cohort_name}</strong>
                      </p>
                      <p className="text-fg-muted">
                        Status: <strong className="uppercase text-white">{detail.enrollment.application_status}</strong>
                        {detail.enrollment.internship_plan && (
                          <>
                            {" "}· Plan:{" "}
                            <strong className="uppercase text-brand-cyan">
                              {detail.enrollment.internship_plan}
                            </strong>{" "}
                            <span className="text-fg-subtle">
                              ({detail.enrollment.payment_mode === "one_time" ? "One-Time" : "Installments"})
                            </span>
                          </>
                        )}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {detail.enrollment.tracks.map((t) => (
                          <span key={t.id} className="rounded-md border border-brand-cyan/30 bg-brand/15 px-2 py-0.5 font-mono text-[10px] text-brand-cyan">
                            {t.title}
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-fg-subtle">No enrollment/application created yet.</p>
                  )}

                  {detail.documents.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
                      {detail.documents.map((doc) => (
                        <div key={doc.file_id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/20 p-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="h-4 w-4 shrink-0 text-brand-cyan" />
                            <span className="truncate text-white">{doc.original_filename}</span>
                            <span className="font-mono text-[10px] text-fg-muted">({doc.scan_status})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleInspectDocMetadata(doc.file_id)}
                              className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-fg-muted hover:text-white"
                            >
                              Metadata
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadDoc(doc.file_id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-brand-cyan/40 bg-brand/20 px-2.5 py-1 text-[11px] text-white hover:bg-brand/30"
                            >
                              <Download className="h-3 w-3" /> Download
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {docActionMsg && (
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] text-brand-cyan">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      {docActionMsg}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs text-fg-muted">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <Lock className="h-3.5 w-3.5 text-brand-cyan" /> Administrative Review Status
                  </div>
                  <p className="mt-1">{detail.review.unresolved_note}</p>
                </div>

                {interviewDetail && (
                  <div className="rounded-xl border border-brand-cyan/30 bg-white/[0.02] p-4 text-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-white">Interview, Evaluation &amp; Final Selection</p>
                      <span className="font-mono text-[10px] text-brand-cyan">
                        Batch Seats: {interviewDetail.cohort.reserved_seats}/{interviewDetail.cohort.max_seats} reserved · {interviewDetail.cohort.confirmed_seats} confirmed
                      </span>
                    </div>

                    {interviewDetail.selection_decision?.selection_source === "direct_admin" ? (
                      <p className="text-emerald-300">
                        Added directly by Admin (interview bypassed).
                      </p>
                    ) : (
                      <>
                        {interviewDetail.active_booking ? (
                          <p className="text-fg-muted">
                            Interview: <strong className="text-white">{interviewDetail.active_booking.status}</strong> · {interviewDetail.active_booking.day_label} ({new Date(interviewDetail.active_booking.starts_at).toLocaleString()})
                          </p>
                        ) : (
                          <p className="text-fg-subtle">No interview scheduled yet.</p>
                        )}

                        <AdminCandidateSlotControls
                          enrollmentId={interviewDetail.enrollment_id}
                          cohortId={interviewDetail.cohort.id}
                          activeBooking={interviewDetail.active_booking}
                          onUpdated={async () => {
                            const refreshed = await apiFetch<EnrollmentInterviewDetail>(
                              `/admin/enrollments/${interviewDetail.enrollment_id}/interview`
                            );
                            setInterviewDetail(refreshed);
                            await loadStudents();
                          }}
                        />
                      </>
                    )}

                    {isAdmin && interviewDetail.active_booking?.status === "confirmed" && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/25 p-3">
                        <span className="text-fg-muted">
                          Finished taking this interview? Mark completed to unlock evaluation &amp; Selected / Not Selected decision.
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          disabled={evalBusy}
                          onClick={async () => {
                            if (!interviewDetail.active_booking) return;
                            setEvalBusy(true);
                            setDecisionMsg("");
                            try {
                              await apiFetch(`/staff/interviews/${interviewDetail.active_booking.id}/complete`, {
                                method: "POST",
                                body: {},
                              });
                              const refreshed = await apiFetch<EnrollmentInterviewDetail>(
                                `/admin/enrollments/${interviewDetail.enrollment_id}/interview`
                              );
                              setInterviewDetail(refreshed);
                              setDecisionMsg("Interview marked completed. Now save the evaluation below.");
                              await loadStats();
                              await loadStudents();
                            } catch (err) {
                              setDecisionMsg(err instanceof ApiError ? err.message : "Unable to mark interview completed.");
                            } finally {
                              setEvalBusy(false);
                            }
                          }}
                        >
                          {evalBusy ? "Updating..." : "Mark Interview Completed"}
                        </Button>
                      </div>
                    )}

                    {isAdmin &&
                      interviewDetail.active_booking?.status === "completed" &&
                      !interviewDetail.evaluation && (
                        <form
                          className="rounded-lg border border-amber-400/30 bg-amber-500/5 p-3 space-y-2.5"
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!interviewDetail.active_booking || evalBusy) return;
                            const num = Number(evalScore);
                            if (!Number.isInteger(num) || num < 0 || num > 100) {
                              setDecisionMsg("Score must be an integer between 0 and 100.");
                              return;
                            }
                            if (!evalRemarks.trim()) {
                              setDecisionMsg("Evaluation remarks are required.");
                              return;
                            }
                            setEvalBusy(true);
                            setDecisionMsg("");
                            try {
                              await apiFetch(`/staff/interviews/${interviewDetail.active_booking.id}/evaluation`, {
                                method: "POST",
                                body: {
                                  score: num,
                                  recommendation: evalRec,
                                  remarks: evalRemarks.trim(),
                                },
                              });
                              const refreshed = await apiFetch<EnrollmentInterviewDetail>(
                                `/admin/enrollments/${interviewDetail.enrollment_id}/interview`
                              );
                              setInterviewDetail(refreshed);
                              setEvalRemarks("");
                              setDecisionMsg("Evaluation saved. You can now Select or Mark Not Selected below.");
                              await loadStats();
                              await loadStudents();
                            } catch (err) {
                              setDecisionMsg(err instanceof ApiError ? err.message : "Unable to submit evaluation.");
                            } finally {
                              setEvalBusy(false);
                            }
                          }}
                        >
                          <p className="font-semibold text-white">Record Interview Evaluation</p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div>
                              <label htmlFor="adm-eval-score" className="block text-[11px] text-fg-muted mb-1">
                                Score (0–100)
                              </label>
                              <input
                                id="adm-eval-score"
                                type="number"
                                min={0}
                                max={100}
                                required
                                value={evalScore}
                                onChange={(e) => setEvalScore(e.target.value)}
                                className="w-full rounded-lg border border-white/15 bg-[#060C1D] px-2.5 py-1.5 text-xs text-white"
                              />
                            </div>
                            <div>
                              <label htmlFor="adm-eval-rec" className="block text-[11px] text-fg-muted mb-1">
                                Outcome Recommendation
                              </label>
                              <select
                                id="adm-eval-rec"
                                value={evalRec}
                                onChange={(e) => setEvalRec(e.target.value as "recommend_select" | "recommend_reject" | "on_hold")}
                                className="w-full rounded-lg border border-white/15 bg-[#060C1D] px-2.5 py-1.5 text-xs text-white"
                              >
                                <option value="recommend_select">Recommend Selected</option>
                                <option value="on_hold">On Hold</option>
                                <option value="recommend_reject">Recommend Not Selected</option>
                              </select>
                            </div>
                          </div>
                          <div>
                            <label htmlFor="adm-eval-rem" className="block text-[11px] text-fg-muted mb-1">
                              Evaluation Remarks
                            </label>
                            <textarea
                              id="adm-eval-rem"
                              rows={2}
                              required
                              maxLength={2000}
                              value={evalRemarks}
                              onChange={(e) => setEvalRemarks(e.target.value)}
                              placeholder="Technical evaluation, strengths, notes..."
                              className="w-full rounded-lg border border-white/15 bg-[#060C1D] px-2.5 py-1.5 text-xs text-white"
                            />
                          </div>
                          <Button type="submit" size="sm" disabled={evalBusy}>
                            {evalBusy ? "Saving..." : "Save Evaluation & Unlock Selection"}
                          </Button>
                        </form>
                      )}

                    {interviewDetail.evaluation && (
                      <div className="rounded-lg border border-white/10 bg-black/25 p-3 space-y-1">
                        <p className="font-semibold text-white">
                          Interviewer Recommendation (Not Final):{" "}
                          <span className="text-brand-cyan">{interviewDetail.evaluation.recommendation}</span> · Score {interviewDetail.evaluation.score}/100
                        </p>
                        <p className="text-fg-muted">Evaluator: {interviewDetail.evaluation.evaluator_name}</p>
                        <p className="text-white/90">{interviewDetail.evaluation.remarks}</p>
                      </div>
                    )}

                    {interviewDetail.selection_decision ? (
                      <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 space-y-2">
                        <p className="font-semibold text-emerald-200">
                          Final Decision: {interviewDetail.selection_decision.decision.toUpperCase()}
                        </p>
                        {interviewDetail.seat_reservation && (
                          <p className="text-emerald-300">
                            Seat reservation: {interviewDetail.seat_reservation.status}
                          </p>
                        )}
                        {isAdmin && interviewDetail.selection_decision.decision === "selected" && (
                          <div className="pt-1">
                            <Button
                              href={`/admin/payments?enrollment=${interviewDetail.enrollment_id}`}
                              size="sm"
                            >
                              Activate / Manage Payment →
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      isAdmin &&
                      interviewDetail.evaluation && (
                        <div className="space-y-2 border-t border-white/10 pt-3">
                          <label htmlFor="sel-notes" className="block text-[11px] text-fg-muted">
                            Final Decision Notes (Optional)
                          </label>
                          <input
                            id="sel-notes"
                            type="text"
                            value={selectionNotes}
                            onChange={(e) => setSelectionNotes(e.target.value)}
                            placeholder="Admin selection rationale..."
                            className="w-full rounded-lg border border-white/15 bg-[#060C1D] px-3 py-1.5 text-xs text-white"
                          />
                          {!pendingDecision ? (
                            <div className="flex flex-wrap gap-2">
                              <Button type="button" size="sm" onClick={() => setPendingDecision("selected")}>
                                Select Candidate (Reserves 1 Seat)
                              </Button>
                              <Button type="button" size="sm" variant="secondary" onClick={() => setPendingDecision("rejected")}>
                                Mark Not Selected
                              </Button>
                            </div>
                          ) : (
                            <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 space-y-2">
                              <p className="text-amber-200 font-medium">
                                Confirm final decision: <strong>{pendingDecision.toUpperCase()}</strong>
                                {pendingDecision === "selected" ? " (Reserves one batch seat.)" : " (No seat will be reserved.)"}
                              </p>
                              <div className="flex gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={decisionBusy}
                                  onClick={async () => {
                                    setDecisionBusy(true);
                                    setDecisionMsg("");
                                    try {
                                      await apiFetch(`/admin/enrollments/${interviewDetail.enrollment_id}/decision`, {
                                        method: "POST",
                                        body: { decision: pendingDecision, decision_notes: selectionNotes.trim() },
                                      });
                                      const refreshed = await apiFetch<EnrollmentInterviewDetail>(
                                        `/admin/enrollments/${interviewDetail.enrollment_id}/interview`
                                      );
                                      setInterviewDetail(refreshed);
                                      setPendingDecision(null);
                                      setDecisionMsg(`Final decision (${pendingDecision}) persisted.`);
                                      await loadStats();
                                      await loadStudents();
                                    } catch (err) {
                                      setDecisionMsg(err instanceof ApiError ? err.message : "Failed to record decision.");
                                    } finally {
                                      setDecisionBusy(false);
                                    }
                                  }}
                                >
                                  {decisionBusy ? "Saving..." : "Confirm Decision"}
                                </Button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDecision(null)}
                                  className="text-xs text-fg-muted hover:text-white"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    )}

                    {decisionMsg && <p className="text-[11px] text-brand-cyan">{decisionMsg}</p>}
                    {isAdmin && interviewDetail.selection_decision?.decision === "selected" && (
                      <AdminPaymentPanel key={interviewDetail.enrollment_id} enrollment={interviewDetail.enrollment_id} />
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {deleteTarget && (() => {
        const stage = deleteTarget.onboardingStage;
        const hasPaidOrOnboarded =
          stage === "paid_awaiting_email" || stage === "onboarded" || stage === "completed";
        const isSelectedForInternship = stage === "selected" || hasPaidOrOnboarded;
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm candidate deletion"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#0A132A] p-6 text-white shadow-2xl space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-300">
                  <Trash2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {isSelectedForInternship ? "Delete Selected Candidate?" : "Delete Candidate?"}
                  </h3>
                  <p className="mt-1 text-xs text-fg-muted">
                    You are about to remove <strong className="text-white">{deleteTarget.fullName}</strong> (
                    <span className="font-mono text-brand-cyan">{deleteTarget.email}</span>).
                  </p>
                </div>
              </div>
              {isSelectedForInternship && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/50 bg-amber-500/15 p-3 text-xs text-amber-100">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <div>
                    <p className="font-semibold text-amber-200">
                      {hasPaidOrOnboarded
                        ? "Warning: This user is selected and has already completed internship payment/onboarding."
                        : "Warning: This user is already selected for the internship."}
                    </p>
                    <p className="mt-0.5 text-amber-100/85">
                      {hasPaidOrOnboarded
                        ? "Deleting this candidate will revoke their active internship access and remove them from active rosters."
                        : "Deleting this candidate will cancel their internship selection, revoke portal access, and release their reserved batch seat."}
                    </p>
                  </div>
                </div>
              )}
              <p className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-fg-muted">
                This will revoke portal access, release any confirmed interview slot and reserved batch seat, and remove the candidate from active registration lists.
              </p>
              {deleteFeedback?.type === "err" && (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                  {deleteFeedback.message}
                </p>
              )}
              <div className="flex items-center justify-end gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={deleteBusy}
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </Button>
                <button
                  type="button"
                  disabled={deleteBusy}
                  onClick={() => void handleConfirmDeleteCandidate()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
                >
                  {deleteBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  {deleteBusy
                    ? "Deleting..."
                    : isSelectedForInternship
                      ? "Delete Selected Candidate"
                      : "Confirm Delete"}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
      <AdminAddStudentModal
        open={showAddStudent}
        onClose={() => setShowAddStudent(false)}
        onCreated={async (created) => {
          await Promise.all([loadStats(), loadStudents()]);
          void openDetail({
            user_id: created.user_id,
            full_name: created.full_name,
            email: created.email,
            phone: created.phone,
            user_status: "active",
            email_verified: true,
            registered_at: new Date().toISOString(),
            profile_completed: true,
            intern_code: created.intern_code,
            enrollment_id: created.enrollment_id,
            has_application: true,
            application_status: "submitted",
            onboarding_stage: created.onboarding_stage,
            tracks: [],
            resume_file_id: null,
            document_status: "missing",
          });
        }}
      />
    </div>
  );
}
