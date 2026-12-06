"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Link2, RefreshCw } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import { Button } from "@/components/ui/Button";

type OpenSlotOption = {
  id: string;
  day_label: string;
  interview_date: string;
  starts_at: string;
  duration_minutes: number;
  status: string;
  booked_count: number;
  capacity: number;
  cohort_id: string;
};

type StaffOption = {
  user_id: string;
  full_name: string;
};

type ActiveBooking = {
  id: string;
  slot_id?: string;
  status: string;
  day_label: string;
  starts_at: string;
  interviewer_name?: string | null;
  meeting_join_url?: string | null;
};

type Props = {
  enrollmentId: string;
  cohortId: string;
  activeBooking?: ActiveBooking | null;
  onUpdated: () => Promise<void>;
};

export function AdminCandidateSlotControls({
  enrollmentId,
  cohortId,
  activeBooking,
  onUpdated,
}: Props) {
  const [slots, setSlots] = useState<OpenSlotOption[]>([]);
  const [staff, setStaff] = useState<StaffOption[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [interviewerId, setInterviewerId] = useState("");
  const [meetingUrl, setMeetingUrl] = useState(activeBooking?.meeting_join_url || "");
  const [reason, setReason] = useState("");
  const [showReschedule, setShowReschedule] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useAutoDismiss(msg, () => setMsg(""));

  useEffect(() => {
    setMeetingUrl(activeBooking?.meeting_join_url || "");
  }, [activeBooking?.id, activeBooking?.meeting_join_url]);

  const loadOptions = useCallback(async () => {
    try {
      const [sRes, stRes] = await Promise.all([
        apiFetch<{ slots: OpenSlotOption[]; total?: number }>(
          `/admin/interviews/slots?cohort_id=${cohortId}&scope=open&page=1&page_size=500`
        ),
        apiFetch<{ staff: StaffOption[] }>("/admin/interviews/staff"),
      ]);
      const allSlots = [...(sRes.slots || [])];
      const total = sRes.total ?? allSlots.length;
      for (let page = 2; allSlots.length < total; page++) {
        const nextRes = await apiFetch<{ slots: OpenSlotOption[] }>(
          `/admin/interviews/slots?cohort_id=${cohortId}&scope=open&page=${page}&page_size=500`
        );
        if (!nextRes.slots || nextRes.slots.length === 0) break;
        allSlots.push(...nextRes.slots);
      }
      const open = allSlots.filter(
        (s) => s.status === "open" && s.booked_count < s.capacity && new Date(s.starts_at).getTime() > Date.now()
      );
      setSlots(open);
      setStaff(stRes.staff || []);
      if (open[0]?.id) setSelectedSlotId((prev) => prev || open[0].id);
    } catch {
      // Non-fatal: controls still show booking info
    }
  }, [cohortId]);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  async function handleAssign() {
    if (busy || !selectedSlotId) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await apiFetch("/admin/bookings/assign", {
        method: "POST",
        body: {
          enrollment_id: enrollmentId,
          slot_id: selectedSlotId,
          interviewer_user_id: interviewerId || undefined,
          meeting_join_url: meetingUrl.trim() || undefined,
        },
      });
      setMsg("Slot assigned and candidate notified.");
      await onUpdated();
      await loadOptions();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Failed to assign slot.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReschedule() {
    if (busy || !activeBooking || !selectedSlotId) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await apiFetch(`/admin/bookings/${activeBooking.id}/reschedule`, {
        method: "POST",
        body: {
          new_slot_id: selectedSlotId,
          reason: reason.trim() || "Rescheduled by admin",
        },
      });
      setShowReschedule(false);
      setReason("");
      setMsg("Interview rescheduled and candidate notified.");
      await onUpdated();
      await loadOptions();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Failed to reschedule.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveMeetingLink() {
    if (busy || !activeBooking || !meetingUrl.trim()) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await apiFetch(`/admin/bookings/${activeBooking.id}/meeting-link`, {
        method: "POST",
        body: { meeting_join_url: meetingUrl.trim() },
      });
      setMsg("Meeting link updated and candidate notified.");
      await onUpdated();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Failed to update meeting link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2.5 border-t border-white/10 pt-3">
      {err && <p className="text-[11px] text-rose-300">{err}</p>}
      {msg && <p className="text-[11px] text-emerald-300">{msg}</p>}

      {activeBooking ? (
        <div className="space-y-2">
          {activeBooking.status === "confirmed" && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="url"
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="min-w-[200px] flex-1 rounded-lg border border-white/15 bg-[#060C1D] px-2.5 py-1.5 text-xs text-white"
                />
                <Button type="button" size="sm" disabled={busy || !meetingUrl.trim()} onClick={() => void handleSaveMeetingLink()}>
                  <Link2 className="h-3.5 w-3.5" /> Save Link
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setShowReschedule((v) => !v)}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> {showReschedule ? "Cancel" : "Reschedule"}
                </Button>
              </div>

              {showReschedule && (
                <div className="grid grid-cols-1 gap-2 rounded-lg border border-white/10 bg-black/25 p-2.5 sm:grid-cols-3">
                  <select
                    value={selectedSlotId}
                    onChange={(e) => setSelectedSlotId(e.target.value)}
                    className="rounded-lg border border-white/15 bg-[#060C1D] px-2 py-1.5 text-xs text-white sm:col-span-2"
                  >
                    {slots.length === 0 ? (
                      <option value="">No open slots available</option>
                    ) : (
                      slots.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.day_label} ({s.interview_date}) · {new Date(s.starts_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </option>
                      ))
                    )}
                  </select>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Reason (optional)"
                    className="rounded-lg border border-white/15 bg-[#060C1D] px-2 py-1.5 text-xs text-white"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy || !selectedSlotId}
                    onClick={() => void handleReschedule()}
                    className="sm:col-span-3"
                  >
                    Confirm Reschedule &amp; Notify Student
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 rounded-lg border border-white/10 bg-black/25 p-2.5 sm:grid-cols-2">
          <select
            value={selectedSlotId}
            onChange={(e) => setSelectedSlotId(e.target.value)}
            className="rounded-lg border border-white/15 bg-[#060C1D] px-2 py-1.5 text-xs text-white sm:col-span-2"
          >
            {slots.length === 0 ? (
              <option value="">No open slots available</option>
            ) : (
              slots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.day_label} ({s.interview_date}) · {new Date(s.starts_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </option>
              ))
            )}
          </select>
          <select
            value={interviewerId}
            onChange={(e) => setInterviewerId(e.target.value)}
            className="rounded-lg border border-white/15 bg-[#060C1D] px-2 py-1.5 text-xs text-white"
          >
            <option value="">Interviewer (optional)</option>
            {staff.map((st) => (
              <option key={st.user_id} value={st.user_id}>{st.full_name}</option>
            ))}
          </select>
          <input
            type="url"
            value={meetingUrl}
            onChange={(e) => setMeetingUrl(e.target.value)}
            placeholder="Meeting URL (optional)"
            className="rounded-lg border border-white/15 bg-[#060C1D] px-2 py-1.5 text-xs text-white"
          />
          <Button
            type="button"
            size="sm"
            disabled={busy || !selectedSlotId}
            onClick={() => void handleAssign()}
            className="sm:col-span-2"
          >
            <CalendarClock className="h-3.5 w-3.5" /> Assign Slot &amp; Notify Student
          </Button>
        </div>
      )}
    </div>
  );
}
