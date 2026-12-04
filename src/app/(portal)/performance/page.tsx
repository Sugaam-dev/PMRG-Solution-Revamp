"use client";

import { Award, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function PerformancePage() {
  return (
    <div className="rounded-2xl border border-line bg-[#0A132A] p-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-cyan/30 bg-brand/20 text-brand-cyan">
          <Award className="h-5 w-5" />
        </div>
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Post-Admission · Deferred
          </span>
          <h1 className="text-xl font-bold text-white">Performance &amp; PPO Scorecard Not Yet Available</h1>
        </div>
      </div>
      <p className="mt-4 max-w-2xl text-sm text-fg-muted">
        Weekly work logs, Month-3 evaluations, and PPO pathway tracking unlock only after admission acceptance and onboarding.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Button href="/dashboard" size="md">
          <Lock className="h-4 w-4" /> Return to Registration Dashboard
        </Button>
      </div>
    </div>
  );
}
