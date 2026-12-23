"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { useAuth } from "@/lib/auth-context";
import { apiFetch, ApiError } from "@/lib/api-client";

type MFAEnrollResponse = {
  factor_id: string;
  qr_code?: string;
  secret?: string;
};

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { session, hydrated: authHydrated, isAdminOrHR, isAAL2, role, login, refreshSession } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // Admin / HR MFA step (aal1 -> aal2)
  const [mfaStep, setMfaStep] = useState(false);
  const [factorId, setFactorId] = useState("");
  const [totpUri, setTotpUri] = useState("");
  const [mfaCode, setMfaCode] = useState("");

  useEffect(() => {
    setHydrated(true);
    const qEmail = searchParams.get("email");
    if (qEmail) setEmail(qEmail);
    const pwFlag =
      typeof window !== "undefined" && window.sessionStorage.getItem("pmrg_password_updated") === "1";
    if (pwFlag && typeof window !== "undefined") {
      window.sessionStorage.removeItem("pmrg_password_updated");
    }
    if (searchParams.get("verified") === "1") {
      setInfo("Email verified! Please sign in with your password.");
    } else if (searchParams.get("password_updated") === "1" || pwFlag) {
      setInfo("Password updated! Please sign in with your new password.");
    }
  }, [searchParams]);

  const rawNext = searchParams.get("next") || "";
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/\\")
      ? rawNext
      : "";

  useEffect(() => {
    if (!authHydrated || !session || mfaStep) return;
    if (isAdminOrHR) {
      if (isAAL2) router.replace("/admin");
    } else if (role === "mentor") {
      if (isAAL2) router.replace("/interviewer");
    } else {
      router.replace(safeNext || "/dashboard");
    }
  }, [authHydrated, session, isAdminOrHR, isAAL2, role, mfaStep, safeNext, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setInfo("");

    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setSubmitting(true);
    let navigating = false;
    try {
      const sess = await login(email, password);
      if (!sess) {
        setError("Authentication failed.");
        return;
      }
      const isAdminOrHR = sess.roles.includes("admin") || sess.roles.includes("hr");
      const isStaff = isAdminOrHR || sess.roles.includes("mentor");
      if (isStaff && sess.aal !== "aal2") {
        // Enroll or challenge MFA to reach aal2
        const enroll = await apiFetch<MFAEnrollResponse>("/auth/mfa/enroll", {
          method: "POST",
          body: { friendly_name: "totp" },
        });
        setFactorId(enroll.factor_id);
        if (enroll.qr_code) setTotpUri(enroll.qr_code);
        setMfaStep(true);
        return;
      }

      navigating = true;
      if (isAdminOrHR) {
        router.push("/admin");
      } else if (sess.roles.includes("mentor")) {
        router.push("/interviewer");
      } else {
        router.push(safeNext || "/dashboard");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid email or password.");
    } finally {
      if (!navigating) setSubmitting(false);
    }
  }

  async function handleMfaVerify(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    if (!factorId || !mfaCode.trim()) {
      setError("Please enter your MFA verification code.");
      return;
    }
    setSubmitting(true);
    let navigating = false;
    try {
      await apiFetch("/auth/mfa/verify", {
        method: "POST",
        body: { factor_id: factorId, code: mfaCode.trim() },
      });
      const updated = await refreshSession();
      if (updated?.aal === "aal2") {
        navigating = true;
        const isAdminOrHR = updated.roles.includes("admin") || updated.roles.includes("hr");
        router.push(isAdminOrHR ? "/admin" : "/interviewer");
      } else {
        setError("MFA verification did not upgrade session assurance to aal2.");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid MFA verification code.");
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
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
              {mfaStep ? "Multi-Factor Verification (AAL2)" : "Portal Access"}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              {mfaStep ? "Verify your MFA code" : "Welcome back"}
            </h1>
            <p className="mt-1.5 text-sm text-fg-muted">
              {mfaStep
                ? "Administrative and HR sessions require aal2 multi-factor authentication."
                : "Sign in with your registered email or @pmrgsolution.com account."}
            </p>
          </div>

          {info && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {info}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200"
            >
              {error}
            </div>
          )}

          {mfaStep ? (
            <form onSubmit={handleMfaVerify} className="mt-6 space-y-5">
              <div className="rounded-xl border border-brand-cyan/30 bg-brand/10 p-4 text-xs text-fg-muted">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <ShieldCheck className="h-4 w-4 text-brand-cyan" />
                  MFA Challenge Active
                </div>
                <p className="mt-1">
                  {totpUri
                    ? `Enter the 6-digit authenticator code for factor ${factorId}.`
                    : "A 6-digit verification code has been sent to your email address. Enter it below to complete sign-in."}
                </p>
                {totpUri && (
                  <p className="mt-1 break-all font-mono text-[10px] text-fg-subtle">{totpUri}</p>
                )}
              </div>

              <div>
                <label htmlFor="mfa-code" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                  MFA Verification Code
                </label>
                <input
                  id="mfa-code"
                  type="text"
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 font-mono text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                />
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={!hydrated || submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying MFA...
                  </>
                ) : (
                  <>
                    Verify &amp; Enter Admin Panel
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu.in"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="login-password" className="block text-xs font-semibold text-fg-muted">
                    Password
                  </label>
                  <Link href="/forgot-password" className="text-xs font-medium text-brand-cyan hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                  <input
                    id="login-password"
                    type={showPass ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-11 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-fg-subtle hover:text-white"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={!hydrated || submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          )}

          <p className="mt-6 border-t border-white/10 pt-5 text-center text-xs text-fg-muted">
            New candidate?{" "}
            <Link href="/register" className="font-semibold text-brand-cyan hover:underline">
              Create your internship account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-fg-muted">Loading sign in...</div>}>
      <LoginInner />
    </Suspense>
  );
}
