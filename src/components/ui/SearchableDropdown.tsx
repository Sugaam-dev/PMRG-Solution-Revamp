"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Edit3, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { OTHER_OPTION_VALUE } from "@/lib/profile-options";

type SearchableDropdownProps = {
  id: string;
  options: string[];
  selectedOption: string;
  customValue: string;
  onSelectOption: (nextOption: string) => void;
  onCustomValueChange: (nextCustom: string) => void;
  placeholder: string;
  searchPlaceholder: string;
  otherLabel?: string;
  otherInputLabel: string;
  otherPlaceholder: string;
  maxLength?: number;
  required?: boolean;
};

export function SearchableDropdown({
  id,
  options,
  selectedOption,
  customValue,
  onSelectOption,
  onCustomValueChange,
  placeholder,
  searchPlaceholder,
  otherLabel = "Others (Enter manually)",
  otherInputLabel,
  otherPlaceholder,
  maxLength = 200,
  required = false,
}: SearchableDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isOtherSelected = selectedOption === OTHER_OPTION_VALUE;

  const filteredOptions = useMemo(() => {
    const tokens = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) return options;
    return options.filter((opt) => {
      const lower = opt.toLowerCase();
      return tokens.every((tok) => lower.includes(tok));
    });
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => searchInputRef.current?.focus(), 20);
    function onDocMouseDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const displayText = isOtherSelected
    ? customValue.trim()
      ? `Others: ${customValue.trim()}`
      : "Others"
    : selectedOption || placeholder;

  return (
    <div ref={containerRef} className="relative space-y-2">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-left text-sm transition focus:border-brand-cyan focus:outline-none",
          selectedOption ? "text-white" : "text-fg-subtle"
        )}
      >
        <span className="truncate">{displayText}</span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-fg-subtle transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-labelledby={id}
          className="absolute left-0 right-0 z-40 mt-1 overflow-hidden rounded-xl border border-brand-cyan/35 bg-[#071024] shadow-[0_20px_50px_rgba(2,6,23,0.95)]"
        >
          <div className="border-b border-white/10 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-subtle" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-white/15 bg-white/[0.04] py-2 pl-8 pr-3 text-xs text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-3 text-center text-xs text-fg-muted">
                No matching option found. Select <strong className="text-brand-cyan">Others</strong> below to type it manually.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const active = selectedOption === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onSelectOption(opt);
                      onCustomValueChange("");
                      setQuery("");
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition",
                      active
                        ? "bg-brand/25 font-semibold text-white"
                        : "text-fg-muted hover:bg-white/[0.06] hover:text-white"
                    )}
                  >
                    <span className="truncate">{opt}</span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-brand-cyan" />}
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-white/10 bg-[#050B1A] p-1.5">
            <button
              type="button"
              role="option"
              aria-selected={isOtherSelected}
              onClick={() => {
                onSelectOption(OTHER_OPTION_VALUE);
                setQuery("");
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold transition",
                isOtherSelected
                  ? "bg-brand/30 text-brand-cyan"
                  : "text-brand-cyan hover:bg-brand/15"
              )}
            >
              <span className="flex items-center gap-1.5">
                <Edit3 className="h-3.5 w-3.5 shrink-0" />
                {otherLabel}
              </span>
              {isOtherSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
            </button>
          </div>
        </div>
      )}

      {isOtherSelected && (
        <div className="pt-0.5">
          <label htmlFor={`${id}-other`} className="mb-1 block text-[11px] font-medium text-brand-cyan">
            {otherInputLabel} *
          </label>
          <input
            id={`${id}-other`}
            type="text"
            required={required}
            maxLength={maxLength}
            value={customValue}
            onChange={(e) => onCustomValueChange(e.target.value)}
            placeholder={otherPlaceholder}
            className="w-full rounded-xl border border-brand-cyan/40 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
          />
        </div>
      )}
    </div>
  );
}
