"use client";

import { useCallback, useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { AdminAddStudentModal } from "@/components/internship/AdminAddStudentModal";
import { AdminPaymentPanel } from "@/components/internship/AdminPaymentPanel";
import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/DatePicker";
import { apiFetch } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useLiveSync } from "@/lib/use-live-sync";
import { formatInternshipPlanName, money, paymentError, paymentField, paymentLabels } from "@/lib/payments";

type Row = {
  enrollment_id: string;
  candidate: string;
  programme: string;
  cohort: string;
  amount_paise: number | null;
  deadline_at: string | null;
  internship_plan?: string;
  payment_mode?: string;
  installment_plan?: string;
  installment_number?: number;
  installment_count?: number;
  installment_label?: string;
  invoice_number?: string;
  installments_paid?: number;
  status: string;
};
type Stats = Record<string, number> & { gross_paise: string; refunded_paise: string; net_paise: string };
type Option = { id: string; name: string };
type Exception = { id: string; code: string; order_ref: string };

export default function AdminPaymentPage() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Payments /> : <p className="rounded-xl border border-line p-5">Administrator access required.</p>;
}

function Payments() {
  const [rows, setRows] = useState<Row[]>([]);
  const [stats, setStats] = useState<Stats>();
  const [exceptions, setExceptions] = useState<Exception[]>([]);
  const [programmes, setProgrammes] = useState<Option[]>([]);
  const [cohorts, setCohorts] = useState<Option[]>([]);
  const [filters, setFilters] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState("");
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  const update = useCallback(async (silent: boolean | unknown = false) => {
    const isSilent = silent === true;
    if (!isSilent) {
      setBusy(true);
      setError("");
    }
    try {
      const [list, totals, open] = await Promise.all([
        apiFetch<{ payments: Row[]; total: number }>(`/admin/payments?page=${page}&${filters}`),
        apiFetch<Stats>("/admin/payments/stats"),
        apiFetch<{ exceptions: Exception[] | null }>("/admin/payments/exceptions"),
      ]);
      setRows(list.payments);
      setTotal(list.total ?? 0);
      setStats(totals);
      setExceptions(open.exceptions ?? []);
    } catch (error) {
      if (!isSilent) setError(paymentError(error));
    } finally {
      if (!isSilent) setBusy(false);
    }
  }, [filters, page]);

  const totalPages = Math.max(1, Math.ceil(total / 50));

  useEffect(() => { void update(false); }, [update]);
  useLiveSync(() => update(true), { pauseWhen: busy || showAddStudent });
  useEffect(() => {
    Promise.all([
      apiFetch<{ programmes: Option[] }>("/admin/programmes"),
      apiFetch<{ cohorts: Option[] }>("/admin/cohorts"),
    ]).then(([p, c]) => { setProgrammes(p.programmes ?? []); setCohorts(c.cohorts ?? []); })
      .catch((error: unknown) => setError(paymentError(error)));
    setSelected(new URLSearchParams(window.location.search).get("enrollment") ?? "");
  }, []);

  const counts = [
    ["Selected", "selected"], ["Payment windows", "obligations"], ["Awaiting fee", "awaiting_fee"], ["Ready to activate", "ready_to_activate"],
    ["Unpaid", "unpaid"], ["Awaiting verification", "verification_required"], ["Provider verified", "collected"],
    ["Admission complete", "admitted"], ["Failed attempts", "failed_attempts"], ["Expired windows", "expired"],
    ["Open exceptions", "exceptions"], ["Reserved seats", "reserved"], ["Confirmed seats", "confirmed"],
    ["Pending refunds", "pending_refunds"], ["Verified refunds", "verified_refunds"], ["Failed refunds", "failed_refunds"],
  ];

  return (
    <div className="space-y-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Admission payments</h1>
        <Button type="button" size="sm" onClick={() => setShowAddStudent(true)}>
          <UserPlus className="mr-1.5 h-4 w-4" /> Add Student &amp; Payment Link
        </Button>
      </div>
      {error && <p role="alert" className="text-rose-300">{error}</p>}
      {stats && <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-white/10 sm:grid-cols-3 lg:grid-cols-4">
        {counts.map(([label, key]) => (
          <div key={key} className="bg-[#0A132A] p-3"><dt className="text-xs text-fg-muted">{label}</dt><dd className="text-xl font-semibold">{stats[key]}</dd></div>
        ))}
        {([["Verified gross", stats.gross_paise], ["Verified refunds", stats.refunded_paise], ["Net verified collection", stats.net_paise]] as const).map(([label, amount]) => (
          <div key={label} className="bg-[#0A132A] p-3"><dt className="text-xs text-fg-muted">{label}</dt><dd className="break-all font-semibold">{money(amount)}</dd></div>
        ))}
      </dl>}
      <form className="grid gap-3 rounded-xl border border-line bg-[#0A132A] p-4 sm:grid-cols-2 xl:grid-cols-3" onSubmit={(event) => {
        event.preventDefault();
        const params = new URLSearchParams();
        new FormData(event.currentTarget).forEach((value, key) => { if (value) params.set(key, String(value)); });
        setPage(1);
        setFilters(params.toString());
      }}>
        <label className="text-sm">Candidate name or enrolment ID
          <input name="search" className={`mt-1 block w-full ${paymentField}`} maxLength={150} />
        </label>
        {[{ label: "Programme", name: "programme", options: programmes }, { label: "Batch", name: "cohort", options: cohorts }].map(({ label, name, options }) => (
          <label key={name} className="text-sm">{label}
            <select name={name} className={`mt-1 block w-full ${paymentField}`}>
              <option value="">All</option>{options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
        ))}
        <label className="text-sm">Payment status
          <select name="status" className={`mt-1 block w-full ${paymentField}`}>
            <option value="">All</option>
            {["fee_missing", "awaiting_activation", "unpaid", "verification_pending", "admitted", "cancelled", "review", "expired"].map((status) =>
              <option key={status} value={status}>{paymentLabels[status]}</option>)}
          </select>
        </label>
        <label className="text-sm">Selected from (UTC)
          <DatePicker name="from" className="mt-1" inputClassName={paymentField} />
        </label>
        <label className="text-sm">Selected before (UTC)
          <DatePicker name="until" className="mt-1" inputClassName={paymentField} />
        </label>
        <Button type="submit" size="sm" disabled={busy}>Apply filters</Button>
      </form>
      <div className="overflow-x-auto rounded-xl border border-line bg-[#0A132A]">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-white/[0.04] text-fg-muted">
            <tr>{["Candidate", "Programme and batch", "Expected amount", "Status", "Record"].map((text) => <th scope="col" key={text} className="p-3">{text}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {rows.map((row) => <tr key={row.enrollment_id}>
              <td className="p-3 font-semibold">{row.candidate}</td>
              <td className="p-3">{row.programme}<span className="block text-xs text-fg-muted">{row.cohort}</span></td>
              <td className="p-3">
                {row.amount_paise === null ? "—" : money(row.amount_paise)}
                {row.internship_plan && (
                  <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-wider text-brand-cyan">
                    {formatInternshipPlanName(row.internship_plan)}
                    {row.payment_mode === "one_time" ? " · One-Time" : row.payment_mode === "installments" ? " · Installments" : ""}
                  </span>
                )}
                {row.installment_label && (
                  <span className="block text-xs text-fg-muted">
                    {row.installment_label}
                    {row.invoice_number ? ` · ${row.invoice_number}` : ""}
                  </span>
                )}
              </td>
              <td className="p-3">
                {paymentLabels[row.status] ?? row.status}
                {(row.installments_paid ?? 0) > 0 && (row.installment_count ?? 0) > 1 && (
                  <span className="block text-xs text-emerald-300">Paid {row.installments_paid}/{row.installment_count}</span>
                )}
              </td>
              <td className="p-3"><button type="button" className="text-brand-cyan underline focus-visible:outline focus-visible:outline-2" aria-label={`View payment for ${row.candidate}`} onClick={() => setSelected(row.enrollment_id)}>View</button></td>
            </tr>)}
          </tbody>
        </table>
        {busy ? <p role="status" className="p-3 text-fg-muted">Loading payment records…</p> :
          rows.length === 0 && <p className="p-3 text-fg-muted">No payment records match these filters.</p>}
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-fg-muted">
        <span>
          Showing page <strong className="text-white">{page}</strong> of{" "}
          <strong className="text-white">{totalPages}</strong> ({total} total)
        </span>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="secondary" disabled={page <= 1 || busy} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button type="button" size="sm" variant="secondary" disabled={page >= totalPages || busy || page >= 200} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      </div>
      {selected && <AdminPaymentPanel key={selected} enrollment={selected} onChange={update} />}
      {exceptions.length > 0 && <details className="rounded-xl border border-amber-400/40 bg-amber-400/5 p-4">
        <summary className="cursor-pointer font-semibold text-amber-200">Reconciliation queue</summary>
        <ul className="mt-2 space-y-1 text-sm">
          {exceptions.map((exception) => <li key={exception.id} className="break-all">{exception.code.replaceAll("_", " ")} · {exception.order_ref}</li>)}
        </ul>
      </details>}
      <AdminAddStudentModal
        open={showAddStudent}
        onClose={() => setShowAddStudent(false)}
        onCreated={async (created) => {
          setSelected(created.enrollment_id);
          await update(false);
        }}
      />
    </div>
  );
}
