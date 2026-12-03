import type {
  TechnicalTrack,
  EvaluationCategory,
  MilestoneItem,
  InterviewDay,
} from "@/types/internship";

export const PROGRAMME_METRICS = [
  { label: "Programme Duration", value: "6 Months", detail: "Hybrid · 20–25 hrs/week" },
  { label: "Programme Fee", value: "₹4,000/mo", detail: "Paid in two 3-month blocks" },
  { label: "PPO Stipend (M4–6)", value: "₹12,000/mo", detail: "Merit-based live projects" },
  { label: "Full-Time Offer", value: "₹3–4 LPA", detail: "Indicative annual CTC" },
] as const;

export const TECHNICAL_TRACKS: TechnicalTrack[] = [
  {
    id: "ai-ml",
    title: "AI & Machine Learning",
    shortTitle: "AI & ML",
    badge: "Track 01",
    tagline: "Python data engineering, model evaluation & responsible AI.",
    description:
      "Master end-to-end ML pipelines—from data cleaning and feature engineering to model benchmarking, error analysis, and production-ready inference APIs.",
    tools: ["Python", "Scikit-Learn", "PyTorch", "Pandas", "FastAPI"],
    capstoneExample: "Customer Churn & Telecom Fault Predictor with Explainability Dashboard",
    accentGradient: "from-blue-500/20 via-cyan-400/10 to-transparent",
    glowColor: "rgba(56, 189, 248, 0.35)",
  },
  {
    id: "agentic-ai",
    title: "Agentic AI & Copilots",
    shortTitle: "Agentic AI",
    badge: "Track 02",
    tagline: "Prompts, tool-use, RAG retrieval & human-in-the-loop review.",
    description:
      "Design autonomous multi-step AI agents that query enterprise knowledge bases, invoke tools safely, pass evaluation rubrics, and escalate to human reviewers.",
    tools: ["LLM Tooling", "RAG Pipelines", "Vector DBs", "Eval Suites", "TypeScript / Python"],
    capstoneExample: "Internal Knowledge Assistant with Grounded Citations & Eval Guardrails",
    accentGradient: "from-indigo-500/20 via-sky-400/10 to-transparent",
    glowColor: "rgba(99, 102, 241, 0.35)",
  },
  {
    id: "backend-analytics",
    title: "Backend or Analytics",
    shortTitle: "Backend / Analytics",
    badge: "Track 03",
    tagline: "Java, Python, Go or R through working services & data pipelines.",
    description:
      "Architect reliable REST APIs, Spring Boot or Python/Go microservices, database schemas, and analytical reporting with clean logging, automated tests, and containerized deployments.",
    tools: ["Java / Spring Boot", "Python / Go / R", "PostgreSQL", "REST APIs", "Docker"],
    capstoneExample: "Multi-Tenant Telemetry & Billing Analytics Service",
    accentGradient: "from-cyan-500/20 via-blue-500/10 to-transparent",
    glowColor: "rgba(37, 99, 235, 0.35)",
  },
  {
    id: "mobile-qa",
    title: "Mobile or Quality Engineering",
    shortTitle: "Mobile / QA",
    badge: "Track 04",
    tagline: "Android/iOS prototypes or test design & automation evidence.",
    description:
      "Build responsive cross-platform mobile experiences or engineer automated UI/API regression suites with defect triage and release sign-off evidence.",
    tools: ["React Native / Flutter", "Playwright", "Postman", "CI/CD", "STLC"],
    capstoneExample: "Field-Ops Mobile App + Automated E2E Regression Suite",
    accentGradient: "from-sky-400/20 via-blue-600/10 to-transparent",
    glowColor: "rgba(14, 165, 233, 0.35)",
  },
];

/**
 * Admin-configurable 1-hour interview/interaction days & slots.
 * Supports 7+ days and 8–10+ slots per day. Slots with `isBookedByOther: true` are faded out.
 */
const DEFAULT_DAILY_TIMES = [
  "09:00 AM – 10:00 AM",
  "10:00 AM – 11:00 AM",
  "11:00 AM – 12:00 PM",
  "12:00 PM – 01:00 PM",
  "02:00 PM – 03:00 PM",
  "03:00 PM – 04:00 PM",
  "04:00 PM – 05:00 PM",
  "05:00 PM – 06:00 PM",
  "06:00 PM – 07:00 PM",
  "07:00 PM – 08:00 PM",
];

const DAY_META = [
  { id: "day-1", dayLabel: "Mon", fullDay: "Monday", dateLabel: "08 Dec", bookedIdx: [0, 3, 6] },
  { id: "day-2", dayLabel: "Tue", fullDay: "Tuesday", dateLabel: "09 Dec", bookedIdx: [1, 4, 8] },
  { id: "day-3", dayLabel: "Wed", fullDay: "Wednesday", dateLabel: "10 Dec", bookedIdx: [2, 5, 7] },
  { id: "day-4", dayLabel: "Thu", fullDay: "Thursday", dateLabel: "11 Dec", bookedIdx: [0, 4, 9] },
  { id: "day-5", dayLabel: "Fri", fullDay: "Friday", dateLabel: "12 Dec", bookedIdx: [1, 3, 6] },
  { id: "day-6", dayLabel: "Sat", fullDay: "Saturday", dateLabel: "13 Dec", bookedIdx: [2, 7] },
  { id: "day-7", dayLabel: "Sun", fullDay: "Sunday", dateLabel: "14 Dec", bookedIdx: [0, 5, 8] },
];

