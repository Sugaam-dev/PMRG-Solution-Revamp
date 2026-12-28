import type { InternshipPlanCode, PaymentMode, PublicPlanDTO } from "@/lib/plans";

export type InstallmentPlan =
  | "basic_full"
  | "standard_one_time"
  | "standard_2_installments"
  | "premium_one_time"
  | "premium_3_installments"
  | "1_month"
  | "3_months"
  | "6_months";

export const INSTALLMENT_PLANS: Array<{
  value: InstallmentPlan;
  label: string;
  shortLabel: string;
  count: number;
  intervalMonths: number;
  tier?: InternshipPlanCode;
  mode?: PaymentMode;
}> = [
  { value: "basic_full", label: "Basic Plan (1 Installment)", shortLabel: "Basic · 1 inst.", count: 1, intervalMonths: 6, tier: "basic", mode: "one_time" },
  { value: "standard_one_time", label: "Standard Plan (One-Time Discount)", shortLabel: "Standard · One-Time", count: 1, intervalMonths: 6, tier: "standard", mode: "one_time" },
  { value: "standard_2_installments", label: "Standard Plan (2 Installments)", shortLabel: "Standard · 2 inst.", count: 2, intervalMonths: 3, tier: "standard", mode: "installments" },
  { value: "premium_one_time", label: "Premium Plan (One-Time Discount)", shortLabel: "Premium · One-Time", count: 1, intervalMonths: 6, tier: "premium", mode: "one_time" },
  { value: "premium_3_installments", label: "Premium Plan (3 Installments)", shortLabel: "Premium · 3 inst.", count: 3, intervalMonths: 2, tier: "premium", mode: "installments" },
  { value: "1_month", label: "1 Month (6 installments)", shortLabel: "1 Month · 6 inst.", count: 6, intervalMonths: 1 },
  { value: "3_months", label: "3 Months (2 installments)", shortLabel: "3 Months · 2 inst.", count: 2, intervalMonths: 3 },
  { value: "6_months", label: "6 Months (1 installment)", shortLabel: "6 Months · 1 inst.", count: 1, intervalMonths: 6 },
];

export const LEGACY_INSTALLMENT_PLANS = INSTALLMENT_PLANS.filter((p) => !p.tier);

export type PaymentAttempt = {
  id: string;
  merchant_order_id: string;
  provider_payment_id: string;
  provider_order_id: string | null;
  receipt_id: string | null;
  status: string;
  amount_paise: number;
  currency: string;
  completed_at: string | null;
};

export type PaymentObligation = {
  id: string;
  base_amount_paise?: number;
  gst_rate_bps?: number;
  gst_amount_paise?: number;
  amount_paise: number;
  currency: string;
  available_at: string;
  deadline_at: string;
  duration_hours?: number;
  admission_paid_at: string | null;
  status?: "active" | "paid" | "cancelled";
  internship_plan?: InternshipPlanCode;
  payment_mode?: PaymentMode;
  installment_plan?: InstallmentPlan;
  installment_number?: number;
  installment_count?: number;
  installment_label?: string;
  invoice_number?: string;
  price_overridden?: boolean;
  payment_link?: string;
  cancelled_at?: string | null;
  cancellation_reason?: string | null;
  created_at?: string;
};

export type ProgrammeFeeSummary = {
  id: string;
  version: number;
  base_amount_paise: number;
  gst_rate_bps: number;
  gst_amount_paise: number;
  amount_paise: number;
  active: boolean;
};

export type PaymentView = {
  enrollment_id: string;
  programme_id?: string;
  programme: string;
  cohort: string;
  selection: string;
  reservation: string;
  status: string;
  provider: string;
  internship_plan?: InternshipPlanCode;
  payment_mode?: PaymentMode;
  plan?: PublicPlanDTO;
  available_plans?: PublicPlanDTO[];
  can_activate: boolean;
  can_reopen?: boolean;
  can_cancel?: boolean;
  can_regenerate?: boolean;
  payment_link?: string;
  installments_paid?: number;
  next_installment_number?: number;
  default_duration_hours?: number;
  programme_fee?: ProgrammeFeeSummary;
  synthetic_refunds_enabled?: boolean;
  obligation?: PaymentObligation;
  obligations?: PaymentObligation[];
  order?: { id: string; provider_order_id: string | null; state: string };
  attempts: PaymentAttempt[];
  refunds: { id: string; attempt_id: string; amount_paise: number; state: string }[];
  exceptions?: { id: string; code: string; resolved_at: string | null }[];
};

