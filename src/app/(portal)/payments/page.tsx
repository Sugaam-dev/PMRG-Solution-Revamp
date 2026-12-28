"use client";

import { useCallback, useEffect, useState } from "react";
import Script from "next/script";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PaymentDetails } from "@/components/internship/PaymentDetails";
import { PlanComparisonCards } from "@/components/internship/PlanComparisonCards";
import { apiFetch } from "@/lib/api-client";
import { useLiveSync } from "@/lib/use-live-sync";
import { formatInternshipPlanName, money, paymentError, paymentField, type PaymentView } from "@/lib/payments";

type Checkout = { order_id: string; provider: string; payment_session_id?: string };
type CashfreeFactory = (config: { mode: "sandbox" | "production" }) => {
  checkout(config: { paymentSessionId: string; redirectTarget: "_self" }): Promise<unknown>;
};

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentView[] | null>(null);
  const [focusEnrollment, setFocusEnrollment] = useState("");
  const [error, setError] = useState("");

  const loadPayments = useCallback(async (silent = false) => {
    try {
      const { payments: list } = await apiFetch<{ payments: PaymentView[] }>("/student/payments");
      setPayments(list);
    } catch (error: unknown) {
      if (!silent) setError(paymentError(error));
    }
  }, []);

  useEffect(() => {
    setFocusEnrollment(new URLSearchParams(window.location.search).get("enrollment") ?? "");
    void loadPayments(false);
  }, [loadPayments]);

  useLiveSync(() => loadPayments(true));

  return (
    <section className="space-y-5">
      <div className="flex items-center gap-3">
        <CreditCard className="h-6 w-6 text-brand-cyan" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-white">Admission payments</h1>
      </div>
      {error && <p role="alert" className="text-rose-300">{error}</p>}
      {!payments && !error && <p role="status">Loading payment information…</p>}
      {payments?.length === 0 && <p className="rounded-2xl border border-line bg-[#0A132A] p-5 text-fg-muted">Payment becomes available after final selection and seat reservation.</p>}
      {payments?.map((payment) => (
        <CandidatePayment
          key={payment.enrollment_id}
          initial={payment}
          highlighted={focusEnrollment === payment.enrollment_id}
        />
      ))}
    </section>
  );
}

