"use client";

import { useState } from "react";
import { CheckCircle2, Plus, Save, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import type { TechnicalTrackId } from "@/types/internship";
import { cn } from "@/lib/utils";

type SettingsTab = "pricing" | "rubric" | "tracks" | "faqs";

export default function AdminSettingsPage() {
  const { adminConfig, updateAdminConfig } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>("pricing");
  const [saved, setSaved] = useState(false);

  const [cohortName, setCohortName] = useState(adminConfig.cohortName);
  const [registrationOpen, setRegistrationOpen] = useState(adminConfig.registrationOpen);
  const [maxSeats, setMaxSeats] = useState(adminConfig.maxSeats);
  const [monthlyFee, setMonthlyFee] = useState(adminConfig.monthlyFee);
  const [ppoStipend, setPpoStipend] = useState(adminConfig.ppoStipend);
  const [indicativeCtc, setIndicativeCtc] = useState(adminConfig.indicativeCtc);
  const [installment2DueMonth, setInstallment2DueMonth] = useState(
    adminConfig.installment2DueMonth
  );
  const [couponCode, setCouponCode] = useState(adminConfig.couponCode);
  const [couponDiscountPercent, setCouponDiscountPercent] = useState(
    adminConfig.couponDiscountPercent
  );
  const [cutoffScore, setCutoffScore] = useState(adminConfig.cutoffScore);
  const [minAttendance, setMinAttendance] = useState(adminConfig.minAttendance);
  const [weeklyEffortTarget, setWeeklyEffortTarget] = useState(adminConfig.weeklyEffortTarget);
  const [rubricWeights, setRubricWeights] = useState(adminConfig.rubricWeights);
  const [tracks, setTracks] = useState(adminConfig.tracks);
  const [faqs, setFaqs] = useState(adminConfig.faqs);

  const totalWeight = rubricWeights.reduce((sum, r) => sum + Number(r.weight || 0), 0);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    updateAdminConfig({
      cohortName,
      registrationOpen,
      maxSeats: Number(maxSeats),
      monthlyFee: Number(monthlyFee),
      ppoStipend: Number(ppoStipend),
      indicativeCtc,
      installment2DueMonth: Number(installment2DueMonth),
      couponCode,
      couponDiscountPercent: Number(couponDiscountPercent),
      cutoffScore: Number(cutoffScore),
      minAttendance: Number(minAttendance),
      weeklyEffortTarget,
      rubricWeights,
      tracks,
      faqs,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-[#0A132A] p-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Programme Configuration
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white">
            Pricing, Cohort, Rubric &amp; Tracks
          </h1>
        </div>
        <Button type="submit" size="md" className="w-full sm:w-auto">
          {saved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saved ? "Configuration Saved!" : "Save All Settings"}
        </Button>
      </div>

      {/* 4 Clean Sub-Tabs */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-[#0A132A] p-1.5 sm:grid-cols-4">
        {(
          [
            { id: "pricing", label: "Pricing & Cohort" },
            { id: "rubric", label: "Rubric & Cutoffs" },
            { id: "tracks", label: `Tracks (${tracks.length})` },
            { id: "faqs", label: `FAQs (${faqs.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "rounded-xl px-3 py-2.5 text-xs font-bold transition-all",
              activeTab === tab.id
                ? "bg-brand text-white shadow"
                : "text-fg-muted hover:text-white"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Cohort, Pricing & Coupon */}
      {activeTab === "pricing" && (
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
        <h2 className="text-base font-bold text-white">Cohort, Pricing &amp; Installment Rules</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">Active Cohort Name</label>
            <input
              type="text"
              value={cohortName}
              onChange={(e) => setCohortName(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">Max Cohort Seats</label>
            <input
              type="number"
              value={maxSeats}
              onChange={(e) => setMaxSeats(Number(e.target.value))}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5">
            <div>
              <p className="text-xs font-semibold text-white">Registration Open</p>
              <p className="text-[11px] text-fg-muted">Allow new students</p>
            </div>
            <input
              type="checkbox"
              checked={registrationOpen}
              onChange={(e) => setRegistrationOpen(e.target.checked)}
              className="h-5 w-5 accent-brand"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">
              Monthly Fee (₹)
            </label>
            <input
              type="number"
              value={monthlyFee}
              onChange={(e) => setMonthlyFee(Number(e.target.value))}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">
              PPO Stipend M4–6 (₹/mo)
            </label>
            <input
              type="number"
              value={ppoStipend}
              onChange={(e) => setPpoStipend(Number(e.target.value))}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">
              Indicative Full-Time CTC
            </label>
            <input
              type="text"
              value={indicativeCtc}
              onChange={(e) => setIndicativeCtc(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">
              Installment 2 Due Trigger (Month)
            </label>
            <select
              value={installment2DueMonth}
              onChange={(e) => setInstallment2DueMonth(Number(e.target.value))}
              className="w-full rounded-xl border border-white/15 bg-[#0F1B38] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            >
              <option value={2}>Month 2</option>
              <option value={3}>Month 3</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">
              Partner / Coupon Code
            </label>
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">
              Coupon Discount (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={couponDiscountPercent}
              onChange={(e) => setCouponDiscountPercent(Number(e.target.value))}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>
        </div>
      </div>
      )}

      {/* Evaluation Cutoffs & Editable Rubric Weights */}
      {activeTab === "rubric" && (
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white">Month-3 Rubric Weights</h2>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "font-mono text-xs font-bold",
                  totalWeight === 100 ? "text-emerald-300" : "text-amber-300"
                )}
              >
                Total: {totalWeight}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setRubricWeights((prev) => [
                    ...prev,
                    { id: `cat-${Date.now()}`, label: "New Rubric Category", weight: 0 },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-full border border-brand-cyan/40 bg-brand/20 px-2.5 py-1 text-[10px] font-bold text-brand-cyan hover:bg-brand/30"
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {rubricWeights.map((cat, idx) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
              >
                <input
                  type="text"
                  value={cat.label}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRubricWeights((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, label: val } : item))
                    );
                  }}
                  className="flex-1 min-w-0 rounded-lg bg-transparent px-2 py-1 text-xs font-medium text-white focus:bg-[#0F1B38] focus:outline-none"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={cat.weight}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setRubricWeights((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, weight: val } : item))
                      );
                    }}
                    className="w-14 rounded-lg border border-white/15 bg-[#0F1B38] px-2 py-1 text-right font-mono text-xs font-bold text-brand-cyan focus:outline-none"
                  />
                  <span className="text-xs text-fg-subtle">%</span>
                  {rubricWeights.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setRubricWeights((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold text-fg-muted mb-1">
                PPO Cutoff (/100)
              </label>
              <input
                type="number"
                value={cutoffScore}
                onChange={(e) => setCutoffScore(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-brand-cyan focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-fg-muted mb-1">
                Min Attendance (%)
              </label>
              <input
                type="number"
                value={minAttendance}
                onChange={(e) => setMinAttendance(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-brand-cyan focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-fg-muted mb-1">
                Weekly Effort
              </label>
              <input
                type="text"
                value={weeklyEffortTarget}
                onChange={(e) => setWeeklyEffortTarget(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-brand-cyan focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

        {/* Editable Technical Tracks */}
        {activeTab === "tracks" && (
        <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Editable Technical Tracks</h2>
            <button
              type="button"
              onClick={() =>
                setTracks((prev) => [
                  ...prev,
                  {
                    id: `track-${Date.now()}` as TechnicalTrackId,
                    title: "New Specialization Track",
                    shortTitle: "New Track",
                    badge: `Track 0${prev.length + 1}`,
                    tagline: "Describe the core focus & tools.",
                    description: "Custom track configured by PMRG Admin.",
                    tools: ["Python", "APIs"],
                    capstoneExample: "Industry Capstone Project",
                    accentGradient: "from-blue-500/20 via-cyan-400/10 to-transparent",
                    glowColor: "rgba(56, 189, 248, 0.35)",
                  },
                ])
              }
              className="inline-flex items-center gap-1 rounded-full border border-brand-cyan/40 bg-brand/20 px-3 py-1 text-[11px] font-bold text-brand-cyan hover:bg-brand/30"
            >
              <Plus className="h-3.5 w-3.5" /> Add Track
            </button>
          </div>
          <div className="space-y-3">
            {tracks.map((t, idx) => (
              <div
                key={t.id}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={t.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTracks((prev) =>
                        prev.map((tr, i) => (i === idx ? { ...tr, title: val } : tr))
                      );
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0F1B38] px-3 py-1.5 text-xs font-bold text-white focus:border-brand-cyan focus:outline-none"
                  />
                  <span className="shrink-0 font-mono text-[10px] text-brand-cyan">{t.badge}</span>
                  {tracks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setTracks((prev) => prev.filter((_, i) => i !== idx))}
                      title="Remove track"
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={t.tagline}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTracks((prev) =>
                      prev.map((tr, i) => (i === idx ? { ...tr, tagline: val } : tr))
                    );
                  }}
                  className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-1.5 text-[11px] text-fg-muted focus:border-brand-cyan focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
        )}

      {/* Editable FAQs */}
      {activeTab === "faqs" && (
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Internship FAQs (Add / Edit / Delete)</h2>
            <p className="text-xs text-fg-muted">Updates the Q&amp;A section on /internship.</p>
          </div>
          <button
            type="button"
            onClick={() =>
              setFaqs((prev) => [
                ...prev,
                { q: "New Frequently Asked Question?", a: "Answer details here." },
              ])
            }
            className="inline-flex items-center gap-1 rounded-full border border-brand-cyan/40 bg-brand/20 px-3 py-1.5 text-xs font-bold text-brand-cyan hover:bg-brand/30"
          >
            <Plus className="h-3.5 w-3.5" /> Add FAQ
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={faq.q}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFaqs((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, q: val } : item))
                    );
                  }}
                  className="w-full rounded-lg border border-white/10 bg-[#0F1B38] px-3 py-1.5 text-xs font-bold text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                  title="Delete FAQ"
                  className="text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.a}
                onChange={(e) => {
                  const val = e.target.value;
                  setFaqs((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, a: val } : item))
                  );
                }}
                className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-1.5 text-[11px] text-fg-muted focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>
      )}
    </form>
  );
}
