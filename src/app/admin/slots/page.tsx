"use client";

import { useState } from "react";
import { Calendar, Clock, Lock, Plus, Trash2, Unlock } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import type { InterviewDay } from "@/types/internship";
import { cn } from "@/lib/utils";

const NEW_DAY_TIMES = [
  "10:00 AM – 11:00 AM",
  "11:30 AM – 12:30 PM",
  "02:00 PM – 03:00 PM",
  "03:30 PM – 04:30 PM",
  "05:00 PM – 06:00 PM",
  "06:30 PM – 07:30 PM",
];

export default function AdminSlotsPage() {
  const { adminConfig, updateAdminConfig, toggleAdminBlockedSlot, bookedSlotIds } = useAuth();
  const days = adminConfig.customDays;

  const [activeDayId, setActiveDayId] = useState(days[0]?.id || "");
  const [newDayName, setNewDayName] = useState("Monday");
  const [newDateText, setNewDateText] = useState("15 Dec 2026");
  const [newSlotTime, setNewSlotTime] = useState("08:00 PM – 09:00 PM");

  const activeDay = days.find((d) => d.id === activeDayId) || days[0];

  function handleAddSlotToDay(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDay || !newSlotTime.trim()) return;
    const slotId = `${activeDay.id}-s${Date.now()}`;
    const updatedDays = days.map((d) =>
      d.id === activeDay.id
        ? {
            ...d,
            slots: [
              ...d.slots,
              {
                id: slotId,
                dayId: d.id,
                dayLabel: d.dayLabel,
                dateLabel: d.dateLabel,
                timeRange: newSlotTime.trim(),
                durationMinutes: adminConfig.slotDurationMinutes,
                isBookedByOther: false,
              },
            ],
          }
        : d
    );
    updateAdminConfig({ customDays: updatedDays });
    setNewSlotTime("");
  }

  function handleRemoveSlot(slotId: string) {
    if (!activeDay) return;
    const updatedDays = days.map((d) =>
      d.id === activeDay.id
        ? { ...d, slots: d.slots.filter((s) => s.id !== slotId) }
        : d
    );
    updateAdminConfig({ customDays: updatedDays });
  }

  function handleAddDay(e: React.FormEvent) {
    e.preventDefault();
    if (!newDateText.trim()) return;
    const id = `day-${Date.now()}`;
    const created: InterviewDay = {
      id,
      dayLabel: newDayName,
      dateLabel: newDateText.trim(),
      slots: NEW_DAY_TIMES.map((timeRange, idx) => ({
        id: `${id}-s${idx + 1}`,
        dayId: id,
        dayLabel: newDayName,
        dateLabel: newDateText.trim(),
        timeRange,
        durationMinutes: adminConfig.slotDurationMinutes,
        isBookedByOther: false,
      })),
    };
    updateAdminConfig({ customDays: [...days, created] });
    setActiveDayId(id);
  }

  function handleRemoveDay(id: string) {
    if (days.length <= 1) return;
    const next = days.filter((d) => d.id !== id);
    updateAdminConfig({ customDays: next });
    if (activeDayId === id && next[0]) setActiveDayId(next[0].id);
  }

  return (
    <div className="space-y-6">
      {/* Header & Duration Config */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-[#0A132A] p-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Admin Slot Configuration
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white">Interview Days &amp; Slots</h1>
          <p className="mt-1 text-xs text-fg-muted">
            Add/remove active dates, set slot length, and block/unblock individual slots (syncs live with /register).
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
          <Clock className="h-4 w-4 text-brand-cyan" />
          <label className="text-xs font-semibold text-fg-muted">Slot Length:</label>
          <select
            value={adminConfig.slotDurationMinutes}
            onChange={(e) =>
              updateAdminConfig({ slotDurationMinutes: Number(e.target.value) })
            }
            className="rounded-lg bg-[#0F1B38] px-2.5 py-1 text-xs font-bold text-white focus:outline-none"
          >
            <option value={30}>30 min</option>
            <option value={45}>45 min</option>
            <option value={60}>60 min</option>
          </select>
        </div>
      </div>

      {/* Add Custom Interview Date */}
      <form
        onSubmit={handleAddDay}
        className="flex flex-col gap-3 rounded-2xl border border-line bg-[#0A132A] p-5 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label className="block text-xs font-semibold text-fg-muted mb-1">Day of Week</label>
          <select
            value={newDayName}
            onChange={(e) => setNewDayName(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#0F1B38] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
          >
            {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
              (d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              )
            )}
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-xs font-semibold text-fg-muted mb-1">
            Date Label (e.g., 15 Dec 2026)
          </label>
          <input
            type="text"
            value={newDateText}
            onChange={(e) => setNewDateText(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
          />
        </div>
        <Button type="submit" size="md" className="w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          Add Date
        </Button>
      </form>

      {/* Day Tabs */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-7">
        {days.map((day) => {
          const active = day.id === activeDay?.id;
          const openCount = day.slots.filter(
            (s) => !s.isBookedByOther && !bookedSlotIds.includes(s.id)
          ).length;
          return (
            <div key={day.id} className="relative group">
              <button
                type="button"
                onClick={() => setActiveDayId(day.id)}
                className={cn(
                  "w-full rounded-xl border p-3 text-left transition-all",
                  active
                    ? "border-brand-cyan bg-brand/25 text-white"
                    : "border-line bg-[#0A132A] text-fg-muted hover:border-white/25"
                )}
              >
                <div className="flex items-center justify-between">
                  <Calendar className="h-3.5 w-3.5 text-brand-cyan" />
                  <span className="font-mono text-[10px] text-emerald-300">{openCount}</span>
                </div>
                <p className="mt-1.5 text-xs font-bold text-white">{day.dayLabel.slice(0, 3)}</p>
                <p className="font-mono text-[10px] text-fg-subtle">
                  {day.dateLabel.replace(" 2026", "")}
                </p>
              </button>
              {days.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveDay(day.id)}
                  title="Remove date"
                  className="absolute -right-1.5 -top-1.5 hidden h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white group-hover:flex"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Slots Grid */}
      {activeDay && (
        <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-white">
                {activeDay.dayLabel}, {activeDay.dateLabel} ({adminConfig.slotDurationMinutes} min / slot)
              </h2>
              <p className="text-xs text-fg-muted">
                Click any slot to Block/Unblock, or add a custom time slot below.
              </p>
            </div>

            <form onSubmit={handleAddSlotToDay} className="flex items-center gap-2">
              <input
                type="text"
                value={newSlotTime}
                onChange={(e) => setNewSlotTime(e.target.value)}
                placeholder="e.g. 08:00 PM – 09:00 PM"
                className="w-48 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
              />
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" /> Add Slot
              </Button>
            </form>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeDay.slots.map((slot) => {
              const isAdminBlocked = adminConfig.blockedSlotIds.includes(slot.id);
              const isBookedByStudent = slot.isBookedByOther;
              return (
                <div key={slot.id} className="relative group">
                  <button
                    type="button"
                    disabled={isBookedByStudent}
                    onClick={() => toggleAdminBlockedSlot(slot.id)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl border p-4 text-left transition-all",
                      isBookedByStudent
                        ? "border-white/5 bg-white/[0.02] opacity-50 cursor-not-allowed"
                        : isAdminBlocked
                        ? "border-rose-500/40 bg-rose-500/10"
                        : "border-emerald-400/30 bg-emerald-500/[0.07] hover:border-brand-cyan"
                    )}
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-white">{slot.timeRange}</p>
                      <p className="mt-0.5 text-[11px] text-fg-muted">
                        {isBookedByStudent
                          ? "Reserved by Student"
                          : isAdminBlocked
                          ? "Blocked by Admin"
                          : "Open for Booking"}
                      </p>
                    </div>
                    {isBookedByStudent ? (
                      <Lock className="h-4 w-4 text-fg-subtle" />
                    ) : isAdminBlocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-0.5 font-mono text-[10px] text-rose-300">
                        <Lock className="h-3 w-3" /> Blocked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
                        <Unlock className="h-3 w-3" /> Open
                      </span>
                    )}
                  </button>
                  {!isBookedByStudent && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(slot.id)}
                      title="Remove slot"
                      className="absolute -right-1.5 -top-1.5 hidden h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white group-hover:flex"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
