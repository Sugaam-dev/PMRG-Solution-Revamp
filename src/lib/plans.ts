export type InternshipPlanCode = "basic" | "standard" | "premium";
export type PaymentMode = "one_time" | "installments";

export type PublicPlanDTO = {
  code: InternshipPlanCode;
  name: string;
  tagline: string;
  base_price_paise: number;
  one_time_discount_paise: number;
  one_time_price_paise: number;
  installment_count: number;
  installment_schedule_label: string;
  support_hours: number | null;
  support_label: string;
  project_count: number;
  projects_label: string;
  includes_training: boolean;
  includes_live_project: boolean;
  includes_company_email: boolean;
  includes_tools_access: boolean;
  includes_stipend: boolean;
  stipend_amount_paise: number;
  stipend_label: string | null;
  includes_ppo: boolean;
  ppo_label: string | null;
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
    installment_schedule_label: "Single payment (1 installment)",
    support_hours: 60,
    support_label: "60 hours total over 6 months",
    project_count: 1,
    projects_label: "1 guided project",
    includes_training: false,
    includes_live_project: false,
    includes_company_email: false,
    includes_tools_access: false,
    includes_stipend: false,
    stipend_amount_paise: 0,
    stipend_label: null,
    includes_ppo: false,
    ppo_label: null,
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
    installment_schedule_label: "2 installments (2nd installment after 3 months)",
    support_hours: 180,
    support_label: "180 hours total over 6 months",
    project_count: 2,
    projects_label: "2 complete projects",
    includes_training: true,
    includes_live_project: false,
    includes_company_email: true,
    includes_tools_access: true,
    includes_stipend: false,
    stipend_amount_paise: 0,
    stipend_label: null,
    includes_ppo: true,
    ppo_label: "PPO opportunity after passing 6-month assessment",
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
    installment_schedule_label: "3 installments (save ₹3,000 on one-time payment)",
    support_hours: null,
    support_label: "Full support over business hours",
    project_count: 2,
    projects_label: "2 core projects + Live project opportunity",
    includes_training: true,
    includes_live_project: true,
    includes_company_email: true,
    includes_tools_access: true,
    includes_stipend: true,
    stipend_amount_paise: 1200000,
    stipend_label: "₹12,000 PMRG stipend (if assessment passed after 3 months)",
    includes_ppo: true,
    ppo_label: "PPO opportunity after 6 months of internship",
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

export function getPlanBenefits(plan: PublicPlanDTO): PlanBenefitItem[] {
  return [
    {
      included: true,
      label: plan.support_label,
    },
    {
      included: true,
      label: plan.projects_label,
    },
    {
      included: plan.includes_training,
      label: plan.includes_training ? "Proper structured training" : "No structured training sessions",
    },
    {
      included: plan.includes_live_project,
      label: plan.includes_live_project ? "Live client project opportunity" : "No live project opportunity",
    },
    {
      included: plan.includes_company_email,
      label: plan.includes_company_email ? "Official PMRG company email ID" : "No company email ID",
    },
    {
      included: plan.includes_tools_access,
      label:
        plan.code === "premium" && plan.includes_tools_access
          ? "All company engineering tools access"
          : plan.includes_tools_access
            ? "Company tools access"
            : "No company tools access",
    },
    {
      included: plan.includes_stipend,
      label: plan.includes_stipend
        ? plan.stipend_label || "₹12,000 stipend (3-month assessment pass)"
        : "No stipend opportunity",
    },
    {
      included: plan.includes_ppo,
      label: plan.includes_ppo ? plan.ppo_label || "PPO opportunity after 6 months" : "No PPO opportunity",
    },
    {
      included: plan.includes_certificate,
      label: "Internship completion certificate",
    },
  ];
}
