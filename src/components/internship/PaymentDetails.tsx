"use client";

import {
  formatGstRate,
  formatInstallmentPlan,
  formatInternshipPlanName,
  money,
  paymentLabels,
  type PaymentView,
} from "@/lib/payments";

export function PaymentDetails({ payment, admin = false }: { payment: PaymentView; admin?: boolean }) {
  const { obligation } = payment;
  const receiptPath = admin ? "/api/v1/admin/payments/receipts" : "/api/v1/student/payments/receipts";
  const invoiceBasePath = admin
    ? `/api/v1/admin/payments/${payment.enrollment_id}/invoice`
    : `/api/v1/student/payments/${payment.enrollment_id}/invoice`;
  const hasGst = Boolean(obligation && (obligation.gst_amount_paise ?? 0) > 0);
  const obligations = payment.obligations ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-brand-cyan" role="status">{paymentLabels[payment.status] ?? payment.status}</p>
        {obligation && (
          <a
            className="text-xs font-semibold text-brand-cyan underline underline-offset-4 hover:text-white focus-visible:outline focus-visible:outline-2"
            href={`${invoiceBasePath}?obligation_id=${obligation.id}`}
          >
            Download Invoice PDF{obligation.invoice_number ? ` (${obligation.invoice_number})` : ""}
          </a>
        )}
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {(payment.internship_plan || obligation?.internship_plan) && (
          <div>
            <dt className="text-fg-muted">Internship plan</dt>
            <dd className="font-semibold text-brand-cyan">
              {formatInternshipPlanName(payment.internship_plan || obligation?.internship_plan)}
              {(payment.payment_mode || obligation?.payment_mode) && (
                <span className="ml-1.5 font-normal text-fg-muted">
                  (
                  {(payment.payment_mode || obligation?.payment_mode) === "one_time"
                    ? "One-Time Payment"
                    : "Installments"}
                  )
                </span>
              )}
            </dd>
          </div>
        )}
        <div><dt className="text-fg-muted">Selection</dt><dd>{payment.selection || "Awaiting decision"}</dd></div>
        <div><dt className="text-fg-muted">Seat reservation</dt><dd className="capitalize">{payment.reservation || "Awaiting reservation"}</dd></div>
        {obligation && <>
          {obligation.installment_plan && (
            <div><dt className="text-fg-muted">Installment plan</dt><dd>{formatInstallmentPlan(obligation.installment_plan)}</dd></div>
          )}
          {obligation.installment_label && (
            <div><dt className="text-fg-muted">Current installment</dt><dd className="font-medium text-white">{obligation.installment_label}</dd></div>
          )}
          {obligation.invoice_number && (
            <div><dt className="text-fg-muted">Invoice number</dt><dd className="font-mono text-xs text-white">{obligation.invoice_number}</dd></div>
          )}
          {(payment.installments_paid ?? 0) > 0 && obligation.installment_count && (
            <div><dt className="text-fg-muted">Installments settled</dt><dd>{payment.installments_paid} of {obligation.installment_count}</dd></div>
          )}
          {hasGst && obligation.base_amount_paise !== undefined && (
            <>
              <div>
                <dt className="text-fg-muted">Base fee{obligation.price_overridden ? " (custom)" : ""}</dt>
                <dd>{money(obligation.base_amount_paise, obligation.currency)}</dd>
              </div>
              <div><dt className="text-fg-muted">GST ({formatGstRate(obligation.gst_rate_bps)})</dt><dd>{money(obligation.gst_amount_paise ?? 0, obligation.currency)}</dd></div>
            </>
          )}
          <div><dt className="text-fg-muted">{hasGst ? "Final payable amount (incl. GST)" : "Fee amount"}</dt><dd className="font-semibold text-white">{money(obligation.amount_paise, obligation.currency)}</dd></div>
          <div><dt className="text-fg-muted">Payment deadline</dt><dd><time dateTime={obligation.deadline_at}>{new Date(obligation.deadline_at).toLocaleString()}</time></dd></div>
        </>}
        {payment.order && <div className="break-all"><dt className="text-fg-muted">Payment order</dt><dd>{payment.order.id} · {payment.order.state}</dd></div>}
        {admin && payment.order?.provider_order_id && <div className="break-all"><dt className="text-fg-muted">Provider order</dt><dd>{payment.order.provider_order_id}</dd></div>}
      </dl>

      {obligation?.status === "cancelled" && (
        <div className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          <p className="font-semibold">This payment link ({obligation.invoice_number || "current invoice"}) has been cancelled.</p>
          {obligation.cancellation_reason && <p className="mt-1 text-xs text-rose-200/90">Reason: {obligation.cancellation_reason}</p>}
        </div>
      )}

      {obligations.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold">Invoices &amp; installment history</h3>
          <ul className="space-y-2 text-xs">
            {obligations.map((ob) => {
              const badgeClass =
                ob.status === "paid"
                  ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                  : ob.status === "cancelled"
                  ? "border-rose-400/40 bg-rose-500/10 text-rose-200"
                  : "border-brand-cyan/40 bg-brand/15 text-brand-cyan";
              return (
                <li key={ob.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{ob.installment_label || "Admission Fee"}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider ${badgeClass}`}>
                        {ob.status ?? "active"}
                      </span>
                      {ob.invoice_number && <span className="font-mono text-fg-muted">{ob.invoice_number}</span>}
                    </div>
                    <p className="text-fg-muted">
                      {formatInstallmentPlan(ob.installment_plan)} · Total {money(ob.amount_paise, ob.currency)}
                      {(ob.gst_amount_paise ?? 0) > 0 && ob.base_amount_paise !== undefined && (
                        <> (Base {money(ob.base_amount_paise, ob.currency)} + {formatGstRate(ob.gst_rate_bps)} GST {money(ob.gst_amount_paise ?? 0, ob.currency)})</>
                      )}
                    </p>
                    {ob.status === "cancelled" && ob.cancellation_reason && (
                      <p className="text-rose-200/80">Cancelled: {ob.cancellation_reason}</p>
                    )}
                  </div>
                  <a
                    className="shrink-0 text-brand-cyan underline underline-offset-4 hover:text-white"
                    href={`${invoiceBasePath}?obligation_id=${ob.id}`}
                  >
                    Invoice PDF
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}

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
