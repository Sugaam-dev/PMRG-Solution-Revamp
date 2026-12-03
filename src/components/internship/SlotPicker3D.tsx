"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Calendar, CheckCircle2, Clock, Lock } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type { InterviewSlot } from "@/types/internship";
import { cn } from "@/lib/utils";

type SlotPicker3DProps = {
  selectedSlot: InterviewSlot | null;
  bookedSlotIds: string[];
  onSelect: (slot: InterviewSlot) => void;
};

type SessionFilter = "all" | "morning" | "afternoon" | "evening";

function getSession(timeRange: string): Exclude<SessionFilter, "all"> {
  const start = timeRange.split("–")[0]?.trim() || "";
  const isPM = start.includes("PM");
  const hour = parseInt(start.split(":")[0] || "12", 10);
  if (!isPM) return "morning";
  if (hour === 12 || hour < 5) return "afternoon";
  return "evening";
}

export function SlotPicker3D({
  selectedSlot,
  bookedSlotIds,
  onSelect,
}: SlotPicker3DProps) {
  const { adminConfig } = useAuth();
  const days = adminConfig.customDays;
  const [activeDayId, setActiveDayId] = useState(days[0]?.id || "");
  const [session, setSession] = useState<SessionFilter>("all");

  const activeDay = days.find((d) => d.id === activeDayId) || days[0];
  if (!activeDay) return null;

  const filteredSlots = activeDay.slots.filter((s) =>
    session === "all" ? true : getSession(s.timeRange) === session
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-fg-muted sm:text-sm">
            Select a 1-Hour Interview / Interaction Slot
          </p>
          <p className="text-[11px] text-fg-subtle">
            Faded slots are already reserved by other students
          </p>
        </div>
        <span className="rounded-full border border-brand-cyan/30 bg-brand/15 px-3 py-1 font-mono text-[10px] font-semibold uppercase text-brand-cyan">
          {adminConfig.slotDurationMinutes} Min / Slot
        </span>
      </div>

      {/* Responsive Day Grid (no horizontal scroller; fits 7 days cleanly) */}
      <div
        style={{ perspective: 1000 }}
        className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-7"
      >
        {days.map((day) => {
          const isActive = day.id === activeDayId;
          const availableCount = day.slots.filter(
            (s) => !s.isBookedByOther && !bookedSlotIds.includes(s.id)
          ).length;

          return (
            <motion.button
              key={day.id}
              type="button"
              whileHover={{ y: -2, rotateX: 4 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setActiveDayId(day.id)}
              style={{ transformStyle: "preserve-3d" }}
              className={cn(
                "rounded-xl border p-2.5 text-left transition-all",
                isActive
                  ? "border-brand-cyan bg-gradient-to-br from-brand/30 via-[#0E1E46] to-[#081229] shadow-[0_8px_22px_rgba(37,99,235,0.28)]"
                  : "border-white/10 bg-white/[0.03] hover:border-white/25"
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <Calendar
                  className={cn("h-3 w-3", isActive ? "text-brand-cyan" : "text-fg-subtle")}
                />
                <span className="font-mono text-[10px] text-emerald-300">
                  {availableCount}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-bold text-white">
                {day.dayLabel.slice(0, 3)}
              </p>
              <p className="font-mono text-[10px] text-fg-muted">
                {day.dateLabel.replace(" 2026", "")}
              </p>
            </motion.button>
          );
        })}
      </div>

      {/* Session Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "all", label: `All (${activeDay.slots.length})` },
            { id: "morning", label: "Morning" },
            { id: "afternoon", label: "Afternoon" },
            { id: "evening", label: "Evening" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSession(tab.id)}
            className={cn(
              "rounded-full border px-3 py-1 text-[11px] font-semibold transition-all",
              session === tab.id
                ? "border-brand-cyan bg-brand/25 text-white"
                : "border-white/10 bg-white/[0.03] text-fg-muted hover:border-white/25"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Clean 1-Hour Slot Grid (no internal scrollbar, 4-col on wide screens) */}
      <div
        style={{ perspective: 1200 }}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {filteredSlots.map((slot) => {
          const isTaken = slot.isBookedByOther || bookedSlotIds.includes(slot.id);
          const isSelected = selectedSlot?.id === slot.id;

          return (
            <motion.button
              key={slot.id}
              type="button"
              disabled={isTaken}
              onClick={() => !isTaken && onSelect(slot)}
              whileHover={isTaken ? undefined : { y: -3, rotateX: 4, rotateY: -2, scale: 1.01 }}
              whileTap={isTaken ? undefined : { scale: 0.98 }}
              style={{ transformStyle: "preserve-3d" }}
              className={cn(
                "group relative flex items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition-all duration-200",
                isTaken
                  ? "cursor-not-allowed border-white/5 bg-white/[0.015] opacity-40 grayscale"
                  : isSelected
                  ? "border-brand-cyan bg-gradient-to-r from-brand/35 via-sky-500/20 to-[#0B1633] shadow-[0_10px_28px_rgba(56,189,248,0.28)]"
                  : "border-white/15 bg-white/[0.04] hover:border-brand-cyan/60 hover:bg-white/[0.07]"
              )}
            >
              <div style={{ transform: "translateZ(12px)" }} className="flex items-center gap-2.5 min-w-0">
                <div
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                    isTaken
                      ? "border-white/10 bg-white/5 text-fg-subtle"
                      : isSelected
                      ? "border-brand-cyan/50 bg-brand-cyan/20 text-brand-cyan"
                      : "border-white/15 bg-white/[0.05] text-brand-light group-hover:border-brand-cyan/40"
                  )}
                >
                  {isTaken ? <Lock className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                </div>

                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-bold text-white">
                    {slot.timeRange}
                  </p>
                  <p className="truncate text-[11px] text-fg-muted">
                    {slot.dayLabel.slice(0, 3)}, {slot.dateLabel.replace(" 2026", "")} · 1 hr
                  </p>
                </div>
              </div>

              <div style={{ transform: "translateZ(16px)" }} className="shrink-0">
                {isTaken ? (
                  <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase text-fg-subtle">
                    Booked
                  </span>
                ) : isSelected ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-cyan/20 border border-brand-cyan/40 px-2 py-0.5 font-mono text-[10px] font-bold text-brand-cyan">
                    <CheckCircle2 className="h-3 w-3" /> Selected
                  </span>
                ) : (
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                    Open
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
