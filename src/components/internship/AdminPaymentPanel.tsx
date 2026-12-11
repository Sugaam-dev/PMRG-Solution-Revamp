"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { PaymentDetails } from "@/components/internship/PaymentDetails";
import { apiFetch } from "@/lib/api-client";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import { money, paymentError, paymentField, type PaymentView } from "@/lib/payments";

export function AdminPaymentPanel({ enrollment, onChange }: { enrollment: string; onChange?: () => void }) {
  const [payment, setPayment] = useState<PaymentView>();
  const [reason, setReason] = useState("");
  const [reopenHours, setReopenHours] = useState("24");
  const [reopenReason, setReopenReason] = useState("");
  const [refundAttempt, setRefundAttempt] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [control, setControl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useAutoDismiss(notice, () => setNotice(""));
  const base = `/admin/payments/${enrollment}`;
  const load = useCallback(async () => setPayment(await apiFetch<PaymentView>(base)), [base]);

  useEffect(() => { load().catch((error: unknown) => setError(paymentError(error))); }, [load]);
  useEffect(() => {
    if (payment?.obligation?.duration_hours && payment.obligation.duration_hours > 0) {
      setReopenHours(String(payment.obligation.duration_hours));
    }
  }, [payment?.obligation?.duration_hours]);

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

  const successes = payment?.attempts.filter((a) => a.status === "SUCCESS" && a.currency === "INR") ?? [];
  const refundable = successes.find((a) => a.id === refundAttempt);

  return (
    <section className="space-y-4 rounded-xl border border-white/15 bg-[#0A132A] p-5 text-white">
      <h3 className="text-lg font-bold">Candidate payment</h3>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
      {!payment && !error && <p role="status">Loading payment record…</p>}
      {payment && <>
        <p className="text-sm text-fg-muted">{payment.programme} · {payment.cohort}</p>
        <PaymentDetails payment={payment} admin />
        {payment.provider === "disabled" && !payment.can_activate && (
          <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            Payment gateway is currently disabled (<code>PAYMENT_PROVIDER=disabled</code> in backend <code>.env</code>). Configure <code>cashfree_sandbox</code> or <code>cashfree_production</code> credentials in the backend environment to enable the <strong>Activate payment window</strong> button.
          </div>
        )}
        {payment.can_activate && (
          <Button type="button" disabled={busy} onClick={() => {
            if (window.confirm("Activate this candidate’s payment window using the current programme fee and batch duration?")) {
              void mutate(`${base}/activate`, "Payment window activated.");
            }
          }}>Activate payment window</Button>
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
