import type { Metadata } from "next";
import { DynamicInternshipPage } from "@/components/internship/DynamicInternshipPage";

export const metadata: Metadata = {
  title: "6-Month Industry Internship & PPO Programme",
  description:
    "Open to students across all colleges. 6-month hybrid engineering & AI internship with merit stipend and full-time PPO pathway.",
};

export default function InternshipPage() {
  return <DynamicInternshipPage />;
}
