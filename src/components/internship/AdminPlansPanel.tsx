"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Layers, Loader2, Save, X } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { formatGstRate, money } from "@/lib/payments";
import {
  DEFAULT_INTERNSHIP_PLANS,
  formatRupeesWhole,
  getPlanProjectsLabel,
  getPlanSupportLabel,
  type PublicPlanDTO,
} from "@/lib/plans";

type Props = {
  onError: (msg: string) => void;
  onSuccess: (msg: string) => void;
};

type PlanDraft = {
  baseInr: string;
  discountInr: string;
  secondInstallmentNote: string;
  supportHours: string;
  supportLabel: string;
  projectCount: string;
  includesTraining: boolean;
  includesLiveProject: boolean;
  includesCompanyEmail: boolean;
  includesCompanyTools: boolean;
  toolsLabel: string;
  stipendInr: string;
  stipendNote: string;
  includesPpoOpportunity: boolean;
  ppoNote: string;
  includesCertificate: boolean;
  isActive: boolean;
};

function toDraft(p: PublicPlanDTO): PlanDraft {
  return {
    baseInr: String(Math.round(p.base_price_paise / 100)),
    discountInr: String(Math.round(p.one_time_discount_paise / 100)),
    secondInstallmentNote: p.second_installment_note || "",
    supportHours: p.support_hours != null ? String(p.support_hours) : "",
    supportLabel: p.support_label || "",
    projectCount: String(p.project_count || 1),
    includesTraining: Boolean(p.includes_training),
    includesLiveProject: Boolean(p.includes_live_project),
    includesCompanyEmail: Boolean(p.includes_company_email),
    includesCompanyTools: Boolean(p.includes_company_tools),
    toolsLabel: p.tools_label || "",
    stipendInr: String(Math.round((p.stipend_paise ?? 0) / 100)),
    stipendNote: p.stipend_note || "",
    includesPpoOpportunity: Boolean(p.includes_ppo_opportunity),
    ppoNote: p.ppo_note || "",
    includesCertificate: Boolean(p.includes_certificate),
    isActive: Boolean(p.is_active),
  };
}

