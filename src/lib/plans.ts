export type InternshipPlanCode = "basic" | "standard" | "premium";
export type PaymentMode = "one_time" | "installments";

export type PublicPlanDTO = {
  id?: string;
  code: InternshipPlanCode;
  name: string;
  tagline: string;
  base_price_paise: number;
  one_time_discount_paise: number;
  one_time_price_paise: number;
  installment_count: number;
  installment_base_paise?: number;
  gst_rate_bps?: number;
  one_time_gst_paise?: number;
  one_time_total_paise?: number;
  installment_gst_paise?: number;
  installment_total_paise?: number;
  full_installment_total_paise?: number;
  second_installment_note: string;
  support_hours: number | null;
  support_label: string;
  project_count: number;
  includes_live_project: boolean;
  includes_training: boolean;
  includes_company_email: boolean;
  includes_company_tools: boolean;
  tools_label: string;
  stipend_paise: number;
  stipend_note: string;
  includes_ppo_opportunity: boolean;
  ppo_note: string;
  includes_certificate: boolean;
  is_active: boolean;
  display_order: number;
};

export type PlanBenefitItem = {
  label: string;
  detail?: string;
  included: boolean;
};

export const DEFAULT_INTERNSHIP_PLANS: PublicPlanDTO[] = [
  {
    code: "basic",
    name: "Basic Plan",
    tagline: "Essential guided exposure with 1 project and completion certificate.",
    base_price_paise: 500000,
    one_time_discount_paise: 0,
    one_time_price_paise: 500000,
    installment_count: 1,
    second_installment_note: "Single payment (1 installment)",
    support_hours: 60,
    support_label: "60 hours total support over 6 months",
    project_count: 1,
    includes_training: false,
    includes_live_project: false,
    includes_company_email: false,
    includes_company_tools: false,
    tools_label: "No company tools access",
    stipend_paise: 0,
    stipend_note: "No stipend",
    includes_ppo_opportunity: false,
    ppo_note: "No PPO opportunity",
    includes_certificate: true,
    is_active: true,
    display_order: 1,
  },
  {
    code: "standard",
    name: "Standard Plan",
    tagline: "Structured training, 2 projects, company email & tools, and 6-month PPO assessment.",
    base_price_paise: 1500000,
    one_time_discount_paise: 100000,
    one_time_price_paise: 1400000,
    installment_count: 2,
    second_installment_note: "2nd installment due after 3 months",
    support_hours: 180,
    support_label: "180 hours total support over 6 months",
    project_count: 2,
    includes_training: true,
    includes_live_project: false,
    includes_company_email: true,
    includes_company_tools: true,
    tools_label: "Company tools access",
    stipend_paise: 0,
    stipend_note: "No stipend",
    includes_ppo_opportunity: true,
    ppo_note: "PPO opportunity after passing 6-month assessment",
    includes_certificate: true,
    is_active: true,
    display_order: 2,
  },
  {
    code: "premium",
    name: "Premium Plan",
    tagline: "Full business-hours support, live project exposure, 3-month stipend evaluation, and PPO track.",
    base_price_paise: 2400000,
    one_time_discount_paise: 300000,
    one_time_price_paise: 2100000,
    installment_count: 3,
    second_installment_note: "3 installments (or save ₹3,000 one-time)",
    support_hours: null,
    support_label: "Full support over business hours",
    project_count: 2,
    includes_training: true,
    includes_live_project: true,
    includes_company_email: true,
    includes_company_tools: true,
    tools_label: "All company tools access",
    stipend_paise: 1200000,
    stipend_note: "₹12,000 PMRG stipend (if assessment passed after 3 months)",
    includes_ppo_opportunity: true,
    ppo_note: "PPO opportunity after 6 months of internship",
    includes_certificate: true,
    is_active: true,
    display_order: 3,
  },
];

