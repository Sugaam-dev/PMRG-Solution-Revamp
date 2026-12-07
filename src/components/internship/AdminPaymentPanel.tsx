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

  async function mutate(path: string, message: string, body?: unknown, headers?: HeadersInit) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch(path, { method: "POST", body, headers });
      await load();
      setNotice(message);
      onChange?.();
    } catch (error) {
      setError(paymentError(error));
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