export const paymentLabels: Record<string, string> = {
  unavailable: "Payment not yet available",
  fee_missing: "Payment not yet available · programme fee unconfigured",
  awaiting_activation: "Awaiting payment link",
  payable: "Payment link active",
  unpaid: "Unpaid",
  verification_pending: "Payment verification pending",
  admitted: "Admission payment complete",
  cancelled: "Payment link cancelled",
  review: "Payment requires review",
  expired: "Payment window expired",
  provider_unavailable: "Payment provider unavailable",
};

export function formatInternshipPlanName(code?: string | null): string {
  switch ((code ?? "").trim().toLowerCase()) {
    case "basic":
      return "Basic Plan";
    case "standard":
      return "Standard Plan";
    case "premium":
      return "Premium Plan";
    default:
      return "Standard Plan";
  }
}

export function formatInstallmentPlan(plan?: string | null): string {
  const match = INSTALLMENT_PLANS.find((item) => item.value === plan);
  return match ? match.label : "Standard Plan";
}

export function tierToInstallmentPlan(plan: InternshipPlanCode, mode: PaymentMode): InstallmentPlan {
  if (plan === "basic") return "basic_full";
  if (plan === "standard") return mode === "one_time" ? "standard_one_time" : "standard_2_installments";
  return mode === "one_time" ? "premium_one_time" : "premium_3_installments";
}

export function getInstallmentCount(plan: InstallmentPlan): number {
  return INSTALLMENT_PLANS.find((item) => item.value === plan)?.count ?? 1;
}

export function defaultInstallmentBasePaise(programmeBasePaise: number, plan: InstallmentPlan): number {
  const count = getInstallmentCount(plan);
  if (count <= 1) return programmeBasePaise;
  return Math.floor((programmeBasePaise + Math.floor(count / 2)) / count);
}

export function paiseToRupeesInput(paise: number): string {
  const whole = Math.floor(paise / 100);
  const frac = paise % 100;
  return frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, "0")}`;
}

export function money(paise: number | string, currency = "INR") {
  const amount = BigInt(paise);
  const negative = amount < BigInt(0);
  const absolute = negative ? -amount : amount;
  const whole = new Intl.NumberFormat("en-IN").format(absolute / BigInt(100));
  const fraction = (absolute % BigInt(100)).toString().padStart(2, "0");
  return `${negative ? "−" : ""}${currency === "INR" ? "₹" : `${currency} `}${whole}.${fraction}`;
}

export function rupeesToPaise(value: string) {
  if (!/^\d{1,14}(\.\d{1,2})?$/.test(value)) {
    throw new Error("Enter an INR amount with up to two decimal places.");
  }
  const [whole, fraction = ""] = value.split(".");
  const amount = Number(BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0")));
  if (!Number.isSafeInteger(amount) || amount < 100) {
    throw new Error("Enter an INR amount of at least ₹1 within the supported range.");
  }
  return amount;
}

export const DEFAULT_GST_RATE_BPS = 1800;

export function calculateFeeWithGST(basePaise: number, gstRateBps = DEFAULT_GST_RATE_BPS) {
  const base = BigInt(basePaise);
  if (base <= BigInt(0) || gstRateBps <= 0) {
    return { basePaise, gstPaise: 0, totalPaise: basePaise };
  }
  const rate = BigInt(gstRateBps);
  const gst = (base * rate + BigInt(5000)) / BigInt(10000);
  return {
    basePaise: Number(base),
    gstPaise: Number(gst),
    totalPaise: Number(base + gst),
  };
}

export function formatGstRate(gstRateBps = DEFAULT_GST_RATE_BPS) {
  return gstRateBps % 100 === 0 ? `${gstRateBps / 100}%` : `${(gstRateBps / 100).toFixed(2)}%`;
}

export function paymentError(error: unknown) {
  return error instanceof Error ? error.message : "Payment information could not be loaded.";
}

export const paymentField = "rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-cyan";
