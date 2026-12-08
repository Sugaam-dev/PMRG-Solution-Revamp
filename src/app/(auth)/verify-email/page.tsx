"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Mail, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";

function VerifyEmailInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshSession } = useAuth();
  const lockedEmail = (searchParams.get("email") || "").trim();
  const [email, setEmail] = useState(lockedEmail);
  const [token, setToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useAutoDismiss(message, () => setMessage(""));

  useEffect(() => {
    setHydrated(true);
    const qEmail = searchParams.get("email");
    if (qEmail) setEmail(qEmail);
    if (searchParams.get("cooldown") === "1") {
      setMessage(
        "Your pending details were updated. Please enter the code sent in the last minute, or wait 60 seconds and click Resend."
      );
    }
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setMessage("");

    if (!email.trim() || !token.trim()) {
      setError("Please enter both your email address and verification token.");
      return;
    }

    setSubmitting(true);
    let navigating = false;
    try {
      await apiFetch("/auth/verify-email", {
        method: "POST",
        body: {
          email: email.trim().toLowerCase(),
          token: token.trim(),
          type: "signup",
        },
      });
      await refreshSession();
      navigating = true;
      setVerified(true);
      setTimeout(() => router.push("/dashboard"), 500);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Email verification failed.");
    } finally {
      if (!navigating) setSubmitting(false);
    }
  }

  async function handleResend() {
    if (resending || !email.trim()) return;
    setError("");
    setMessage("");
    setResending(true);
    try {
      await apiFetch("/auth/resend-verification", {
        method: "POST",
        body: { email: email.trim().toLowerCase() },
      });
      setMessage(
        "If the account is pending verification (and no email was sent in the last 60 seconds), a new verification email has been sent."
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to resend verification email.");
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="hidden lg:col-span-5 lg:block">
        <AuthBrandPanel />
      </div>
      <div className="lg:col-span-7">
        <div className="mx-auto w-full max-w-xl rounded-3xl border border-line-strong/30 bg-[#0A132A]/90 p-6 sm:p-9 shadow-[0_24px_70px_rgba(2,6,23,0.85)] backdrop-blur-xl">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-cyan/30 bg-brand/20 text-brand-cyan">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-white sm:text-3xl">Verify your email</h1>
          <p className="mt-1.5 text-sm text-fg-muted">
            Enter your registered email and the verification code/token to activate your account.
          </p>

          {verified ? (
            <div className="mt-8 flex flex-col items-center py-6 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-400" />
              <p className="mt-3 text-lg font-bold text-white">Email Verified!</p>
              <p className="text-sm text-fg-muted">Redirecting you to your Dashboard...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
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

              <div>
                <label htmlFor="verify-email" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                  Registered Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                  <input
                    id="verify-email"
                    type="email"
                    required
                    readOnly={Boolean(lockedEmail)}
                    value={email}
                    onChange={(e) => {
                      if (!lockedEmail) setEmail(e.target.value);
                    }}
                    placeholder="you@college.edu.in"
                    className={`w-full rounded-xl border border-white/15 py-3 pl-11 pr-4 text-sm placeholder:text-fg-subtle focus:outline-none ${
                      lockedEmail
                        ? "cursor-not-allowed bg-white/[0.02] text-fg-muted"
                        : "bg-white/[0.04] text-white focus:border-brand-cyan"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="verify-token" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                  Verification Code / Token
                </label>
                <input
                  id="verify-token"
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Enter verification code"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 font-mono text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                />
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={!hydrated || submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify & Activate Account"
                )}
              </Button>

              <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending || !email.trim()}
                  className="inline-flex items-center gap-1.5 font-semibold text-brand-cyan hover:underline disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {resending ? "Sending..." : "Resend verification email"}
                </button>
                <Link href="/login" className="text-fg-muted hover:text-white">
                  Back to Login
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-fg-muted">Loading...</div>}>
      <VerifyEmailInner />
    </Suspense>
  );
}
