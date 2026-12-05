"use client";

import { useEffect, useState } from "react";
import { Award, CheckCircle2, GraduationCap, IndianRupee } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import type { PublicCohortDTO, PublicProgrammeResponse } from "@/components/internship/LiveProgrammeSection";

function formatINR(rupees: number): string {
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export function AuthBrandPanel() {
  const [cohort, setCohort] = useState<PublicCohortDTO | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    apiFetch<PublicProgrammeResponse>("/public/programme", { signal: ctrl.signal })
      .then((res) => {
        setCohort(res.programmes?.[0]?.cohorts?.[0] ?? null);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  const duration = cohort?.duration_months;
  const monthlyFee = cohort?.monthly_fee_paise !== undefined ? Math.round(cohort.monthly_fee_paise / 100) : null;
  const stipend = cohort?.ppo_stipend_paise !== undefined ? Math.round(cohort.ppo_stipend_paise / 100) : null;
  const ctc = cohort?.indicative_ctc_label || "—";
  const inst2Month = cohort?.installment2_due_month;

  return (
    <div className="sticky top-28 rounded-3xl border border-brand-cyan/25 bg-[#0A132A]/85 p-8 shadow-[0_24px_70px_rgba(2,6,23,0.8)] backdrop-blur-xl">
      <div className="inline-flex items-center gap-2 rounded-full border border-brand-cyan/30 bg-brand/20 px-3.5 py-1 font-mono text-[11px] font-semibold text-brand-cyan">
        <GraduationCap className="h-3.5 w-3.5" />
        PMRG Industry Internship
      </div>

      <h2 className="mt-5 text-3xl font-bold leading-tight text-white">
        Build real software.{" "}
        <span className="text-brand-cyan">Earn your PPO.</span>
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-fg-muted">
        Join students from colleges across India in a structured{duration ? ` ${duration}-month` : ""} hybrid engineering programme with mentor reviews and live projects.
      </p>

      <div className="mt-7 space-y-3.5">
        {[
          {
            icon: CheckCircle2,
            title: "Step 1–2: Register, Upload Resume & Pick 1-Hr Slot",
            desc: `Choose an available 1-hour interaction slot with PMRG${monthlyFee !== null ? `, then pay ${formatINR(monthlyFee)}/mo (M1–3)` : ""}.`,
          },
          {
            icon: IndianRupee,
            title: `Months 4–6: ${stipend !== null ? `${formatINR(stipend)}/mo` : "—"} Merit Stipend`,
            desc: `${inst2Month ? `Installment 2 due in Month ${inst2Month}. ` : ""}Top performers join live PPO projects.`,
          },
          {
            icon: Award,
            title: `Full-Time Offer: ${ctc} Indicative CTC`,
            desc: "Merit-based PPO upon completing programme & semester requirements.",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/20 text-brand-cyan border border-brand-cyan/30">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{item.title}</p>
                <p className="mt-0.5 text-xs text-fg-muted">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
