"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Calendar, CheckCircle2, Cpu, Layers, Loader2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { Tilt3DCard } from "@/components/internship/Tilt3DCard";
import type { PublicPlanDTO } from "@/lib/plans";

export type PublicTrackDTO = {
  id: string;
  slug: string;
  badge: string;
  title: string;
  short_title: string;
  tagline: string;
  description: string;
  tools: string[];
  capstone_example: string;
  accent_gradient?: string;
  glow_color?: string;
  display_order: number;
};

export type PublicCohortDTO = {
  id: string;
  code: string;
  name: string;
  status: string;
  registration_open: boolean;
  duration_months: number;
  max_seats?: number;
  reserved_seats?: number;
  confirmed_seats?: number;
  available_seats?: number;
  monthly_fee_paise?: number;
  ppo_stipend_paise?: number;
  indicative_ctc_label?: string;
  installment2_due_month?: number;
  cutoff_score?: number;
  min_attendance_bps?: number;
  weekly_target_hours_min?: number;
  weekly_target_hours_max?: number;
};

export type PublicFAQDTO = {
  id: string;
  question: string;
  answer: string;
  display_order: number;
};

export type PublicProgrammeDTO = {
  id: string;
  code: string;
  name: string;
  description: string;
  max_tracks_selectable: number | null;
  admission_fee_paise?: number | null;
  admission_fee_currency?: string;
  cohorts: PublicCohortDTO[];
  tracks: PublicTrackDTO[];
  faqs: PublicFAQDTO[];
};

export type PublicProgrammeResponse = {
  programmes: PublicProgrammeDTO[];
  plans?: PublicPlanDTO[];
  registration_requirements?: Record<string, unknown>;
};

