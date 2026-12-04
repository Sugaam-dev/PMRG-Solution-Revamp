"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type {
  InternProfile,
  InterviewDay,
  InterviewSlot,
  MilestoneItem,
  TechnicalTrack,
  UserRole,
} from "@/types/internship";
import {
  ADMIN_CONFIGURED_INTERVIEW_DAYS,
  DEFAULT_EVALUATIONS,
  DEFAULT_MILESTONES,
  INTERNSHIP_FAQS,
  TECHNICAL_TRACKS,
} from "@/lib/internship-data";

const STORAGE_KEY = "pmrg_intern_portal_v2";
const ROLE_KEY = "pmrg_user_role_v1";
const BOOKED_SLOTS_KEY = "pmrg_booked_slots_v1";
const ADMIN_CONFIG_KEY = "pmrg_admin_config_v1";

export type AdminConfig = {
  cohortName: string;
  registrationOpen: boolean;
  maxSeats: number;
  slotDurationMinutes: number;
  monthlyFee: number;
  ppoStipend: number;
  indicativeCtc: string;
  installment2DueMonth: number;
  couponCode: string;
  couponDiscountPercent: number;
  cutoffScore: number;
  minAttendance: number;
  weeklyEffortTarget: string;
  blockedSlotIds: string[];
  customDays: InterviewDay[];
  rubricWeights: { id: string; label: string; weight: number }[];
  tracks: TechnicalTrack[];
  faqs: { q: string; a: string }[];
  milestones: MilestoneItem[];
};

const DEFAULT_ADMIN_CONFIG: AdminConfig = {
  cohortName: "Summer–Autumn 2026 Cohort",
  registrationOpen: true,
  maxSeats: 120,
  slotDurationMinutes: 60,
  monthlyFee: 4000,
  ppoStipend: 12000,
  indicativeCtc: "₹3–4 LPA",
  installment2DueMonth: 2,
  couponCode: "PMRG2026",
  couponDiscountPercent: 0,
  cutoffScore: 70,
  minAttendance: 85,
  weeklyEffortTarget: "35–40 hrs/week",
  blockedSlotIds: [],
  customDays: ADMIN_CONFIGURED_INTERVIEW_DAYS,
  rubricWeights: DEFAULT_EVALUATIONS.map((e) => ({
    id: e.id,
    label: e.label,
    weight: e.weight,
  })),
  tracks: TECHNICAL_TRACKS,
  faqs: INTERNSHIP_FAQS.map((f) => ({ q: f.q, a: f.a })),
  milestones: DEFAULT_MILESTONES,
};

export type RegisterPayload = {
  fullName: string;
  email: string;
  phone: string;
  college: string;
  degree: string;
  graduationYear: string;
  city: string;
  tracks: string[];
  resumeName: string;
  resumeDataUrl?: string;
  bookedSlot: InterviewSlot;
};

type AuthContextValue = {
  user: InternProfile | null;
  role: UserRole | null;
  bookedSlotIds: string[];
  adminConfig: AdminConfig;
  hydrated: boolean;
  login: (email: string) => UserRole;
  loginDemo: () => void;
  loginAdminDemo: () => void;
  registerWithSlot: (payload: RegisterPayload) => InternProfile;
  logout: () => void;
  updateProfile: (patch: Partial<InternProfile>) => void;
  updateAdminConfig: (patch: Partial<AdminConfig>) => void;
  toggleAdminBlockedSlot: (slotId: string) => void;
  markInteractionCompleted: () => void;
  assignCompanyEmail: (companyEmail: string) => void;
  payFirstInstallment: (method: string, transactionId: string) => void;
  paySecondInstallment: (method: string, transactionId: string) => void;
  toggleMilestone: (id: string) => void;
};