export function AdminPlansPanel({ onError, onSuccess }: Props) {
  const [plans, setPlans] = useState<PublicPlanDTO[]>(DEFAULT_INTERNSHIP_PLANS);
  const [loading, setLoading] = useState(true);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const [saving, setSaving] = useState(false);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ plans: PublicPlanDTO[] }>("/admin/plans");
      if (res.plans && res.plans.length > 0) {
        setPlans(res.plans);
      }
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to load internship plans.");
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  async function handleSave(plan: PublicPlanDTO) {
    if (!draft || saving) return;
    const baseRupees = Number.parseInt(draft.baseInr.trim(), 10);
    const discountRupees = Number.parseInt(draft.discountInr.trim() || "0", 10);
    const stipendRupees = Number.parseInt(draft.stipendInr.trim() || "0", 10);
    const projectCount = Number.parseInt(draft.projectCount.trim() || "1", 10);

    if (!Number.isFinite(baseRupees) || baseRupees < 1) {
      onError("Base price must be at least ₹1.");
      return;
    }
    if (!Number.isFinite(discountRupees) || discountRupees < 0 || discountRupees >= baseRupees) {
      onError("One-time discount must be between ₹0 and less than the base price.");
      return;
    }

    const supportHoursVal = draft.supportHours.trim() ? Number.parseInt(draft.supportHours.trim(), 10) : 0;
    if (!Number.isFinite(supportHoursVal) || supportHoursVal < 0) {
      onError("Support hours must be a non-negative integer or blank for unlimited business hours.");
      return;
    }

    setSaving(true);
    onError("");
    try {
      const updated = await apiFetch<PublicPlanDTO>(`/admin/plans/${plan.code}`, {
        method: "PATCH",
        body: {
          base_price_paise: baseRupees * 100,
          one_time_discount_paise: discountRupees * 100,
          second_installment_note: draft.secondInstallmentNote.trim(),
          support_hours: supportHoursVal,
          support_label: draft.supportLabel.trim() || getPlanSupportLabel(plan),
          project_count: projectCount,
          includes_training: draft.includesTraining,
          includes_live_project: draft.includesLiveProject,
          includes_company_email: draft.includesCompanyEmail,
          includes_company_tools: draft.includesCompanyTools,
          tools_label: draft.toolsLabel.trim(),
          stipend_paise: Math.max(0, stipendRupees) * 100,
          stipend_note: draft.stipendNote.trim(),
          includes_ppo_opportunity: draft.includesPpoOpportunity,
          ppo_note: draft.ppoNote.trim(),
          includes_certificate: draft.includesCertificate,
          is_active: draft.isActive,
        },
      });
      setPlans((prev) => prev.map((item) => (item.code === updated.code ? updated : item)));
      setEditingCode(null);
      setDraft(null);
      onSuccess(`${updated.name} updated across public showcase, candidate portal, and invoices.`);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : "Failed to save plan settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-line bg-[#0A132A] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Layers className="h-5 w-5 text-brand-cyan" />
            Internship Tier Plans (Basic · Standard · Premium)
          </h2>
          <p className="mt-1 text-xs text-fg-muted">
            Authoritative pricing (+ {formatGstRate()} GST), installment discounts, support hours, stipend, and PPO flags served to public, candidate, and payment flows.
          </p>
        </div>
        {loading && (
          <span className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading plans…
          </span>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => {
          const isEditing = editingCode === plan.code && draft !== null;
          const hasStipend = (plan.stipend_paise ?? 0) > 0;
          return (
            <div
              key={plan.code}
              className="flex flex-col justify-between rounded-xl border border-white/15 bg-[#060D1E]/75 p-4 text-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-brand-cyan">
                      {plan.code}
                    </span>
                    <h3 className="text-base font-bold text-white">{plan.name}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        plan.is_active
                          ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                          : "border-rose-400/40 bg-rose-500/15 text-rose-200"
                      }`}
                    >
                      {plan.is_active ? "Active" : "Inactive"}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        if (isEditing) {
                          setEditingCode(null);
                          setDraft(null);
                        } else {
                          setEditingCode(plan.code);
                          setDraft(toDraft(plan));
                        }
                      }}
                    >
                      {isEditing ? "Cancel" : "Edit"}
                    </Button>
                  </div>
                </div>

                {!isEditing ? (
                  <div className="mt-3 space-y-2">
                    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                      <p className="text-lg font-bold text-white">
                        {formatRupeesWhole(plan.base_price_paise)}{" "}
                        <span className="text-xs font-normal text-brand-cyan">+ GST</span>
                      </p>
                      <p className="text-fg-muted">
                        {plan.installment_count} {plan.installment_count === 1 ? "installment" : "installments"}
                        {plan.second_installment_note ? ` · ${plan.second_installment_note}` : ""}
                      </p>
                      {plan.one_time_discount_paise > 0 && (
                        <p className="mt-1 text-emerald-300">
                          One-time: {formatRupeesWhole(plan.one_time_price_paise)} + GST (save{" "}
                          {money(plan.one_time_discount_paise)})
                        </p>
                      )}
                    </div>

                    <ul className="space-y-1.5 pt-1">
                      <li className="flex items-center gap-1.5 text-slate-200">
                        <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        <span>{getPlanSupportLabel(plan)}</span>
                      </li>
                      <li className="flex items-center gap-1.5 text-slate-200">
                        <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        <span>{getPlanProjectsLabel(plan)}</span>
                      </li>
                      {[
                        { ok: plan.includes_training, text: "Proper training" },
                        { ok: plan.includes_live_project, text: "Live project opportunity" },
                        { ok: plan.includes_company_email, text: "Company email ID" },
                        {
                          ok: plan.includes_company_tools,
                          text: plan.includes_company_tools
                            ? plan.tools_label || "Company tools access"
                            : "No company tools access",
                        },
                        {
                          ok: hasStipend,
                          text: hasStipend
                            ? `Stipend ${formatRupeesWhole(plan.stipend_paise)}`
                            : "No stipend",
                        },
                        { ok: plan.includes_ppo_opportunity, text: "PPO opportunity" },
                        { ok: plan.includes_certificate, text: "Completion certificate" },
                      ].map((row) => (
                        <li key={row.text} className="flex items-center gap-1.5">
                          {row.ok ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <X className="h-3.5 w-3.5 text-rose-400/75 shrink-0" />
                          )}
                          <span className={row.ok ? "text-slate-200" : "text-slate-400"}>{row.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-fg-muted">Base Price (₹ excl. GST)</span>
                        <input
                          type="number"
                          min={1}
                          value={draft.baseInr}
                          onChange={(e) => setDraft({ ...draft, baseInr: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                      <label className="block">
                        <span className="text-fg-muted">One-Time Discount (₹)</span>
                        <input
                          type="number"
                          min={0}
                          value={draft.discountInr}
                          onChange={(e) => setDraft({ ...draft, discountInr: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                      <label className="block">
                        <span className="text-fg-muted">Support Hours (blank = full)</span>
                        <input
                          type="number"
                          min={0}
                          value={draft.supportHours}
                          placeholder="Full hours"
                          onChange={(e) => setDraft({ ...draft, supportHours: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                      <label className="block">
                        <span className="text-fg-muted">Project Count</span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={draft.projectCount}
                          onChange={(e) => setDraft({ ...draft, projectCount: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                    </div>

                    <label className="block">
                      <span className="text-fg-muted">Support Label</span>
                      <input
                        type="text"
                        value={draft.supportLabel}
                        onChange={(e) => setDraft({ ...draft, supportLabel: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-fg-muted">Installment Schedule Note</span>
                      <input
                        type="text"
                        value={draft.secondInstallmentNote}
                        onChange={(e) => setDraft({ ...draft, secondInstallmentNote: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                      {(
                        [
                          ["includesTraining", "Proper Training"],
                          ["includesLiveProject", "Live Project"],
                          ["includesCompanyEmail", "Company Email ID"],
                          ["includesCompanyTools", "Company Tools Access"],
                          ["includesPpoOpportunity", "PPO Opportunity"],
                          ["includesCertificate", "Certificate"],
                          ["isActive", "Plan Active"],
                        ] as const
                      ).map(([field, label]) => (
                        <label key={field} className="flex items-center gap-1.5 text-slate-200">
                          <input
                            type="checkbox"
                            checked={draft[field]}
                            onChange={(e) => setDraft({ ...draft, [field]: e.target.checked })}
                            className="accent-cyan-400"
                          />
                          {label}
                        </label>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-fg-muted">Stipend Amount (₹, 0 = none)</span>
                        <input
                          type="number"
                          min={0}
                          value={draft.stipendInr}
                          onChange={(e) => setDraft({ ...draft, stipendInr: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                      <label className="block">
                        <span className="text-fg-muted">Tools Label</span>
                        <input
                          type="text"
                          value={draft.toolsLabel}
                          onChange={(e) => setDraft({ ...draft, toolsLabel: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                    </div>

                    <div className="flex justify-end pt-1">
                      <Button
                        type="button"
                        size="sm"
                        disabled={saving}
                        onClick={() => void handleSave(plan)}
                      >
                        <Save className="mr-1 h-3.5 w-3.5" />
                        {saving ? "Saving…" : "Save Plan"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
