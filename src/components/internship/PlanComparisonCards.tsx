"use client";

import { useState } from "react";
import { ArrowRight, Check, CreditCard, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Tilt3DCard } from "@/components/internship/Tilt3DCard";
import { calculateFeeWithGST, money } from "@/lib/payments";
import {
  DEFAULT_INTERNSHIP_PLANS,
  formatRupeesWhole,
  getPlanBenefits,
  getPlanByCode,
  getPlanInstallmentBasePaise,
  getPlanSupportLabel,
  getPlanTotalBasePaise,
  normalizePaymentMode,
  type InternshipPlanCode,
  type PaymentMode,
  type PublicPlanDTO,
} from "@/lib/plans";
import { cn } from "@/lib/utils";

type PlanComparisonCardsProps = {
  mode: "showcase" | "selector" | "compact";
  plans?: PublicPlanDTO[];
  selectedPlan?: InternshipPlanCode;
  paymentMode?: PaymentMode;
  onSelectPlan?: (plan: InternshipPlanCode, paymentMode: PaymentMode) => void;
  onChangePaymentMode?: (paymentMode: PaymentMode) => void;
  disabled?: boolean;
  className?: string;
};

export function PlanComparisonCards({
  mode,
  plans,
  selectedPlan = "standard",
  paymentMode = "installments",
  onSelectPlan,
  onChangePaymentMode,
  disabled = false,
  className,
}: PlanComparisonCardsProps) {
  const activePlans = (plans && plans.length > 0 ? plans : DEFAULT_INTERNSHIP_PLANS)
    .filter((p) => p.is_active)
    .sort((a, b) => a.display_order - b.display_order);

  const [showcaseMode, setShowcaseMode] = useState<PaymentMode>("installments");

  if (mode === "compact") {
    const plan = getPlanByCode(activePlans, selectedPlan);
    const effectiveMode = normalizePaymentMode(plan.code, paymentMode);
    const totalBasePaise = getPlanTotalBasePaise(plan, effectiveMode);
    const perInstallmentBasePaise = getPlanInstallmentBasePaise(plan, effectiveMode);
    const totalGst = calculateFeeWithGST(totalBasePaise);
    const instGst = calculateFeeWithGST(perInstallmentBasePaise);
    const benefits = getPlanBenefits(plan);

    return (
      <div
        className={cn(
          "rounded-2xl border border-brand-cyan/25 bg-[#0A132A]/85 p-5 text-white shadow-soft",
          className
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-cyan/35 bg-brand-cyan/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-brand-cyan">
                {plan.code === "premium" && <Sparkles className="h-3 w-3" />}
                {plan.name}
              </span>
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-fg-muted">
                {plan.installment_count <= 1 || effectiveMode === "one_time"
                  ? "One-Time Full Payment"
                  : `${plan.installment_count} Installments`}
              </span>
            </div>
            <p className="mt-2 text-xs text-fg-muted">{plan.tagline}</p>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-white">
              {formatRupeesWhole(totalBasePaise)}{" "}
              <span className="text-xs font-medium text-brand-cyan">+ 18% GST</span>
            </p>
            <p className="text-[11px] text-fg-muted">
              Total incl. GST: {money(totalGst.totalPaise)}
              {effectiveMode === "installments" && plan.installment_count > 1
                ? ` · ${money(instGst.totalPaise)} / installment`
                : ""}
            </p>
          </div>
        </div>

        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((b) => (
            <li key={b.label} className="flex items-start gap-2 text-xs">
              {b.included ? (
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
                  <Check className="h-2.5 w-2.5" strokeWidth={2.75} />
                </span>
              ) : (
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-rose-500/10 text-rose-400/75">
                  <X className="h-2.5 w-2.5" strokeWidth={2.5} />
                </span>
              )}
              <span className={b.included ? "text-slate-100" : "text-slate-400 line-through decoration-slate-500/60"}>
                {b.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (mode === "selector") {
    const activePlanObj = getPlanByCode(activePlans, selectedPlan);
    const activeEffectiveMode = normalizePaymentMode(activePlanObj.code, paymentMode);

    return (
      <div className={cn("space-y-4", className)}>
        <div className="grid gap-4 lg:grid-cols-3">
          {activePlans.map((plan) => {
            const isSelected = plan.code === selectedPlan;
            const cardMode = normalizePaymentMode(
              plan.code,
              isSelected ? paymentMode : plan.code === "basic" ? "one_time" : paymentMode
            );
            const basePaise = getPlanTotalBasePaise(plan, cardMode);
            const perInstBase = getPlanInstallmentBasePaise(plan, cardMode);
            const perInstGst = calculateFeeWithGST(perInstBase);
            const totalGst = calculateFeeWithGST(basePaise);
            const benefits = getPlanBenefits(plan);

            return (
              <div
                key={plan.code}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border p-4 transition-all",
                  isSelected
                    ? "border-brand-cyan bg-brand-cyan/[0.08] shadow-[0_0_24px_-8px_rgba(34,211,238,0.45)]"
                    : "border-white/10 bg-[#0A132A]/75 hover:border-white/25",
                  disabled ? "opacity-75" : ""
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-base font-semibold text-white">{plan.name}</h4>
                        {plan.code === "premium" && (
                          <span className="rounded-full bg-brand-cyan/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-cyan">
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-fg-muted">{getPlanSupportLabel(plan)}</p>
                    </div>
                    <input
                      type="radio"
                      name="internship_plan_selector"
                      checked={isSelected}
                      disabled={disabled}
                      onChange={() => onSelectPlan?.(plan.code, normalizePaymentMode(plan.code, paymentMode))}
                      className="mt-1 h-4 w-4 accent-cyan-400"
                      aria-label={`Select ${plan.name}`}
                    />
                  </div>

                  <div className="mt-3 rounded-xl border border-white/10 bg-[#060D1E]/75 p-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-2xl font-bold text-white">{formatRupeesWhole(basePaise)}</span>
                      <span className="text-xs font-medium text-brand-cyan">+ 18% GST</span>
                    </div>
                    {cardMode === "one_time" && plan.one_time_discount_paise > 0 && (
                      <p className="mt-1 text-[11px] font-medium text-emerald-300">
                        Includes {formatRupeesWhole(plan.one_time_discount_paise)} one-time payment discount (regular{" "}
                        {formatRupeesWhole(plan.base_price_paise)})
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-fg-muted">
                      {cardMode === "installments" && plan.installment_count > 1
                        ? `${plan.installment_count} installments · ${money(perInstGst.totalPaise)} each (incl. GST)`
                        : `Total incl. GST: ${money(totalGst.totalPaise)} (1 payment)`}
                    </p>
                  </div>

                  <ul className="mt-3.5 space-y-2">
                    {benefits.map((b) => (
                      <li key={b.label} className="flex items-start gap-2 text-xs">
                        {b.included ? (
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" strokeWidth={2.5} />
                        ) : (
                          <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400/75" strokeWidth={2.25} />
                        )}
                        <span className={b.included ? "text-slate-100" : "text-slate-400 line-through decoration-slate-500/50"}>
                          {b.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectPlan?.(plan.code, normalizePaymentMode(plan.code, paymentMode))}
                  className={cn(
                    "mt-4 w-full rounded-xl px-3 py-2 text-xs font-semibold transition",
                    isSelected
                      ? "bg-brand-cyan text-slate-950"
                      : "border border-white/15 bg-white/[0.05] text-white hover:bg-white/10",
                    disabled ? "cursor-not-allowed opacity-60" : ""
                  )}
                >
                  {isSelected ? `Selected: ${plan.name}` : `Choose ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Payment mode selector */}
        <div className="rounded-2xl border border-white/10 bg-[#0A132A]/75 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <CreditCard className="h-4 w-4 text-brand-cyan" />
              <span>Payment Mode for {activePlanObj.name}</span>
            </div>
            {activePlanObj.installment_count <= 1 ? (
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-fg-muted">
                Single upfront payment (1 installment)
              </span>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangePaymentMode?.("installments")}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-xs font-medium transition",
                    activeEffectiveMode === "installments"
                      ? "border-brand-cyan bg-brand-cyan/15 text-brand-cyan"
                      : "border-white/15 bg-white/[0.03] text-fg-muted hover:text-white"
                  )}
                >
                  {activePlanObj.installment_count} Installments ·{" "}
                  {formatRupeesWhole(getPlanInstallmentBasePaise(activePlanObj, "installments"))} + GST each
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangePaymentMode?.("one_time")}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-xs font-medium transition",
                    activeEffectiveMode === "one_time"
                      ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                      : "border-white/15 bg-white/[0.03] text-fg-muted hover:text-white"
                  )}
                >
                  One-Time Payment · {formatRupeesWhole(activePlanObj.one_time_price_paise)} + GST
                  {activePlanObj.one_time_discount_paise > 0
                    ? ` (Save ${formatRupeesWhole(activePlanObj.one_time_discount_paise)})`
                    : ""}
                </button>
              </div>
            )}
          </div>
          {activePlanObj.code === "standard" && activeEffectiveMode === "installments" && (
            <p className="mt-2 text-[11px] text-fg-muted">
              Standard installments: Pay 1st installment ({formatRupeesWhole(750000)} + 18% GST) on admission; 2nd installment after 3 months. Switch to one-time payment above to save ₹1,000.
            </p>
          )}
          {activePlanObj.code === "premium" && activeEffectiveMode === "installments" && (
            <p className="mt-2 text-[11px] text-fg-muted">
              Premium installments: 3 installments of {formatRupeesWhole(800000)} + 18% GST. Switch to one-time payment above to save ₹3,000.
            </p>
          )}
        </div>
      </div>
    );
  }

  // Default: "showcase" for public /internship page
  return (
    <div className={cn("space-y-8", className)}>
      {/* Toggle between Installments & One-Time Discount */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-line bg-[#0A132A]/75 px-5 py-4 sm:flex-row">
        <div>
          <p className="text-sm font-semibold text-white">Choose how you pay your internship fee</p>
          <p className="text-xs text-fg-muted">
            Standard &amp; Premium plans include instant savings when paid in a single upfront installment. All amounts exclude 18% GST.
          </p>
        </div>
        <div
          role="group"
          aria-label="Payment schedule preview toggle"
          className="inline-flex rounded-xl border border-white/10 bg-[#060D1E] p-1"
        >
          <button
            type="button"
            onClick={() => setShowcaseMode("installments")}
            className={cn(
              "rounded-lg px-3.5 py-2 text-xs font-semibold transition",
              showcaseMode === "installments"
                ? "bg-brand text-white shadow-soft"
                : "text-fg-muted hover:text-white"
            )}
          >
            Installment Plans
          </button>
          <button
            type="button"
            onClick={() => setShowcaseMode("one_time")}
            className={cn(
              "rounded-lg px-3.5 py-2 text-xs font-semibold transition",
              showcaseMode === "one_time"
                ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/40"
                : "text-fg-muted hover:text-white"
            )}
          >
            One-Time (Save up to ₹3,000)
          </button>
        </div>
      </div>

      <div className="grid auto-rows-fr items-stretch gap-6 lg:grid-cols-3">
        {activePlans.map((plan) => {
          const isPremium = plan.code === "premium";
          const isStandard = plan.code === "standard";
          const effectiveMode = normalizePaymentMode(plan.code, showcaseMode);
          const displayBasePaise = getPlanTotalBasePaise(plan, effectiveMode);
          const perInstPaise = getPlanInstallmentBasePaise(plan, effectiveMode);
          const perInstGst = calculateFeeWithGST(perInstPaise);
          const totalGst = calculateFeeWithGST(displayBasePaise);
          const benefits = getPlanBenefits(plan);

          return (
            <Tilt3DCard
              key={plan.code}
              className={cn(
                "rounded-[24px] p-7 transition-all",
                isPremium
                  ? "border border-brand-cyan/60 bg-gradient-to-b from-[#0E1E42] via-[#0A132A] to-[#081024] shadow-[0_24px_60px_-24px_rgba(34,211,238,0.45)]"
                  : isStandard
                    ? "border border-indigo-400/35 bg-[#0A132A]/95 shadow-soft"
                    : "border border-line bg-[#0A132A]/85 shadow-soft"
              )}
            >
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex flex-1 flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]",
                        isPremium
                          ? "border border-brand-cyan/40 bg-brand-cyan/15 text-brand-cyan"
                          : isStandard
                            ? "border border-indigo-400/35 bg-indigo-500/15 text-indigo-200"
                            : "border border-white/15 bg-white/5 text-fg-muted"
                      )}
                    >
                      {plan.name}
                    </span>
                    {isPremium ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                        <Sparkles className="h-3 w-3" />
                        Stipend + Live Project
                      </span>
                    ) : isStandard ? (
                      <span className="rounded-full bg-brand/20 px-2.5 py-1 text-[11px] font-semibold text-blue-200">
                        Most Popular
                      </span>
                    ) : (
                      <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] font-medium text-fg-muted">
                        Starter
                      </span>
                    )}
                  </div>

                  <p className="mt-4 min-h-[3rem] text-sm leading-relaxed text-fg-muted">{plan.tagline}</p>

                  {/* Price block — locked identical height across all 3 cards */}
                  <div className="mt-4 flex min-h-[152px] flex-col justify-between rounded-2xl border border-white/10 bg-[#060D1E]/85 p-4">
                    <div>
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-heading text-3xl font-bold tracking-tight text-white">
                          {formatRupeesWhole(displayBasePaise)}
                        </span>
                        <span className="text-sm font-medium text-brand-cyan">+ GST (18%)</span>
                        {effectiveMode === "one_time" && plan.one_time_discount_paise > 0 && (
                          <span className="ml-auto rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                            Save {formatRupeesWhole(plan.one_time_discount_paise)}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 min-h-[1rem] text-xs text-slate-400">
                        {effectiveMode === "one_time" && plan.one_time_discount_paise > 0 ? (
                          <>
                            <span className="line-through">{formatRupeesWhole(plan.base_price_paise)} + GST</span>{" "}
                            with installment plan
                          </>
                        ) : plan.installment_count === 1 ? (
                          "Standard single-payment tier"
                        ) : (
                          `Full 6-month base fee (+ 18% GST)`
                        )}
                      </p>
                    </div>

                    <div className="mt-2.5 space-y-1 border-t border-white/10 pt-2.5 text-xs text-fg-muted">
                      {effectiveMode === "installments" && plan.installment_count > 1 ? (
                        <>
                          <p className="font-medium text-slate-200">
                            {plan.installment_count} installments · {formatRupeesWhole(perInstPaise)} + GST each
                          </p>
                          <p className="truncate">
                            {plan.second_installment_note ||
                              `${money(perInstGst.totalPaise)} incl. GST per installment`}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="font-medium text-slate-200">
                            Single upfront payment · {money(totalGst.totalPaise)} incl. GST
                          </p>
                          <p className="truncate">
                            {plan.installment_count === 1
                              ? "Paid in 1 installment · 18% GST incl."
                              : `Includes ${formatRupeesWhole(plan.one_time_discount_paise)} instant discount`}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Tick / Crossmark Benefits */}
                  <div className="mt-6 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-muted">
                      Plan Inclusions &amp; Benefits
                    </p>
                    <ul className="mt-3 space-y-2.5">
                      {benefits.map((item) => (
                        <li key={item.label} className="flex items-start gap-2.5 text-[13px] leading-snug">
                          {item.included ? (
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
                              <Check className="h-3 w-3" strokeWidth={2.75} />
                            </span>
                          ) : (
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-rose-400/20 bg-rose-500/10 text-rose-400/80">
                              <X className="h-3 w-3" strokeWidth={2.5} />
                            </span>
                          )}
                          <span
                            className={
                              item.included
                                ? "font-medium text-slate-100"
                                : "text-slate-400/85 line-through decoration-slate-500/50"
                            }
                          >
                            {item.label}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-auto pt-7">
                  <Button
                    href={`/register?plan=${plan.code}&mode=${effectiveMode}`}
                    variant={isPremium ? "primary" : "secondary"}
                    size="md"
                    className={cn(
                      "w-full justify-center",
                      isPremium ? "shadow-[0_0_25px_-5px_rgba(34,211,238,0.45)]" : ""
                    )}
                  >
                    Apply with {plan.name}
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Tilt3DCard>
          );
        })}
      </div>
    </div>
  );
}