const DEMO_PROFILE: InternProfile = {
  internId: "PMRG-2026-0418",
  fullName: "Aarav Sharma",
  email: "aarav.sharma@student.edu.in",
  companyEmail: "aarav.sharma@pmrgsolution.com",
  emailVerified: true,
  phone: "+91 98765 43210",
  college: "National Institute of Technology",
  degree: "B.Tech Computer Science & Engineering",
  graduationYear: "2027",
  city: "Pune, Maharashtra",
  tracks: ["fullstack-web", "agentic-ai"],
  cohort: "Summer–Autumn 2026 Cohort",
  currentMonth: 4,
  attendancePercent: 92,
  weeklyHoursLogged: 23,
  mentorName: "Debaabrata Ghosh",
  githubUrl: "https://github.com/aarav-dev",
  linkedinUrl: "https://linkedin.com/in/aarav-sharma",
  resumeName: "Aarav_Sharma_Resume_2026.pdf",
  upiOrBank: "aarav.sharma@okaxis",
  bankIfsc: "HDFC0001245",
  pathway: "ppo",
  ppoStatus: "shortlisted",
  capstoneTitle: "Enterprise RAG Knowledge Copilot with Guardrails",
  capstoneRepo: "https://github.com/aarav-dev/pmrg-rag-copilot",
  bookedSlot: {
    id: "d1-s2",
    dayId: "day-1",
    dayLabel: "Monday",
    dateLabel: "08 Dec 2026",
    timeRange: "11:30 AM – 12:30 PM",
    durationMinutes: 60,
    isBookedByOther: false,
  },
  interactionStatus: "completed",
  onboardingStage: "onboarded",
  installments: [
    {
      id: "m1-3",
      label: "Installment 1 — Months 1 to 3",
      monthsCovered: "Month 1, Month 2, Month 3 (₹4,000 × 3)",
      amount: 12000,
      status: "paid",
      dueLabel: "Paid after Interaction",
      paidDate: "15 Jun 2026",
      transactionId: "PAY_PMRG_984210",
      method: "UPI (GPay)",
    },
    {
      id: "m4-6",
      label: "Installment 2 — Months 4 to 6",
      monthsCovered: "Month 4, Month 5, Month 6 (₹4,000 × 3)",
      amount: 12000,
      status: "due",
      dueLabel: "Due in Month 2",
    },
  ],
  evaluations: DEFAULT_EVALUATIONS,
  milestones: DEFAULT_MILESTONES.map((m, idx) =>
    idx <= 3 ? { ...m, status: "completed" } : { ...m, status: "in-progress" }
  ),
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<InternProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [bookedSlotIds, setBookedSlotIds] = useState<string[]>([]);
  const [adminConfig, setAdminConfig] = useState<AdminConfig>(DEFAULT_ADMIN_CONFIG);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setUser(JSON.parse(raw) as InternProfile);
      const roleRaw = localStorage.getItem(ROLE_KEY) as UserRole | null;
      if (roleRaw === "admin" || roleRaw === "student") {
        setRole(roleRaw);
      } else if (raw) {
        setRole("student");
      }
      const slotsRaw = localStorage.getItem(BOOKED_SLOTS_KEY);
      if (slotsRaw) setBookedSlotIds(JSON.parse(slotsRaw) as string[]);
      const cfgRaw = localStorage.getItem(ADMIN_CONFIG_KEY);
      if (cfgRaw) setAdminConfig({ ...DEFAULT_ADMIN_CONFIG, ...JSON.parse(cfgRaw) });
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  const persistRole = (nextRole: UserRole | null) => {
    setRole(nextRole);
    try {
      if (nextRole) {
        localStorage.setItem(ROLE_KEY, nextRole);
      } else {
        localStorage.removeItem(ROLE_KEY);
      }
    } catch {
      // ignore
    }
  };

  const persist = (next: InternProfile | null) => {
    setUser(next);
    try {
      if (next) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const login = (email: string): UserRole => {
    const clean = email.trim().toLowerCase();
    if (clean.includes("admin")) {
      persistRole("admin");
      return "admin";
    }
    persistRole("student");
    if (
      user &&
      (user.email.toLowerCase() === clean ||
        user.companyEmail?.toLowerCase() === clean)
    ) {
      return "student";
    }
    const namePart = email.split("@")[0]?.replace(/[._-]/g, " ") || "Student";
    const formattedName = namePart.replace(/\b\w/g, (c) => c.toUpperCase());
    persist({
      ...DEMO_PROFILE,
      fullName: formattedName,
      email: email.trim(),
      companyEmail: clean.endsWith("@pmrgsolution.com")
        ? email.trim()
        : `${namePart.toLowerCase().replace(/\s+/g, ".")}@pmrgsolution.com`,
    });
    return "student";
  };

  const loginDemo = () => {
    persistRole("student");
    persist(DEMO_PROFILE);
  };

  const loginAdminDemo = () => {
    persistRole("admin");
  };

  const registerWithSlot = (payload: RegisterPayload): InternProfile => {
    const newProfile: InternProfile = {
      internId: `PMRG-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      fullName: payload.fullName.trim(),
      email: payload.email.trim(),
      emailVerified: true,
      phone: payload.phone,
      college: payload.college.trim(),
      degree: payload.degree.trim(),
      graduationYear: payload.graduationYear,
      city: payload.city.trim(),
      tracks: payload.tracks,
      cohort: "2026 Open Cohort",
      currentMonth: 1,
      attendancePercent: 100,
      weeklyHoursLogged: 0,
      mentorName: "Assigned after Interaction",
      githubUrl: "",
      linkedinUrl: "",
      resumeName: payload.resumeName,
      resumeDataUrl: payload.resumeDataUrl,
      upiOrBank: "",
      bankIfsc: "",
      pathway: "pending-review",
      ppoStatus: "evaluating",
      capstoneTitle: "Assigned in Month 2",
      capstoneRepo: "",
      bookedSlot: payload.bookedSlot,
      interactionStatus: "slot-selected",
      onboardingStage: "slot-booked",
      installments: [
        {
          id: "m1-3",
          label: "Installment 1 — Months 1 to 3",
          monthsCovered: "Month 1, Month 2, Month 3 (₹4,000 × 3)",
          amount: 12000,
          status: "due",
          dueLabel: "Payable after PMRG Interaction",
        },
        {
          id: "m4-6",
          label: "Installment 2 — Months 4 to 6",
          monthsCovered: "Month 4, Month 5, Month 6 (₹4,000 × 3)",
          amount: 12000,
          status: "upcoming",
          dueLabel: "Due in Month 2",
        },
      ],
      evaluations: DEFAULT_EVALUATIONS.map((e) => ({ ...e, score: Math.round(e.weight * 0.72) })),
      milestones: DEFAULT_MILESTONES,
    };

    const nextSlots = Array.from(new Set([...bookedSlotIds, payload.bookedSlot.id]));
    setBookedSlotIds(nextSlots);
    try {
      localStorage.setItem(BOOKED_SLOTS_KEY, JSON.stringify(nextSlots));
    } catch {
      // ignore
    }

    persistRole("student");
    persist(newProfile);
    return newProfile;
  };

  const logout = () => {
    persistRole(null);
    persist(null);
  };

  const updateProfile = (patch: Partial<InternProfile>) => {
    if (!user) return;
    persist({ ...user, ...patch });
  };

  const updateAdminConfig = (patch: Partial<AdminConfig>) => {
    const next = { ...adminConfig, ...patch };
    setAdminConfig(next);
    try {
      localStorage.setItem(ADMIN_CONFIG_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const toggleAdminBlockedSlot = (slotId: string) => {
    const exists = adminConfig.blockedSlotIds.includes(slotId);
    const blockedSlotIds = exists
      ? adminConfig.blockedSlotIds.filter((id) => id !== slotId)
      : [...adminConfig.blockedSlotIds, slotId];
    updateAdminConfig({ blockedSlotIds });
  };

  const markInteractionCompleted = () => {
    if (!user) return;
    persist({
      ...user,
      interactionStatus: "completed",
      onboardingStage:
        user.onboardingStage === "slot-booked" ? "selected" : user.onboardingStage,
    });
  };

  const assignCompanyEmail = (companyEmail: string) => {
    if (!user) return;
    const clean = companyEmail.trim();
    if (!clean) return;
    persist({
      ...user,
      companyEmail: clean,
      onboardingStage: "onboarded",
    });
  };

  const payFirstInstallment = (method: string, transactionId: string) => {
    if (!user) return;
    const paidDate = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    persist({
      ...user,
      interactionStatus: "completed",
      onboardingStage: user.companyEmail ? "onboarded" : "paid-awaiting-email",
      installments: user.installments.map((inst) =>
        inst.id === "m1-3"
          ? {
              ...inst,
              status: "paid",
              paidDate,
              transactionId,
              method,
              dueLabel: "Paid",
            }
          : inst
      ),
    });
  };

  const paySecondInstallment = (method: string, transactionId: string) => {
    if (!user) return;
    const paidDate = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    persist({
      ...user,
      installments: user.installments.map((inst) =>
        inst.id === "m4-6"
          ? {
              ...inst,
              status: "paid",
              paidDate,
              transactionId,
              method,
              dueLabel: "Paid",
            }
          : inst
      ),
    });
  };

  const toggleMilestone = (id: string) => {
    if (!user) return;
    persist({
      ...user,
      milestones: user.milestones.map((m) => {
        if (m.id !== id || m.status === "locked") return m;
        return { ...m, status: m.status === "completed" ? "in-progress" : "completed" };
      }),
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        bookedSlotIds: Array.from(new Set([...bookedSlotIds, ...adminConfig.blockedSlotIds])),
        adminConfig,
        hydrated,
        login,
        loginDemo,
        loginAdminDemo,
        registerWithSlot,
        logout,
        updateProfile,
        updateAdminConfig,
        toggleAdminBlockedSlot,
        markInteractionCompleted,
        assignCompanyEmail,
        payFirstInstallment,
        paySecondInstallment,
        toggleMilestone,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
