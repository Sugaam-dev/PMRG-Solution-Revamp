"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  UserPlus,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/DatePicker";

type CohortDTO = {
  id: string;
  code: string;
  name: string;
  slot_duration_minutes: number;
  max_seats: number;
  reserved_seats: number;
  confirmed_seats: number;
};

type DayDTO = {
  id: string;
  cohort_id: string;
  interview_date: string;
  day_label: string;
  is_active: boolean;
};

type SlotDTO = {
  id: string;
  day_id: string;
  cohort_id: string;
  cohort_name: string;
  interview_date: string;
  day_label: string;
  interviewer_user_id?: string | null;
  interviewer_name?: string | null;
  starts_at: string;
  ends_at: string;
  duration_minutes: number;
  capacity: number;
  booked_count: number;
  status: string;
  meeting_join_url?: string | null;
  active_booking_id?: string | null;
  candidate_name?: string | null;
  candidate_intern_code?: string | null;
};

type BookingDTO = {
  id: string;
  enrollment_id: string;
  slot_id: string;
  cohort_id: string;
  cohort_name: string;
  status: string;
  assignment_source: string;
  meeting_join_url?: string | null;
  starts_at: string;
  ends_at: string;
  duration_minutes: number;
  day_label: string;
  candidate_name: string;
  intern_code: string;
  interviewer_name?: string | null;
  reschedule_reason?: string | null;
  evaluation_score?: number | null;
  evaluation_recommendation?: string | null;
  selection_decision?: string | null;
};

type StaffDTO = {
  id: string;
  full_name: string;
  email?: string | null;
  roles: string[];
};

type CandidateItem = {
  enrollment_id: string | null;
  full_name: string;
  intern_code?: string | null;
  application_status: string | null;
  cohort_id?: string | null;
};

type StatsDTO = {
  summary: {
    submitted_eligible_for_scheduling: number;
    scheduled_interviews: number;
    completed_interviews: number;
    evaluated_interviews: number;
    selected_candidates: number;
    not_selected_candidates: number;
    reserved_seats: number;
    confirmed_seats: number;
  };
};

