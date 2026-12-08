"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { evaluatePassword } from "@/lib/validation";
import { Button } from "@/components/ui/Button";
import { getPasswordStrengthLabel, PasswordPolicyChecklist } from "@/components/auth/PasswordPolicyChecklist";

export function ChangePasswordCard() {
  const router = useRouter();
  const { logout } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const pwEval = useMemo(() => evaluatePassword(newPassword), [newPassword]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setError("");

    if (!currentPassword) {
      setError("Please enter your current password.");
      return;
    }
    if (pwEval.error) {
      setError(pwEval.error);
      return;
    }
    if (currentPassword === newPassword) {
      setError("New password must be different from your current password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setSaving(true);
    let navigating = false;
    try {
      await apiFetch("/auth/reset-password", {
        method: "POST",
        body: {
          current_password: currentPassword,
          new_password: newPassword,
        },
      });
      setDone(true);
      navigating = true;
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem("pmrg_password_updated", "1");
      }
      await logout();
      router.replace("/login?password_updated=1");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update password.");
    } finally {
      if (!navigating) setSaving(false);
    }
  }

  return (
    <div className="rounded-3xl border border-line-strong/30 bg-[#0A132A] p-6 sm:p-7 space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-cyan/30 bg-brand/15 text-brand-cyan">
          <KeyRound className="h-5 w-5" />
        </div>
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-cyan">
            Account Security
          </span>
          <h2 className="text-lg font-bold text-white">Change Password</h2>
          <p className="text-xs text-fg-muted">
            Updating your password signs out all active sessions and requires signing back in.
          </p>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}
      {done && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Password updated! Redirecting you to sign in...
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="cp-current" className="mb-1.5 block text-xs font-semibold text-fg-muted">
            Current Password *
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input
              id="cp-current"
              type={showCurrent ? "text" : "password"}
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              aria-label={showCurrent ? "Hide current password" : "Show current password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-fg-subtle hover:text-white"
            >
              {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="cp-new" className="block text-xs font-semibold text-fg-muted">
              New Password *
            </label>
            {getPasswordStrengthLabel(pwEval, Boolean(newPassword)) && (
              <span className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                <strong className="text-white">{getPasswordStrengthLabel(pwEval, Boolean(newPassword))}</strong>
              </span>
            )}
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input
              id="cp-new"
              type={showNew ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Standardized security policy"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              aria-label={showNew ? "Hide new password" : "Show new password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-fg-subtle hover:text-white"
            >
              {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="cp-confirm" className="mb-1.5 block text-xs font-semibold text-fg-muted">
            Confirm New Password *
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input
              id="cp-confirm"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-fg-subtle hover:text-white"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="sm:col-span-3">
          <p className="mb-1.5 text-[11px] font-medium text-fg-muted">
            Standardized password requirements:
          </p>
          <PasswordPolicyChecklist
            evaluation={pwEval}
            showFeedback={Boolean(newPassword)}
          />
        </div>

        <div className="sm:col-span-3 flex justify-end pt-1">
          <Button type="submit" size="md" disabled={saving || done}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            {saving ? "Updating..." : "Update Password"}
          </Button>
        </div>
      </form>
    </div>
  );
}