export function formatRupeesWhole(paise: number): string {
  const rupees = Math.round(paise / 100);
  return `₹${new Intl.NumberFormat("en-IN").format(rupees)}`;
}

export function normalizePlanCode(value?: string | null): InternshipPlanCode {
  const v = (value ?? "").trim().toLowerCase();
  if (v === "basic" || v === "standard" || v === "premium") {
    return v;
  }
  return "standard";
}

export function normalizePaymentMode(planCode: InternshipPlanCode, mode?: string | null): PaymentMode {
  if (planCode === "basic") return "one_time";
  return (mode ?? "").trim().toLowerCase() === "one_time" ? "one_time" : "installments";
}

export function getPlanByCode(plans: PublicPlanDTO[] | undefined, code?: string | null): PublicPlanDTO {
  const list = plans && plans.length > 0 ? plans : DEFAULT_INTERNSHIP_PLANS;
  const normalized = normalizePlanCode(code);
  return list.find((p) => p.code === normalized) ?? DEFAULT_INTERNSHIP_PLANS[1];
}

export function getPlanTotalBasePaise(plan: PublicPlanDTO, mode: PaymentMode): number {
  if (plan.installment_count <= 1 || mode === "one_time") {
    return Math.max(100, plan.base_price_paise - plan.one_time_discount_paise);
  }
  return plan.base_price_paise;
}

export function getPlanInstallmentBasePaise(plan: PublicPlanDTO, mode: PaymentMode): number {
  if (plan.installment_count <= 1 || mode === "one_time") {
    return getPlanTotalBasePaise(plan, "one_time");
  }
  return Math.floor((plan.base_price_paise + Math.floor(plan.installment_count / 2)) / plan.installment_count);
}

export function getPlanSupportLabel(plan: PublicPlanDTO): string {
  const label = (plan.support_label ?? "").trim();
  if (label) return label;
  return plan.support_hours && plan.support_hours > 0
    ? `${plan.support_hours} hours total over 6 months`
    : "Full support over business hours";
}

export function getPlanProjectsLabel(plan: PublicPlanDTO): string {
  const count = plan.project_count > 0 ? plan.project_count : 1;
  const base = `${count} ${count === 1 ? "project" : "projects"}`;
  return plan.includes_live_project ? `${base} + Live project opportunity` : base;
}

export function getPlanBenefits(plan: PublicPlanDTO): PlanBenefitItem[] {
  const hasStipend = (plan.stipend_paise ?? 0) > 0;
  return [
    {
      included: true,
      label: getPlanSupportLabel(plan),
    },
    {
      included: true,
      label: getPlanProjectsLabel(plan),
    },
    {
      included: Boolean(plan.includes_training),
      label: plan.includes_training ? "Proper structured training" : "No structured training sessions",
    },
    {
      included: Boolean(plan.includes_live_project),
      label: plan.includes_live_project ? "Live client project opportunity" : "No live project opportunity",
    },
    {
      included: Boolean(plan.includes_company_email),
      label: plan.includes_company_email ? "Official PMRG company email ID" : "No company email ID",
    },
    {
      included: Boolean(plan.includes_company_tools),
      label: plan.includes_company_tools
        ? (plan.tools_label ?? "").trim() ||
          (plan.code === "premium" ? "All company engineering tools access" : "Company tools access")
        : "No company tools access",
    },
    {
      included: hasStipend,
      label: hasStipend
        ? (plan.stipend_note ?? "").trim() || `${formatRupeesWhole(plan.stipend_paise)} stipend (3-month assessment pass)`
        : "No stipend opportunity",
    },
    {
      included: Boolean(plan.includes_ppo_opportunity),
      label: plan.includes_ppo_opportunity
        ? (plan.ppo_note ?? "").trim() || "PPO opportunity after 6 months"
        : "No PPO opportunity",
    },
    {
      included: Boolean(plan.includes_certificate),
      label: "Internship completion certificate",
    },
  ];
}
