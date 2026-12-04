export type UserRole = "student" | "admin";

export type TechnicalTrackId =
  | "fullstack-web"
  | "backend-microservices"
  | "ai-ml-analytics"
  | "agentic-ai"
  | "mobile-dev"
  | "qa-automation"
  | (string & {});

export type TechnicalTrack = {
  id: TechnicalTrackId;
  title: string;
  shortTitle: string;
  badge: string;
  tagline: string;
  description: string;
  tools: string[];
  capstoneExample: string;
  accentGradient: string;
  glowColor: string;
};

export type InstallmentStatus = "paid" | "due" | "upcoming";

export type InstallmentRecord = {
  id: "m1-3" | "m4-6";
  label: string;
  monthsCovered: string;
  amount: number;
  status: InstallmentStatus;
  dueLabel: string;
  paidDate?: string;
  transactionId?: string;
  method?: string;
};

export type EvaluationCategory = {
  id: string;
  label: string;
  weight: number;
  score: number;
  description: string;
};

export type MilestoneItem = {
  id: string;
  phase: "foundation" | "track" | "capstone" | "live-project";
  title: string;
  subtitle: string;
  status: "completed" | "in-progress" | "locked";
};

export type InterviewSlot = {
  id: string;
  dayId: string;
  dayLabel: string;
  dateLabel: string;
  timeRange: string; // e.g. "10:00 AM – 11:00 AM" (1 hour, admin configurable)
  durationMinutes: number;
  isBookedByOther: boolean;
};

export type InterviewDay = {
  id: string;
  dayLabel: string;
  dateLabel: string;
  slots: InterviewSlot[];
};

export type OnboardingStage =
  | "slot-booked"
  | "selected"
  | "paid-awaiting-email"
  | "onboarded";

export type InternProfile = {
  internId: string;
  fullName: string;
  email: string; // Personal email used at registration
  companyEmail?: string; // Provisioned @pmrgsolution.com after payment
  emailVerified: boolean;
  phone: string;
  college: string;
  degree: string;
  graduationYear: string;
  city: string;
  tracks: string[];
  cohort: string;
  currentMonth: number; // 1..6
  attendancePercent: number;
  weeklyHoursLogged: number;
  mentorName: string;
  githubUrl: string;
  linkedinUrl: string;
  resumeName: string;
  resumeDataUrl?: string;
  upiOrBank: string;
  bankIfsc: string;
  pathway: "pending-review" | "ppo" | "improvement";
  ppoStatus: "evaluating" | "shortlisted" | "offered";
  capstoneTitle: string;
  capstoneRepo: string;
  bookedSlot: InterviewSlot | null;
  interactionStatus: "slot-selected" | "completed";
  onboardingStage: OnboardingStage;
  meetingLink?: string;
  meetingEmailSent?: boolean;
  installments: InstallmentRecord[];
  evaluations: EvaluationCategory[];
  milestones: MilestoneItem[];
};
