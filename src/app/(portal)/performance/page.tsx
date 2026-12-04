"use client";

import { motion } from "framer-motion";
import { Award, Briefcase, CheckCircle2, IndianRupee, Lock, TrendingUp } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function PerformancePage() {
  const { user } = useAuth();
  if (!user) return null;

  const isOnboarded = (user.onboardingStage || "onboarded") === "onboarded";
  if (!isOnboarded) {
    return (
      <div className="rounded-2xl border border-line bg-[#0A132A] p-8 text-center">
        <Lock className="mx-auto h-9 w-9 text-brand-cyan" />
        <h1 className="mt-3 text-xl font-bold text-white">
          Performance &amp; PPO Tracking Locked
        </h1>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-fg-muted">
          Complete Installment 1 and receive your{" "}
          <strong className="text-white">@pmrgsolution.com</strong> company email to unlock live rubric scores and PPO tracking.
        </p>
        <div className="mt-5">
          <Button href="/dashboard" size="md">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const totalScore = user.evaluations.reduce((sum, e) => sum + e.score, 0);
  const meetsCutoff = totalScore >= 70 && user.attendancePercent >= 85;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl border border-line-strong/30 bg-gradient-to-br from-[#0F1D3D] via-[#0A132A] to-[#070E20] p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
              Month-3 Review &amp; PPO Pathway
            </span>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
              Evaluation Scorecard
            </h1>
            <p className="mt-1 text-sm text-fg-muted">
              PPO Shortlist Criteria: ≥ 70/100 overall + ≥ 85% attendance + satisfactory conduct.
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3.5">
            <div>
              <p className="font-mono text-[10px] uppercase text-fg-subtle">Overall Score</p>
              <p className="font-display text-3xl font-bold text-white">
                {totalScore}
                <span className="text-base font-normal text-fg-muted">/100</span>
              </p>
            </div>
            <span
              className={cn(
                "rounded-full border px-3 py-1 font-mono text-xs font-bold",
                meetsCutoff
                  ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-300"
                  : "border-amber-400/40 bg-amber-500/20 text-amber-300"
              )}
            >
              {meetsCutoff ? "PPO Shortlisted" : "In Progress"}
            </span>
          </div>
        </div>
      </div>

      {/* 5 Weighted Rubric Bars */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-5">
        <h2 className="text-lg font-bold text-white">100-Point Rubric Breakdown</h2>

        <div className="space-y-4">
          {user.evaluations.map((cat) => {
            const pct = Math.round((cat.score / cat.weight) * 100);
            return (
              <div
                key={cat.id}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-white">{cat.label}</p>
                    <p className="text-xs text-fg-muted">{cat.description}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-base font-bold text-brand-cyan">
                      {cat.score} / {cat.weight}
                    </span>
                    <p className="font-mono text-[10px] text-fg-subtle">Weight: {cat.weight}%</p>
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                    className="h-full rounded-full bg-gradient-to-r from-brand to-brand-cyan"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Pathways & Full-Time Offer */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div
          className={cn(
            "rounded-2xl border p-6",
            user.pathway === "ppo"
              ? "border-emerald-400/40 bg-emerald-500/10"
              : "border-line bg-[#0A132A]"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold uppercase text-emerald-300">
              PPO Pathway (Months 4–6)
            </span>
            <IndianRupee className="h-5 w-5 text-emerald-300" />
          </div>
          <h3 className="mt-2 text-xl font-bold text-white">₹12,000 / month Stipend</h3>
          <p className="mt-2 text-sm text-fg-muted">
            Selected interns work on supervised live PMRG projects under a written offer with monthly mentor reviews.
          </p>
          <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {user.pathway === "ppo"
              ? "Active — Live Project Assigned"
              : "Unlocks upon clearing Month-3 review (≥70/100)"}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold uppercase text-brand-cyan">
              Full-Time Employment (PPO)
            </span>
            <Briefcase className="h-5 w-5 text-brand-cyan" />
          </div>
          <h3 className="mt-2 text-xl font-bold text-white">₹3–4 LPA Indicative CTC</h3>
          <p className="mt-2 text-sm text-fg-muted">
            Offered upon successful completion of Months 4–6 live projects and semester requirements, subject to final evaluation &amp; role fit.
          </p>
          <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-brand-light">
            <TrendingUp className="h-4 w-4" />
            Status: {user.ppoStatus === "shortlisted" ? "PPO Track Active" : "Under Evaluation"}
          </div>
        </div>
      </div>
    </div>
  );
}
