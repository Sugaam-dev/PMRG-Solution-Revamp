"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PaymentDetails } from "@/components/internship/PaymentDetails";
import { apiFetch } from "@/lib/api-client";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import {
  calculateFeeWithGST,
  formatInstallmentPlan,
  getInstallmentCount,
  money,
  paiseToRupeesInput,
  paymentError,
  paymentField,
  rupeesToPaise,
  tierToInstallmentPlan,
  type InstallmentPlan,
  type PaymentView,
} from "@/lib/payments";
import {
  DEFAULT_INTERNSHIP_PLANS,
  formatRupeesWhole,
  getPlanByCode,
  getPlanInstallmentBasePaise,
  normalizePaymentMode,
  normalizePlanCode,
  type InternshipPlanCode,
  type PaymentMode,
} from "@/lib/plans";

export function AdminPaymentPanel({ enrollment, onChange }: { enrollment: string; onChange?: () => void }) {
  const [payment, setPayment] = useState<PaymentView>();
  const [reason, setReason] = useState("");
  const [reopenHours, setReopenHours] = useState("24");
  const [reopenReason, setReopenReason] = useState("");

  // Generate / Activate payment link state
  const [genTier, setGenTier] = useState<InternshipPlanCode>("standard");
  const [genMode, setGenMode] = useState<PaymentMode>("installments");
  const [genPlan, setGenPlan] = useState<InstallmentPlan>("standard_2_installments");
  const [genInstallmentNum, setGenInstallmentNum] = useState("1");
  const [genPriceInr, setGenPriceInr] = useState("");
  const [genHours, setGenHours] = useState("24");

  // Cancel payment link state
  const [cancelReason, setCancelReason] = useState("");

  // Regenerate (change plan/price) state
  const [regenOpen, setRegenOpen] = useState(false);
  const [regenTier, setRegenTier] = useState<InternshipPlanCode>("standard");
  const [regenMode, setRegenMode] = useState<PaymentMode>("installments");
  const [regenPlan, setRegenPlan] = useState<InstallmentPlan>("standard_2_installments");
  const [regenInstallmentNum, setRegenInstallmentNum] = useState("1");
  const [regenPriceInr, setRegenPriceInr] = useState("");
  const [regenHours, setRegenHours] = useState("24");
  const [regenReason, setRegenReason] = useState("");

  const [copiedLink, setCopiedLink] = useState(false);
  const [refundAttempt, setRefundAttempt] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [control, setControl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useAutoDismiss(notice, () => setNotice(""));
  useAutoDismiss(copiedLink ? "copied" : "", () => setCopiedLink(false));

  const base = `/admin/payments/${enrollment}`;
  const load = useCallback(async () => setPayment(await apiFetch<PaymentView>(base)), [base]);

  useEffect(() => { load().catch((error: unknown) => setError(paymentError(error))); }, [load]);

  useEffect(() => {
    if (!payment) return;
    if (payment.obligation?.duration_hours && payment.obligation.duration_hours > 0) {
      setReopenHours(String(payment.obligation.duration_hours));
      setRegenHours(String(payment.obligation.duration_hours));
    } else if (payment.default_duration_hours && payment.default_duration_hours > 0) {
      setGenHours(String(payment.default_duration_hours));
      setRegenHours(String(payment.default_duration_hours));
    }

    const plansList = payment.available_plans && payment.available_plans.length > 0
      ? payment.available_plans
      : DEFAULT_INTERNSHIP_PLANS;
    const initTier = normalizePlanCode(payment.internship_plan || payment.obligation?.internship_plan);
    const initMode = normalizePaymentMode(
      initTier,
      payment.payment_mode || payment.obligation?.payment_mode
    );
    const defaultPlan = tierToInstallmentPlan(initTier, initMode);

    setGenTier(initTier);
    setGenMode(initMode);
    setGenPlan(defaultPlan);
    setRegenTier(initTier);
    setRegenMode(initMode);
    setRegenPlan(defaultPlan);

    const nextNum = payment.next_installment_number ?? 1;
    setGenInstallmentNum(String(Math.min(nextNum, getInstallmentCount(defaultPlan))));
    setRegenInstallmentNum(String(Math.min(nextNum, getInstallmentCount(defaultPlan))));

    const tierObj = getPlanByCode(plansList, initTier);
    const defGenPaise = getPlanInstallmentBasePaise(tierObj, initMode);
    setGenPriceInr(paiseToRupeesInput(defGenPaise));
    const regenBasePaise = payment.obligation?.base_amount_paise ?? defGenPaise;
    setRegenPriceInr(paiseToRupeesInput(regenBasePaise));
  }, [payment]);

  function handleTierSelect(which: "gen" | "regen", tier: InternshipPlanCode, rawMode: PaymentMode) {
    const mode = normalizePaymentMode(tier, rawMode);
    const plan = tierToInstallmentPlan(tier, mode);
    const count = getInstallmentCount(plan);
    const nextNum = Math.min(Math.max(1, payment?.next_installment_number ?? 1), count);
    const plansList = payment?.available_plans && payment.available_plans.length > 0
      ? payment.available_plans
      : DEFAULT_INTERNSHIP_PLANS;
    const tierObj = getPlanByCode(plansList, tier);
    const defaultInr = paiseToRupeesInput(getPlanInstallmentBasePaise(tierObj, mode));
    if (which === "gen") {
      setGenTier(tier);
      setGenMode(mode);
      setGenPlan(plan);
      setGenInstallmentNum(String(nextNum));
      setGenPriceInr(defaultInr);
    } else {
      setRegenTier(tier);
      setRegenMode(mode);
      setRegenPlan(plan);
      setRegenInstallmentNum(String(nextNum));
      setRegenPriceInr(defaultInr);
    }
  }

  function computeGstPreview(priceInr: string) {
    if (!priceInr.trim()) return null;
    try {
      return calculateFeeWithGST(rupeesToPaise(priceInr.trim()));
    } catch {
      return null;
    }
  }

  async function mutate(path: string, message: string, body?: unknown, headers?: HeadersInit) {
    if (busy) return false;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch(path, { method: "POST", body, headers });
      await load();
      setNotice(message);
      onChange?.();
      return true;
    } catch (error) {
      setError(paymentError(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const genPreview = computeGstPreview(genPriceInr);
  const regenPreview = computeGstPreview(regenPriceInr);
  const fullPaymentLink =
    payment?.payment_link && typeof window !== "undefined"
      ? payment.payment_link.startsWith("http")
        ? payment.payment_link
        : `${window.location.origin}${payment.payment_link}`
      : payment?.payment_link ?? "";

  const successes = payment?.attempts.filter((a) => a.status === "SUCCESS" && a.currency === "INR") ?? [];
  const refundable = successes.find((a) => a.id === refundAttempt);

  return (
    <section className="space-y-4 rounded-xl border border-white/15 bg-[#0A132A] p-5 text-white">
      <h3 className="text-lg font-bold">Candidate payment &amp; payment link</h3>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
      {!payment && !error && <p role="status">Loading payment record…</p>}
      {payment && <>
        <p className="text-sm text-fg-muted">{payment.programme} · {payment.cohort}</p>
        <PaymentDetails payment={payment} admin />

        {fullPaymentLink && payment.obligation?.status === "active" && (
          <div className="space-y-2 rounded-xl border border-brand-cyan/35 bg-brand/10 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-brand-cyan">
                Active payment link · {payment.obligation.installment_label} ({payment.obligation.invoice_number})
              </span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(fullPaymentLink);
                  setCopiedLink(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-brand-cyan/40 bg-[#0A132A] px-2.5 py-1 font-semibold text-white hover:border-brand-cyan"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-brand-cyan" />}
                {copiedLink ? "Copied" : "Copy link"}
              </button>
            </div>
            <p className="break-all font-mono text-[11px] text-fg-muted">{fullPaymentLink}</p>
          </div>
        )}

        {payment.provider === "disabled" && !payment.can_activate && (
          <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            Payment gateway is currently disabled (<code>PAYMENT_PROVIDER=disabled</code> in backend <code>.env</code>). Configure <code>cashfree_sandbox</code> or <code>cashfree_production</code> credentials in the backend environment to enable payment links.
          </div>
        )}

        {payment.can_activate && (
          <form
            className="space-y-3 rounded-xl border border-white/15 bg-white/[0.02] p-4"
            onSubmit={(event) => {
              event.preventDefault();
              setError("");
              const hours = Number.parseInt(genHours, 10);
              const instNum = Number.parseInt(genInstallmentNum, 10);
              if (!Number.isInteger(hours) || hours < 1 || hours > 720) {
                setError("Enter link validity between 1 and 720 hours.");
                return;
              }
              let basePaise: number;
              try {
                basePaise = rupeesToPaise(genPriceInr.trim());
              } catch (err) {
                setError(paymentError(err));
                return;
              }
              const calc = calculateFeeWithGST(basePaise);
              if (!window.confirm(
                `Generate payment link for ${formatInstallmentPlan(genPlan)}, Installment #${instNum}?\nBase: ${money(calc.basePaise)} + 18% GST: ${money(calc.gstPaise)} = Total: ${money(calc.totalPaise)}`
              )) return;
              void mutate(`${base}/activate`, "Payment link generated and candidate notified.", {
                internship_plan: genTier,
                payment_mode: genMode,
                installment_plan: genPlan,
                installment_number: instNum,
                base_amount_paise: basePaise,
                duration_hours: hours,
              });
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold">
                {(payment.installments_paid ?? 0) > 0
                  ? `Generate next installment payment link (Paid: ${payment.installments_paid})`
                  : "Generate payment link"}
              </h4>
              <span className="text-xs text-fg-muted">
                Selected billing: <strong className="text-white">{formatInstallmentPlan(genPlan)}</strong>
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {(payment.available_plans && payment.available_plans.length > 0
                ? payment.available_plans
                : DEFAULT_INTERNSHIP_PLANS
              ).map((plan) => {
                const effMode = normalizePaymentMode(plan.code, genMode);
                return (
                  <button
                    key={plan.code}
                    type="button"
                    onClick={() => handleTierSelect("gen", plan.code, genMode)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                      genTier === plan.code
                        ? "border-brand-cyan bg-brand/20 text-white"
                        : "border-white/15 bg-white/[0.02] text-fg-muted hover:text-white"
                    }`}
                  >
                    <span className="block font-semibold">{plan.name}</span>
                    <span className="mt-0.5 block text-[11px] opacity-85">
                      {formatRupeesWhole(getPlanInstallmentBasePaise(plan, effMode))} + GST ({plan.installment_count === 1 || effMode === "one_time" ? "1x" : `${plan.installment_count}x`})
                    </span>
                  </button>
                );
              })}
            </div>

            {genTier !== "basic" && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleTierSelect("gen", genTier, "installments")}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                    genMode === "installments"
                      ? "border-brand-cyan bg-brand-cyan/15 text-brand-cyan"
                      : "border-white/15 text-fg-muted hover:text-white"
                  }`}
                >
                  Installments
                </button>
                <button
                  type="button"
                  onClick={() => handleTierSelect("gen", genTier, "one_time")}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                    genMode === "one_time"
                      ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                      : "border-white/15 text-fg-muted hover:text-white"
                  }`}
                >
                  One-Time Payment Discount
                </button>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-sm">Installment number
                <select
                  className={`mt-1 block w-full ${paymentField}`}
                  value={genInstallmentNum}
                  onChange={(event) => setGenInstallmentNum(event.target.value)}
                >
                  {Array.from({ length: getInstallmentCount(genPlan) }, (_, idx) => idx + 1).map((n) => (
                    <option key={n} value={String(n)}>Installment {n} of {getInstallmentCount(genPlan)}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">Base price (INR, excl. 18% GST)
                <input
                  required
                  inputMode="decimal"
                  className={`mt-1 block w-full ${paymentField}`}
                  value={genPriceInr}
                  onChange={(event) => setGenPriceInr(event.target.value)}
                />
              </label>
              <label className="block text-sm">Link validity (hours)
                <input
                  type="number"
                  required
                  min={1}
                  max={720}
                  className={`mt-1 block w-full ${paymentField}`}
                  value={genHours}
                  onChange={(event) => setGenHours(event.target.value)}
                />
              </label>
            </div>

            {genPreview && (
              <p className="text-xs text-brand-cyan">
                Invoice preview: Base {money(genPreview.basePaise)} + 18% GST {money(genPreview.gstPaise)} ={" "}
                <strong>Total Payable {money(genPreview.totalPaise)}</strong>
              </p>
            )}
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? "Generating…" : "Generate payment link"}
            </Button>
          </form>
        )}

        {(payment.can_cancel || payment.can_regenerate) && (
          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap gap-2">
              {payment.can_regenerate && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setRegenOpen((prev) => !prev)}
                >
                  {regenOpen
                    ? "Hide regenerate form"
                    : payment.can_cancel
                    ? "Change plan / price & regenerate link"
                    : "Regenerate payment link"}
                </Button>
              )}
            </div>

            {regenOpen && payment.can_regenerate && (
              <form
                className="space-y-3 rounded-xl border border-brand-cyan/35 bg-brand/5 p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  setError("");
                  const hours = Number.parseInt(regenHours, 10);
                  const instNum = Number.parseInt(regenInstallmentNum, 10);
                  if (!Number.isInteger(hours) || hours < 1 || hours > 720) {
                    setError("Enter link validity between 1 and 720 hours.");
                    return;
                  }
                  if (payment.can_cancel && !regenReason.trim()) {
                    setError("Enter a reason for cancelling & regenerating the link.");
                    return;
                  }
                  let basePaise: number;
                  try {
                    basePaise = rupeesToPaise(regenPriceInr.trim());
                  } catch (err) {
                    setError(paymentError(err));
                    return;
                  }
                  const calc = calculateFeeWithGST(basePaise);
                  if (!window.confirm(
                    `${payment.can_cancel ? "Cancel the active unpaid link and regenerate" : "Regenerate"} for ${formatInstallmentPlan(regenPlan)} (Installment #${instNum})?\nNew Base: ${money(calc.basePaise)} + 18% GST: ${money(calc.gstPaise)} = New Total: ${money(calc.totalPaise)}`
                  )) return;
                  void mutate(`${base}/regenerate`, "Payment link regenerated and invoice updated.", {
                    internship_plan: regenTier,
                    payment_mode: regenMode,
                    installment_plan: regenPlan,
                    installment_number: instNum,
                    base_amount_paise: basePaise,
                    duration_hours: hours,
                    reason: regenReason.trim() || "Regenerated payment link",
                  }).then((ok) => {
                    if (ok) {
                      setRegenReason("");
                      setRegenOpen(false);
                    }
                  });
                }}
              >
                <h4 className="font-semibold text-brand-cyan">
                  {payment.can_cancel ? "Cancel current link & regenerate with new plan / price" : "Regenerate payment link"}
                </h4>
                <p className="text-xs text-fg-muted">
                  Switching the tier or payment mode auto-calculates the default base price, or edit the base price directly — 18% GST and the invoice update automatically.
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(payment.available_plans && payment.available_plans.length > 0
                    ? payment.available_plans
                    : DEFAULT_INTERNSHIP_PLANS
                  ).map((plan) => {
                    const effMode = normalizePaymentMode(plan.code, regenMode);
                    return (
                      <button
                        key={plan.code}
                        type="button"
                        onClick={() => handleTierSelect("regen", plan.code, regenMode)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                          regenTier === plan.code
                            ? "border-brand-cyan bg-brand/20 text-white"
                            : "border-white/15 bg-white/[0.02] text-fg-muted hover:text-white"
                        }`}
                      >
                        <span className="block font-semibold">{plan.name}</span>
                        <span className="mt-0.5 block text-[11px] opacity-85">
                          {formatRupeesWhole(getPlanInstallmentBasePaise(plan, effMode))} + GST ({plan.installment_count === 1 || effMode === "one_time" ? "1x" : `${plan.installment_count}x`})
                        </span>
                      </button>
                    );
                  })}
                </div>
                {regenTier !== "basic" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleTierSelect("regen", regenTier, "installments")}
                      className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                        regenMode === "installments"
                          ? "border-brand-cyan bg-brand-cyan/15 text-brand-cyan"
                          : "border-white/15 text-fg-muted hover:text-white"
                      }`}
                    >
                      Installments
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTierSelect("regen", regenTier, "one_time")}
                      className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                        regenMode === "one_time"
                          ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                          : "border-white/15 text-fg-muted hover:text-white"
                      }`}
                    >
                      One-Time Payment Discount
                    </button>
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="block text-sm">Installment number
                    <select
                      className={`mt-1 block w-full ${paymentField}`}
                      value={regenInstallmentNum}
                      onChange={(event) => setRegenInstallmentNum(event.target.value)}
                    >
                      {Array.from({ length: getInstallmentCount(regenPlan) }, (_, idx) => idx + 1).map((n) => (
                        <option key={n} value={String(n)}>Installment {n} of {getInstallmentCount(regenPlan)}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">New base price (INR, excl. 18% GST)
                    <input
                      required
                      inputMode="decimal"
                      className={`mt-1 block w-full ${paymentField}`}
                      value={regenPriceInr}
                      onChange={(event) => setRegenPriceInr(event.target.value)}
                    />
                  </label>
                  <label className="block text-sm">Link validity (hours)
                    <input
                      type="number"
                      required
                      min={1}
                      max={720}
                      className={`mt-1 block w-full ${paymentField}`}
                      value={regenHours}
                      onChange={(event) => setRegenHours(event.target.value)}
                    />
                  </label>
                </div>
                <label className="block text-sm">Reason for change
                  <input
                    required={payment.can_cancel}
                    maxLength={500}
                    placeholder="e.g. Switched from 1-month to 3-month installment plan and revised price"
                    className={`mt-1 block w-full ${paymentField}`}
                    value={regenReason}
                    onChange={(event) => setRegenReason(event.target.value)}
                  />
                </label>
                {regenPreview && (
                  <p className="text-xs text-brand-cyan">
                    Updated invoice preview: Base {money(regenPreview.basePaise)} + 18% GST {money(regenPreview.gstPaise)} ={" "}
                    <strong>Total Payable {money(regenPreview.totalPaise)}</strong>
                  </p>
                )}
                <Button type="submit" size="sm" disabled={busy}>
                  {busy ? "Updating…" : payment.can_cancel ? "Cancel & regenerate link" : "Regenerate payment link"}
                </Button>
              </form>
            )}

            {payment.can_cancel && (
              <form
                className="space-y-2 rounded-xl border border-rose-400/30 bg-rose-500/5 p-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!cancelReason.trim()) {
                    setError("Enter a reason to cancel the payment link.");
                    return;
                  }
                  if (window.confirm("Cancel the active unpaid payment link? The candidate will no longer be able to pay against it until you generate a new link.")) {
                    void mutate(`${base}/cancel`, "Payment link cancelled.", { reason: cancelReason.trim() }).then((ok) => {
                      if (ok) setCancelReason("");
                    });
                  }
                }}
              >
                <h4 className="text-sm font-semibold text-rose-200">Cancel active payment link</h4>
                <div className="flex flex-wrap items-end gap-2">
                  <label className="min-w-[220px] flex-1 text-xs">Cancellation reason
                    <input
                      required
                      maxLength={500}
                      placeholder="e.g. Incorrect installment plan selected"
                      className={`mt-1 block w-full ${paymentField}`}
                      value={cancelReason}
                      onChange={(event) => setCancelReason(event.target.value)}
                    />
                  </label>
                  <Button type="submit" size="sm" variant="secondary" disabled={busy}>
                    Cancel payment link
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}

        {payment.can_reopen && (
          <form className="space-y-2 border-t border-white/10 pt-4" onSubmit={(event) => {
            event.preventDefault();
            const hours = Number.parseInt(reopenHours, 10);
            if (!Number.isInteger(hours) || hours < 1 || hours > 720) {
              setError("Enter a duration between 1 and 720 hours.");
              return;
            }
            if (window.confirm(`Re-open this candidate’s expired payment window for ${hours} hours?`)) {
              void mutate(`${base}/reopen`, "Payment window re-opened.", {
                duration_hours: hours,
                reason: reopenReason,
              }).then((ok) => {
                if (ok) setReopenReason("");
              });
            }
          }}>
            <h4 className="font-semibold">Re-open expired payment window</h4>
            <p className="text-sm text-fg-muted">Reconciles any prior order, sets a new payment deadline from now, and notifies the candidate.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block text-sm">Window duration (hours)
                <input type="number" required min={1} max={720} step={1} className={`mt-1 block w-full ${paymentField}`} value={reopenHours} onChange={(event) => setReopenHours(event.target.value)} />
              </label>
              <label className="block text-sm">Reason for re-opening
                <input required maxLength={500} className={`mt-1 block w-full ${paymentField}`} value={reopenReason} onChange={(event) => setReopenReason(event.target.value)} />
              </label>
            </div>
            <Button type="submit" size="sm" disabled={busy}>Re-open payment window</Button>
          </form>
        )}
        {payment.status === "expired" && !payment.can_reopen && payment.provider !== "disabled" && (
          <p className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            This payment window has expired, but cannot be re-opened right now. Reconcile any pending order or verify the candidate’s reservation and phone details first.
          </p>
        )}
        {payment.order && (
          <form className="space-y-2 border-t border-white/10 pt-4" onSubmit={(event) => {
            event.preventDefault();
            const order = new FormData(event.currentTarget).get("reconcile-order");
            void mutate(`${base}/reconcile`, "Provider evidence refreshed.", { order_id: order, reason });
          }}>
            <label className="block text-sm">Order to reconcile
              <select name="reconcile-order" className={`mt-1 block max-w-full ${paymentField}`}>
                {[...new Set([payment.order.id, ...payment.attempts.map((a) => a.merchant_order_id)])].map((id) => <option key={id} value={id}>{id}</option>)}
              </select>
            </label>
            <label className="block text-sm">Reconciliation reason
              <input required maxLength={500} className={`mt-1 block w-full ${paymentField}`} value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
            <Button type="submit" size="sm" disabled={busy}>Reconcile with provider</Button>
          </form>
        )}
        {successes.length > 0 && (
          <form className="space-y-2 border-t border-white/10 pt-4" onSubmit={(event) => {
            event.preventDefault();
            if (refundable && window.confirm(`Record a refund request for ${money(refundable.amount_paise)}?`)) {
              void mutate(`${base}/refunds`, "Refund request recorded.", {
                attempt_id: refundable.id, amount_paise: refundable.amount_paise, reason: refundReason,
              });
            }
          }}>
            <h4 className="font-semibold">Refund request</h4>
            <p className="text-sm text-fg-muted">{payment.synthetic_refunds_enabled ? "Synthetic full-refund policy enabled for local verification." : "Refund execution requires an approved policy."}</p>
            <label className="block text-sm">Verified payment
              <select required aria-label="Verified payment" className={`mt-1 block max-w-full ${paymentField}`} value={refundAttempt} onChange={(event) => setRefundAttempt(event.target.value)}>
                <option value="">Select a verified payment</option>
                {successes.map((a) => <option key={a.id} value={a.id}>{money(a.amount_paise)} · {a.provider_payment_id}</option>)}
              </select>
            </label>
            <label className="block text-sm">Reason for request
              <input required maxLength={1000} value={refundReason} onChange={(event) => setRefundReason(event.target.value)} className={`mt-1 block w-full ${paymentField}`} />
            </label>
            <Button type="submit" size="sm" disabled={busy}>Request refund</Button>
          </form>
        )}
        {payment.synthetic_refunds_enabled && payment.refunds.some((r) => ["requested", "approved", "processing"].includes(r.state)) && (
          <div className="space-y-3 rounded-lg border border-amber-400/40 p-3">
            <h4 className="font-semibold text-amber-200">Local synthetic refunds</h4>
            {payment.refunds.some((r) => r.state === "processing") && (
              <label className="block text-sm">Test control token
                <input type="password" autoComplete="off" className={`mt-1 block w-full ${paymentField}`} value={control} onChange={(event) => setControl(event.target.value)} />
              </label>
            )}
            {payment.refunds.filter((r) => ["requested", "approved", "processing"].includes(r.state)).map((refund) => {
              const path = `/admin/payments/refunds/${refund.id}`;
              return (
                <div key={refund.id} className="space-y-2 text-sm">
                  <p>{money(refund.amount_paise)} · {refund.state}</p>
                  {refund.state === "requested" && <Button type="button" size="sm" disabled={busy} onClick={() => {
                    if (window.confirm("Approve this synthetic refund under the local test policy?")) void mutate(`${path}/approve`, "Synthetic refund approved.");
                  }}>Approve synthetic refund</Button>}
                  {refund.state === "approved" && <Button type="button" size="sm" disabled={busy} onClick={() => {
                    if (window.confirm("Execute this synthetic refund?")) void mutate(`${path}/execute`, "Synthetic refund submitted to the local provider.");
                  }}>Execute synthetic refund</Button>}
                  {refund.state === "processing" && <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" disabled={busy || !control} onClick={() => void mutate(`${path}/mock-outcome`, "Provider refund outcome refreshed.", { state: "SUCCESS" }, { "X-PMRG-Mock-Control": control })}>Simulate refund success</Button>
                    <Button type="button" size="sm" variant="secondary" disabled={busy || !control} onClick={() => void mutate(`${path}/mock-outcome`, "Provider refund outcome refreshed.", { state: "FAILED" }, { "X-PMRG-Mock-Control": control })}>Simulate refund failure</Button>
                  </div>}
                </div>
              );
            })}
          </div>
        )}
      </>}
    </section>
  );
}
