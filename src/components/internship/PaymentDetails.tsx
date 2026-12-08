"use client";

import { formatGstRate, money, paymentLabels, type PaymentView } from "@/lib/payments";

export function PaymentDetails({ payment, admin = false }: { payment: PaymentView; admin?: boolean }) {
  const { obligation } = payment;
  const receiptPath = admin ? "/api/v1/admin/payments/receipts" : "/api/v1/student/payments/receipts";
  const hasGst = Boolean(obligation && (obligation.gst_amount_paise ?? 0) > 0);

  return (
    <div className="space-y-4">
      <p className="font-semibold text-brand-cyan" role="status">{paymentLabels[payment.status] ?? payment.status}</p>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-fg-muted">Selection</dt><dd>{payment.selection || "Awaiting decision"}</dd></div>
        <div><dt className="text-fg-muted">Seat reservation</dt><dd className="capitalize">{payment.reservation || "Awaiting reservation"}</dd></div>
        {obligation && <>
          {hasGst && obligation.base_amount_paise !== undefined && (
            <>
              <div><dt className="text-fg-muted">Base admission fee</dt><dd>{money(obligation.base_amount_paise, obligation.currency)}</dd></div>
              <div><dt className="text-fg-muted">GST ({formatGstRate(obligation.gst_rate_bps)})</dt><dd>{money(obligation.gst_amount_paise ?? 0, obligation.currency)}</dd></div>
            </>
          )}
          <div><dt className="text-fg-muted">{hasGst ? "Final payable amount (incl. GST)" : "Admission fee"}</dt><dd className="font-semibold text-white">{money(obligation.amount_paise, obligation.currency)}</dd></div>
          <div><dt className="text-fg-muted">Payment deadline</dt><dd><time dateTime={obligation.deadline_at}>{new Date(obligation.deadline_at).toLocaleString()}</time></dd></div>
        </>}
        {payment.order && <div className="break-all"><dt className="text-fg-muted">Payment order</dt><dd>{payment.order.id} · {payment.order.state}</dd></div>}
        {admin && payment.order?.provider_order_id && <div className="break-all"><dt className="text-fg-muted">Provider order</dt><dd>{payment.order.provider_order_id}</dd></div>}
      </dl>
      {payment.attempts.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold">Payment attempts</h3>
          <ul className="space-y-2 text-sm">
            {payment.attempts.map((attempt) => (
              <li key={attempt.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2">
                <span className="min-w-0 break-all">
                  {attempt.status === "SUCCESS" ? "Provider verified" : attempt.status.toLowerCase().replaceAll("_", " ")} · {money(attempt.amount_paise, attempt.currency)}
                  {admin && <span className="block text-xs text-fg-muted">{attempt.provider_payment_id}</span>}
                </span>
                {attempt.receipt_id && <a className="text-brand-cyan underline underline-offset-4 focus-visible:outline focus-visible:outline-2" href={`${receiptPath}/${attempt.receipt_id}`}>Download PDF receipt</a>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {payment.refunds.length > 0 && (
        <div className="space-y-1">
          <h3 className="font-semibold">Refunds</h3>
          <ul className="text-sm text-fg-muted">
            {payment.refunds.map((refund) => <li key={refund.id}>{money(refund.amount_paise)} · {refund.state}</li>)}
          </ul>
        </div>
      )}
      {admin && payment.exceptions?.some((item) => !item.resolved_at) && (
        <div className="rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-200">
          <h3 className="font-semibold">Open reconciliation exceptions</h3>
          <ul>{payment.exceptions.filter((item) => !item.resolved_at).map((item) => <li key={item.id}>{item.code.replaceAll("_", " ")}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