export function LiveProgrammeSection({
  preloaded,
}: {
  preloaded?: {
    data: PublicProgrammeResponse | null;
    loading: boolean;
    error: string | null;
  };
} = {}) {
  const [localData, setLocalData] = useState<PublicProgrammeResponse | null>(null);
  const [localLoading, setLocalLoading] = useState(!preloaded);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (preloaded) return;
    const ctrl = new AbortController();
    setLocalLoading(true);
    setLocalError(null);
    apiFetch<PublicProgrammeResponse>("/public/programme", { signal: ctrl.signal })
      .then((res) => setLocalData(res))
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        const msg = err instanceof ApiError ? err.message : "Unable to load live programme details.";
        setLocalError(msg);
      })
      .finally(() => setLocalLoading(false));
    return () => ctrl.abort();
  }, [preloaded]);

  const data = preloaded ? preloaded.data : localData;
  const loading = preloaded ? preloaded.loading : localLoading;
  const error = preloaded ? preloaded.error : localError;

  const programmes = data?.programmes || [];
  const hasOpenRegistration = programmes.some((p) =>
    (p.cohorts || []).some((c) => c.status === "open" && c.registration_open)
  );

  return (
    <section id="live-programme" className="section-navy py-14 sm:py-20 border-y border-white/10">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="eyebrow">Live Admissions Directory</span>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl lg:text-4xl">
              Active Programmes, Batches &amp; Tracks
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-fg-muted sm:text-base">
              Authoritative batch availability, track-selection limits, and eligibility requirements loaded directly from the PMRG admissions backend.
            </p>
          </div>
          {!loading && !error && (
            <span
              className={`inline-flex items-center gap-1.5 self-start rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold ${
                hasOpenRegistration
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                  : "border-amber-400/40 bg-amber-500/15 text-amber-200"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {hasOpenRegistration ? "Registration Open" : "Registration Closed / Unavailable"}
            </span>
          )}
        </div>

        {loading && (
          <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0A132A]/80 p-6 text-sm text-fg-muted">
            <Loader2 className="h-5 w-5 animate-spin text-brand-cyan" />
            Loading live programme and batch availability...
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="mt-8 flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <p className="font-semibold text-white">Live programme data unavailable</p>
              <p className="mt-1 text-xs text-rose-200/90">{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && programmes.length === 0 && (
          <div className="mt-8 rounded-2xl border border-white/10 bg-[#0A132A]/80 p-6 text-sm text-fg-muted">
            No active internship programmes are currently published for registration.
          </div>
        )}

        {!loading && !error && programmes.length > 0 && (
          <div className="mt-8 space-y-8">
            <div className="rounded-2xl border border-brand-cyan/30 bg-[#0A132A]/90 p-5 text-xs text-fg-muted sm:text-sm">
              <strong className="text-white">Registration Requirements:</strong> Candidates must be{" "}
              <strong className="text-white">18 years or older</strong> (exact calendar age), verify their email, complete their profile with a scanned-clean resume, and submit within the programme&apos;s configured track limit. Registration and application submission consume zero batch seats.
            </div>

            {programmes.map((prog) => {
              const openCohorts = (prog.cohorts || []).filter((c) => c.status === "open" && c.registration_open);
              return (
                <div
                  key={prog.id}
                  data-testid={`programme-card-${prog.code}`}
                  className="rounded-3xl border border-white/15 bg-[#0A132A]/85 p-6 sm:p-8"
                >
                  <div className="flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
                        {prog.code}
                      </span>
                      <h3 className="mt-1 text-xl font-bold text-white sm:text-2xl">{prog.name}</h3>
                      {prog.description && (
                        <p className="mt-1.5 max-w-3xl text-sm text-fg-muted">{prog.description}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-xs text-white">
                        <Layers className="h-3.5 w-3.5 text-brand-cyan" />
                        {prog.max_tracks_selectable && prog.max_tracks_selectable > 0
                          ? `Max ${prog.max_tracks_selectable} track${prog.max_tracks_selectable > 1 ? "s" : ""} selectable`
                          : "Track limit pending admin config"}
                      </span>
                      {openCohorts.length > 0 && (
                        <Button href="/register" size="md">
                          Apply Now <ArrowRight className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Batches */}
                  <div className="mt-5">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-fg-subtle">
                      Open Batches ({openCohorts.length})
                    </p>
                    {openCohorts.length === 0 ? (
                      <p className="mt-2 text-xs text-amber-300">
                        No open batches are currently accepting applications for this programme.
                      </p>
                    ) : (
                      <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {openCohorts.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between rounded-xl border border-emerald-400/25 bg-emerald-500/5 px-4 py-3"
                          >
                            <div>
                              <p className="text-sm font-bold text-white">{c.name}</p>
                              <p className="font-mono text-[11px] text-fg-muted">
                                {c.code} · {c.duration_months} months
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                              <Calendar className="h-3 w-3" /> Open
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Tracks (DB-driven 3D cards) */}
                  {prog.tracks && prog.tracks.length > 0 && (
                    <div id="tracks" className="mt-7 border-t border-white/10 pt-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-mono text-[11px] uppercase tracking-wider text-brand-cyan">
                          Available Tracks ({prog.tracks.length})
                        </p>
                        <p className="text-xs text-fg-muted">
                          Select up to {prog.max_tracks_selectable ?? 1} specialization{(prog.max_tracks_selectable ?? 1) > 1 ? "s" : ""} during registration.
                        </p>
                      </div>
                      <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {prog.tracks.map((track, idx) => (
                          <Tilt3DCard
                            key={track.id}
                            glowColor={track.glow_color || "rgba(56, 189, 248, 0.35)"}
                            className="flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between">
                                <span className="rounded-full border border-brand-cyan/30 bg-brand/20 px-3 py-1 font-mono text-[11px] font-semibold text-brand-cyan">
                                  {track.badge || `Track ${String(idx + 1).padStart(2, "0")}`}
                                </span>
                                <Cpu className="h-5 w-5 text-brand-light/70" />
                              </div>

                              <h4 className="mt-4 text-lg font-bold text-white">{track.title}</h4>
                              {track.tagline && (
                                <p className="mt-1 text-xs font-medium text-brand-light">{track.tagline}</p>
                              )}
                              {track.description && (
                                <p className="mt-2.5 text-xs leading-relaxed text-fg-muted">{track.description}</p>
                              )}

                              {track.tools && track.tools.length > 0 && (
                                <div className="mt-4 flex flex-wrap gap-1.5">
                                  {track.tools.map((tool) => (
                                    <span
                                      key={tool}
                                      className="rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-fg-muted"
                                    >
                                      {tool}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="mt-5 border-t border-white/10 pt-3.5">
                              {track.capstone_example && (
                                <>
                                  <p className="font-mono text-[10px] uppercase tracking-wider text-fg-subtle">
                                    Sample Capstone
                                  </p>
                                  <p className="mt-1 text-xs font-medium text-white/90">{track.capstone_example}</p>
                                </>
                              )}
                              <Link
                                href={`/register?track=${track.slug}`}
                                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-cyan transition-all hover:gap-2.5"
                              >
                                Select {track.short_title}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          </Tilt3DCard>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
