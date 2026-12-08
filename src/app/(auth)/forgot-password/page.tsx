"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { getPasswordStrengthLabel, PasswordPolicyChecklist } from "@/components/auth/PasswordPolicyChecklist";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { evaluatePassword, validateEmail } from "@/lib/validation";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { logout } = useAuth();
  const [step, setStep] = useState<"request" | "confirm" | "done">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const emailError = useMemo(() => validateEmail(email), [email]);
  const pwEval = useMemo(() => evaluatePassword(newPassword), [newPassword]);

  async function handleRequestCode(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setMessage("");
    if (emailError) {
      setError(emailError);
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch("/auth/forgot-password", {
        method: "POST",
        body: { email: email.trim().toLowerCase() },
      });
      setMessage(
        "If an active verified account exists for that email, a 6-digit password reset code has been sent."
      );
      setStep("confirm");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to send password reset code.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendCode() {
    if (resending || submitting || !email.trim()) return;
    setError("");
    setMessage("");
    setResending(true);
    try {
      await apiFetch("/auth/forgot-password", {
        method: "POST",
        body: { email: email.trim().toLowerCase() },
      });
      setMessage(
        "If an active account exists (and wasn't sent in the last 60 seconds), a fresh 6-digit code has been sent."
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to resend reset code.");
    } finally {
      setResending(false);
    }
  }

  async function handleConfirmReset(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setMessage("");

    const trimmedToken = token.trim();
    if (!/^\d{6}$/.test(trimmedToken)) {
      setError("Please enter the 6-digit verification code sent to your email.");
      return;
    }
    if (pwEval.error) {
      setError(pwEval.error);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setSubmitting(true);
    let navigating = false;
    try {
      await apiFetch("/auth/forgot-password/confirm", {
        method: "POST",
        body: {
          email: email.trim().toLowerCase(),
          token: trimmedToken,
          new_password: newPassword,
        },
      });
      await logout();
      navigating = true;
      setStep("done");
      setTimeout(() => router.push("/login?password_updated=1"), 1200);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid or expired verification code.");
    } finally {
      if (!navigating) setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="hidden lg:col-span-5 lg:block">
        <AuthBrandPanel />
      </div>
      <div className="lg:col-span-7">
        <div className="mx-auto w-full max-w-xl rounded-3xl border border-line-strong/30 bg-[#0A132A]/90 p-6 sm:p-9 shadow-[0_24px_70px_rgba(2,6,23,0.85)] backdrop-blur-xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Account Recovery
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Reset your password</h1>
          <p className="mt-1.5 text-sm text-fg-muted">
            {step === "request"
              ? "Enter your registered email address and we'll send a 6-digit verification code."
              : step === "confirm"
                ? "Enter the 6-digit code sent to your email and choose a new password."
                : "Your password has been updated cleanly."}
          </p>

          {step === "done" ? (
            <div className="mt-7 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <h2 className="mt-3 text-lg font-bold text-white">Password Updated</h2>
              <p className="mt-1 text-sm text-fg-muted">
                Redirecting you to Sign In with your new password...
              </p>
              <div className="mt-6">
                <Button href="/login?password_updated=1" variant="secondary" className="w-full">
                  Sign In Now
                </Button>
              </div>
            </div>
          ) : step === "confirm" ? (
            <form onSubmit={handleConfirmReset} className="mt-6 space-y-4">
              {error && (
                <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
                  {error}
                </div>
              )}
              {message && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-200">
                  {message}
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs">
                <span className="text-fg-muted">
                  Email: <strong className="text-white">{email.trim().toLowerCase()}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setMessage("");
                    setToken("");
                    setStep("request");
                  }}
                  className="font-semibold text-brand-cyan hover:underline"
                >
                  Change
                </button>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="reset-otp" className="block text-xs font-semibold text-fg-muted">
                    6-Digit Verification Code *
                  </label>
                  <button
                    type="button"
                    disabled={resending || submitting}
                    onClick={handleResendCode}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-cyan hover:underline disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${resending ? "animate-spin" : ""}`} />
                    Resend code
                  </button>
                </div>
                <div className="relative">
                  <ShieldCheck className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                  <input
                    id="reset-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={token}
                    onChange={(e) => setToken(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 font-mono text-sm tracking-[0.25em] text-white placeholder:tracking-normal placeholder:font-sans placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="reset-new-pw" className="block text-xs font-semibold text-fg-muted">
                    New Password (standardized security policy) *
                  </label>
                  {getPasswordStrengthLabel(pwEval, Boolean(newPassword)) && (
                    <span className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                      Strength: <strong className="text-white">{getPasswordStrengthLabel(pwEval, Boolean(newPassword))}</strong>
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                  <input
                    id="reset-new-pw"
                    type={showNew ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={72}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-11 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label={showNew ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-fg-subtle hover:text-white"
                  >
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <PasswordPolicyChecklist
                  evaluation={pwEval}
                  showFeedback={Boolean(newPassword)}
                  className="mt-2.5"
                />
              </div>

              <div>
                <label htmlFor="reset-confirm-pw" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                  Confirm New Password *
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                  <input
                    id="reset-confirm-pw"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-11 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-fg-subtle hover:text-white"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Resetting Password...
                  </>
                ) : (
                  <>
                    <KeyRound className="h-4 w-4" />
                    Verify Code &amp; Update Password
                  </>
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleRequestCode} className="mt-6 space-y-5">
              {error && (
                <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="reset-email" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                  Registered Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu.in"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                  />
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending Verification Code...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Send Reset Code
                  </>
                )}
              </Button>
            </form>
          )}

          <p className="mt-6 border-t border-white/10 pt-5 text-center text-xs text-fg-muted">
            <Link href="/login" className="inline-flex items-center gap-1.5 font-semibold text-brand-cyan hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
