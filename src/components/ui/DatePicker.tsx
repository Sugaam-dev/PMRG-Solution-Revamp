"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DayPicker } from "react-day-picker";
import { format, isValid, parse } from "date-fns";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

function parseYMD(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const d = parse(value, "yyyy-MM-dd", new Date());
  return isValid(d) ? d : undefined;
}

type DatePickerProps = {
  id?: string;
  name?: string;
  value?: string;
  onChange?: (next: string) => void;
  required?: boolean;
  placeholder?: string;
  minDate?: string;
  maxDate?: string;
  minYear?: number;
  maxYear?: number;
  defaultViewYear?: number;
  className?: string;
  inputClassName?: string;
  showLeftIcon?: boolean;
};

export function DatePicker({
  id,
  name,
  value,
  onChange,
  required,
  placeholder = "YYYY-MM-DD",
  minDate,
  maxDate,
  minYear = 1955,
  maxYear = 2032,
  defaultViewYear,
  className,
  inputClassName,
  showLeftIcon = false,
}: DatePickerProps) {
  const isControlled = value !== undefined;
  const [internalVal, setInternalVal] = useState(value ?? "");
  const currentVal = isControlled ? value : internalVal;

  const selectedDate = useMemo(() => parseYMD(currentVal), [currentVal]);
  const [month, setMonth] = useState<Date>(
    () => selectedDate ?? new Date(defaultViewYear ?? new Date().getFullYear(), 0, 1)
  );
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    if (!rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    const popW = 316;
    const popH = 365;
    const margin = 12;
    const left = Math.max(margin, Math.min(rect.left, window.innerWidth - popW - margin));
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= popH + 8 || rect.top < popH + 8
        ? rect.bottom + 8
        : Math.max(margin, rect.top - popH - 8);
    setCoords({ top, left });
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (selectedDate) setMonth(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    if (!open) return;
    if (!isMobile) updatePosition();

    function onDocClick(e: MouseEvent) {
      const target = e.target as Node;
      if (rootRef.current?.contains(target) || dialogRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onReposition() {
      if (!isMobile) updatePosition();
    }

    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open, isMobile, updatePosition]);

  function commit(next: string) {
    if (!isControlled) setInternalVal(next);
    onChange?.(next);
  }

  const startMonth = useMemo(() => new Date(minYear, 0, 1), [minYear]);
  const endMonth = useMemo(() => new Date(maxYear, 11, 31), [maxYear]);
  const minD = useMemo(() => (minDate ? parseYMD(minDate) : undefined), [minDate]);
  const maxD = useMemo(() => (maxDate ? parseYMD(maxDate) : undefined), [maxDate]);
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => format(today, "yyyy-MM-dd"), [today]);
  const canSelectToday =
    (!minDate || todayStr >= minDate) && (!maxDate || todayStr <= maxDate);

  const disabledMatchers = useMemo(() => {
    const matchers: Array<{ before: Date } | { after: Date }> = [];
    if (minD) matchers.push({ before: minD });
    if (maxD) matchers.push({ after: maxD });
    return matchers;
  }, [minD, maxD]);

  const calendarCard = (
    <div
      ref={dialogRef}
      style={{ colorScheme: "dark" }}
      className="w-full max-w-[332px] md:w-[316px] rounded-2xl border border-brand-cyan/35 bg-gradient-to-b from-[#0F1E42] via-[#0A142E] to-[#060D20] p-4 text-white shadow-[0_24px_60px_rgba(2,6,23,0.95)]"
    >
      <div className="mb-2.5 flex items-center justify-between md:hidden">
        <span className="font-mono text-[11px] uppercase tracking-wider text-brand-cyan">
          Select Date
        </span>
        <button
          type="button"
          aria-label="Close calendar"
          onClick={() => setOpen(false)}
          className="rounded-lg p-1 text-fg-muted hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <DayPicker
        mode="single"
        selected={selectedDate}
        month={month}
        onMonthChange={setMonth}
        onSelect={(day) => {
          if (!day) return;
          commit(format(day, "yyyy-MM-dd"));
          setOpen(false);
        }}
        captionLayout="dropdown"
        startMonth={startMonth}
        endMonth={endMonth}
        disabled={disabledMatchers}
        showOutsideDays
        components={{
          Chevron: ({ orientation }) =>
            orientation === "left" ? (
              <ChevronLeft className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            ),
        }}
        classNames={{
          root: "w-full select-none",
          months: "relative w-full",
          month: "w-full space-y-3",
          month_caption: "flex items-center justify-center px-9 py-0.5",
          caption_label: "hidden",
          dropdowns: "flex items-center justify-center gap-2",
          dropdown_root: "relative inline-flex items-center",
          dropdown:
            "cursor-pointer rounded-lg border border-brand-cyan/30 bg-[#0F1E42] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:border-brand-cyan focus:border-brand-cyan focus:outline-none",
          nav: "pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between",
          button_previous:
            "pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-fg-muted transition-colors hover:border-brand-cyan/50 hover:bg-brand/20 hover:text-white",
          button_next:
            "pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-fg-muted transition-colors hover:border-brand-cyan/50 hover:bg-brand/20 hover:text-white",
          month_grid: "w-full border-collapse",
          weekdays: "grid grid-cols-7 gap-1",
          weekday:
            "py-1 text-center font-mono text-[10px] font-semibold uppercase tracking-wider text-fg-subtle",
          weeks: "mt-1 space-y-1",
          week: "grid grid-cols-7 gap-1",
          day: "flex items-center justify-center",
          day_button:
            "flex h-9 w-full items-center justify-center rounded-xl text-xs font-medium text-fg-muted transition-all hover:bg-brand-cyan/20 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-cyan/60",
          selected:
            "[&>button]:bg-gradient-to-br [&>button]:from-brand [&>button]:to-brand-cyan [&>button]:font-bold [&>button]:text-white [&>button]:shadow-lg [&>button]:shadow-brand/40",
          today:
            "[&>button]:border [&>button]:border-brand-cyan/60 [&>button]:font-semibold [&>button]:text-brand-cyan",
          outside: "[&>button]:text-white/25 [&>button]:hover:text-white/60",
          disabled:
            "[&>button]:cursor-not-allowed [&>button]:text-white/15 [&>button]:hover:bg-transparent",
        }}
      />

      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
        <button
          type="button"
          onClick={() => {
            commit("");
            setOpen(false);
          }}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-fg-subtle transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" /> Clear
        </button>
        {canSelectToday && (
          <button
            type="button"
            onClick={() => {
              commit(todayStr);
              setMonth(today);
              setOpen(false);
            }}
            className="rounded-lg bg-brand/20 px-3 py-1 font-semibold text-brand-cyan transition-colors hover:bg-brand/35 hover:text-white"
          >
            Today
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      {showLeftIcon && (
        <Calendar className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
      )}
      <input
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        pattern="\d{4}-\d{2}-\d{2}"
        required={required}
        value={currentVal}
        placeholder={placeholder}
        onChange={(e) => commit(e.target.value)}
        onFocus={() => setOpen(true)}
        className={cn(
          "w-full rounded-xl border border-white/15 bg-white/[0.04] py-2.5 pr-10 text-sm text-white placeholder:text-fg-subtle transition-colors focus:border-brand-cyan focus:outline-none",
          showLeftIcon ? "pl-11" : "pl-3.5",
          inputClassName
        )}
      />
      <button
        type="button"
        aria-label="Open calendar"
        onClick={() => setOpen((v) => !v)}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-fg-subtle transition-colors hover:bg-white/10 hover:text-brand-cyan"
      >
        <Calendar className="h-4 w-4" />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          isMobile ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Calendar picker"
              onClick={(e) => {
                if (e.target === e.currentTarget) setOpen(false);
              }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
            >
              {calendarCard}
            </div>
          ) : (
            <div
              role="dialog"
              aria-label="Calendar picker"
              style={{ top: coords.top, left: coords.left }}
              className="fixed z-[100]"
            >
              {calendarCard}
            </div>
          ),
          document.body
        )}
    </div>
  );
}
