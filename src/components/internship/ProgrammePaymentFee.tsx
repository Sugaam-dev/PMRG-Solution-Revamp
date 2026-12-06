"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { apiFetch } from "@/lib/api-client";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import { money, paymentError, paymentField, rupeesToPaise } from "@/lib/payments";

type Fee = { id: string; version: number; amount_paise: number; active: boolean; configured_at: string };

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

  async function save() {
    setError("");
    setNotice("");
    try {
      const paise = rupeesToPaise(amount.trim());
      if (!window.confirm(`Save ${money(paise)} as the ${active ? "active" : "inactive"} admission fee for ${name}?`)) return;
      setBusy(true);
      await apiFetch(path, { method: "PUT", body: { amount_paise: paise, currency: "INR", active } });
      await load();
      setNotice("Admission fee version saved.");
    } catch (error) {
      setError(paymentError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full space-y-2 border-t border-white/10 pt-3 text-white">
      <p className={fees?.[0]?.active ? "text-fg-muted" : "text-amber-200"}>
        {fees === undefined ? "Loading admission fee…" : fees[0]?.active ? `Active admission fee · ${money(fees[0].amount_paise)}` : "Admission fee is unconfigured or inactive."}
      </p>
      <p className="text-fg-muted">Saved versions apply to new payment windows. Existing obligations keep their original fee.</p>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <label>Admission fee in INR
          <input required inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} className={`mt-1 block w-36 ${paymentField}`} />
        </label>
        <label className="inline-flex items-center gap-2 py-2">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /> Active fee
        </label>
        <Button type="submit" size="sm" disabled={busy}>{busy ? "Saving…" : "Save admission fee"}</Button>
      </form>
      {error && <p role="alert" className="text-rose-300">{error}</p>}
      {notice && <p role="status" className="text-emerald-300">{notice}</p>}
      {!!fees?.length && <details className="text-fg-muted">
        <summary className="cursor-pointer text-brand-cyan">View fee history</summary>
        <ul className="mt-2 space-y-1">
          {fees.map((fee) => <li key={fee.id}>Version {fee.version} · {money(fee.amount_paise)} · {fee.active ? "Active at configuration" : "Inactive"} · {new Date(fee.configured_at).toLocaleString()}</li>)}
        </ul>
      </details>}
    </div>
  );
}
