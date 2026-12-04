"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Calendar, Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react";
import PhoneInput, { isValidPhoneNumber, type Value as PhoneValue } from "react-phone-number-input";
import "react-phone-number-input/style.css";

import { Button } from "@/components/ui/Button";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { apiFetch, ApiError } from "@/lib/api-client";

function isAdultDOB(dobStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobStr)) return false;
  const [y, m, d] = dobStr.split("-").map(Number);
  const now = new Date();
  let age = now.getUTCFullYear() - y;
  const monthDiff = now.getUTCMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < d)) {
    age--;
  }
  return age >= 18;
}

function RegisterFormInner() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState<PhoneValue | undefined>("+919876543210");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError("");

    if (fullName.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (phone && !isValidPhoneNumber(phone)) {
      setError("Please enter a valid phone number.");
      return;
    }
    if (!dateOfBirth) {
      setError("Please enter your date of birth.");
      return;
    }
    if (!isAdultDOB(dateOfBirth)) {
      setError("Candidates must be at least 18 years old to register.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!acceptedTerms || !acceptedPrivacy) {
      setError("You must accept both the Programme Terms and Privacy Policy.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/auth/register", {
        method: "POST",
        body: {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone ? String(phone) : "",
          password,
          date_of_birth: dateOfBirth,
          accepted_terms: acceptedTerms,
          accepted_privacy: acceptedPrivacy,
        },
      });
      router.push(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Registration failed. Please check your connection and try again.");
      }
    } finally {
      setSubmitting(false);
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
            Candidate Registration
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            Create your internship account
          </h1>
          <p className="mt-1.5 text-sm text-fg-muted">
            Register with your personal email to verify your identity, complete your profile, and submit your application. Registration consumes zero cohort seats and requires no payment.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="reg-fullname" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                Personal Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu.in"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-dob" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                  Date of Birth (18+ required)
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                  <input
                    id="reg-dob"
                    type="date"
                    required
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-3 text-sm text-white focus:border-brand-cyan focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-phone" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                  Phone Number
                </label>
                <div className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white focus-within:border-brand-cyan">
                  <PhoneInput
                    id="reg-phone"
                    defaultCountry="IN"
                    value={phone}
                    onChange={setPhone}
                    className="pmrg-phone-input flex items-center gap-2 bg-transparent text-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                Password (minimum 8 characters)
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                <input
                  id="reg-password"
                  type={showPass ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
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

            <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <label className="flex items-start gap-2.5 text-xs text-fg-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-white/20 accent-brand-cyan"
                />
                <span>
                  I accept the{" "}
                  <Link href="/terms" className="text-brand-cyan underline">
                    Programme Terms
                  </Link>{" "}
                  and confirm I am at least 18 years old.
                </span>
              </label>
              <label className="flex items-start gap-2.5 text-xs text-fg-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedPrivacy}
                  onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-white/20 accent-brand-cyan"
                />
                <span>
                  I consent to data processing under the{" "}
                  <Link href="/privacy-policy" className="text-brand-cyan underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  Register &amp; Verify Email
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 border-t border-white/10 pt-5 text-center text-xs text-fg-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-brand-cyan hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-fg-muted">Loading registration...</div>}>
      <RegisterFormInner />
    </Suspense>
  );
}
