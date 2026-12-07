import type { EvaluationCategory } from "@/types/internship";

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
