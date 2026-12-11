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

export type PaymentView = {
  enrollment_id: string;
  programme: string;
  cohort: string;
  selection: string;
  reservation: string;
  status: string;
  provider: string;
  can_activate: boolean;
  can_reopen?: boolean;
  synthetic_refunds_enabled?: boolean;
  obligation?: {
    base_amount_paise?: number;
    gst_rate_bps?: number;
    gst_amount_paise?: number;
    amount_paise: number;
    currency: string;
    available_at: string;
    deadline_at: string;
    duration_hours?: number;
    admission_paid_at: string | null;
  };
  order?: { id: string; provider_order_id: string | null; state: string };
  attempts: PaymentAttempt[];
  refunds: { id: string; attempt_id: string; amount_paise: number; state: string }[];
  exceptions?: { id: string; code: string; resolved_at: string | null }[];
};

export const paymentLabels: Record<string, string> = {
  unavailable: "Payment not yet available",
  fee_missing: "Payment not yet available · programme fee unconfigured",
  awaiting_activation: "Awaiting payment activation",
  payable: "Payment available",
  unpaid: "Unpaid",
  verification_pending: "Payment verification pending",
  admitted: "Admission payment complete",
  review: "Payment requires review",
  expired: "Payment window expired",
  provider_unavailable: "Payment provider unavailable",
};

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
