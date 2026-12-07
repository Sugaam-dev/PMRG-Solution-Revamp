"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import PhoneInput, { type Country, type Value as PhoneValue } from "react-phone-number-input";
import "react-phone-number-input/style.css";

import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/DatePicker";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { apiFetch, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
  evaluatePassword,
  getPhoneHint,
  validateAdultDOB,
  validateEmail,
  validateFullName,
  validatePhone,
} from "@/lib/validation";

type TouchedFields = {
  fullName: boolean;
  email: boolean;
  dateOfBirth: boolean;
  phone: boolean;
  password: boolean;
  consents: boolean;
};

function RegisterFormInner() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState<PhoneValue | undefined>(undefined);
  const [phoneCountry, setPhoneCountry] = useState<Country>("IN");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [touched, setTouched] = useState<TouchedFields>({
    fullName: false,
    email: false,
    dateOfBirth: false,
    phone: false,
    password: false,
    consents: false,
  });

  const nameError = useMemo(() => validateFullName(fullName), [fullName]);
  const emailError = useMemo(() => validateEmail(email), [email]);
  const dobError = useMemo(() => validateAdultDOB(dateOfBirth), [dateOfBirth]);
  const phoneHint = useMemo(() => getPhoneHint(phoneCountry), [phoneCountry]);
  const phoneError = useMemo(() => validatePhone(phone, phoneCountry), [phone, phoneCountry]);
  const pwEval = useMemo(() => evaluatePassword(password), [password]);
  const consentError =
    !acceptedTerms || !acceptedPrivacy
      ? "You must accept both the Programme Terms and Privacy Policy."
      : null;

  const showNameFeedback = touched.fullName || fullName.length > 0;
  const showEmailFeedback = touched.email || email.length > 0;
  const showDobFeedback = touched.dateOfBirth || dateOfBirth.length > 0;
  const showPhoneFeedback = touched.phone || Boolean(phone && phone.length > 0);
  const showPasswordFeedback = touched.password || password.length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setTouched({
      fullName: true,
      email: true,
      dateOfBirth: true,
      phone: true,
      password: true,
      consents: true,
    });

    const firstError = nameError || emailError || dobError || phoneError || pwEval.error || consentError;
    if (firstError) {
      setError(firstError);
      return;
    }

    setSubmitting(true);
    let navigating = false;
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
      navigating = true;
      router.push(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Registration failed. Please check your connection and try again.");
      }
    } finally {
      if (!navigating) setSubmitting(false);
    }
  }

  const strengthColor =
    pwEval.score <= 2
      ? "bg-rose-500"
      : pwEval.score === 3
      ? "bg-amber-400"
      : pwEval.score === 4
      ? "bg-sky-400"
      : "bg-emerald-400";

  const strengthLabel =
    !password
      ? ""
      : pwEval.score <= 2
      ? "Weak"
      : pwEval.score === 3
      ? "Fair"
      : pwEval.score === 4
      ? "Good"
      : "Strong";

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
            Register with your personal email to verify your identity, complete your profile, and submit your application. Registration consumes zero batch seats and requires no payment.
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
                Full Name *
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (!touched.fullName) setTouched((p) => ({ ...p, fullName: true }));
                  }}
                  onBlur={() => setTouched((p) => ({ ...p, fullName: true }))}
                  placeholder="Aarav Sharma"
                  aria-invalid={showNameFeedback && Boolean(nameError)}
                  className={cn(
                    "w-full rounded-xl border bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:outline-none",
                    showNameFeedback && nameError
                      ? "border-rose-500/60 focus:border-rose-400"
                      : showNameFeedback && !nameError
                      ? "border-emerald-500/50 focus:border-emerald-400"
                      : "border-white/15 focus:border-brand-cyan"
                  )}
                />
              </div>
              {showNameFeedback ? (
                nameError ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-rose-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {nameError}
                  </p>
                ) : (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    Letters only — valid full name.
                  </p>
                )
              ) : (
                <p className="mt-1 text-[11px] text-fg-subtle">
                  Letters and spaces only (no numbers or special characters).
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                Personal Email Address *
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (!touched.email) setTouched((p) => ({ ...p, email: true }));
                  }}
                  onBlur={() => setTouched((p) => ({ ...p, email: true }))}
                  placeholder="you@college.edu.in"
                  aria-invalid={showEmailFeedback && Boolean(emailError)}
                  className={cn(
                    "w-full rounded-xl border bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:outline-none",
                    showEmailFeedback && emailError
                      ? "border-rose-500/60 focus:border-rose-400"
                      : showEmailFeedback && !emailError
                      ? "border-emerald-500/50 focus:border-emerald-400"
                      : "border-white/15 focus:border-brand-cyan"
                  )}
                />
              </div>
              {showEmailFeedback && (
                emailError ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-rose-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {emailError}
                  </p>
                ) : (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    Valid email format.
                  </p>
                )
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-dob" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                  Date of Birth (18+ required) *
                </label>
                <DatePicker
                  id="reg-dob"
                  required
                  value={dateOfBirth}
                  onChange={(next) => {
                    setDateOfBirth(next);
                    setTouched((p) => ({ ...p, dateOfBirth: true }));
                  }}
                  defaultViewYear={2003}
                  minYear={1960}
                  maxYear={new Date().getUTCFullYear() - 18}
                  showLeftIcon
                  inputClassName="py-3"
                />
                {showDobFeedback && (
                  dobError ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {dobError}
                    </p>
                  ) : (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      Eligible age (18+).
                    </p>
                  )
                )}
              </div>

              <div>
                <label htmlFor="reg-phone" className="mb-1.5 block text-xs font-semibold text-fg-muted">
                  Phone Number *
                </label>
                <div
                  className={cn(
                    "rounded-xl border bg-white/[0.04] px-3 py-2 text-sm text-white",
                    showPhoneFeedback && phoneError
                      ? "border-rose-500/60 focus-within:border-rose-400"
                      : showPhoneFeedback && !phoneError
                      ? "border-emerald-500/50 focus-within:border-emerald-400"
                      : "border-white/15 focus-within:border-brand-cyan"
                  )}
                >
                  <PhoneInput
                    id="reg-phone"
                    defaultCountry="IN"
                    limitMaxLength
                    placeholder={phoneHint.exampleFormatted}
                    value={phone}
                    onCountryChange={(c) => {
                      if (c) setPhoneCountry(c);
                    }}
                    onChange={(val) => {
                      setPhone(val);
                      if (!touched.phone) setTouched((p) => ({ ...p, phone: true }));
                    }}
                    onBlur={() => setTouched((p) => ({ ...p, phone: true }))}
                    className="pmrg-phone-input flex items-center gap-2 bg-transparent text-white"
                  />
                </div>
                {showPhoneFeedback ? (
                  phoneError ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {phoneError}
                    </p>
                  ) : (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      Valid +{phoneHint.callingCode} phone number.
                    </p>
                  )
                ) : (
                  <p className="mt-1 text-[11px] text-fg-subtle">
                    +{phoneHint.callingCode}
                    {phoneHint.expectedDigits ? ` · ${phoneHint.expectedDigits} digits` : ""} (e.g.{" "}
                    {phoneHint.exampleFormatted})
                  </p>
                )}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="reg-password" className="block text-xs font-semibold text-fg-muted">
                  Password (standardized security policy) *
                </label>
                {strengthLabel && (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                    Strength: <strong className="text-white">{strengthLabel}</strong>
                  </span>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                <input
                  id="reg-password"
                  type={showPass ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={72}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (!touched.password) setTouched((p) => ({ ...p, password: true }));
                  }}
                  onBlur={() => setTouched((p) => ({ ...p, password: true }))}
                  placeholder="Create a strong password"
                  aria-invalid={showPasswordFeedback && Boolean(pwEval.error)}
                  className={cn(
                    "w-full rounded-xl border bg-white/[0.04] py-3 pl-11 pr-11 text-sm text-white placeholder:text-fg-subtle focus:outline-none",
                    showPasswordFeedback && pwEval.error
                      ? "border-rose-500/60 focus:border-rose-400"
                      : pwEval.isValid
                      ? "border-emerald-500/50 focus:border-emerald-400"
                      : "border-white/15 focus:border-brand-cyan"
                  )}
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

              {/* Strength bar & live password checklist */}
              <div className="mt-2.5 space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={cn("h-full transition-all duration-200", strengthColor)}
                    style={{ width: `${(pwEval.score / 5) * 100}%` }}
                  />
                </div>
                <div className="grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
                  {[
                    { ok: pwEval.minLength, label: "At least 8 characters" },
                    { ok: pwEval.hasUpper, label: "One uppercase letter (A–Z)" },
                    { ok: pwEval.hasLower, label: "One lowercase letter (a–z)" },
                    { ok: pwEval.hasDigit, label: "One number (0–9)" },
                    { ok: pwEval.hasSpecial, label: "One special character (!@#$)" },
                    { ok: pwEval.noSpaces, label: "No spaces", warnOnlyIfFailed: true },
                  ].map((rule) => {
                    if (rule.warnOnlyIfFailed && rule.ok) return null;
                    return (
                      <div
                        key={rule.label}
                        className={cn(
                          "flex items-center gap-1.5",
                          rule.ok
                            ? "text-emerald-300"
                            : showPasswordFeedback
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
            </div>

            <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <label className="flex items-start gap-2.5 text-xs text-fg-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    setTouched((p) => ({ ...p, consents: true }));
                  }}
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
                  onChange={(e) => {
                    setAcceptedPrivacy(e.target.checked);
                    setTouched((p) => ({ ...p, consents: true }));
                  }}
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
              {touched.consents && consentError && (
                <p className="flex items-center gap-1.5 text-[11px] text-rose-300">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {consentError}
                </p>
              )}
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
