import type {
  TechnicalTrack,
  EvaluationCategory,
  MilestoneItem,
  InterviewDay,
} from "@/types/internship";

export const PROGRAMME_METRICS = [
  { label: "Programme Duration", value: "6 Months", detail: "Hybrid · 35–40 hrs/week" },
  { label: "Programme Fee", value: "₹4,000/mo", detail: "Paid in two 3-month blocks" },
  { label: "PPO Stipend (M4–6)", value: "₹12,000/mo", detail: "Merit-based live projects" },
  { label: "Full-Time Offer", value: "₹3–4 LPA", detail: "Indicative annual CTC" },
] as const;

export const TECHNICAL_TRACKS: TechnicalTrack[] = [
  {
    id: "fullstack-web",
    title: "Full-Stack Web Development",
    shortTitle: "Full-Stack Web",
    badge: "Track 01",
    tagline: "React, Next.js, TypeScript, Node.js & production REST APIs.",
    description:
      "Build responsive, accessible web applications end-to-end—covering modern React UI, state management, backend APIs, authentication, and cloud deployment.",
    tools: ["React", "Next.js", "TypeScript", "Node.js", "PostgreSQL"],
    capstoneExample: "Multi-Role SaaS Portal with Auth, Analytics & Billing",
    accentGradient: "from-blue-500/20 via-cyan-400/10 to-transparent",
    glowColor: "rgba(56, 189, 248, 0.35)",
  },
  {
    id: "backend-microservices",
    title: "Backend & Microservices",
    shortTitle: "Backend",
    badge: "Track 02",
    tagline: "Java / Spring Boot, Python, Go, database design & Docker.",
    description:
      "Architect reliable REST APIs, microservices, relational schemas, caching, and containerized deployments with clean logging and automated integration tests.",
    tools: ["Java / Spring Boot", "Python / Go", "PostgreSQL", "REST APIs", "Docker"],
    capstoneExample: "Multi-Tenant Telemetry & Billing Microservice",
    accentGradient: "from-cyan-500/20 via-blue-500/10 to-transparent",
    glowColor: "rgba(37, 99, 235, 0.35)",
  },
  {
    id: "ai-ml-analytics",
    title: "AI, ML & Data Analytics",
    shortTitle: "AI / ML / Analytics",
    badge: "Track 03",
    tagline: "Python, R, SQL, Scikit-Learn, PyTorch & BI dashboards.",
    description:
      "Master end-to-end data & ML pipelines—from SQL/Pandas data wrangling and statistical analysis in Python or R to model evaluation and inference APIs.",
    tools: ["Python / R", "Scikit-Learn", "PyTorch", "SQL & BI", "FastAPI"],
    capstoneExample: "Customer Churn & Telecom Fault Predictor with BI Dashboard",
    accentGradient: "from-sky-400/20 via-blue-600/10 to-transparent",
    glowColor: "rgba(14, 165, 233, 0.35)",
  },
  {
    id: "agentic-ai",
    title: "Agentic AI & Copilots",
    shortTitle: "Agentic AI",
    badge: "Track 04",
    tagline: "Prompts, tool-use, RAG retrieval & human-in-the-loop review.",
    description:
      "Design autonomous multi-step AI agents that query enterprise knowledge bases, invoke tools safely, pass evaluation rubrics, and escalate to human reviewers.",
    tools: ["LLM Tooling", "RAG Pipelines", "Vector DBs", "Eval Suites", "TypeScript / Python"],
    capstoneExample: "Internal Knowledge Assistant with Grounded Citations & Eval Guardrails",
    accentGradient: "from-indigo-500/20 via-sky-400/10 to-transparent",
    glowColor: "rgba(99, 102, 241, 0.35)",
  },
  {
    id: "mobile-dev",
    title: "Mobile App Development",
    shortTitle: "Mobile Dev",
    badge: "Track 05",
    tagline: "React Native, Flutter & native Android / iOS prototypes.",
    description:
      "Design and ship smooth cross-platform mobile apps with offline-first storage, push notifications, API integration, and store-ready release builds.",
    tools: ["React Native", "Flutter", "TypeScript / Dart", "REST APIs", "Mobile UI"],
    capstoneExample: "Field-Ops & Attendance Mobile App with Live Sync",
    accentGradient: "from-blue-600/20 via-indigo-400/10 to-transparent",
    glowColor: "rgba(59, 130, 246, 0.35)",
  },
  {
    id: "qa-automation",
    title: "Quality Engineering & QA",
    shortTitle: "QA Automation",
    badge: "Track 06",
    tagline: "Playwright, API testing, STLC & CI/CD regression suites.",
    description:
      "Engineer automated UI and API test suites, design structured test plans, triage defects, and deliver verifiable release sign-off evidence.",
    tools: ["Playwright", "Postman", "STLC", "API Testing", "CI/CD"],
    capstoneExample: "Automated End-to-End Web & API Regression Framework",
    accentGradient: "from-teal-500/20 via-cyan-500/10 to-transparent",
    glowColor: "rgba(20, 184, 166, 0.35)",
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
    description: "Requirements breakdown, user stories, REST APIs, code reviews, and deployment basics.",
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
    description: "Sprint ceremonies, test evidence, code quality, and documentation.",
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
    title: "Corporate Induction & Engineering Setup",
    subtitle: "Workspace setup, coding standards, documentation & team etiquette",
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
    a: "Students from any college or university across India (B.Tech, B.E., BCA, MCA, B.Sc/M.Sc CS/IT, or recent graduates) can register. The programme is open to all colleges and runs in a hybrid format (35–40 hours/week).",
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
