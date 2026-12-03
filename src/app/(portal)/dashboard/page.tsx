"use client";

import Link from "next/link";
import {
  ArrowRight,
  Award,
  BellRing,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  FolderGit2,
  Lock,
  MailCheck,
  TrendingUp,
  UserCheck,
  Video,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { TECHNICAL_TRACKS } from "@/lib/internship-data";
import { InternIDCard3D } from "@/components/internship/InternIDCard3D";
import { cn } from "@/lib/utils";

const JOURNEY_MONTHS = [
  { month: 1, title: "Induction & Foundation" },
  { month: 2, title: "Track + Fee 2 Due" },
  { month: 3, title: "Capstone & PPO Review" },
  { month: 4, title: "Live Project / OJT" },
  { month: 5, title: "Sprint Delivery" },
  { month: 6, title: "Final Eval & PPO" },
];

export default function DashboardPage() {
  const { user, toggleMilestone, markInteractionCompleted } = useAuth();
  if (!user) return null;

  const totalScore = user.evaluations.reduce((sum, item) => sum + item.score, 0);
  const trackObj = TECHNICAL_TRACKS.find((t) => t.id === user.track);
  const installment1 = user.installments.find((i) => i.id === "m1-3");
  const installment2 = user.installments.find((i) => i.id === "m4-6");

  return (
    <div className="space-y-6">
      {/* Interview / Interaction Notification Banner (Post-Registration) */}
      {user.bookedSlot && installment1?.status !== "paid" && (
        <div className="rounded-2xl border border-brand-cyan/45 bg-gradient-to-r from-brand/25 via-[#0F214D] to-[#0A132A] p-5 sm:p-6 shadow-lg">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-cyan/40 bg-brand-cyan/20 text-brand-cyan">
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-brand-cyan">
                    Profile Progress Notification
                  </span>
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                    {user.interactionStatus === "completed"
                      ? "Interaction Completed"
                      : "1-Hour Slot Confirmed"}
                  </span>
                </div>
                <h2 className="mt-1 text-base font-bold text-white sm:text-lg">
                  PMRG Interaction: {user.bookedSlot.dayLabel}, {user.bookedSlot.dateLabel} ·{" "}
                  <span className="text-brand-cyan">{user.bookedSlot.timeRange}</span>
                </h2>
                <p className="mt-0.5 text-xs text-fg-muted">
                  Resume (<strong className="text-white">{user.resumeName || "Uploaded"}</strong>) is attached. After your interaction, pay Installment 1 (₹12,000) to begin Month 1.
                </p>

                {/* Meeting Link & Email Notification Status */}
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  {user.meetingLink ? (
                    <>
                      <a
                        href={user.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Join 1-Hour Meeting
                      </a>
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                        <MailCheck className="h-3.5 w-3.5" />
                        Link sent to {user.email}
                      </span>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11px] text-fg-muted">
                      <Video className="h-3.5 w-3.5 text-brand-cyan" />
                      Meeting link pending from PMRG Admin (you&apos;ll also receive an email)
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {user.interactionStatus === "slot-selected" && (
                <button
                  type="button"
                  onClick={markInteractionCompleted}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15"
                >
                  <CalendarCheck className="h-3.5 w-3.5 text-emerald-300" />
                  Mark Interaction Done
                </button>
              )}
              <Link
                href="/payments"
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:-translate-y-0.5 transition-transform"
              >
                <CreditCard className="h-3.5 w-3.5" />
                Pay ₹12,000 (Installment 1)
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
      {/* Welcome & 6-Month Journey Stepper */}
      <div className="rounded-2xl border border-line-strong/30 bg-gradient-to-br from-[#0F1D3D] via-[#0A132A] to-[#070E20] p-6 sm:p-7 shadow-xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
              {user.cohort} · {trackObj?.title}
            </span>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
              Welcome, {user.fullName}
            </h1>
            <p className="mt-1 text-sm text-fg-muted">
              {user.college} · {user.degree}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {installment2?.status === "due" && (
              <Link
                href="/payments"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
              >
                <CreditCard className="h-3.5 w-3.5" />
                Installment 2 Due (₹12,000)
              </Link>
            )}
            <Link
              href="/performance"
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-cyan/40 bg-brand/20 px-4 py-2 text-xs font-bold text-brand-cyan hover:bg-brand/30"
            >
              View Scorecard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* 6-Month Stepper */}
        <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {JOURNEY_MONTHS.map((step) => {
            const done = user.currentMonth > step.month;
            const current = user.currentMonth === step.month;
            return (
              <div
                key={step.month}
                className={cn(
                  "rounded-xl border p-3 transition-all",
                  current
                    ? "border-brand-cyan bg-brand/25 shadow-md shadow-brand/20"
                    : done
                    ? "border-emerald-400/35 bg-emerald-500/10"
                    : "border-white/10 bg-white/[0.03]"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase text-fg-subtle">
                    Month 0{step.month}
                  </span>
                  {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                  {current && (
                    <span className="h-2 w-2 rounded-full bg-brand-cyan animate-pulse" />
                  )}
                </div>
                <p className="mt-1.5 text-xs font-semibold text-white">{step.title}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-line bg-[#0A132A] p-5">
          <div className="flex items-center justify-between text-fg-subtle">
            <span className="font-mono text-[11px] uppercase">Attendance</span>
            <UserCheck className="h-4 w-4 text-brand-cyan" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">
            {user.attendancePercent}%
          </p>
          <p className="mt-1 text-xs text-emerald-400">Target ≥ 85% for PPO shortlist</p>
        </div>

        <div className="rounded-2xl border border-line bg-[#0A132A] p-5">
          <div className="flex items-center justify-between text-fg-subtle">
            <span className="font-mono text-[11px] uppercase">Weekly Effort</span>
            <Clock className="h-4 w-4 text-brand-light" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">
            {user.weeklyHoursLogged} hrs
          </p>
          <p className="mt-1 text-xs text-fg-muted">Target: 20–25 hrs / week</p>
        </div>

        <div className="rounded-2xl border border-line bg-[#0A132A] p-5">
          <div className="flex items-center justify-between text-fg-subtle">
            <span className="font-mono text-[11px] uppercase">Month-3 Score</span>
            <Award className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">{totalScore}/100</p>
          <p className="mt-1 text-xs text-emerald-400">
            {totalScore >= 70 ? "Above 70/100 PPO cutoff" : "70/100 required for PPO"}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-[#0A132A] p-5">
          <div className="flex items-center justify-between text-fg-subtle">
            <span className="font-mono text-[11px] uppercase">Active Pathway</span>
            <TrendingUp className="h-4 w-4 text-brand-cyan" />
          </div>
          <p className="mt-2 font-display text-xl font-bold text-white">
            {user.pathway === "ppo"
              ? "PPO Pathway"
              : user.pathway === "improvement"
              ? "Improvement / OJT"
              : "Month 1–3 Core"}
          </p>
          <p className="mt-1 text-xs text-brand-cyan">
            {user.pathway === "ppo" ? "₹12,000/mo stipend active" : "Evaluated at Month 3"}
          </p>
        </div>
      </div>

      {/* Milestones & Capstone */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-line bg-[#0A132A] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Learning &amp; Sprint Milestones</h2>
            <span className="font-mono text-[11px] text-fg-subtle">Click to toggle</span>
          </div>

          <div className="mt-4 space-y-3">
            {user.milestones.map((m) => {
              const isDone = m.status === "completed";
              const isLocked = m.status === "locked";
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => toggleMilestone(m.id)}
                  className={cn(
                    "flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-all",
                    isDone
                      ? "border-emerald-400/30 bg-emerald-500/10"
                      : isLocked
                      ? "border-white/5 bg-white/[0.02] opacity-60 cursor-not-allowed"
                      : "border-brand-cyan/30 bg-brand/10 hover:border-brand-cyan/60"
                  )}
                >
                  <div className="mt-0.5 shrink-0">
                    {isDone ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : isLocked ? (
                      <Lock className="h-5 w-5 text-fg-subtle" />
                    ) : (
                      <span className="block h-5 w-5 rounded-full border-2 border-brand-cyan" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-white">{m.title}</p>
                    <p className="mt-0.5 text-xs text-fg-muted">{m.subtitle}</p>
                  </div>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-fg-muted">
                    {m.status}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mentor, Capstone & 3D Intern ID Card */}
        <div className="lg:col-span-5 space-y-6">
          <InternIDCard3D user={user} />

          <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
            <div className="flex items-center gap-2 text-brand-cyan">
              <FolderGit2 className="h-5 w-5" />
              <h2 className="text-lg font-bold text-white">Capstone &amp; Mentor</h2>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="font-mono text-[10px] uppercase text-fg-subtle">Assigned Mentor</p>
                <p className="mt-1 font-semibold text-white">{user.mentorName}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="font-mono text-[10px] uppercase text-fg-subtle">Capstone Project</p>
                <p className="mt-1 font-semibold text-white">{user.capstoneTitle}</p>
                {user.capstoneRepo && (
                  <a
                    href={user.capstoneRepo}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block text-xs font-medium text-brand-cyan hover:underline"
                  >
                    Open GitHub Repository →
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