export default function AdminSlotsPage() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [cohorts, setCohorts] = useState<CohortDTO[]>([]);
  const [days, setDays] = useState<DayDTO[]>([]);
  const [slots, setSlots] = useState<SlotDTO[]>([]);
  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [staff, setStaff] = useState<StaffDTO[]>([]);
  const [candidates, setCandidates] = useState<CandidateItem[]>([]);
  const [stats, setStats] = useState<StatsDTO["summary"] | null>(null);

  const [selectedCohortId, setSelectedCohortId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  // Create day state
  const [dayDate, setDayDate] = useState(() => {
    const d = new Date(Date.now() + 2 * 86400_000);
    return d.toISOString().slice(0, 10);
  });
  const [dayLabel, setDayLabel] = useState("Interview Day 1");

  // Create slot state
  const [slotDayId, setSlotDayId] = useState("");
  const [slotStartLocal, setSlotStartLocal] = useState(() => {
    const d = new Date(Date.now() + 2 * 86400_000);
    d.setHours(10, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [slotDuration, setSlotDuration] = useState("30");
  const [slotInterviewerId, setSlotInterviewerId] = useState("");
  const [slotMeetingUrl, setSlotMeetingUrl] = useState("");

  // Assign slot state
  const [assignEnrollmentId, setAssignEnrollmentId] = useState("");
  const [assignSlotId, setAssignSlotId] = useState("");
  const [assignMeetingUrl, setAssignMeetingUrl] = useState("");

  // Reschedule & meeting link state
  const [rescheduleBookingId, setRescheduleBookingId] = useState("");
  const [rescheduleTargetSlotId, setRescheduleTargetSlotId] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [linkBookingId, setLinkBookingId] = useState("");
  const [linkUrlInput, setLinkUrlInput] = useState("");

  const loadAll = useCallback(async (cohortFilter?: string) => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, slotsRes, bookingsRes, staffRes, candRes] = await Promise.all([
        apiFetch<StatsDTO>("/admin/interviews/stats"),
        apiFetch<{ slots: SlotDTO[] }>(cohortFilter ? `/admin/interviews/slots?cohort_id=${cohortFilter}` : "/admin/interviews/slots"),
        apiFetch<{ bookings: BookingDTO[] }>(cohortFilter ? `/admin/interviews/bookings?cohort_id=${cohortFilter}` : "/admin/interviews/bookings"),
        apiFetch<{ staff: StaffDTO[] }>("/admin/interviews/staff"),
        apiFetch<{ students: CandidateItem[] }>("/admin/students?application_status=submitted&page=1&page_size=100"),
      ]);
      const cohList = (statsRes as unknown as { cohorts?: CohortDTO[] }).cohorts || [];
      setCohorts(cohList);
      setStats(statsRes.summary);
      setSlots(slotsRes.slots || []);
      setBookings(bookingsRes.bookings || []);
      setStaff(staffRes.staff || []);
      setCandidates((candRes.students || []).filter((s) => s.enrollment_id));

      const activeCoh = cohortFilter || cohList[0]?.id || "";
      if (activeCoh && !cohortFilter) {
        setSelectedCohortId(activeCoh);
      }
      if (activeCoh) {
        const dRes = await apiFetch<{ days: DayDTO[] }>(`/admin/interviews/days?cohort_id=${activeCoh}`);
        setDays(dRes.days || []);
        if ((dRes.days || []).length > 0 && !slotDayId) {
          setSlotDayId(dRes.days[0].id);
        }
        const matchedCohort = cohList.find((c) => c.id === activeCoh);
        if (matchedCohort) {
          setSlotDuration(String(matchedCohort.slot_duration_minutes || 30));
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load interview management data.");
    } finally {
      setLoading(false);
    }
  }, [slotDayId]);

  useEffect(() => {
    void loadAll(selectedCohortId || undefined);
  }, [loadAll, selectedCohortId]);

  async function handleCreateDay(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCohortId || busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const res = await apiFetch<{ day: DayDTO }>("/admin/interviews/days", {
        method: "POST",
        body: {
          cohort_id: selectedCohortId,
          interview_date: dayDate,
          day_label: dayLabel.trim(),
          is_active: true,
        },
      });
      setSlotDayId(res.day.id);
      setSuccess(`Interview day "${res.day.day_label}" saved.`);
      await loadAll(selectedCohortId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save interview day.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!slotDayId || busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const isoStart = new Date(slotStartLocal).toISOString();
      await apiFetch("/admin/interviews/slots", {
        method: "POST",
        body: {
          day_id: slotDayId,
          interviewer_user_id: slotInterviewerId || null,
          starts_at: isoStart,
          duration_minutes: Number(slotDuration),
          meeting_join_url: slotMeetingUrl.trim(),
        },
      });
      setSuccess("Interview slot created.");
      setSlotMeetingUrl("");
      await loadAll(selectedCohortId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create interview slot.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleSlotBlock(slot: SlotDTO) {
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const nextStatus = slot.status === "open" ? "blocked" : "open";
      await apiFetch(`/admin/interviews/slots/${slot.id}`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      setSuccess(`Slot status updated to ${nextStatus}.`);
      await loadAll(selectedCohortId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to update slot.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAssignSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!assignEnrollmentId || !assignSlotId || busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch("/admin/bookings/assign", {
        method: "POST",
        body: {
          enrollment_id: assignEnrollmentId,
          slot_id: assignSlotId,
          meeting_join_url: assignMeetingUrl.trim(),
        },
      });
      setSuccess("Interview slot assigned to candidate.");
      setAssignEnrollmentId("");
      setAssignSlotId("");
      setAssignMeetingUrl("");
      await loadAll(selectedCohortId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to assign interview slot.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!rescheduleBookingId || !rescheduleTargetSlotId || busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch(`/admin/bookings/${rescheduleBookingId}/reschedule`, {
        method: "POST",
        body: {
          new_slot_id: rescheduleTargetSlotId,
          reason: rescheduleReason.trim(),
        },
      });
      setSuccess("Interview rescheduled atomically.");
      setRescheduleBookingId("");
      setRescheduleTargetSlotId("");
      setRescheduleReason("");
      await loadAll(selectedCohortId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to reschedule interview.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateMeetingLink(e: React.FormEvent) {
    e.preventDefault();
    if (!linkBookingId || busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch(`/admin/bookings/${linkBookingId}/meeting-link`, {
        method: "POST",
        body: { meeting_join_url: linkUrlInput.trim() },
      });
      setSuccess("Meeting link updated.");
      setLinkBookingId("");
      setLinkUrlInput("");
      await loadAll(selectedCohortId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid meeting URL.");
    } finally {
      setBusy(false);
    }
  }

  const openFutureSlots = slots.filter((s) => s.status === "open" && s.booked_count < s.capacity && new Date(s.starts_at) > new Date());
  const bookedEnrollmentIds = new Set(bookings.filter((b) => b.status === "confirmed" || b.status === "completed").map((b) => b.enrollment_id));
  const assignableCandidates = candidates.filter((c) => c.enrollment_id && !bookedEnrollmentIds.has(c.enrollment_id));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-cyan/30 bg-brand/20 text-brand-cyan">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
                Sprint A3 · Interview Scheduling
              </span>
              <h1 className="text-2xl font-bold text-white">Interview Slots &amp; Bookings</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <select
              aria-label="Filter by cohort"
              value={selectedCohortId}
              onChange={(e) => setSelectedCohortId(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white focus:border-brand-cyan focus:outline-none"
            >
              {cohorts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.reserved_seats}/{c.max_seats} reserved)
                </option>
              ))}
            </select>
            <Button type="button" variant="secondary" size="sm" onClick={() => loadAll(selectedCohortId || undefined)}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          </div>
        </div>

        {stats && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {[
              ["Eligible Apps", stats.submitted_eligible_for_scheduling],
              ["Scheduled", stats.scheduled_interviews],
              ["Completed", stats.completed_interviews],
              ["Evaluated", stats.evaluated_interviews],
              ["Selected", stats.selected_candidates],
              ["Not Selected", stats.not_selected_candidates],
              ["Reserved Seats", stats.reserved_seats],
              ["Confirmed Seats", stats.confirmed_seats],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-xl border border-white/10 bg-[#060C1D] p-3">
                <p className="text-[11px] text-fg-muted">{label}</p>
                <p className="mt-0.5 text-lg font-bold text-white">{val}</p>
              </div>
            ))}
          </div>
        )}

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

      {isAdmin && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Create Interview Day & Slot */}
          <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-5">
            <h2 className="text-lg font-bold text-white">1. Create Interview Day &amp; Slot</h2>
            <form onSubmit={handleCreateDay} className="grid grid-cols-1 gap-3 sm:grid-cols-3 items-end border-b border-white/10 pb-5">
              <div>
                <label htmlFor="day-date" className="block text-xs text-fg-muted mb-1">Interview Date</label>
                <DatePicker
                  id="day-date"
                  required
                  value={dayDate}
                  onChange={setDayDate}
                  minYear={2024}
                  maxYear={2032}
                  inputClassName="bg-[#060C1D] py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="day-label" className="block text-xs text-fg-muted mb-1">Day Label</label>
                <input
                  id="day-label"
                  type="text"
                  required
                  value={dayLabel}
                  onChange={(e) => setDayLabel(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white"
                />
              </div>
              <Button type="submit" size="sm" disabled={busy || !selectedCohortId}>
                <Plus className="h-3.5 w-3.5" /> Add Day
              </Button>
            </form>

            <form onSubmit={handleCreateSlot} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="slot-day" className="block text-xs text-fg-muted mb-1">Interview Day</label>
                  <select
                    id="slot-day"
                    required
                    value={slotDayId}
                    onChange={(e) => setSlotDayId(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white"
                  >
                    <option value="">Select day...</option>
                    {days.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.day_label} ({String(d.interview_date).slice(0, 10)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="slot-start" className="block text-xs text-fg-muted mb-1">Start Time (Local)</label>
                  <input
                    id="slot-start"
                    type="datetime-local"
                    required
                    value={slotStartLocal}
                    onChange={(e) => setSlotStartLocal(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="slot-dur" className="block text-xs text-fg-muted mb-1">Duration (minutes)</label>
                  <select
                    id="slot-dur"
                    value={slotDuration}
                    onChange={(e) => setSlotDuration(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white"
                  >
                    {[15, 30, 45, 60, 90].map((m) => (
                      <option key={m} value={m}>{m} min</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="slot-int" className="block text-xs text-fg-muted mb-1">Interviewer (Optional)</label>
                  <select
                    id="slot-int"
                    value={slotInterviewerId}
                    onChange={(e) => setSlotInterviewerId(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white"
                  >
                    <option value="">Unassigned</option>
                    {staff.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.full_name} ({st.roles.join(", ")})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="slot-url" className="block text-xs text-fg-muted mb-1">
                  Meeting Link (Optional HTTPS: meet.google.com / teams.microsoft.com / zoom.us)
                </label>
                <input
                  id="slot-url"
                  type="url"
                  value={slotMeetingUrl}
                  onChange={(e) => setSlotMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/abc-defg-hij"
                  className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white"
                />
              </div>
              <Button type="submit" size="sm" disabled={busy || !slotDayId}>
                <Plus className="h-3.5 w-3.5" /> Create Slot
              </Button>
            </form>
          </div>

          {/* Assign Candidate to Slot */}
          <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
            <h2 className="text-lg font-bold text-white">2. Assign Open Slot to Submitted Candidate</h2>
            <p className="text-xs text-fg-muted">
              Uses the same atomic slot capacity lock as candidate self-booking. Only submitted candidates without an active booking are listed.
            </p>
            <form onSubmit={handleAssignSlot} className="space-y-3">
              <div>
                <label htmlFor="assign-cand" className="block text-xs text-fg-muted mb-1">Submitted Candidate</label>
                <select
                  id="assign-cand"
                  required
                  value={assignEnrollmentId}
                  onChange={(e) => setAssignEnrollmentId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white"
                >
                  <option value="">Select candidate...</option>
                  {assignableCandidates.map((c) => (
                    <option key={c.enrollment_id!} value={c.enrollment_id!}>
                      {c.full_name} ({c.intern_code || "No code"})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="assign-slot" className="block text-xs text-fg-muted mb-1">Available Open Slot</label>
                <select
                  id="assign-slot"
                  required
                  value={assignSlotId}
                  onChange={(e) => setAssignSlotId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white"
                >
                  <option value="">Select open slot...</option>
                  {openFutureSlots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.day_label} · {new Date(s.starts_at).toLocaleString()} ({s.duration_minutes}m)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="assign-url" className="block text-xs text-fg-muted mb-1">Override Meeting Link (Optional)</label>
                <input
                  id="assign-url"
                  type="url"
                  value={assignMeetingUrl}
                  onChange={(e) => setAssignMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white"
                />
              </div>
              <Button type="submit" size="sm" disabled={busy || !assignEnrollmentId || !assignSlotId}>
                <UserPlus className="h-3.5 w-3.5" /> Assign Interview Slot
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* Slots Table */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
        <h2 className="text-lg font-bold text-white mb-4">Interview Slots ({slots.length})</h2>
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-fg-muted"><Loader2 className="h-4 w-4 animate-spin" /> Loading...</div>
        ) : slots.length === 0 ? (
          <p className="text-sm text-fg-muted">No interview slots created yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-fg-muted">
                <tr>
                  <th className="py-2 pr-3">Day &amp; Time</th>
                  <th className="py-2 pr-3">Duration</th>
                  <th className="py-2 pr-3">Interviewer</th>
                  <th className="py-2 pr-3">Occupancy</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-white">
                {slots.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium">{s.day_label}</div>
                      <div className="text-fg-muted">{new Date(s.starts_at).toLocaleString()}</div>
                    </td>
                    <td className="py-2.5 pr-3">{s.duration_minutes} min</td>
                    <td className="py-2.5 pr-3">{s.interviewer_name || "Unassigned"}</td>
                    <td className="py-2.5 pr-3">
                      {s.booked_count}/{s.capacity}
                      {s.candidate_name && <div className="text-brand-cyan">{s.candidate_name}</div>}
                    </td>
                    <td className="py-2.5 pr-3">{s.status}</td>
                    <td className="py-2.5 pr-3">
                      {isAdmin && s.booked_count === 0 && s.status !== "cancelled" && (
                        <button
                          type="button"
                          onClick={() => handleToggleSlotBlock(s)}
                          className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] hover:bg-white/10"
                        >
                          {s.status === "open" ? "Block" : "Unblock"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bookings Table with Reschedule & Meeting Link */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Scheduled &amp; Completed Interviews ({bookings.length})</h2>
        {bookings.length === 0 ? (
          <p className="text-sm text-fg-muted">No interview bookings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-fg-muted">
                <tr>
                  <th className="py-2 pr-3">Candidate</th>
                  <th className="py-2 pr-3">Schedule</th>
                  <th className="py-2 pr-3">Source / Status</th>
                  <th className="py-2 pr-3">Meeting Link</th>
                  <th className="py-2 pr-3">Evaluation / Decision</th>
                  <th className="py-2 pr-3">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-white">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium">{b.candidate_name}</div>
                      <div className="font-mono text-[11px] text-brand-cyan">{b.intern_code}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div>{b.day_label}</div>
                      <div className="text-fg-muted">{new Date(b.starts_at).toLocaleString()}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div>{b.status}</div>
                      <div className="text-fg-muted">{b.assignment_source}</div>
                      {b.reschedule_reason && <div className="text-amber-300">Reason: {b.reschedule_reason}</div>}
                    </td>
                    <td className="py-2.5 pr-3">
                      {b.meeting_join_url ? (
                        <a href={b.meeting_join_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-cyan hover:underline">
                          Link <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-fg-muted">Not set</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {b.evaluation_score != null ? (
                        <div>Score: {b.evaluation_score} ({b.evaluation_recommendation})</div>
                      ) : (
                        <span className="text-fg-muted">Pending</span>
                      )}
                      {b.selection_decision && <div className="text-emerald-300">Decision: {b.selection_decision}</div>}
                    </td>
                    <td className="py-2.5 pr-3 space-x-2">
                      {isAdmin && b.status === "confirmed" && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setRescheduleBookingId(b.id);
                              setLinkBookingId("");
                            }}
                            className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-200 hover:bg-amber-500/20"
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLinkBookingId(b.id);
                              setLinkUrlInput(b.meeting_join_url || "");
                              setRescheduleBookingId("");
                            }}
                            className="rounded-lg border border-brand-cyan/30 bg-brand/20 px-2.5 py-1 text-[11px] text-brand-cyan hover:bg-brand/30"
                          >
                            Set Link
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isAdmin && rescheduleBookingId && (
          <form onSubmit={handleReschedule} className="mt-4 rounded-xl border border-amber-400/30 bg-[#060C1D] p-4 space-y-3">
            <h3 className="text-sm font-bold text-white">Reschedule Booking</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="resched-slot" className="block text-xs text-fg-muted mb-1">Target Open Slot</label>
                <select
                  id="resched-slot"
                  required
                  value={rescheduleTargetSlotId}
                  onChange={(e) => setRescheduleTargetSlotId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0A132A] px-3 py-2 text-xs text-white"
                >
                  <option value="">Select target slot...</option>
                  {openFutureSlots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.day_label} · {new Date(s.starts_at).toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="resched-reason" className="block text-xs text-fg-muted mb-1">Reason (required)</label>
                <input
                  id="resched-reason"
                  type="text"
                  required
                  minLength={3}
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  placeholder="Panelist conflict / requested shift"
                  className="w-full rounded-xl border border-white/15 bg-[#0A132A] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button type="submit" size="sm" disabled={busy}>Confirm Reschedule</Button>
              <button type="button" onClick={() => setRescheduleBookingId("")} className="text-xs text-fg-muted hover:text-white">
                Cancel
              </button>
            </div>
          </form>
        )}

        {isAdmin && linkBookingId && (
          <form onSubmit={handleUpdateMeetingLink} className="mt-4 rounded-xl border border-brand-cyan/30 bg-[#060C1D] p-4 space-y-3">
            <h3 className="text-sm font-bold text-white">Update Meeting Link</h3>
            <input
              type="url"
              required
              aria-label="Meeting Join URL"
              value={linkUrlInput}
              onChange={(e) => setLinkUrlInput(e.target.value)}
              placeholder="https://meet.google.com/abc-defg-hij"
              className="w-full rounded-xl border border-white/15 bg-[#0A132A] px-3 py-2 text-xs text-white"
            />
            <div className="flex items-center gap-3">
              <Button type="submit" size="sm" disabled={busy}>Save Meeting Link</Button>
              <button type="button" onClick={() => setLinkBookingId("")} className="text-xs text-fg-muted hover:text-white">
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
