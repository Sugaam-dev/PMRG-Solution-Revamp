"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { apiFetch } from "@/lib/api-client";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import { calculateFeeWithGST, defaultInstallmentBasePaise, formatGstRate, INSTALLMENT_PLANS, money, paymentError, paymentField, rupeesToPaise } from "@/lib/payments";

type Fee = {
  id: string;
  version: number;
  base_amount_paise?: number;
  gst_rate_bps?: number;
  gst_amount_paise?: number;
  amount_paise: number;
  active: boolean;
  configured_at: string;
};

function formatFeeSummary(fee: Fee) {
  if ((fee.gst_amount_paise ?? 0) > 0 && fee.base_amount_paise !== undefined) {
    return `${money(fee.amount_paise)} (Base ${money(fee.base_amount_paise)} + ${formatGstRate(fee.gst_rate_bps)} GST ${money(fee.gst_amount_paise ?? 0)})`;
  }
  return money(fee.amount_paise);
}

export function ProgrammePaymentFee({ programme, name }: { programme: string; name: string }) {
  const [fees, setFees] = useState<Fee[]>();
  const [amount, setAmount] = useState("");
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useAutoDismiss(notice, () => setNotice(""));
  const path = `/admin/programmes/${programme}/payment-fees`;
  const load = useCallback(async () => setFees((await apiFetch<{ fees: Fee[] }>(path)).fees), [path]);
  useEffect(() => { load().catch((error: unknown) => setError(paymentError(error))); }, [load]);

  let preview: { basePaise: number; gstPaise: number; totalPaise: number } | null = null;
  if (amount.trim()) {
    try {
      preview = calculateFeeWithGST(rupeesToPaise(amount.trim()));
    } catch {
      preview = null;
    }
  }

  async function save() {
    setError("");
    setNotice("");
    try {
      const basePaise = rupeesToPaise(amount.trim());
      const calc = calculateFeeWithGST(basePaise);
      if (!window.confirm(
        `Save ${money(calc.totalPaise)} (Base ${money(calc.basePaise)} + 18% GST ${money(calc.gstPaise)}) as the ${active ? "active" : "inactive"} admission fee for ${name}?`
      )) return;
      setBusy(true);
      await apiFetch(path, { method: "PUT", body: { base_amount_paise: basePaise, amount_paise: basePaise, currency: "INR", active } });
      await load();
      setNotice("Admission fee version saved with 18% GST.");
    } catch (error) {
      setError(paymentError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full space-y-2 border-t border-white/10 pt-3 text-white">
      <p className={fees?.[0]?.active ? "text-fg-muted" : "text-amber-200"}>
        {fees === undefined ? "Loading admission fee…" : fees[0]?.active ? `Active admission fee · ${formatFeeSummary(fees[0])}` : "Admission fee is unconfigured or inactive."}
      </p>
      <p className="text-fg-muted">Enter the full 6-month base fee in INR — the backend automatically adds 18% GST and divides by 6 (1-month), 2 (3-month), or 1 (6-month) when generating payment links. Existing obligations keep their original fee.</p>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <label>Full 6-month base fee in INR (excl. 18% GST)
          <input required inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} className={`mt-1 block w-44 ${paymentField}`} />
        </label>
        <label className="inline-flex items-center gap-2 py-2">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /> Active fee
        </label>
        <Button type="submit" size="sm" disabled={busy}>{busy ? "Saving…" : "Save admission fee"}</Button>
      </form>
      {preview && (
        <div className="space-y-1 text-xs text-brand-cyan">
          <p>
            Full 6-month preview after 18% GST: Base {money(preview.basePaise)} + GST (18%) {money(preview.gstPaise)} = <strong>Final payable {money(preview.totalPaise)}</strong>
          </p>
          <p className="text-fg-muted">
            Per installment (incl. 18% GST):{" "}
            {INSTALLMENT_PLANS.map((plan) => {
              const instBase = defaultInstallmentBasePaise(preview.basePaise, plan.value);
              const instCalc = calculateFeeWithGST(instBase);
              return `${plan.shortLabel}: ${money(instCalc.totalPaise)}`;
            }).join(" · ")}
          </p>
        </div>
      )}
      {error && <p role="alert" className="text-rose-300">{error}</p>}
      {notice && <p role="status" className="text-emerald-300">{notice}</p>}
      {!!fees?.length && <details className="text-fg-muted">
        <summary className="cursor-pointer text-brand-cyan">View fee history</summary>
        <ul className="mt-2 space-y-1">
          {fees.map((fee) => <li key={fee.id}>Version {fee.version} · {formatFeeSummary(fee)} · {fee.active ? "Active at configuration" : "Inactive"} · {new Date(fee.configured_at).toLocaleString()}</li>)}
        </ul>
      </details>}
    </div>
  );
}