function CandidatePayment({ initial, highlighted = false }: { initial: PaymentView; highlighted?: boolean }) {
  const [payment, setPayment] = useState(initial);
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [control, setControl] = useState("");
  const [scenario, setScenario] = useState("success");
  const [busy, setBusy] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const [error, setError] = useState("");
  const url = `/student/payments/${payment.enrollment_id}`;
  const cashfree = payment.provider === "cashfree_sandbox" || payment.provider === "cashfree_production";
  const canPay = payment.status === "payable" || (payment.status === "verification_pending" && payment.order?.state === "creating");

  useEffect(() => {
    setPayment(initial);
  }, [initial]);

  useEffect(() => {
    const order = new URLSearchParams(window.location.search).get("order_id");
    if (order && order === initial.order?.id && initial.provider.startsWith("cashfree_")) {
      apiFetch<PaymentView>(`${url}/reconcile`, { method: "POST", body: { order_id: order } })
        .then(setPayment).catch((error: unknown) => setError(paymentError(error)));
    }
  }, [initial.order?.id, initial.provider, url]);

  async function execute(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (error) {
      setError(paymentError(error));
    } finally {
      setBusy(false);
    }
  }

  function start() {
    void execute(async () => {
      setConfirm(false);
      const result = await apiFetch<Checkout>(`${url}/checkout`, { method: "POST" });
      setPayment(await apiFetch<PaymentView>(url));
      if (result.provider === "local_mock") {
        setCheckout(result);
        return;
      }
      const sdk = (window as Window & { Cashfree?: CashfreeFactory }).Cashfree;
      if (!sdk || !result.payment_session_id) throw new Error("Cashfree checkout could not be opened. Check payment status before retrying.");
      await sdk({ mode: result.provider === "cashfree_sandbox" ? "sandbox" : "production" })
        .checkout({ paymentSessionId: result.payment_session_id, redirectTarget: "_self" });
    });
  }

  function refresh() {
    void execute(async () => {
      const order = payment.order?.id;
      setPayment(order
        ? await apiFetch<PaymentView>(`${url}/reconcile`, { method: "POST", body: { order_id: order } })
        : await apiFetch<PaymentView>(url));
    });
  }

  return (
    <article className={`space-y-5 rounded-2xl border bg-[#0A132A] p-5 text-white sm:p-8 ${highlighted ? "border-brand-cyan shadow-[0_0_24px_rgba(0,180,255,0.18)]" : "border-line"}`}>
      {cashfree && <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" onReady={() => setSdkReady(true)} onError={() => setError("Cashfree checkout could not be loaded.")} />}
      <header>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{payment.programme}</h2>
          {(payment.internship_plan || payment.obligation?.internship_plan) && (
            <span className="rounded-full border border-brand-cyan/35 bg-brand-cyan/10 px-3 py-0.5 text-xs font-semibold text-brand-cyan">
              {formatInternshipPlanName(payment.internship_plan || payment.obligation?.internship_plan)}
            </span>
          )}
        </div>
        <p className="text-sm text-fg-muted">{payment.cohort}</p>
        {payment.provider === "local_mock" && <p className="mt-2 text-sm text-amber-200">Local simulation · no money is collected</p>}
      </header>
      <PaymentDetails payment={payment} />
      {(payment.plan || payment.internship_plan) && (
        <PlanComparisonCards
          mode="compact"
          plans={payment.available_plans ?? (payment.plan ? [payment.plan] : undefined)}
          selectedPlan={payment.internship_plan || payment.obligation?.internship_plan || "standard"}
          paymentMode={payment.payment_mode || payment.obligation?.payment_mode || "installments"}
        />
      )}
      {payment.status === "cancelled" && (
        <p className="text-sm text-amber-200">
          Your previous payment link was cancelled by admissions. An updated payment link and invoice will appear here once generated.
        </p>
      )}
      {payment.status === "expired" && (
        <p className="text-sm text-amber-200">
          Your payment window has expired. If you already paid before the deadline, click <strong>Refresh payment status</strong>. Otherwise, contact admissions support to re-open your payment window.
        </p>
      )}
      {error && <p className="text-sm text-rose-300" role="alert">{error}</p>}
      {confirm && payment.obligation && (
        <div className="space-y-3 rounded-xl border border-brand-cyan/40 p-4">
          <p>
            Proceed with <strong>{payment.obligation.installment_label || "admission fee"}</strong>
            {payment.obligation.invoice_number ? ` (${payment.obligation.invoice_number})` : ""} of <strong>{money(payment.obligation.amount_paise)}</strong>
            {(payment.obligation.gst_amount_paise ?? 0) > 0 && payment.obligation.base_amount_paise !== undefined && (
              <span className="text-fg-muted"> (Base {money(payment.obligation.base_amount_paise)} + 18% GST {money(payment.obligation.gst_amount_paise ?? 0)})</span>
            )}?
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={busy} onClick={start}>Confirm and open checkout</Button>
            <Button type="button" variant="secondary" onClick={() => setConfirm(false)}>Cancel</Button>
          </div>
        </div>
      )}
      {checkout && (
        <form className="space-y-3 rounded-xl border border-amber-400/40 bg-amber-400/5 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void execute(async () => {
              const result = await apiFetch<PaymentView>(`${url}/mock-checkout`, {
                method: "POST", headers: { "X-PMRG-Mock-Control": control },
                body: { order_id: checkout.order_id, attempt_id: crypto.randomUUID(), scenario },
              });
              setPayment(result);
              setCheckout(null);
              setControl("");
            });
          }}>
          <h3 className="font-bold text-amber-200">Local test checkout</h3>
          <label className="block text-sm">Test control token
            <input className={`mt-1 block w-full ${paymentField}`} type="password" required autoComplete="off" value={control} onChange={(event) => setControl(event.target.value)} />
          </label>
          <label className="block text-sm">Synthetic outcome
            <select className={`mt-1 block ${paymentField}`} value={scenario} onChange={(event) => setScenario(event.target.value)}>
              <option value="success">Successful payment</option>
              <option value="failed">Failed payment</option>
              <option value="pending">Pending payment</option>
              <option value="success_without_webhook">Successful payment without webhook</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>Run local checkout</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => { setCheckout(null); setControl(""); }}>Close checkout</Button>
          </div>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        {canPay && !confirm && !checkout && (
          <Button type="button" disabled={busy || (cashfree && !sdkReady)} onClick={() => setConfirm(true)}>
            {payment.attempts.some((attempt) => attempt.status === "FAILED") ? "Retry payment" : "Proceed to payment"}
          </Button>
        )}
        <Button type="button" variant="secondary" disabled={busy} onClick={refresh}>{busy ? "Checking…" : "Refresh payment status"}</Button>
      </div>
    </article>
  );
}
