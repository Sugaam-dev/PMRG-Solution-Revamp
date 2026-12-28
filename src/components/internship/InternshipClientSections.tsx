"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  IndianRupee,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/animations/Reveal";
import { Tilt3DCard } from "@/components/internship/Tilt3DCard";
import {
  COMMON_FOUNDATION,
  DEFAULT_EVALUATIONS,
} from "@/lib/internship-data";
import type {
  PublicCohortDTO,
  PublicFAQDTO,
  PublicTrackDTO,
} from "@/components/internship/LiveProgrammeSection";
import { cn } from "@/lib/utils";

function formatINR(rupees: number): string {
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export function JourneyAndFeeSection({ cohort }: { cohort?: PublicCohortDTO | null }) {
  const [flipped, setFlipped] = useState(false);

  const durationMonths = cohort?.duration_months ?? 0;
  const weeklyMin = cohort?.weekly_target_hours_min ?? 0;
  const weeklyMax = cohort?.weekly_target_hours_max ?? 0;
  const monthlyFee = cohort?.monthly_fee_paise !== undefined ? Math.round(cohort.monthly_fee_paise / 100) : 0;
  const installmentAmt = monthlyFee * 3;
  const stipendMonthly = cohort?.ppo_stipend_paise !== undefined ? Math.round(cohort.ppo_stipend_paise / 100) : 0;
  const stipendTotal = stipendMonthly * 3;
  const ctcLabel = cohort?.indicative_ctc_label || "—";
  const cutoffScore = cohort?.cutoff_score ?? 0;
  const minAttPct = cohort?.min_attendance_bps !== undefined ? Math.round(cohort.min_attendance_bps / 100) : 0;
  const inst2Month = cohort?.installment2_due_month ?? 0;

  const monthlyFeeLabel = cohort ? `${formatINR(monthlyFee)}/mo` : "—";
  const stipendLabel = cohort ? `${formatINR(stipendMonthly)}/mo` : "—";

  return (
    <section className="section-light py-16 sm:py-24">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
        {/* Section Heading */}
        <div className="max-w-3xl">
          <span className="eyebrow-light">{durationMonths}-Month Hybrid Structure</span>
          <h2 className="mt-3 text-3xl font-bold text-fg-dark sm:text-4xl lg:text-5xl">
            Full {durationMonths}-Month Internship for{" "}
            <span className="text-brand">Every Enrolled Student</span>
          </h2>
          <p className="mt-3 text-base text-fg-dark-muted sm:text-lg">
            Every enrolled student completes {durationMonths} months (<strong>{weeklyMin}–{weeklyMax} hrs/week</strong>) on their chosen tier—<strong>Basic</strong> (₹5,000+GST), <strong>Standard</strong> (₹15,000+GST in 2 installments / ₹14,000+GST one-time), or <strong>Premium</strong> (₹24,000+GST in 3 installments / ₹21,000+GST one-time).
          </p>
        </div>

        {/* Clean Divider Strip (No heavy boxes) */}
        <div className="mt-9 grid grid-cols-1 divide-y divide-light-line/80 border-y border-light-line/80 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-start gap-3.5 py-5 sm:pr-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-brand">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-fg-dark">3 Support Tiers · {durationMonths} Months</p>
              <p className="mt-0.5 text-xs leading-relaxed text-fg-dark-muted">
                Basic (60 hrs · 1 project), Standard (180 hrs · 2 projects), or Premium (full business-hours support · 2 projects + live project).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 py-5 sm:px-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-brand">
              <IndianRupee className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-fg-dark">Flexible Installments or Instant Discount</p>
              <p className="mt-0.5 text-xs leading-relaxed text-fg-dark-muted">
                Pay in installments (2 on Standard, 3 on Premium) or save ₹1,000 on Standard and ₹3,000 on Premium with one-time payment (+18% GST).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 py-5 sm:pl-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <Award className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">Stipend (₹12,000) + PPO Track</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Premium unlocks a ₹12,000 stipend after the 3-month assessment; Standard &amp; Premium include a 6-month PPO opportunity ({ctcLabel}).
              </p>
            </div>
          </div>
        </div>

        {/* Connected Timeline Flow (Left) + Single Signature 3D Flip Pass (Right) */}
        <div className="mt-12 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Connected Vertical Spine Timeline (Open, Editorial, Non-Boxy) */}
          <div className="lg:col-span-7 relative pl-8 sm:pl-10">
            {/* Vertical Gradient Spine */}
            <div
              aria-hidden
              className="absolute bottom-4 left-3.5 top-2 w-0.5 bg-gradient-to-b from-brand via-brand-cyan to-emerald-500 sm:left-4"
            />

            <div className="space-y-10">
              {/* Stage 1: Months 1-3 */}
              <div className="relative">
                <span className="absolute -left-8 top-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-brand font-mono text-[11px] font-bold text-white ring-4 ring-light-bg sm:-left-10 sm:h-8 sm:w-8">
                  1–3
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-brand">
                    Months 1 to 3 · Common Foundation
                  </span>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                    {weeklyMin}–{weeklyMax} hrs/week
                  </span>
                </div>
                <h3 className="mt-1.5 text-2xl font-bold text-fg-dark">
                  Learn, Practise &amp; Build Your Capstone
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-fg-dark-muted sm:text-base">
                  Corporate induction, engineering sprints, your chosen specialization tracks, and a live capstone demonstration evaluated at Month 3.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    "REST APIs & Architecture",
                    "SDLC, STLC & Agile",
                    "Selected Tech Tracks",
                    "Capstone Demo",
                  ].map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-full border border-light-line bg-white px-3 py-1 text-xs font-medium text-fg-dark shadow-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Stage 2: Month-3 Evaluation Gate */}
              <div className="relative">
                <span className="absolute -left-8 top-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-brand-cyan font-mono text-[11px] font-bold text-slate-950 ring-4 ring-light-bg sm:-left-10 sm:h-8 sm:w-8">
                  M3
                </span>
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-sky-700">
                  Month-3 Evaluation Checkpoint
                </span>
                <p className="mt-1 text-sm text-fg-dark-muted sm:text-base">
                  100-point structured review across technical skills, capstone, SDLC, and HR discussion. Scoring{" "}
                  <strong className="text-fg-dark">≥ {cutoffScore}/100</strong> with{" "}
                  <strong className="text-fg-dark">≥ {minAttPct}% attendance</strong> shortlists you for the PPO Pathway.
                </p>
              </div>

              {/* Stage 3: Months 4-6 Split Paths */}
              <div className="relative">
                <span className="absolute -left-8 top-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 font-mono text-[11px] font-bold text-white ring-4 ring-light-bg sm:-left-10 sm:h-8 sm:w-8">
                  4–6
                </span>
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Months 4 to 6 · Two Pathways (Both Complete Full 6 Months)
                </span>
                <h3 className="mt-1.5 text-2xl font-bold text-fg-dark">
                  Live Project Stipend or Guided Improvement
                </h3>

                <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div className="border-l-2 border-emerald-500 pl-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base font-bold text-slate-900">PPO Pathway</h4>
                      <span className="font-mono text-xs font-bold text-emerald-700">
                        +{stipendLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      Work on supervised live PMRG projects under a written offer, leading to an indicative{" "}
                      <strong className="text-slate-900">{ctcLabel}</strong> full-time offer upon completion.
                    </p>
                  </div>

                  <div className="border-l-2 border-brand pl-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base font-bold text-slate-900">Improvement &amp; OJT</h4>
                      <span className="font-mono text-xs font-bold text-brand">
                        Full {durationMonths} Months
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      Targeted retraining, mentor reviews, and supervised OJT. Reassessments in Months 5 &amp; 6 give you another fair shot at PPO.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Single Signature 3D Flip Student Programme Pass */}
          <div className="lg:col-span-5" style={{ perspective: 1400 }}>
            <motion.div
              animate={{ rotateY: flipped ? 180 : 0 }}
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 170, damping: 18 }}
              style={{ transformStyle: "preserve-3d" }}
              className="relative min-h-[430px] w-full"
            >
              {/* FRONT: Fee & Installment Plan */}
              <div
                style={{ backfaceVisibility: "hidden" }}
                className="flex h-full flex-col justify-between rounded-3xl border border-line-strong/40 bg-gradient-to-br from-[#0F1E42] via-[#0A132A] to-[#050A18] p-6 sm:p-8 text-white shadow-[0_24px_60px_rgba(2,6,23,0.45)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-[0.2em] text-brand-cyan">
                      Fee &amp; Installment Pass
                    </span>
                    <motion.button
                      type="button"
                      onClick={() => setFlipped(true)}
                      whileHover={{ scale: 1.06, rotateZ: -1 }}
                      whileTap={{ scale: 0.94 }}
                      animate={{
                        boxShadow: [
                          "0 0 0px rgba(16,185,129,0.0)",
                          "0 0 18px rgba(16,185,129,0.55)",
                          "0 0 0px rgba(16,185,129,0.0)",
                        ],
                      }}
                      transition={{
                        boxShadow: { duration: 2.2, repeat: Infinity, ease: "easeInOut" },
                      }}
                      className="group inline-flex items-center gap-1.5 rounded-full border border-emerald-400/60 bg-gradient-to-r from-emerald-500/25 via-brand-cyan/25 to-brand/30 px-3.5 py-1.5 font-mono text-[11px] font-bold text-emerald-200 transition-colors hover:border-emerald-300 hover:text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-emerald-300 transition-transform duration-500 group-hover:rotate-180" />
                      Flip for PPO ROI
                    </motion.button>
                  </div>
                  <h3 className="mt-3 text-2xl font-bold">Three Plans · {durationMonths} Months</h3>
                  <p className="mt-1 text-sm text-fg-muted">
                    Choose your tier during application; save up to ₹3,000 with one-time payment (+18% GST).
                  </p>

                  <div className="mt-5 space-y-3">
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                      <div>
                        <p className="text-sm font-semibold text-white">Basic Plan</p>
                        <p className="text-xs text-fg-subtle">60 hrs support · 1 project · 1 installment</p>
                      </div>
                      <span className="font-mono text-base font-bold text-white">₹5,000 + GST</span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                      <div>
                        <p className="text-sm font-semibold text-white">Standard Plan</p>
                        <p className="text-xs text-fg-subtle">180 hrs · 2 projects · Email &amp; PPO · 2 inst. (2nd after 3m)</p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-base font-bold text-brand-cyan">₹15,000 + GST</span>
                        <p className="text-[11px] text-emerald-300">₹14,000 + GST one-time</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-brand-cyan/35 bg-brand-cyan/10 p-3.5">
                      <div>
                        <p className="text-sm font-semibold text-white">Premium Plan</p>
                        <p className="text-xs text-fg-subtle">Full hours · Live project · ₹12,000 stipend · 3 inst.</p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-base font-bold text-brand-cyan">₹24,000 + GST</span>
                        <p className="text-[11px] text-emerald-300">₹21,000 + GST one-time</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10">
                  <Button href="/register" className="w-full" size="lg">
                    Register &amp; Book Interaction Slot
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* BACK: Merit PPO Stipend & Full-Time Offer */}
              <div
                style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                className="absolute inset-0 flex h-full flex-col justify-between rounded-3xl border border-emerald-400/40 bg-gradient-to-br from-[#0B2B2B] via-[#0A182E] to-[#050A18] p-6 sm:p-8 text-white shadow-[0_24px_60px_rgba(2,6,23,0.45)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-300">
                      Merit PPO Returns
                    </span>
                    <motion.button
                      type="button"
                      onClick={() => setFlipped(false)}
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.94 }}
                      className="group inline-flex items-center gap-1.5 rounded-full border border-brand-cyan/50 bg-brand/25 px-3.5 py-1.5 font-mono text-[11px] font-bold text-brand-cyan hover:bg-brand/40 hover:text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-rotate-180" />
                      Back to Fee Plan
                    </motion.button>
                  </div>
                  <h3 className="mt-3 text-2xl font-bold">Earn Back + Launch Career</h3>
                  <p className="mt-1 text-sm text-fg-muted">
                    Clear Month-3 review (≥{cutoffScore}/100 &amp; {minAttPct}% attendance) to unlock:
                  </p>

                  <div className="mt-5 space-y-3">
                    <div className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4">
                      <div className="flex items-center gap-3">
                        <IndianRupee className="h-5 w-5 text-emerald-300 shrink-0" />
                        <div>
                          <p className="text-sm font-semibold text-emerald-200">Premium Stipend (Post 3-Month Review)</p>
                          <p className="text-xs text-emerald-200/75">Awarded if 3-month assessment is passed on Premium Plan</p>
                        </div>
                      </div>
                      <span className="font-mono text-lg font-bold text-emerald-300">+₹12,000</span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-brand-cyan/30 bg-brand/15 p-4">
                      <div className="flex items-center gap-3">
                        <Briefcase className="h-5 w-5 text-brand-cyan shrink-0" />
                        <div>
                          <p className="text-sm font-semibold text-white">Full-Time Offer (PPO)</p>
                          <p className="text-xs text-fg-muted">Upon programme completion</p>
                        </div>
                      </div>
                      <span className="font-mono text-base font-bold text-brand-cyan">{ctcLabel}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10">
                  <Button href="/register" className="w-full" size="lg">
                    Start Registration
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Tracks3DSection({
  tracks = [],
  loading = false,
}: {
  tracks?: PublicTrackDTO[];
  loading?: boolean;
}) {
  return (
    <section id="tracks" className="section-navy py-16 sm:py-24 overflow-hidden">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
        <div className="max-w-3xl">
          <span className="eyebrow">Select One or More Tracks</span>
          <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
            {tracks.length > 0 ? `${tracks.length} industry tracks built around real engineering work` : "Industry tracks built around real engineering work"}
          </h2>
          <p className="mt-3 text-base text-fg-muted sm:text-lg">
            Choose one primary track or combine multiple specializations during registration to build a production-grade capstone mentored by PMRG engineers.
          </p>
        </div>

        {loading ? (
          <div className="mt-12 rounded-2xl border border-white/10 bg-[#0A132A]/70 p-8 text-sm text-fg-muted">
            Loading live tracks from PMRG admissions backend...
          </div>
        ) : tracks.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-white/10 bg-[#0A132A]/70 p-8 text-sm text-fg-muted">
            No active tracks are currently published.
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {tracks.map((track, idx) => (
              <Reveal key={track.id} delay={idx * 0.06} className="h-full">
                <Tilt3DCard glowColor={track.glow_color || "rgba(56, 189, 248, 0.35)"} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full border border-brand-cyan/30 bg-brand/20 px-3 py-1 font-mono text-[11px] font-semibold text-brand-cyan">
                        {track.badge || `Track ${String(idx + 1).padStart(2, "0")}`}
                      </span>
                      <Cpu className="h-5 w-5 text-brand-light/70" />
                    </div>

                    <h3 className="mt-5 text-xl font-bold text-white">{track.title}</h3>
                    <p className="mt-1.5 text-sm font-medium text-brand-light">{track.tagline}</p>
                    <p className="mt-3 text-sm leading-relaxed text-fg-muted">{track.description}</p>

                    <div className="mt-5 flex flex-wrap gap-1.5">
                      {(track.tools || []).map((tool) => (
                        <span
                          key={tool}
                          className="rounded-md border border-white/10 bg-white/[0.05] px-2.5 py-1 font-mono text-[11px] text-fg-muted"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 border-t border-white/10 pt-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-fg-subtle">
                      Sample Capstone
                    </p>
                    <p className="mt-1 text-xs font-medium text-white/90">{track.capstone_example}</p>
                    <Link
                      href={`/register?track=${track.slug}`}
                      className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-cyan transition-all hover:gap-2.5"
                    >
                      Select {track.short_title}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </Tilt3DCard>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function RubricAndFoundationSection({ cohort }: { cohort?: PublicCohortDTO | null }) {
  const cutoffScore = cohort?.cutoff_score ?? 0;
  const minAttendance = cohort?.min_attendance_bps !== undefined ? Math.round(cohort.min_attendance_bps / 100) : 0;
  const rubricWeights = DEFAULT_EVALUATIONS;

  return (
    <section className="section-light-grey py-16 sm:py-24">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left: Common Foundation (Light-Mode 3D Depth Cards) */}
          <div className="lg:col-span-6">
            <span className="eyebrow-light">Common Foundation</span>
            <h2 className="mt-3 text-3xl font-bold text-fg-dark sm:text-4xl">
              What every intern masters before specializing
            </h2>
            <p className="mt-3 text-base text-fg-dark-muted">
              Whether you pick AI, Backend, or QA, you learn to ship software the way engineering teams actually work.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {COMMON_FOUNDATION.map((item) => (
                <Tilt3DCard key={item.step} theme="light" maxTilt={7} className="p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-brand">{item.step}</span>
                    <span className="h-2 w-2 rounded-full bg-brand-cyan" />
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-fg-dark">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-fg-dark-muted">
                    {item.description}
                  </p>
                </Tilt3DCard>
              ))}
            </div>
          </div>

          {/* Right: Month-3 Evaluation Rubric (3D Layered Scorecard) */}
          <div className="lg:col-span-6">
            <Tilt3DCard theme="light" maxTilt={5} className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="eyebrow-light">Month-3 Review Rubric</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-mono text-xs font-semibold text-emerald-700 shadow-sm">
                  <Award className="h-3.5 w-3.5" /> PPO Cutoff: {cutoffScore}/100 + {minAttendance}% Att.
                </span>
              </div>
              <h3 className="mt-3 text-2xl font-bold text-fg-dark">
                Transparent 100-Point Scorecard
              </h3>
              <p className="mt-1.5 text-sm text-fg-dark-muted">
                Track your progress across all {rubricWeights.length} weighted pillars during your Month-3 evaluation review.
              </p>

              <div className="mt-6 space-y-4">
                {rubricWeights.map((cat) => {
                  const desc =
                    DEFAULT_EVALUATIONS.find((d) => d.id === cat.id)?.description ||
                    "Evaluated during Month-3 review.";
                  return (
                    <div key={cat.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm font-semibold text-fg-dark">
                        <span>{cat.label}</span>
                        <span className="font-mono text-brand">{cat.weight}%</span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 p-0.5 shadow-inner">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${Math.min(100, cat.weight * 2.5)}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.7, ease: "easeOut" }}
                          className="h-full max-w-full rounded-full bg-gradient-to-r from-brand via-blue-500 to-brand-cyan shadow-sm"
                        />
                      </div>
                      <p className="text-xs text-fg-dark-subtle">{desc}</p>
                    </div>
                  );
                })}
              </div>
            </Tilt3DCard>
          </div>
        </div>
      </div>
    </section>
  );
}

export function InternshipFAQSection({
  faqs = [],
  loading = false,
}: {
  faqs?: PublicFAQDTO[];
  loading?: boolean;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="section-light py-16 sm:py-24">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="eyebrow-light">Questions &amp; Answers</span>
          <h2 className="mt-3 text-3xl font-bold text-fg-dark sm:text-4xl">
            Everything students ask before joining
          </h2>
        </div>

        <div className="mt-10 space-y-3">
          {loading ? (
            <div className="rounded-2xl border border-light-line bg-white p-6 text-center text-sm text-fg-dark-muted">
              Loading FAQs...
            </div>
          ) : faqs.length === 0 ? (
            <div className="rounded-2xl border border-light-line bg-white p-6 text-center text-sm text-fg-dark-muted">
              No FAQs published yet.
            </div>
          ) : (
            faqs.map((faq, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={faq.id}
                  className="overflow-hidden rounded-2xl border border-light-line bg-white shadow-sm transition-colors hover:border-brand/40"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span className="text-base font-bold text-fg-dark sm:text-lg">{faq.question}</span>
                    <ChevronDown
                      className={cn(
                        "h-5 w-5 shrink-0 text-brand transition-transform duration-200",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                      >
                        <div className="border-t border-light-line/60 px-6 pb-5 pt-3 text-sm leading-relaxed text-fg-dark-muted sm:text-base">
                          {faq.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
