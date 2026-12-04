"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building,
  CalendarCheck,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  Upload,
  User,
} from "lucide-react";
import PhoneInput, { isValidPhoneNumber, type Value as PhoneValue } from "react-phone-number-input";
import "react-phone-number-input/style.css";

import { Button } from "@/components/ui/Button";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { SlotPicker3D } from "@/components/internship/SlotPicker3D";
import { TECHNICAL_TRACKS } from "@/lib/internship-data";
import { useAuth } from "@/lib/auth-context";
import type { InterviewSlot } from "@/types/internship";
import { cn } from "@/lib/utils";

const STEPS = [
  { num: 1, label: "Account" },
  { num: 2, label: "Details & Resume" },
  { num: 3, label: "Interaction Slot" },
] as const;

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { registerWithSlot, bookedSlotIds, adminConfig } = useAuth();
  const availableTracks = adminConfig.tracks;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  // Step 1 fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState<PhoneValue | undefined>("+919876543210");
  const [password, setPassword] = useState("");

  // Step 2 fields (College-agnostic + Resume)
  const [college, setCollege] = useState("");
  const [degree, setDegree] = useState("B.Tech Computer Science");
  const [graduationYear, setGraduationYear] = useState("2027");
  const [city, setCity] = useState("");
  const [selectedTracks, setSelectedTracks] = useState<string[]>(["fullstack-web"]);
  const [resumeName, setResumeName] = useState("");
  const [resumeDataUrl, setResumeDataUrl] = useState<string | undefined>(undefined);

  // Step 3 fields (3D Interview Slot)
  const [selectedSlot, setSelectedSlot] = useState<InterviewSlot | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  useEffect(() => {
    const qTrack = searchParams.get("track");
    if (qTrack && TECHNICAL_TRACKS.some((t) => t.id === qTrack)) {
      setSelectedTracks((prev) => (prev.includes(qTrack) ? prev : [qTrack, ...prev]));
    }
  }, [searchParams]);

  function toggleTrack(id: string) {
    setSelectedTracks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setError("");
  }

  const passwordStrength =
    password.length === 0 ? 0 : password.length < 6 ? 1 : password.length < 10 ? 2 : 3;

  function nextFromStep1() {
    setError("");
    if (!fullName.trim()) return setError("Please enter your full name.");
    if (!email.trim() || !email.includes("@")) return setError("Please enter a valid email address.");
    if (!phone || !isValidPhoneNumber(phone)) return setError("Please enter a valid phone number.");
    if (password.length < 6) return setError("Password should be at least 6 characters.");
    setStep(2);
  }

  function nextFromStep2() {
    setError("");
    if (!college.trim()) return setError("Please enter your college or university name.");
    if (!degree.trim()) return setError("Please enter your degree / branch.");
    if (!city.trim()) return setError("Please enter your city.");
    if (!resumeName.trim()) return setError("Please upload your resume (PDF or DOCX) to continue.");
    if (selectedTracks.length === 0) return setError("Please select at least one technical track.");
    setStep(3);
  }

  function handleResumeChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setResumeName(file.name);
      setError("");
      if (file.size <= 2 * 1024 * 1024) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") setResumeDataUrl(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setResumeDataUrl(undefined);
      }
    }
  }

  function handleCompleteRegistration() {
    setError("");
    if (!selectedSlot) {
      return setError("Please select an available 1-hour interview / interaction slot.");
    }
    if (!acceptedTerms) {
      return setError("Please accept the programme terms to continue.");
    }

    registerWithSlot({
      fullName,
      email,
      phone: phone || "",
      college,
      degree,
      graduationYear,
      city,
      tracks: selectedTracks,
      resumeName,
      resumeDataUrl,
      bookedSlot: selectedSlot,
    });
    router.push("/dashboard");
  }

  const selectedTrackLabels = availableTracks
    .filter((t) => selectedTracks.includes(t.id))
    .map((t) => t.shortTitle)
    .join(", ");

  return (
    <div
      className={cn(
        "grid grid-cols-1 items-start gap-8",
        step === 1 ? "lg:grid-cols-12 lg:gap-10" : ""
      )}
    >
      {step === 1 && (
        <div className="hidden lg:col-span-5 lg:block">
          <AuthBrandPanel />
        </div>
      )}

      <div className={step === 1 ? "lg:col-span-7" : "w-full"}>
        <div
          className={cn(
            "w-full rounded-3xl border border-line-strong/30 bg-[#0A132A]/90 p-5 sm:p-8 shadow-[0_24px_70px_rgba(2,6,23,0.85)] backdrop-blur-xl transition-all duration-300",
            step === 1 ? "mx-auto max-w-2xl" : ""
          )}
        >
      {/* Header & Stepper */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Student Registration
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Join the 6-Month Internship
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {STEPS.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <div
                key={s.num}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all",
                  active
                    ? "border-brand-cyan bg-brand/25 text-white"
                    : done
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                    : "border-white/10 bg-white/[0.03] text-fg-subtle"
                )}
              >
                {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                <span>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300">
          {error}
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* ── STEP 1: ACCOUNT ── */}
        {step === 1 && (
          <motion.div
            key="step-1"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2 }}
            className="mt-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-fg-muted mb-1.5">Full Name</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Priya Deshmukh"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-fg-muted mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu.in"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-fg-muted mb-1.5">
                WhatsApp / Phone Number
              </label>
              <div className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white focus-within:border-brand-cyan [&_.PhoneInputInput]:bg-transparent [&_.PhoneInputInput]:text-white [&_.PhoneInputInput]:outline-none [&_.PhoneInputCountrySelect]:bg-[#0F1B38] [&_.PhoneInputCountrySelect]:text-white">
                <PhoneInput
                  international
                  defaultCountry="IN"
                  value={phone}
                  onChange={setPhone}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-fg-muted mb-1.5">Create Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-11 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-white"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {password.length > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="grid flex-1 grid-cols-3 gap-1.5">
                    {[1, 2, 3].map((lvl) => (
                      <div
                        key={lvl}
                        className={cn(
                          "h-1.5 rounded-full transition-colors",
                          passwordStrength >= lvl
                            ? lvl === 1
                              ? "bg-rose-400"
                              : lvl === 2
                              ? "bg-amber-400"
                              : "bg-emerald-400"
                            : "bg-white/10"
                        )}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[10px] uppercase text-fg-muted">
                    {passwordStrength === 1 ? "Weak" : passwordStrength === 2 ? "Good" : "Strong"}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-2">
              <Button type="button" size="lg" onClick={nextFromStep1} className="w-full">
                Continue to Details &amp; Resume
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* ── STEP 2: COLLEGE, TRACK & RESUME ── */}
        {step === 2 && (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2 }}
            className="mt-6 space-y-5"
          >
            {/* Row 1: College + City */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-7">
                <label className="block text-xs font-semibold text-fg-muted mb-1.5">
                  College / University Name (Open to All Colleges)
                </label>
                <div className="relative">
                  <Building className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                  <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="Enter your college or university name"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-semibold text-fg-muted mb-1.5">
                  City / State
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Pune, Maharashtra"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Row 2: Degree + Grad Year + Resume Upload */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-5">
                <label className="block text-xs font-semibold text-fg-muted mb-1.5">
                  Degree &amp; Branch
                </label>
                <div className="relative">
                  <GraduationCap className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
                  <input
                    type="text"
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    placeholder="B.Tech CSE / MCA / BCA"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white focus:border-brand-cyan focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-fg-muted mb-1.5">
                  Grad Year
                </label>
                <select
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0F1B38] px-3.5 py-3 text-sm text-white focus:border-brand-cyan focus:outline-none"
                >
                  <option value="2025">2025</option>
                  <option value="2026">2026</option>
                  <option value="2027">2027</option>
                  <option value="2028">2028</option>
                  <option value="2029">2029</option>
                </select>
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-semibold text-fg-muted mb-1.5">
                  Upload Resume / CV (PDF or DOCX)
                </label>
                <label className="flex h-[46px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-brand-cyan/45 bg-brand/10 px-3.5 transition-colors hover:border-brand-cyan hover:bg-brand/15">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand/25 text-brand-cyan">
                      {resumeName ? <FileText className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
                    </div>
                    <p className="truncate text-xs font-semibold text-white">
                      {resumeName || "Choose PDF / DOCX file"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {resumeName ? "Change" : "Browse"}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleResumeChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {/* Row 3: 6 Technical Tracks (Multi-Select) */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-fg-muted">
                  Choose Technical Tracks (Select 1 or more)
                </label>
                <span className="font-mono text-[11px] font-semibold text-brand-cyan">
                  {selectedTracks.length} selected
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {availableTracks.map((t) => {
                  const active = selectedTracks.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTrack(t.id)}
                      className={cn(
                        "flex flex-col items-start rounded-xl border p-3.5 text-left transition-all",
                        active
                          ? "border-brand-cyan bg-brand/25 shadow-md shadow-brand/20"
                          : "border-white/10 bg-white/[0.03] hover:border-white/25"
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-mono text-[10px] uppercase text-brand-cyan">
                          {t.badge}
                        </span>
                        {active ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Cpu className="h-3.5 w-3.5 text-brand-light" />
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-white">{t.shortTitle}</p>
                      <p className="mt-0.5 text-[11px] text-fg-muted line-clamp-2">{t.tagline}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setStep(1)}
                className="w-full border-white/15 bg-white/10 text-white hover:bg-white/15 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button type="button" size="lg" onClick={nextFromStep2} className="w-full sm:w-auto sm:min-w-[260px]">
                Choose Interaction Slot
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* ── STEP 3: 3D INTERVIEW / INTERACTION SLOT ── */}
        {step === 3 && (
          <motion.div
            key="step-3"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2 }}
            className="mt-6 space-y-5"
          >
            <SlotPicker3D
              selectedSlot={selectedSlot}
              bookedSlotIds={bookedSlotIds}
              onSelect={(slot) => {
                setSelectedSlot(slot);
                setError("");
              }}
            />

            {/* Selected Summary */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-fg-subtle">
                <span>REGISTRATION SUMMARY</span>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="font-semibold text-brand-cyan hover:underline"
                >
                  Edit Details
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <p className="text-fg-muted">
                  Applicant: <strong className="text-white">{fullName}</strong>
                </p>
                <p className="text-fg-muted">
                  Tracks: <strong className="text-brand-cyan">{selectedTrackLabels}</strong>
                </p>
                <p className="text-fg-muted truncate">
                  Resume: <strong className="text-white">{resumeName}</strong>
                </p>
                <p className="text-fg-muted">
                  Next Step:{" "}
                  <strong className="text-emerald-300">
                    Notification in Portal → Pay ₹12,000 after interaction
                  </strong>
                </p>
              </div>
            </div>

            <label className="flex items-start gap-3 text-xs text-fg-muted cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 accent-brand"
              />
              <span>
                I confirm my details &amp; resume are accurate and agree to PMRG&apos;s{" "}
                <Link href="/terms" className="text-brand-cyan underline">
                  Programme Terms
                </Link>{" "}
                and{" "}
                <Link href="/privacy-policy" className="text-brand-cyan underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setStep(2)}
                className="w-full border-white/15 bg-white/10 text-white hover:bg-white/15 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button
                type="button"
                size="lg"
                onClick={handleCompleteRegistration}
                className="w-full sm:flex-1"
              >
                <CalendarCheck className="h-4 w-4" />
                Confirm Slot &amp; Register
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-fg-muted">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-brand-cyan hover:underline">
          Sign in to your Intern Portal
        </Link>
      </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-2xl rounded-3xl border border-line bg-[#0A132A]/90 p-10 text-center text-sm text-fg-muted">
          Loading registration form...
        </div>
      }
    >
      <RegisterFormInner />
    </Suspense>
  );
}
