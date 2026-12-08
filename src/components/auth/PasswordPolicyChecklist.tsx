"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PasswordEvaluation } from "@/lib/validation";

export function getPasswordStrengthLabel(pwEval: PasswordEvaluation, hasValue: boolean): string {
  if (!hasValue) return "";
  if (pwEval.score <= 2) return "Weak";
  if (pwEval.score === 3) return "Fair";
  if (pwEval.score === 4) return "Good";
  return "Strong";
}

export function PasswordPolicyChecklist({
  evaluation,
  showFeedback,
  className,
}: {
  evaluation: PasswordEvaluation;
  showFeedback: boolean;
  className?: string;
}) {
  const strengthColor =
    evaluation.score <= 2
      ? "bg-rose-500"
      : evaluation.score === 3
      ? "bg-amber-400"
      : evaluation.score === 4
      ? "bg-sky-400"
      : "bg-emerald-400";

  const rules = [
    { ok: evaluation.minLength, label: "At least 8 characters" },
    { ok: evaluation.hasUpper, label: "One uppercase letter (A–Z)" },
    { ok: evaluation.hasLower, label: "One lowercase letter (a–z)" },
    { ok: evaluation.hasDigit, label: "One number (0–9)" },
    { ok: evaluation.hasSpecial, label: "One special character (!@#$)" },
    { ok: evaluation.noSpaces, label: "No spaces", warnOnlyIfFailed: true },
  ];

  return (
    <div className={cn("space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3", className)}>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={cn("h-full transition-all duration-200", strengthColor)}
          style={{ width: `${(evaluation.score / 5) * 100}%` }}
        />
      </div>
      <div className="grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
        {rules.map((rule) => {
          if (rule.warnOnlyIfFailed && rule.ok) return null;
          return (
            <div
              key={rule.label}
              className={cn(
                "flex items-center gap-1.5",
                rule.ok
                  ? "text-emerald-300"
                  : showFeedback
                  ? "text-rose-300"
                  : "text-fg-subtle"
              )}
            >
              {rule.ok ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 opacity-60" />
              )}
              <span>{rule.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
