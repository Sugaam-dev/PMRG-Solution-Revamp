"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import { useLiveSync } from "@/lib/use-live-sync";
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

function formatLocalYMD(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDaysYMD(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return ymd;
  const dt = new Date(y, m - 1, d + delta);
  return formatLocalYMD(dt);
}

function previewSlotTimes(
  windows: Array<{ start_time: string; end_time: string }>,
  durationMin: number
): string[] {
  const step = Math.max(15, durationMin || 30);
  const out: string[] = [];
  for (const w of windows) {
    const [sh, sm] = (w.start_time || "").split(":").map(Number);
    const [eh, em] = (w.end_time || "").split(":").map(Number);
    if (Number.isNaN(sh) || Number.isNaN(sm) || Number.isNaN(eh) || Number.isNaN(em)) continue;
    const startTotal = sh * 60 + sm;
    const endTotal = eh * 60 + em;
    for (let cur = startTotal; cur + step <= endTotal; cur += step) {
      const h = Math.floor(cur / 60);
      const m = cur % 60;
      const suffix = h >= 12 ? "PM" : "AM";
      const h12 = h % 12 === 0 ? 12 : h % 12;
      out.push(`${h12}:${String(m).padStart(2, "0")} ${suffix}`);
    }
  }
  return out;
}

export default function AdminSlotsPage() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [cohorts, setCohorts] = useState<CohortDTO[]>([]);
  const [days, setDays] = useState<DayDTO[]>([]);
  const [slots, setSlots] = useState<SlotDTO[]>([]);
  const [slotTotal, setSlotTotal] = useState(0);
  const [slotPage, setSlotPage] = useState(1);
  const [openFutureSlots, setOpenFutureSlots] = useState<SlotDTO[]>([]);
  const [openSlotsTotal, setOpenSlotsTotal] = useState(0);

  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [bookingTotal, setBookingTotal] = useState(0);
  const [bookingPage, setBookingPage] = useState(1);
  const [statsSummary, setStatsSummary] = useState<StatsDTO["summary"] | null>(null);
  const [staff, setStaff] = useState<StaffDTO[]>([]);

  const [selectedCohortId, setSelectedCohortId] = useState("");
  const [slotScope, setSlotScope] = useState<"open" | "upcoming" | "all">("open");
  const [bookingScope, setBookingScope] = useState<"pending" | "all">("pending");
  const [slotDayFilter, setSlotDayFilter] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  useAutoDismiss(success, () => setSuccess(""));

  // Unified date-range + multi-time-range slot generator state (defaults to Single Day)
  const [bulkStartDate, setBulkStartDate] = useState(() => formatLocalYMD(new Date(Date.now() + 86400_000)));
  const [bulkEndDate, setBulkEndDate] = useState(() => formatLocalYMD(new Date(Date.now() + 86400_000)));
  const [rangePreset, setRangePreset] = useState<"day" | "week" | "two_weeks" | "month" | "custom">("day");
  const [bulkWeekdaysOnly, setBulkWeekdaysOnly] = useState(false);
  const [bulkWindows, setBulkWindows] = useState<Array<{ start_time: string; end_time: string }>>([
    { start_time: "10:00", end_time: "12:00" },
    { start_time: "16:00", end_time: "18:00" },
  ]);

  const [slotDuration, setSlotDuration] = useState("30");
  const [slotInterviewerId, setSlotInterviewerId] = useState("");
  const [slotMeetingUrl, setSlotMeetingUrl] = useState("");

  // Reschedule & meeting link state
  const [rescheduleBookingId, setRescheduleBookingId] = useState("");
  const [rescheduleTargetSlotId, setRescheduleTargetSlotId] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [linkBookingId, setLinkBookingId] = useState("");
  const [linkUrlInput, setLinkUrlInput] = useState("");
  const [slotLinkId, setSlotLinkId] = useState("");
  const [slotLinkInput, setSlotLinkInput] = useState("");
  const [confirmDeleteUnbookedOpen, setConfirmDeleteUnbookedOpen] = useState(false);

  function handleBulkStartDateChange(next: string) {
    setBulkStartDate(next);
    if (!next) return;
    if (rangePreset === "week") {
      setBulkEndDate(addDaysYMD(next, 6));
    } else if (rangePreset === "two_weeks") {
      setBulkEndDate(addDaysYMD(next, 13));
    } else if (rangePreset === "month") {
      setBulkEndDate(addDaysYMD(next, 29));
    } else if (rangePreset === "day" || !bulkEndDate || bulkEndDate < next) {
      setBulkEndDate(next);
    }
  }

  function handleBulkEndDateChange(next: string) {
    setBulkEndDate(next);
    if (!next || next === bulkStartDate) {
      setRangePreset("day");
    } else if (next === addDaysYMD(bulkStartDate, 6)) {
      setRangePreset("week");
    } else if (next === addDaysYMD(bulkStartDate, 13)) {
      setRangePreset("two_weeks");
    } else if (next === addDaysYMD(bulkStartDate, 29)) {
      setRangePreset("month");
    } else {
      setRangePreset("custom");
    }
  }

  const loadAll = useCallback(async (cohortFilter?: string, silent = false) => {
    if (!silent) {
      setLoading(true);
      setError("");
    }
    try {
      const slotParams = new URLSearchParams({
        scope: slotScope,
        page: String(slotPage),
        page_size: "20",
      });
      if (cohortFilter) slotParams.set("cohort_id", cohortFilter);
      if (slotDayFilter) slotParams.set("day_id", slotDayFilter);

      const openParams = new URLSearchParams({
        scope: "open",
        page: "1",
        page_size: "500",
      });
      if (cohortFilter) openParams.set("cohort_id", cohortFilter);

      const bookingParams = new URLSearchParams({
        scope: bookingScope,
        page: String(bookingPage),
        page_size: "20",
      });
      if (cohortFilter) bookingParams.set("cohort_id", cohortFilter);

      const [statsRes, slotsRes, openRes, bookingsRes, staffRes] = await Promise.all([
        apiFetch<StatsDTO>("/admin/interviews/stats"),
        apiFetch<{ slots: SlotDTO[]; total: number }>(`/admin/interviews/slots?${slotParams.toString()}`),
        apiFetch<{ slots: SlotDTO[]; total: number }>(`/admin/interviews/slots?${openParams.toString()}`),
        apiFetch<{ bookings: BookingDTO[]; total: number }>(`/admin/interviews/bookings?${bookingParams.toString()}`),
        apiFetch<{ staff: StaffDTO[] }>("/admin/interviews/staff"),
      ]);
      const cohList = (statsRes as unknown as { cohorts?: CohortDTO[] }).cohorts || [];
      setCohorts(cohList);
      setStatsSummary(statsRes.summary || null);
      setSlots(slotsRes.slots || []);
      setSlotTotal(slotsRes.total ?? 0);
      setOpenFutureSlots(openRes.slots || []);
      setOpenSlotsTotal(openRes.total ?? 0);
      setBookings(bookingsRes.bookings || []);
      setBookingTotal(bookingsRes.total ?? 0);
      setStaff(staffRes.staff || []);

      const activeCoh = cohortFilter || cohList[0]?.id || "";
      if (activeCoh && !cohortFilter) {
        setSelectedCohortId(activeCoh);
      }
      if (activeCoh) {
        const dRes = await apiFetch<{ days: DayDTO[] }>(`/admin/interviews/days?cohort_id=${activeCoh}`);
        setDays(dRes.days || []);
        if (!silent) {
          const matchedCohort = cohList.find((c) => c.id === activeCoh);
          if (matchedCohort) {
            setSlotDuration(String(matchedCohort.slot_duration_minutes || 30));
          }
        }
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof ApiError ? err.message : "Failed to load interview management data.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [slotScope, slotPage, slotDayFilter, bookingScope, bookingPage]);

  useEffect(() => {
    void loadAll(selectedCohortId || undefined, false);
  }, [loadAll, selectedCohortId]);

  useLiveSync(() => loadAll(selectedCohortId || undefined, true), {
    pauseWhen:
      busy ||
      Boolean(rescheduleBookingId) ||
      Boolean(linkBookingId) ||
      Boolean(slotLinkId) ||
      confirmDeleteUnbookedOpen,
  });

  async function handleBulkCreateSlots(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCohortId || busy) return;
    if (!bulkStartDate) {
      setError("Please select a Start Date.");
      return;
    }
    const effectiveEndDate = bulkEndDate && bulkEndDate >= bulkStartDate ? bulkEndDate : bulkStartDate;
    for (let i = 0; i < bulkWindows.length; i++) {
      const w = bulkWindows[i];
      if (!w.start_time || !w.end_time || w.end_time <= w.start_time) {
        setError(`Time range #${i + 1}: End Time must be later than Start Time.`);
        return;
      }
    }
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const res = await apiFetch<{ days_created: number; slots_created: number; slots_updated?: number; slots_skipped: number }>(
        "/admin/interviews/slots/bulk",
        {
          method: "POST",
          body: {
            cohort_id: selectedCohortId,
            start_date: bulkStartDate,
            end_date: effectiveEndDate,
            weekdays_only: bulkWeekdaysOnly,
            timezone_offset_min: new Date().getTimezoneOffset(),
            duration_minutes: Number(slotDuration),
            windows: bulkWindows,
            interviewer_user_id: slotInterviewerId || undefined,
            meeting_join_url: slotMeetingUrl.trim() || undefined,
          },
        }
      );
      const updatedCount = res.slots_updated ?? 0;
      if (res.slots_created === 0 && updatedCount === 0) {
        setError(
          `0 slots were created (${res.slots_skipped} skipped). Make sure the selected date/time is in the future, End Time is at least ${slotDuration} min after Start Time, and doesn't already exist.`
        );
      } else {
        const parts: string[] = [];
        if (res.slots_created > 0) parts.push(`created ${res.slots_created} slot(s) across ${res.days_created} day(s)`);
        if (updatedCount > 0) parts.push(`updated meeting link on ${updatedCount} existing slot(s)`);
        if (res.slots_skipped > 0) parts.push(`${res.slots_skipped} already existed/skipped`);
        setSuccess(`Successfully ${parts.join(", ")}.`);
        setSlotScope("open");
        setSlotDayFilter("");
        setSlotPage(1);
      }
      await loadAll(selectedCohortId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create interview slots.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteSlot(slot: SlotDTO) {
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch(`/admin/interviews/slots/${slot.id}`, { method: "DELETE" });
      setSuccess(`Deleted slot (${slot.day_label} · ${new Date(slot.starts_at).toLocaleTimeString()}).`);
      await loadAll(selectedCohortId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to delete slot.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteSelectedDay() {
    if (!slotDayFilter || busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const res = await apiFetch<{ deleted_slots: number; day_deleted: boolean }>(
        `/admin/interviews/days/${slotDayFilter}`,
        { method: "DELETE" }
      );
      if (res.deleted_slots === 0 && !res.day_deleted) {
        setError("No unbooked slots could be removed for that day (booked slots are preserved).");
      } else {
        setSuccess(
          `Deleted ${res.deleted_slots} unbooked slot(s)${res.day_deleted ? " and removed the empty day" : " (booked slots kept)"}.`
        );
        if (res.day_deleted) {
          setSlotDayFilter("");
        }
        setSlotPage(1);
      }
      await loadAll(selectedCohortId || undefined);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete day's unbooked slots.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteAllUnbookedSlots() {
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const qs = new URLSearchParams();
      if (selectedCohortId) qs.set("cohort_id", selectedCohortId);
      if (slotDayFilter) qs.set("day_id", slotDayFilter);
      const query = qs.toString() ? `?${qs.toString()}` : "";
      const res = await apiFetch<{ deleted_slots: number; deleted_days: number }>(
        `/admin/interviews/slots/unbooked${query}`,
        { method: "DELETE" }
      );
      setConfirmDeleteUnbookedOpen(false);
      if (res.deleted_slots === 0 && res.deleted_days === 0) {
        setSuccess("No unbooked slots found to delete (existing bookings are preserved).");
      } else {
        setSuccess(
          `Deleted ${res.deleted_slots} unbooked slot(s) and ${res.deleted_days} empty day(s). Booked slots were preserved.`
        );
        if (slotDayFilter) {
          setSlotDayFilter("");
        }
        setSlotPage(1);
      }
      await loadAll(selectedCohortId || undefined);
    } catch (err) {
      setConfirmDeleteUnbookedOpen(false);
      setError(err instanceof ApiError ? err.message : "Failed to delete unbooked slots.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCleanupPastSlots() {
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const qs = selectedCohortId ? `?cohort_id=${encodeURIComponent(selectedCohortId)}` : "";
      const res = await apiFetch<{ deleted_slots: number; deleted_days: number }>(
        `/admin/interviews/slots/cleanup${qs}`,
        { method: "POST" }
      );
      if (res.deleted_slots === 0 && res.deleted_days === 0) {
        setSuccess("No expired unbooked slots or empty past days found.");
      } else {
        setSuccess(`Cleaned ${res.deleted_slots} expired unbooked slot(s) and ${res.deleted_days} empty past day(s) from the database.`);
      }
      await loadAll(selectedCohortId || undefined);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to clean up past slots.");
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

  async function handleUpdateSlotMeetingLink(e: React.FormEvent) {
    e.preventDefault();
    if (!slotLinkId || busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiFetch(`/admin/interviews/slots/${slotLinkId}`, {
        method: "PATCH",
        body: { meeting_join_url: slotLinkInput.trim() },
      });
      setSuccess("Slot meeting link updated (any confirmed booking on this slot was also synced).");
      setSlotLinkId("");
      setSlotLinkInput("");
      await loadAll(selectedCohortId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid meeting URL.");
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

  const slotTotalPages = Math.max(1, Math.ceil(slotTotal / 20));
  const bookingTotalPages = Math.max(1, Math.ceil(bookingTotal / 20));
  const selectedCohort = cohorts.find((c) => c.id === selectedCohortId) || null;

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
                Interview Schedule Manager
              </span>
              <h1 className="text-2xl font-bold text-white">Interview Slots &amp; Active Bookings</h1>
              <p className="text-xs text-fg-muted mt-0.5">
                Create interview days and time slots here. To assign or review a candidate, open{" "}
                <Link href="/admin" className="text-brand-cyan hover:underline">Candidates &amp; Reviews</Link>.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <select
              aria-label="Filter by batch"
              value={selectedCohortId}
              onChange={(e) => {
                setSelectedCohortId(e.target.value);
                setSlotDayFilter("");
                setSlotPage(1);
                setBookingPage(1);
              }}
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

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#060C1D] p-3">
            <p className="text-[11px] text-fg-muted">Available Open Slots</p>
            <p className="mt-0.5 text-lg font-bold text-white">{openSlotsTotal}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#060C1D] p-3">
            <p className="text-[11px] text-fg-muted">Scheduled Interviews</p>
            <p className="mt-0.5 text-lg font-bold text-brand-cyan">
              {statsSummary?.scheduled_interviews ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#060C1D] p-3">
            <p className="text-[11px] text-fg-muted">Completed &amp; Decided</p>
            <p className="mt-0.5 text-lg font-bold text-emerald-300">
              {(statsSummary?.selected_candidates ?? 0) + (statsSummary?.not_selected_candidates ?? 0)}
            </p>
          </div>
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

      {isAdmin && (
        <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-white">Create Interview Timings</h2>
            <p className="text-xs text-fg-muted">
              Select a Start Date (and End Date for multiple days), then add one or more Start Time – End Time ranges for those date(s).
            </p>
          </div>

          <form onSubmit={handleBulkCreateSlots} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#060C1D]/60 px-3.5 py-2.5 text-xs">
              <span className="text-fg-muted">
                Date Range Mode:{" "}
                <strong className="text-white">
                  {bulkStartDate === bulkEndDate ? `${bulkStartDate} (1 day)` : `${bulkStartDate} to ${bulkEndDate}`}
                </strong>
              </span>
              <div className="inline-flex flex-wrap rounded-lg border border-white/15 bg-[#060C1D] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setRangePreset("day");
                    setBulkEndDate(bulkStartDate);
                  }}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    rangePreset === "day" ? "bg-brand text-white" : "text-fg-muted hover:text-white"
                  }`}
                >
                  Single Day
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRangePreset("week");
                    setBulkEndDate(addDaysYMD(bulkStartDate, 6));
                  }}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    rangePreset === "week" ? "bg-brand text-white" : "text-fg-muted hover:text-white"
                  }`}
                >
                  7 Days
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRangePreset("two_weeks");
                    setBulkEndDate(addDaysYMD(bulkStartDate, 13));
                  }}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    rangePreset === "two_weeks" ? "bg-brand text-white" : "text-fg-muted hover:text-white"
                  }`}
                >
                  14 Days
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRangePreset("month");
                    setBulkEndDate(addDaysYMD(bulkStartDate, 29));
                  }}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    rangePreset === "month" ? "bg-brand text-white" : "text-fg-muted hover:text-white"
                  }`}
                >
                  30 Days
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="bulk-start" className="block text-xs font-medium text-fg-muted mb-1">
                  Start Date
                </label>
                <DatePicker
                  id="bulk-start"
                  required
                  value={bulkStartDate}
                  minDate={formatLocalYMD(new Date())}
                  onChange={handleBulkStartDateChange}
                  minYear={2024}
                  maxYear={2032}
                  inputClassName="bg-[#060C1D] py-2.5 text-xs"
                />
              </div>
              <div>
                <label htmlFor="bulk-end" className="block text-xs font-medium text-fg-muted mb-1">
                  End Date
                </label>
                <DatePicker
                  id="bulk-end"
                  required
                  value={bulkEndDate}
                  minDate={bulkStartDate || formatLocalYMD(new Date())}
                  onChange={handleBulkEndDateChange}
                  minYear={2024}
                  maxYear={2032}
                  inputClassName="bg-[#060C1D] py-2.5 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-end">
              <div>
                <label htmlFor="bulk-dur" className="block text-xs text-fg-muted mb-1">Slot Duration</label>
                <select
                  id="bulk-dur"
                  value={slotDuration}
                  onChange={(e) => setSlotDuration(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white"
                >
                  {[15, 30, 45, 60, 90].map((m) => (
                    <option key={m} value={m}>{m} min</option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#060C1D] px-3 py-2 text-xs text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={bulkWeekdaysOnly}
                  onChange={(e) => setBulkWeekdaysOnly(e.target.checked)}
                  className="accent-brand-cyan"
                />
                Skip Sat &amp; Sun (Mon–Fri only)
              </label>
            </div>

            <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#060C1D]/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">
                  Time Ranges for {bulkStartDate === bulkEndDate ? bulkStartDate : `${bulkStartDate} to ${bulkEndDate}`}
                </span>
                <span className="text-[11px] text-fg-muted">
                  Add multiple start &amp; end times on the same date(s)
                </span>
              </div>

              <div className="space-y-2">
                {bulkWindows.map((win, idx) => (
                  <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] items-end rounded-xl border border-white/10 bg-[#060C1D] p-3">
                    <div>
                      <label htmlFor={`win-start-${idx}`} className="block text-[11px] text-fg-muted mb-1">
                        Start Time #{idx + 1}
                      </label>
                      <input
                        id={`win-start-${idx}`}
                        type="time"
                        required
                        value={win.start_time}
                        onChange={(e) =>
                          setBulkWindows((prev) =>
                            prev.map((w, i) => (i === idx ? { ...w, start_time: e.target.value } : w))
                          )
                        }
                        className="w-full rounded-lg border border-white/15 bg-[#0A132A] px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor={`win-end-${idx}`} className="block text-[11px] text-fg-muted mb-1">
                        End Time #{idx + 1}
                      </label>
                      <input
                        id={`win-end-${idx}`}
                        type="time"
                        required
                        value={win.end_time}
                        onChange={(e) =>
                          setBulkWindows((prev) =>
                            prev.map((w, i) => (i === idx ? { ...w, end_time: e.target.value } : w))
                          )
                        }
                        className="w-full rounded-lg border border-white/15 bg-[#0A132A] px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div className="flex items-center justify-end">
                      {bulkWindows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setBulkWindows((prev) => prev.filter((_, i) => i !== idx))}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {bulkWindows.length < 10 && (
                <button
                  type="button"
                  onClick={() =>
                    setBulkWindows((prev) => {
                      const lastEnd = prev[prev.length - 1]?.end_time || "14:00";
                      const [lh] = lastEnd.split(":").map(Number);
                      const nextStartH = Math.min(22, Number.isNaN(lh) ? 14 : lh + 1);
                      const nextEndH = Math.min(23, nextStartH + 2);
                      return [
                        ...prev,
                        {
                          start_time: `${String(nextStartH).padStart(2, "0")}:00`,
                          end_time: `${String(nextEndH).padStart(2, "0")}:00`,
                        },
                      ];
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-brand-cyan/35 bg-brand/20 px-3 py-1.5 text-xs font-medium text-brand-cyan hover:bg-brand/30"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Another Start &amp; End Time (Same Date)
                </button>
              )}
            </div>

            {(() => {
              const preview = previewSlotTimes(bulkWindows, Number(slotDuration));
              return (
                <div className="rounded-xl border border-brand-cyan/20 bg-brand/10 px-4 py-2.5 text-xs text-fg-muted">
                  <span className="font-semibold text-white">Slots per day preview ({preview.length}):</span>{" "}
                  {preview.length > 0 ? preview.join(", ") : "Select valid Start & End times"}
                </div>
              );
            })()}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="bulk-int" className="block text-xs text-fg-muted mb-1">Interviewer (Optional)</label>
                <select
                  id="bulk-int"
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
              <div>
                <label htmlFor="bulk-url" className="block text-xs text-fg-muted mb-1">
                  Default Meeting Link (Optional HTTPS)
                </label>
                <input
                  id="bulk-url"
                  type="url"
                  value={slotMeetingUrl}
                  onChange={(e) => setSlotMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/abc-defg-hij"
                  className="w-full rounded-xl border border-white/15 bg-[#060C1D] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" size="sm" disabled={busy || !selectedCohortId || bulkWindows.length === 0}>
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Create Slots
              </Button>
              {error && <span className="text-xs text-rose-300">{error}</span>}
              {success && <span className="text-xs text-emerald-300">{success}</span>}
            </div>
          </form>
        </div>
      )}

      {/* Slots Table */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">
              Interview Slots ({slotTotal})
            </h2>
            {selectedCohort && (
              <p className="mt-0.5 text-xs text-fg-muted">
                Batch: <strong className="text-white">{selectedCohort.name}</strong> ({selectedCohort.code})
                {cohorts.length > 1 ? " · Switch batch in the top-right dropdown if needed" : ""}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/15 bg-[#060C1D] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setSlotScope("open");
                  setSlotPage(1);
                }}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  slotScope === "open" ? "bg-brand text-white" : "text-fg-muted hover:text-white"
                }`}
              >
                Available
              </button>
              <button
                type="button"
                onClick={() => {
                  setSlotScope("upcoming");
                  setSlotPage(1);
                }}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  slotScope === "upcoming" ? "bg-brand text-white" : "text-fg-muted hover:text-white"
                }`}
              >
                Upcoming All
              </button>
              <button
                type="button"
                onClick={() => {
                  setSlotScope("all");
                  setSlotPage(1);
                }}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  slotScope === "all" ? "bg-brand text-white" : "text-fg-muted hover:text-white"
                }`}
              >
                All History
              </button>
            </div>
            <select
              aria-label="Filter slots by day"
              value={slotDayFilter}
              onChange={(e) => {
                setSlotDayFilter(e.target.value);
                setSlotPage(1);
              }}
              className="rounded-xl border border-white/15 bg-[#060C1D] px-3 py-1.5 text-xs text-white focus:border-brand-cyan focus:outline-none"
            >
              <option value="">All Days ({days.length})</option>
              {days.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.day_label} ({d.interview_date.slice(0, 10)})
                </option>
              ))}
            </select>
            {isAdmin && slotDayFilter && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={handleDeleteSelectedDay}
                title="Delete all unbooked slots on the selected day"
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-300" /> Delete Day&apos;s Unbooked
              </Button>
            )}
            {isAdmin && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={handleCleanupPastSlots}
                  title="Delete expired past unbooked slots and empty past interview days"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clean Past Unbooked
                </Button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDeleteUnbookedOpen(true)}
                  title="Delete all unbooked slots (past and upcoming) while keeping booked slots"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete All Unbooked
                </button>
              </>
            )}
          </div>
        </div>
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-fg-muted"><Loader2 className="h-4 w-4 animate-spin" /> Loading...</div>
        ) : slots.length === 0 ? (
          <p className="text-sm text-fg-muted">
            No interview slots match the selected filter.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-fg-muted">
                  <tr>
                    <th className="py-2 pr-3">Day &amp; Time</th>
                    <th className="py-2 pr-3">Duration</th>
                    <th className="py-2 pr-3">Interviewer</th>
                    <th className="py-2 pr-3">Meeting Link</th>
                    <th className="py-2 pr-3">Occupancy</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-white">
                  {slots.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium">{s.day_label} ({String(s.interview_date).slice(0, 10)})</div>
                        <div className="text-fg-muted">
                          {new Date(s.starts_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          {" – "}
                          {new Date(s.ends_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">{s.duration_minutes} min</td>
                      <td className="py-2.5 pr-3">{s.interviewer_name || "Unassigned"}</td>
                      <td className="py-2.5 pr-3">
                        {s.meeting_join_url ? (
                          <a
                            href={s.meeting_join_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-brand-cyan hover:underline"
                          >
                            Link <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-fg-muted">Not set</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        {s.booked_count}/{s.capacity}
                        {s.candidate_name && <div className="text-brand-cyan">{s.candidate_name}</div>}
                      </td>
                      <td className="py-2.5 pr-3">{s.status}</td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-1.5">
                          {isAdmin && s.status !== "cancelled" && (
                            <button
                              type="button"
                              onClick={() => {
                                setSlotLinkId(s.id);
                                setSlotLinkInput(s.meeting_join_url || "");
                              }}
                              className="rounded-lg border border-brand-cyan/30 bg-brand/15 px-2.5 py-1 text-[11px] text-brand-cyan hover:bg-brand/25"
                            >
                              {s.meeting_join_url ? "Edit Link" : "Set Link"}
                            </button>
                          )}
                          {isAdmin && s.booked_count === 0 && s.status !== "cancelled" && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleSlotBlock(s)}
                                className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] hover:bg-white/10"
                              >
                                {s.status === "open" ? "Block" : "Unblock"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSlot(s)}
                                aria-label="Delete unbooked slot"
                                className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1 text-rose-300 hover:bg-rose-500/20"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-fg-muted">
              <span>
                Showing page <strong className="text-white">{slotPage}</strong> of{" "}
                <strong className="text-white">{slotTotalPages}</strong> ({slotTotal} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={slotPage <= 1 || loading}
                  onClick={() => setSlotPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-white disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={slotPage >= slotTotalPages || loading}
                  onClick={() => setSlotPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-white disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}

        {isAdmin && slotLinkId && (
          <form onSubmit={handleUpdateSlotMeetingLink} className="mt-4 rounded-xl border border-brand-cyan/30 bg-[#060C1D] p-4 space-y-3">
            <h3 className="text-sm font-bold text-white">Update Slot Meeting Link</h3>
            <input
              type="url"
              aria-label="Slot Meeting Join URL"
              value={slotLinkInput}
              onChange={(e) => setSlotLinkInput(e.target.value)}
              placeholder="https://meet.google.com/abc-defg-hij"
              className="w-full rounded-xl border border-white/15 bg-[#0A132A] px-3 py-2 text-xs text-white"
            />
            <div className="flex items-center gap-3">
              <Button type="submit" size="sm" disabled={busy}>Save Slot Link</Button>
              <button type="button" onClick={() => setSlotLinkId("")} className="text-xs text-fg-muted hover:text-white">
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Bookings Table with Reschedule & Meeting Link */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">
            Scheduled &amp; Pending Interviews ({bookingTotal})
          </h2>
          <div className="inline-flex rounded-xl border border-white/15 bg-[#060C1D] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setBookingScope("pending");
                setBookingPage(1);
              }}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                bookingScope === "pending" ? "bg-brand text-white" : "text-fg-muted hover:text-white"
              }`}
            >
              Active / Pending Decision
            </button>
            <button
              type="button"
              onClick={() => {
                setBookingScope("all");
                setBookingPage(1);
              }}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                bookingScope === "all" ? "bg-brand text-white" : "text-fg-muted hover:text-white"
              }`}
            >
              All (incl. Selected)
            </button>
          </div>
        </div>
        {bookings.length === 0 ? (
          <p className="text-sm text-fg-muted">
            {bookingScope === "pending"
              ? "No pending interviews — switch to All (incl. Selected) to view completed decisions."
              : "No interview bookings yet."}
          </p>
        ) : (
          <>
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
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-fg-muted">
              <span>
                Showing page <strong className="text-white">{bookingPage}</strong> of{" "}
                <strong className="text-white">{bookingTotalPages}</strong> ({bookingTotal} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={bookingPage <= 1 || loading}
                  onClick={() => setBookingPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-white disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={bookingPage >= bookingTotalPages || loading}
                  onClick={() => setBookingPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-white disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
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

      {isAdmin && confirmDeleteUnbookedOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-rose-500/40 bg-[#0A132A] p-6 shadow-2xl">
            <div className="flex items-center gap-2.5 text-rose-300">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-bold text-white">Delete All Unbooked Slots</h3>
            </div>
            <p className="text-xs leading-relaxed text-fg-muted">
              This will permanently delete <strong className="text-white">all unbooked slots</strong> (including upcoming open/blocked slots)
              {slotDayFilter ? " for the selected day" : selectedCohort ? ` for ${selectedCohort.name}` : ""}. Existing booked interviews are safely preserved.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => setConfirmDeleteUnbookedOpen(false)}
              >
                Cancel
              </Button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDeleteAllUnbookedSlots}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                Delete Unbooked Slots
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
