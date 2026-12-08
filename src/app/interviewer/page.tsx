"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, ClipboardCheck, ExternalLink, Loader2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import { useLiveSync } from "@/lib/use-live-sync";
import { Button } from "@/components/ui/Button";
import { ChangePasswordCard } from "@/components/auth/ChangePasswordCard";

type StaffInterviewItem = {
  id: string;
  enrollment_id: string;
  slot_id: string;
  status: string;
  assignment_source: string;
  meeting_join_url?: string | null;
  starts_at: string;
  ends_at: string;
  duration_minutes: number;
  day_label: string;
  cohort_name: string;
  candidate_name: string;
  intern_code: string;
  evaluation_id?: string | null;
  evaluation_score?: number | null;
  evaluation_recommendation?: string | null;
  selection_decision?: string | null;
};

export default function InterviewerPage() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [interviews, setInterviews] = useState<StaffInterviewItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busyId, setBusyId] = useState("");

  useAutoDismiss(success, () => setSuccess(""));

  // Evaluation form state keyed by booking id
  const [activeBookingId, setActiveBookingId] = useState("");
  const [score, setScore] = useState("80");
  const [recommendation, setRecommendation] = useState<"recommend_select" | "recommend_reject" | "on_hold">("recommend_select");
  const [remarks, setRemarks] = useState("");

  const loadInterviews = useCallback(async (silent: boolean | unknown = false) => {
    const isSilent = silent === true;
    if (!isSilent) {
      setLoading(true);
      setError("");
    }
    try {
      const res = await apiFetch<{ interviews: StaffInterviewItem[]; total: number }>(`/staff/interviews?page=${page}&page_size=20`);
      setInterviews(res.interviews || []);
      setTotal(res.total ?? 0);
    } catch (err) {
      if (!isSilent) {
        setError(err instanceof ApiError ? err.message : "Failed to load assigned interviews.");
      }
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadInterviews(false);
  }, [loadInterviews]);

  useLiveSync(() => loadInterviews(true), {
    pauseWhen: Boolean(busyId) || Boolean(activeBookingId),
  });

  async function handleComplete(bookingId: string) {
    if (busyId) return;
    setError("");
    setSuccess("");
    setBusyId(bookingId);
    try {
      await apiFetch(`/staff/interviews/${bookingId}/complete`, { method: "POST", body: {} });
      setSuccess("Interview marked as completed. You may now submit the evaluation.");
      setActiveBookingId(bookingId);
      await loadInterviews();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to mark interview completed.");
    } finally {
      setBusyId("");
    }
  }

  async function handleSubmitEval(e: React.FormEvent, bookingId: string) {
    e.preventDefault();
    if (busyId) return;
    setError("");
    setSuccess("");
    const numScore = Number(score);
    if (!Number.isInteger(numScore) || numScore < 0 || numScore > 100) {
      setError("Score must be an integer between 0 and 100.");
      return;
    }
    if (!remarks.trim()) {
      setError("Evaluation remarks are required.");
      return;
    }
    setBusyId(bookingId);
    try {
      await apiFetch(`/staff/interviews/${bookingId}/evaluation`, {
        method: "POST",
        body: {
          score: numScore,
          recommendation,
          remarks: remarks.trim(),
        },
      });
      setSuccess("Evaluation submitted. Note: Final selection decision is made by an Administrator.");
      setActiveBookingId("");
      setRemarks("");
      await loadInterviews();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to submit evaluation.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
              Sprint A3 · Interview Evaluation
            </span>
            <h1 className="mt-1 text-2xl font-bold text-white">Assigned Interviews</h1>
            <p className="mt-1 text-xs text-fg-muted">
              Complete conducted interviews and record your score, remarks, and recommendation. Interviewer recommendations do not automatically select candidates or reserve seats.
            </p>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={loadInterviews}>
            Refresh
          </Button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
          </div>
        )}
        {success && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {success}
          </div>
        )}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-line bg-[#0A132A] p-8 flex items-center justify-center gap-2 text-fg-muted">
          <Loader2 className="h-5 w-5 animate-spin text-brand-cyan" /> Loading assigned interviews...
        </div>
      ) : interviews.length === 0 ? (
        <div className="rounded-2xl border border-line bg-[#0A132A] p-8 text-center text-sm text-fg-muted">
          No interviews are currently assigned to your account.
        </div>
      ) : (
        <div className="space-y-4">
          {interviews.map((item) => (
            <div key={item.id} className="rounded-2xl border border-line bg-[#0A132A] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-brand-cyan">{item.intern_code}</span>
                    <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-white">
                      {item.status}
                    </span>
                    {item.evaluation_id && (
                      <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                        Evaluated · Score {item.evaluation_score}/100 ({item.evaluation_recommendation})
                      </span>
                    )}
                    {item.selection_decision && (
                      <span className="rounded-full border border-brand-cyan/40 bg-brand/20 px-2.5 py-0.5 text-[11px] font-medium text-brand-cyan">
                        Admin Decision: {item.selection_decision}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-lg font-bold text-white">{item.candidate_name}</h2>
                  <p className="text-xs text-fg-muted">
                    {item.cohort_name} · {item.day_label} · {new Date(item.starts_at).toLocaleString()} ({item.duration_minutes} min)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.meeting_join_url && item.status === "confirmed" && (
                    <a
                      href={item.meeting_join_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-brand-cyan/40 bg-brand/20 px-3 py-2 text-xs font-medium text-brand-cyan hover:bg-brand/30"
                    >
                      Join Meeting <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {item.status === "confirmed" && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId === item.id}
                      onClick={() => handleComplete(item.id)}
                    >
                      {busyId === item.id ? "Updating..." : "Mark Interview Completed"}
                    </Button>
                  )}
                  {item.status === "completed" && !item.evaluation_id && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setActiveBookingId(activeBookingId === item.id ? "" : item.id)}
                    >
                      <ClipboardCheck className="h-4 w-4" /> Record Evaluation
                    </Button>
                  )}
                  {isAdmin && item.evaluation_id && !item.selection_decision && (
                    <Button href="/admin" size="sm">
                      Mark Selected / Not Selected &amp; Payment →
                    </Button>
                  )}
                </div>
              </div>

              {activeBookingId === item.id && item.status === "completed" && !item.evaluation_id && (
                <form onSubmit={(e) => handleSubmitEval(e, item.id)} className="mt-5 border-t border-white/10 pt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`score-${item.id}`} className="block text-xs font-medium text-fg-muted mb-1">
                        Evaluation Score (0–100)
                      </label>
                      <input
                        id={`score-${item.id}`}
                        type="number"
                        min={0}
                        max={100}
                        required
                        value={score}
                        onChange={(e) => setScore(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-sm text-white focus:border-brand-cyan focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor={`rec-${item.id}`} className="block text-xs font-medium text-fg-muted mb-1">
                        Interviewer Recommendation (Not Final Decision)
                      </label>
                      <select
                        id={`rec-${item.id}`}
                        value={recommendation}
                        onChange={(e) => setRecommendation(e.target.value as "recommend_select" | "recommend_reject" | "on_hold")}
                        className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-sm text-white focus:border-brand-cyan focus:outline-none"
                      >
                        <option value="recommend_select">Recommend Selected</option>
                        <option value="on_hold">On Hold — Review Further</option>
                        <option value="recommend_reject">Recommend Not Selected</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor={`remarks-${item.id}`} className="block text-xs font-medium text-fg-muted mb-1">
                      Evaluation Remarks (max 2000 chars, private to staff/admin)
                    </label>
                    <textarea
                      id={`remarks-${item.id}`}
                      rows={3}
                      maxLength={2000}
                      required
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Technical depth, communication, problem-solving observations..."
                      className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-sm text-white focus:border-brand-cyan focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <Button type="submit" size="sm" disabled={busyId === item.id}>
                      {busyId === item.id ? "Submitting..." : "Submit Evaluation"}
                    </Button>
                    <button
                      type="button"
                      onClick={() => setActiveBookingId("")}
                      className="text-xs text-fg-muted hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          ))}
          <div className="flex items-center justify-between rounded-2xl border border-line bg-[#0A132A] px-4 py-3 text-xs text-fg-muted">
            <span>
              Showing page <strong className="text-white">{page}</strong> of{" "}
              <strong className="text-white">{Math.max(1, Math.ceil(total / 20))}</strong> ({total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-white disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= Math.max(1, Math.ceil(total / 20)) || loading}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-white disabled:opacity-40"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ChangePasswordCard />
    </div>
  );
}
