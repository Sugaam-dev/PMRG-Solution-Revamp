"use client";

import { useMemo, useState } from "react";
import { Calendar, Clock, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export type CandidateSlotItem = {
  id: string;
  day_id: string;
  interview_date: string;
  day_label: string;
  starts_at: string;
  ends_at: string;
  duration_minutes: number;
  available_seats: number;
  is_booked?: boolean;
};

type TimeFilter = "all" | "morning" | "afternoon" | "evening";

function formatTimeRange(startIso: string, endIso: string): string {
  const opts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hour12: true };
  const s = new Date(startIso).toLocaleTimeString("en-IN", opts).toUpperCase();
  const e = new Date(endIso).toLocaleTimeString("en-IN", opts).toUpperCase();
  return `${s} – ${e}`;
}

function formatShortDate(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00`);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

function formatDuration(mins: number): string {
  if (mins === 60) return "1 hr";
  if (mins % 60 === 0) return `${mins / 60} hrs`;
  return `${mins} min`;
}

export function CandidateSlotPicker({
  slots,
  bookingBusyId,
  cohortName,
  onBookSlot,
}: {
  slots: CandidateSlotItem[];
  bookingBusyId: string;
  cohortName?: string;
  onBookSlot: (slotId: string) => Promise<void>;
}) {
  const days = useMemo(() => {
    const map = new Map<
      string,
      { dayId: string; date: string; dayLabel: string; openCount: number; slots: CandidateSlotItem[] }
    >();
    for (const s of slots) {
      const existing = map.get(s.day_id);
      const isOpen = !s.is_booked && s.available_seats > 0;
      if (existing) {
        existing.slots.push(s);
        if (isOpen) existing.openCount += 1;
      } else {
        map.set(s.day_id, {
          dayId: s.day_id,
          date: s.interview_date,
          dayLabel: s.day_label,
          openCount: isOpen ? 1 : 0,
          slots: [s],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [slots]);

  const [selectedDayId, setSelectedDayId] = useState<string>("");
  const [filter, setFilter] = useState<TimeFilter>("all");

  const activeDay = useMemo(
    () => days.find((d) => d.dayId === selectedDayId) ?? days[0] ?? null,
    [days, selectedDayId]
  );

  const filteredSlots = useMemo(() => {
    if (!activeDay) return [];
    return activeDay.slots.filter((s) => {
      if (filter === "all") return true;
      const h = new Date(s.starts_at).getHours();
      if (filter === "morning") return h < 12;
      if (filter === "afternoon") return h >= 12 && h < 17;
      return h >= 17;
    });
  }, [activeDay, filter]);

  const totalOpenSlots = useMemo(
    () => days.reduce((sum, d) => sum + d.openCount, 0),
    [days]
  );

  if (days.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#060C1D] p-4 text-xs text-fg-muted">
        No open interview slots are currently available for your batch. Please check back later or wait for an administrator to assign a slot.
      </div>
    );
  }

  const slotDuration = activeDay?.slots[0]?.duration_minutes ?? 60;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-white">
            Select a {slotDuration === 60 ? "1-Hour" : `${slotDuration}-Min`} Interaction Slot
          </h3>
          <p className="text-xs text-fg-muted">
            {cohortName ? (
              <>
                Batch: <strong className="text-white">{cohortName}</strong> ·{" "}
              </>
            ) : null}
            Showing all {days.length} available day{days.length === 1 ? "" : "s"} ({totalOpenSlots} open slot
            {totalOpenSlots === 1 ? "" : "s"}) · Faded slots are already reserved by other students
          </p>
        </div>
        <span className="rounded-full border border-brand-cyan/35 bg-brand/15 px-3 py-1 font-mono text-[11px] font-semibold text-brand-cyan">
          {slotDuration} MIN / SLOT
        </span>
      </div>

      {/* All Admin-Created Day Cards */}
      <div
        className={cn(
          "grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7",
          days.length > 14 && "max-h-[280px] overflow-y-auto pr-1"
        )}
      >
        {days.map((d) => {
          const active = d.dayId === activeDay?.dayId;
          const shortDay = d.dayLabel.slice(0, 3);
          return (
            <button
              key={d.dayId}
              type="button"
              onClick={() => {
                setSelectedDayId(d.dayId);
                setFilter("all");
              }}
              className={cn(
                "w-full min-w-0 rounded-xl border p-3 text-left transition-all",
                active
                  ? "border-brand-cyan bg-brand/15 shadow-[0_0_20px_rgba(56,189,248,0.18)]"
                  : "border-white/10 bg-[#060C1D] hover:border-white/25"
              )}
            >
              <div className="flex items-center justify-between">
                <Calendar className={cn("h-3.5 w-3.5", active ? "text-brand-cyan" : "text-fg-subtle")} />
                <span className="font-mono text-[11px] font-bold text-emerald-400">{d.openCount}</span>
              </div>
              <p className="mt-2 text-xs font-bold text-white">{shortDay}</p>
              <p className="font-mono text-[11px] text-fg-muted">{formatShortDate(d.date)}</p>
            </button>
          );
        })}
      </div>

      {/* Time-of-day filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "all", label: `All (${activeDay?.slots.length ?? 0})` },
            { id: "morning", label: "Morning" },
            { id: "afternoon", label: "Afternoon" },
            { id: "evening", label: "Evening" },
          ] as const
        ).map((tab) => {
          const isCurrent = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                "rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors",
                isCurrent
                  ? "border-brand-cyan bg-brand/25 text-white"
                  : "border-white/15 bg-white/[0.03] text-fg-muted hover:text-white"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Responsive Slot Grid */}
      {filteredSlots.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#060C1D] p-4 text-xs text-fg-muted">
          No slots match this time filter on {activeDay?.dayLabel}.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {filteredSlots.map((slot) => {
            const booked = Boolean(slot.is_booked) || slot.available_seats <= 0;
            const busy = bookingBusyId === slot.id;
            const shortDay = slot.day_label.slice(0, 3);
            return (
              <button
                key={slot.id}
                type="button"
                disabled={booked || Boolean(bookingBusyId)}
                onClick={() => void onBookSlot(slot.id)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left transition-all",
                  booked
                    ? "cursor-not-allowed border-white/5 bg-[#060C1D]/50 opacity-45"
                    : "border-white/15 bg-[#060C1D] hover:border-brand-cyan/60 hover:bg-brand/10"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                      booked
                        ? "border-white/10 bg-white/[0.03] text-fg-subtle"
                        : "border-brand-cyan/30 bg-brand/15 text-brand-cyan"
                    )}
                  >
                    {booked ? <Lock className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-bold text-white">
                      {busy ? "Booking..." : formatTimeRange(slot.starts_at, slot.ends_at)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-fg-muted">
                      {shortDay}, {formatShortDate(slot.interview_date)} · {formatDuration(slot.duration_minutes)}
                    </p>
                  </div>
                </div>

                <span
                  className={cn(
                    "shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold",
                    booked
                      ? "border-white/15 bg-white/[0.04] text-fg-subtle"
                      : "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                  )}
                >
                  {booked ? "BOOKED" : "Open"}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
