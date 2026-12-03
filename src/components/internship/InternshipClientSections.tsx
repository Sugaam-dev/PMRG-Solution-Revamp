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
  INTERNSHIP_FAQS,
  TECHNICAL_TRACKS,
} from "@/lib/internship-data";
import { cn } from "@/lib/utils";

const TIMELINE_NODES = [
  { id: "m1", step: "M1", label: "Induction & Foundation", targetPhase: "m1-3" as const },
  { id: "m2", step: "M2", label: "Track + Installment 2", targetPhase: "m1-3" as const },
  { id: "m3", step: "M3", label: "Capstone & 100-Pt Review", targetPhase: "m1-3" as const },
  { id: "m4", step: "M4–6", label: "PPO Stipend / OJT", targetPhase: "m4-6" as const },
];

export function JourneyAndFeeSection() {
  const [phase, setPhase] = useState<"m1-3" | "m4-6">("m1-3");
  const [flipped, setFlipped] = useState(false);

  return (
    <section className="section-light py-16 sm:py-24">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="eyebrow-light">6-Month Hybrid Structure</span>
            <h2 className="mt-3 text-3xl font-bold text-fg-dark sm:text-4xl lg:text-5xl">
              Learn first. Prove it in Month 3.{" "}
              <span className="text-brand">Earn &amp; grow in Months 4–6.</span>
            </h2>
          </div>

          {/* Interactive Phase Switcher */}
          <div className="inline-flex rounded-full border border-light-line bg-white p-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => setPhase("m1-3")}
              className={cn(
                "rounded-full px-5 py-2.5 text-xs font-bold transition-all sm:text-sm",
                phase === "m1-3"
                  ? "bg-brand text-white shadow-md shadow-brand/25"
                  : "text-fg-dark-muted hover:text-fg-dark"
              )}
            >
              Months 1–3 · Foundation
            </button>
            <button
              type="button"
              onClick={() => setPhase("m4-6")}
              className={cn(
                "rounded-full px-5 py-2.5 text-xs font-bold transition-all sm:text-sm",
                phase === "m4-6"
                  ? "bg-brand text-white shadow-md shadow-brand/25"
                  : "text-fg-dark-muted hover:text-fg-dark"
              )}
            >
              Months 4–6 · PPO / OJT
            </button>
          </div>
        </div>

        {/* 3D Perspective 6-Month Milestone Rail */}
        <div
          style={{ perspective: 1200 }}
          className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          {TIMELINE_NODES.map((node) => {
            const active = phase === node.targetPhase;
            return (
              <motion.button
                key={node.id}
                type="button"
                onClick={() => setPhase(node.targetPhase)}
                whileHover={{ y: -4, rotateX: 6, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                style={{ transformStyle: "preserve-3d" }}
                className={cn(
                  "rounded-2xl border p-4 text-left transition-all",
                  active
                    ? "border-brand bg-white shadow-[0_12px_28px_rgba(37,99,235,0.14)]"
                    : "border-light-line bg-white/70 hover:border-brand/40"
                )}
              >
                <span
                  style={{ transform: "translateZ(14px)" }}
                  className={cn(
                    "inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase",
                    active ? "bg-brand text-white" : "bg-blue-50 text-brand"
                  )}
                >
                  {node.step}
                </span>
                <p
                  style={{ transform: "translateZ(10px)" }}
                  className="mt-2 text-xs font-bold text-fg-dark sm:text-sm"
                >
                  {node.label}
                </p>
              </motion.button>
            );
          })}
        </div>

        {/* Phase Details + 3D Flip Student Pass */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {phase === "m1-3" ? (
                <motion.div
                  key="m1-3"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="h-full rounded-2xl border border-light-line bg-white p-6 sm:p-8 shadow-card-light"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-50 px-3 py-1 font-mono text-xs font-semibold text-brand">
                      PHASE 01 · MONTHS 1 TO 3
                    </span>
                    <span className="flex items-center gap-1.5 text-xs font-medium text-fg-dark-subtle">
                      <Clock className="h-3.5 w-3.5 text-brand" /> 20–25 hrs/week · Hybrid
                    </span>
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-fg-dark sm:text-3xl">
                    Learn, Practise, Demonstrate
                  </h3>
                  <p className="mt-2 text-base text-fg-dark-muted">
                    Corporate induction, real-world engineering workflows, your chosen technical track, and an integrated capstone project.
                  </p>
                  <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      "Git, REST APIs, SDLC & Agile sprints",
                      "Deep-dive in 1 of 4 Technical Tracks",
                      "Reviewed assignments & code/test PRs",
                      "Month-3 Capstone Demo & 100-pt Scorecard",
                    ].map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 rounded-xl border border-light-line/70 bg-light-bg p-3.5 text-sm font-medium text-fg-dark"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ) : (
                <motion.div
                  key="m4-6"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="h-full rounded-2xl border border-light-line bg-white p-6 sm:p-8 shadow-card-light"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-700">
                      PHASE 02 · MONTHS 4 TO 6
                    </span>
                    <span className="text-xs font-medium text-fg-dark-subtle">
                      Two Merit-Based Pathways
                    </span>
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-fg-dark sm:text-3xl">
                    Live Project Stipend or Guided Improvement
                  </h3>

                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                        PPO Pathway (≥ 70/100 &amp; 85% Att.)
                      </p>
                      <p className="mt-2 text-2xl font-bold text-slate-900">₹12,000 / month</p>
                      <p className="mt-1.5 text-sm text-slate-700">
                        Work on supervised live PMRG projects under a written offer. Indicative full-time offer: <strong>₹3–4 LPA</strong> after completion.
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5">
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand">
                        Improvement Pathway
                      </p>
                      <p className="mt-2 text-xl font-bold text-slate-900">Another Fair Shot</p>
                      <p className="mt-1.5 text-sm text-slate-700">
                        Targeted retraining, mentor reviews, and supervised OJT. Reassessments in Months 5 &amp; 6 can still unlock a PPO.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 3D Flip Student Programme Pass (Fee Plan <-> PPO ROI) */}
          <div className="lg:col-span-5" style={{ perspective: 1400 }}>
            <motion.div
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 22 }}
              style={{ transformStyle: "preserve-3d" }}
              className="relative min-h-[390px] w-full"
            >
              {/* FRONT: Fee & Installment Plan */}
              <div
                style={{ backfaceVisibility: "hidden" }}
                className="flex h-full flex-col justify-between rounded-2xl border border-line-strong/40 bg-gradient-to-br from-[#0F1E42] via-[#0A132A] to-[#050A18] p-6 sm:p-8 text-white shadow-[0_24px_60px_rgba(2,6,23,0.45)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-[0.2em] text-brand-cyan">
                      Fee &amp; Installment Pass
                    </span>
                    <button
                      type="button"
                      onClick={() => setFlipped(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-brand-cyan/40 bg-brand/25 px-3 py-1 font-mono text-[11px] font-semibold text-brand-cyan transition-colors hover:bg-brand/40"
                    >
                      <RefreshCw className="h-3 w-3" /> Flip for PPO ROI
                    </button>
                  </div>
                  <h3 className="mt-3 text-2xl font-bold">₹4,000 / month · 2 Blocks</h3>
                  <p className="mt-1 text-sm text-fg-muted">
                    Open to all colleges. Pay Installment 1 after your interaction slot.
                  </p>

                  <div className="mt-5 space-y-3">
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] p-4">
                      <div>
                        <p className="text-sm font-semibold text-white">Installment 1 (Months 1–3)</p>
                        <p className="text-xs text-fg-subtle">After PMRG Interaction (3 × ₹4,000)</p>
                      </div>
                      <span className="font-mono text-lg font-bold text-brand-cyan">₹12,000</span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] p-4">
                      <div>
                        <p className="text-sm font-semibold text-white">Installment 2 (Months 4–6)</p>
                        <p className="text-xs text-fg-subtle">Due in Month 2 (3 × ₹4,000)</p>
                      </div>
                      <span className="font-mono text-lg font-bold text-white">₹12,000</span>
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
                className="absolute inset-0 flex h-full flex-col justify-between rounded-2xl border border-emerald-400/40 bg-gradient-to-br from-[#0B2B2B] via-[#0A182E] to-[#050A18] p-6 sm:p-8 text-white shadow-[0_24px_60px_rgba(2,6,23,0.45)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-300">
                      Merit PPO Returns
                    </span>
                    <button
                      type="button"
                      onClick={() => setFlipped(false)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-mono text-[11px] font-semibold text-white hover:bg-white/20"
                    >
                      <RefreshCw className="h-3 w-3" /> Back to Fee Plan
                    </button>
                  </div>
                  <h3 className="mt-3 text-2xl font-bold">Earn Back + Launch Career</h3>
                  <p className="mt-1 text-sm text-fg-muted">
                    Clear Month-3 review (≥70/100 &amp; 85% attendance) to unlock:
                  </p>

                  <div className="mt-5 space-y-3">
                    <div className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4">
                      <div className="flex items-center gap-3">
                        <IndianRupee className="h-5 w-5 text-emerald-300 shrink-0" />
                        <div>
                          <p className="text-sm font-semibold text-emerald-200">PPO Stipend (M4–6)</p>
                          <p className="text-xs text-emerald-200/75">3 months × ₹12,000/mo</p>
                        </div>
                      </div>
                      <span className="font-mono text-lg font-bold text-emerald-300">+₹36,000</span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-brand-cyan/30 bg-brand/15 p-4">
                      <div className="flex items-center gap-3">
                        <Briefcase className="h-5 w-5 text-brand-cyan shrink-0" />
                        <div>
                          <p className="text-sm font-semibold text-white">Full-Time Offer (PPO)</p>
                          <p className="text-xs text-fg-muted">Upon programme completion</p>
                        </div>
                      </div>
                      <span className="font-mono text-base font-bold text-brand-cyan">₹3–4 LPA</span>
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

export function Tracks3DSection() {
  return (
    <section id="tracks" className="section-navy py-16 sm:py-24 overflow-hidden">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
        <div className="max-w-3xl">
          <span className="eyebrow">Choose One Primary Track</span>
          <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
            Four industry tracks built around real engineering work
          </h2>
          <p className="mt-3 text-base text-fg-muted sm:text-lg">
            Select your specialization and build a production-grade capstone mentored by PMRG engineers.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {TECHNICAL_TRACKS.map((track, idx) => (
            <Reveal key={track.id} delay={idx * 0.06} className="h-full">
              <Tilt3DCard glowColor={track.glowColor} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full border border-brand-cyan/30 bg-brand/20 px-3 py-1 font-mono text-[11px] font-semibold text-brand-cyan">
                      {track.badge}
                    </span>
                    <Cpu className="h-5 w-5 text-brand-light/70" />
                  </div>

                  <h3 className="mt-5 text-xl font-bold text-white">{track.title}</h3>
                  <p className="mt-1.5 text-sm font-medium text-brand-light">{track.tagline}</p>
                  <p className="mt-3 text-sm leading-relaxed text-fg-muted">{track.description}</p>

                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {track.tools.map((tool) => (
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
                  <p className="mt-1 text-xs font-medium text-white/90">{track.capstoneExample}</p>
                  <Link
                    href={`/register?track=${track.id}`}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-cyan transition-all hover:gap-2.5"
                  >
                    Select {track.shortTitle}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </Tilt3DCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function RubricAndFoundationSection() {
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
                  <Award className="h-3.5 w-3.5" /> PPO Cutoff: 70/100 + 85% Att.
                </span>
              </div>
              <h3 className="mt-3 text-2xl font-bold text-fg-dark">
                Transparent 100-Point Scorecard
              </h3>
              <p className="mt-1.5 text-sm text-fg-dark-muted">
                Track your live score across all 5 weighted pillars inside your Intern Portal.
              </p>

              <div className="mt-6 space-y-4">
                {DEFAULT_EVALUATIONS.map((cat) => (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm font-semibold text-fg-dark">
                      <span>{cat.label}</span>
                      <span className="font-mono text-brand">{cat.weight}%</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 p-0.5 shadow-inner">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${cat.weight * 2.5}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7, ease: "easeOut" }}
                        className="h-full max-w-full rounded-full bg-gradient-to-r from-brand via-blue-500 to-brand-cyan shadow-sm"
                      />
                    </div>
                    <p className="text-xs text-fg-dark-subtle">{cat.description}</p>
                  </div>
                ))}
              </div>
            </Tilt3DCard>
          </div>
        </div>
      </div>
    </section>
  );
}

export function InternshipFAQSection() {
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
          {INTERNSHIP_FAQS.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={faq.q}
                className="overflow-hidden rounded-2xl border border-light-line bg-white shadow-sm transition-colors hover:border-brand/40"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                >
                  <span className="text-base font-bold text-fg-dark sm:text-lg">{faq.q}</span>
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
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