export const ADMIN_CONFIGURED_INTERVIEW_DAYS: InterviewDay[] = DAY_META.map((d) => ({
  id: d.id,
  dayLabel: d.fullDay,
  dateLabel: `${d.dateLabel} 2026`,
  slots: DEFAULT_DAILY_TIMES.map((timeRange, idx) => ({
    id: `${d.id}-s${idx + 1}`,
    dayId: d.id,
    dayLabel: d.fullDay,
    dateLabel: `${d.dateLabel} 2026`,
    timeRange,
    durationMinutes: 60,
    isBookedByOther: d.bookedIdx.includes(idx),
  })),
}));

export const COMMON_FOUNDATION = [
  {
    step: "01",
    title: "Work Like a Team",
    description: "Corporate communication, ownership, structured documentation, and workplace conduct.",
  },
  {
    step: "02",
    title: "Build Software",
    description: "Requirements breakdown, user stories, Git workflows, REST APIs, PR reviews, and deployment basics.",
  },
  {
    step: "03",
    title: "Test What You Build",
    description: "Test case design, defect reporting, API testing, and verifiable regression evidence.",
  },
  {
    step: "04",
    title: "Deliver in Sprints",
    description: "Backlog refinement, story-point estimates, sprint demos, and actionable retrospectives.",
  },
] as const;

export const DEFAULT_EVALUATIONS: EvaluationCategory[] = [
  {
    id: "tech-foundations",
    label: "Technical Foundations & Track Skills",
    weight: 25,
    score: 21,
    description: "Core coding, architecture, and track-specific assignments.",
  },
  {
    id: "capstone",
    label: "Capstone & Applied Problem Solving",
    weight: 30,
    score: 25,
    description: "End-to-end capstone build, demo clarity, and edge-case handling.",
  },
  {
    id: "sdlc-agile",
    label: "SDLC, STLC & Agile Practice",
    weight: 20,
    score: 17,
    description: "Git discipline, sprint ceremonies, test evidence, and documentation.",
  },
  {
    id: "corporate-readiness",
    label: "Corporate Readiness & Collaboration",
    weight: 15,
    score: 13,
    description: "Ownership, mentor responsiveness, and team communication.",
  },
  {
    id: "tech-hr",
    label: "Final Technical & HR Discussion",
    weight: 10,
    score: 8,
    description: "Month-3 review panel interview and role-fit assessment.",
  },
];

export const DEFAULT_MILESTONES: MilestoneItem[] = [
  {
    id: "m1-induction",
    phase: "foundation",
    title: "Corporate Induction & Git Workflow",
    subtitle: "Environment setup, branching, PR etiquette & documentation",
    status: "completed",
  },
  {
    id: "m1-agile",
    phase: "foundation",
    title: "SDLC, STLC & Sprint Delivery",
    subtitle: "User stories, test cases, API verification & Sprint 1 demo",
    status: "completed",
  },
  {
    id: "m2-track",
    phase: "track",
    title: "Primary Track Core Modules",
    subtitle: "Hands-on labs, mentor code reviews & benchmark tasks",
    status: "in-progress",
  },
  {
    id: "m3-capstone",
    phase: "capstone",
    title: "Integrated Capstone & Month-3 Demo",
    subtitle: "Live review before PMRG technical & HR evaluation panel",
    status: "locked",
  },
  {
    id: "m4-live",
    phase: "live-project",
    title: "Months 4–6 Live Project / OJT Pathway",
    subtitle: "PPO pathway (₹12,000/mo stipend) or Improvement & reassessment",
    status: "locked",
  },
];

export const INTERNSHIP_FAQS = [
  {
    q: "Who can register for the PMRG Internship Programme?",
    a: "Students from any college or university across India (B.Tech, B.E., BCA, MCA, B.Sc/M.Sc CS/IT, or recent graduates) can register. The programme is open to all colleges and runs in a semester-friendly hybrid format (20–25 hours/week).",
  },
  {
    q: "What happens right after I register and upload my resume?",
    a: "After filling your academic details and uploading your resume, you select a 1-hour interview/interaction slot configured by PMRG. Once booked, you'll see the confirmation notification in your Intern Portal and can complete your Installment 1 fee payment to start.",
  },
  {
    q: "How does the ₹4,000/month fee and two-installment schedule work?",
    a: "The programme fee is ₹4,000/month for 6 months. After your interaction slot, you pay Installment 1 covering Months 1–3 (₹12,000). During Month 2, you pay Installment 2 covering Months 4–6 (₹12,000).",
  },
  {
    q: "How do I qualify for the ₹12,000/month stipend in Months 4–6?",
    a: "At the end of Month 3, every intern goes through a 100-point structured review (Technical Foundations 25%, Capstone 30%, SDLC/Agile 20%, Corporate Readiness 15%, Tech & HR Discussion 10%). Scoring 70/100 or higher with ≥85% attendance shortlists you for the PPO Pathway—unlocking live supervised projects and a ₹12,000/month stipend for Months 4–6.",
  },
  {
    q: "What is the full-time employment (PPO) offer after 6 months?",
    a: "Interns who successfully complete the PPO Pathway and their semester requirements are eligible for a full-time employment offer with an indicative annual CTC of ₹3–4 LPA, subject to final evaluation and role availability.",
  },
] as const;
