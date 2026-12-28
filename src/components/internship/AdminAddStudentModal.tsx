"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  UserPlus,
  X,
} from "lucide-react";
import PhoneInput, { type Country, type Value as PhoneValue } from "react-phone-number-input";
import "react-phone-number-input/style.css";

import { apiFetch, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/DatePicker";
import {
  calculateFeeWithGST,
  formatInstallmentPlan,
  getInstallmentCount,
  money,
  paiseToRupeesInput,
  rupeesToPaise,
  tierToInstallmentPlan,
  type InstallmentPlan,
} from "@/lib/payments";
import {
  DEFAULT_INTERNSHIP_PLANS,
  formatRupeesWhole,
  getPlanByCode,
  getPlanInstallmentBasePaise,
  normalizePaymentMode,
  type InternshipPlanCode,
  type PaymentMode,
  type PublicPlanDTO,
} from "@/lib/plans";
import {
  evaluatePassword,
  getPhoneHint,
  validateAdultDOB,
  validateEmail,
  validateFullName,
  validatePhone,
} from "@/lib/validation";

type ProgrammeOption = {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
  max_tracks_selectable: number | null;
};

type CohortOption = {
  id: string;
  programme_id: string;
  code: string;
  name: string;
  status: string;
  max_seats: number;
  reserved_seats: number;
  confirmed_seats: number;
  reservation_duration_hours?: { Int32?: number; Valid?: boolean } | number | null;
};

type TrackOption = {
  id: string;
  slug: string;
  title: string;
  short_title: string;
  is_active: boolean;
};

type ProgrammeFeeRow = {
  id: string;
  version: number;
  base_amount_paise: number;
  gst_rate_bps: number;
  gst_amount_paise: number;
  amount_paise: number;
  active: boolean;
};

export type DirectCreatedStudentResult = {
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  intern_code: string;
  enrollment_id: string;
  programme_id: string;
  programme_name: string;
  cohort_id: string;
  cohort_name: string;
  onboarding_stage: string;
  temporary_password: string;
  login_url: string;
  payment_link?: string;
  payment?: {
    obligation_id: string;
    invoice_number: string;
    installment_plan: string;
    installment_number: number;
    installment_count: number;
    installment_label: string;
    base_amount_paise: number;
    gst_rate_bps: number;
    gst_amount_paise: number;
    amount_paise: number;
    duration_hours: number;
    deadline_at: string;
    payment_link: string;
    provider: string;
  };
};

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated?: (result: DirectCreatedStudentResult) => Promise<void> | void;
};

function readCohortDefaultHours(c?: CohortOption): number {
  if (!c || c.reservation_duration_hours == null) return 24;
  if (typeof c.reservation_duration_hours === "number") {
    return c.reservation_duration_hours > 0 ? c.reservation_duration_hours : 24;
  }
  if (c.reservation_duration_hours.Valid && (c.reservation_duration_hours.Int32 ?? 0) > 0) {
    return c.reservation_duration_hours.Int32!;
  }
  return 24;
}

export function AdminAddStudentModal({ open, onClose, onCreated }: Props) {
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [programmes, setProgrammes] = useState<ProgrammeOption[]>([]);
  const [cohorts, setCohorts] = useState<CohortOption[]>([]);
  const [tracks, setTracks] = useState<TrackOption[]>([]);
  const [plans, setPlans] = useState<PublicPlanDTO[]>(DEFAULT_INTERNSHIP_PLANS);
  const [activeFee, setActiveFee] = useState<ProgrammeFeeRow | null>(null);
  const [loadingTracksAndFee, setLoadingTracksAndFee] = useState(false);

  // Plan fields
  const [internshipPlan, setInternshipPlan] = useState<InternshipPlanCode>("standard");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("installments");

  // Student fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState<PhoneValue | undefined>(undefined);
  const [phoneCountry, setPhoneCountry] = useState<Country>("IN");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [cohortId, setCohortId] = useState("");
  const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([]);

  // Optional academic/account fields
  const [showOptional, setShowOptional] = useState(false);
  const [college, setCollege] = useState("");
  const [degree, setDegree] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [decisionNotes, setDecisionNotes] = useState("");

  // Payment link fields
  const [generatePaymentLink, setGeneratePaymentLink] = useState(true);
  const [plan, setPlan] = useState<InstallmentPlan>("standard_2_installments");
  const planRef = useRef<InstallmentPlan>("standard_2_installments");
  planRef.current = plan;
  const plansRef = useRef<PublicPlanDTO[]>(plans);
  plansRef.current = plans;
  const internshipPlanRef = useRef<InternshipPlanCode>(internshipPlan);
  internshipPlanRef.current = internshipPlan;
  const paymentModeRef = useRef<PaymentMode>(paymentMode);
  paymentModeRef.current = paymentMode;
  const [installmentNum, setInstallmentNum] = useState("1");
  const [priceInr, setPriceInr] = useState(
    paiseToRupeesInput(getPlanInstallmentBasePaise(DEFAULT_INTERNSHIP_PLANS[1], "installments"))
  );
  const [durationHours, setDurationHours] = useState("24");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdResult, setCreatedResult] = useState<DirectCreatedStudentResult | null>(null);
  const [copiedField, setCopiedField] = useState<"" | "password" | "link">("");

  const resetForm = useCallback((loadedCohorts?: CohortOption[]) => {
    setFullName("");
    setEmail("");
    setPhone(undefined);
    setPhoneCountry("IN");
    setDateOfBirth("");
    setSelectedTrackIds([]);
    setShowOptional(false);
    setCollege("");
    setDegree("");
    setGraduationYear("");
    setCity("");
    setPassword("");
    setDecisionNotes("");
    setGeneratePaymentLink(true);
    setInternshipPlan("standard");
    setPaymentMode("installments");
    setPlan("standard_2_installments");
    setInstallmentNum("1");
    setPriceInr(paiseToRupeesInput(getPlanInstallmentBasePaise(getPlanByCode(plansRef.current, "standard"), "installments")));
    setError("");
    setCreatedResult(null);
    setCopiedField("");
    const sourceCohorts = loadedCohorts ?? cohorts;
    const firstAvailable = sourceCohorts.find(
      (c) => (c.status === "open" || c.status === "active") && c.max_seats - c.reserved_seats - c.confirmed_seats > 0
    );
    if (firstAvailable) {
      setCohortId(firstAvailable.id);
      setDurationHours(String(readCohortDefaultHours(firstAvailable)));
    }
  }, [cohorts]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingOptions(true);
    setError("");
    Promise.all([
      apiFetch<{ programmes: ProgrammeOption[] }>("/admin/programmes"),
      apiFetch<{ cohorts: CohortOption[] }>("/admin/cohorts"),
      apiFetch<{ plans: PublicPlanDTO[] }>("/admin/plans").catch(() => ({ plans: DEFAULT_INTERNSHIP_PLANS })),
    ])
      .then(([pRes, cRes, plRes]) => {
        if (cancelled) return;
        const progs = (pRes.programmes ?? []).filter((p) => p.is_active);
        const cohs = (cRes.cohorts ?? []).filter((c) => c.status === "open" || c.status === "active");
        const loadedPlans = (plRes.plans ?? []).filter((pl) => pl.is_active);
        if (loadedPlans.length > 0) {
          setPlans(loadedPlans);
        }
        setProgrammes(progs);
        setCohorts(cohs);
        if (!cohortId) {
          const firstAvailable = cohs.find((c) => c.max_seats - c.reserved_seats - c.confirmed_seats > 0) ?? cohs[0];
          if (firstAvailable) {
            setCohortId(firstAvailable.id);
            setDurationHours(String(readCohortDefaultHours(firstAvailable)));
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Failed to load batches and programmes.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingOptions(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, cohortId]);

  const selectedCohort = useMemo(
    () => cohorts.find((c) => c.id === cohortId),
    [cohorts, cohortId]
  );
  const selectedProgramme = useMemo(
    () => programmes.find((p) => p.id === selectedCohort?.programme_id),
    [programmes, selectedCohort]
  );

  useEffect(() => {
    if (!open || !selectedCohort) return;
    setDurationHours(String(readCohortDefaultHours(selectedCohort)));
    let cancelled = false;
    setLoadingTracksAndFee(true);
    Promise.all([
      apiFetch<{ tracks: TrackOption[] }>(`/admin/tracks?programme_id=${selectedCohort.programme_id}`),
      apiFetch<{ fees: ProgrammeFeeRow[] }>(`/admin/programmes/${selectedCohort.programme_id}/payment-fees`),
    ])
      .then(([tRes, fRes]) => {
        if (cancelled) return;
        const activeTracks = (tRes.tracks ?? []).filter((t) => t.is_active);
        setTracks(activeTracks);
        setSelectedTrackIds((prev) => {
          const validPrev = prev.filter((id) => activeTracks.some((t) => t.id === id));
          if (validPrev.length > 0) return validPrev;
          return activeTracks[0] ? [activeTracks[0].id] : [];
        });
        const latestFee = (fRes.fees ?? [])[0] ?? null;
        const validFee = latestFee && latestFee.active ? latestFee : null;
        setActiveFee(validFee);
        const selectedTier = getPlanByCode(plansRef.current, internshipPlanRef.current);
        const effectiveMode = normalizePaymentMode(selectedTier.code, paymentModeRef.current);
        setPriceInr(paiseToRupeesInput(getPlanInstallmentBasePaise(selectedTier, effectiveMode)));
      })
      .catch(() => {
        if (!cancelled) {
          setTracks([]);
          setActiveFee(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingTracksAndFee(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, selectedCohort]);

  const gstPreview = useMemo(() => {
    if (!generatePaymentLink || !priceInr.trim()) return null;
    try {
      return calculateFeeWithGST(rupeesToPaise(priceInr.trim()));
    } catch {
      return null;
    }
  }, [generatePaymentLink, priceInr]);

  const phoneHint = useMemo(() => getPhoneHint(phoneCountry), [phoneCountry]);

  if (!open) return null;

  const maxTracks = selectedProgramme?.max_tracks_selectable ?? 1;

  function toggleTrack(id: string) {
    setSelectedTrackIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= maxTracks) {
        if (maxTracks === 1) return [id];
        return prev;
      }
      return [...prev, id];
    });
  }

  function handleSelectTierAndMode(nextTier: InternshipPlanCode, nextMode: PaymentMode) {
    const normalizedMode = normalizePaymentMode(nextTier, nextMode);
    setInternshipPlan(nextTier);
    setPaymentMode(normalizedMode);
    const nextPlan = tierToInstallmentPlan(nextTier, normalizedMode);
    setPlan(nextPlan);
    const count = getInstallmentCount(nextPlan);
    setInstallmentNum((prev) => {
      const parsed = Number.parseInt(prev, 10) || 1;
      return String(Math.min(Math.max(1, parsed), count));
    });
    const tierObj = getPlanByCode(plans, nextTier);
    setPriceInr(paiseToRupeesInput(getPlanInstallmentBasePaise(tierObj, normalizedMode)));
  }

  async function copyText(val: string, field: "password" | "link") {
    try {
      await navigator.clipboard?.writeText(val);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(""), 2500);
    } catch {
      // Ignore clipboard failures
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError("");

    const nameErr = validateFullName(fullName);
    if (nameErr) return setError(nameErr);
    const emailErr = validateEmail(email);
    if (emailErr) return setError(emailErr);
    const phoneErr = validatePhone(phone, phoneCountry);
    if (phoneErr) return setError(phoneErr);
    const dobErr = validateAdultDOB(dateOfBirth);
    if (dobErr) return setError(dobErr);
    if (!cohortId) return setError("Please select a batch.");
    if (selectedTrackIds.length === 0) return setError("Please select at least one track.");

    if (password.trim()) {
      const pwEval = evaluatePassword(password);
      if (pwEval.error) return setError(pwEval.error);
    }

    let parsedGradYear: number | undefined;
    if (graduationYear.trim()) {
      const yr = Number.parseInt(graduationYear.trim(), 10);
      if (!Number.isInteger(yr) || yr < 2000 || yr > 2100) {
        return setError("Graduation year must be between 2000 and 2100.");
      }
      parsedGradYear = yr;
    }

    let paymentOptions: Record<string, unknown> | undefined;
    if (generatePaymentLink) {
      const hours = Number.parseInt(durationHours, 10);
      const instNum = Number.parseInt(installmentNum, 10);
      if (!Number.isInteger(hours) || hours < 1 || hours > 720) {
        return setError("Payment link validity must be between 1 and 720 hours.");
      }
      let basePaise: number;
      try {
        basePaise = rupeesToPaise(priceInr.trim());
      } catch (err) {
        return setError(err instanceof Error ? err.message : "Enter a valid base INR amount.");
      }
      paymentOptions = {
        internship_plan: internshipPlan,
        payment_mode: paymentMode,
        installment_plan: plan,
        installment_number: instNum,
        base_amount_paise: basePaise,
        duration_hours: hours,
      };
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<DirectCreatedStudentResult>("/admin/students", {
        method: "POST",
        body: {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone ? String(phone) : "",
          date_of_birth: dateOfBirth,
          cohort_id: cohortId,
          track_ids: selectedTrackIds,
          internship_plan: internshipPlan,
          payment_mode: paymentMode,
          college: college.trim() || undefined,
          degree: degree.trim() || undefined,
          graduation_year: parsedGradYear,
          city: city.trim() || undefined,
          password: password || undefined,
          decision_notes: decisionNotes.trim() || undefined,
          generate_payment_link: generatePaymentLink,
          payment_options: paymentOptions,
        },
      });
      setCreatedResult(res);
      await onCreated?.(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create student.");
    } finally {
      setSubmitting(false);
    }
  }

  const resolvedPaymentLink =
    createdResult?.payment_link && typeof window !== "undefined"
      ? createdResult.payment_link.startsWith("http")
        ? createdResult.payment_link
        : `${window.location.origin}${createdResult.payment_link}`
      : createdResult?.payment_link ?? "";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add student directly"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-brand-cyan/40 bg-[#0A132A] p-6 text-white shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-cyan">
              Direct Admin Onboarding
            </span>
            <h2 className="mt-1 flex items-center gap-2 text-xl font-bold text-white">
              <UserPlus className="h-5 w-5 text-brand-cyan" />
              {createdResult ? "Student Added & Seat Reserved" : "Add Student & Generate Payment Link"}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg border border-white/15 p-1.5 text-fg-muted hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {createdResult ? (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-emerald-100 space-y-1.5">
              <p className="flex items-center gap-2 font-semibold text-emerald-200 text-sm">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {createdResult.full_name} has been added and a welcome email has been queued!
              </p>
              <p>
                Intern Code: <strong className="font-mono text-white">{createdResult.intern_code}</strong> · Batch:{" "}
                <strong className="text-white">{createdResult.cohort_name}</strong>
              </p>
              <p>
                Login Email: <strong className="text-white">{createdResult.email}</strong>
              </p>
            </div>

            <div className="rounded-xl border border-white/15 bg-white/[0.03] p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-white">Temporary Login Password</span>
                <button
                  type="button"
                  onClick={() => void copyText(createdResult.temporary_password, "password")}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:border-brand-cyan"
                >
                  {copiedField === "password" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-brand-cyan" />
                  )}
                  {copiedField === "password" ? "Copied" : "Copy Password"}
                </button>
              </div>
              <p className="font-mono text-sm text-brand-cyan">{createdResult.temporary_password}</p>
              <p className="text-fg-muted">
                Also sent via email to <strong>{createdResult.email}</strong>. The student can sign in at{" "}
                <span className="font-mono text-white">/login</span> and change it anytime.
              </p>
            </div>

            {createdResult.payment && resolvedPaymentLink && (
              <div className="rounded-xl border border-brand-cyan/40 bg-brand/10 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-brand-cyan">
                    Active Payment Link · {createdResult.payment.installment_label} ({createdResult.payment.invoice_number})
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(resolvedPaymentLink, "link")}
                    className="inline-flex items-center gap-1 rounded-lg border border-brand-cyan/40 bg-[#0A132A] px-2.5 py-1 text-[11px] font-semibold text-white hover:border-brand-cyan"
                  >
                    {copiedField === "link" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-brand-cyan" />
                    )}
                    {copiedField === "link" ? "Copied" : "Copy Link"}
                  </button>
                </div>
                <p className="text-white">
                  Base {money(createdResult.payment.base_amount_paise)} + 18% GST{" "}
                  {money(createdResult.payment.gst_amount_paise)} ={" "}
                  <strong>{money(createdResult.payment.amount_paise)}</strong> ({createdResult.payment.duration_hours}h window)
                </p>
                <p className="break-all font-mono text-[11px] text-fg-muted">{resolvedPaymentLink}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => resetForm()}
              >
                Add Another Student
              </Button>
              <Button type="button" size="sm" onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-rose-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {loadingOptions ? (
              <div className="flex items-center gap-2 py-6 text-fg-muted">
                <Loader2 className="h-4 w-4 animate-spin text-brand-cyan" /> Loading batches &amp; programmes...
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="adm-stu-name" className="mb-1 block text-fg-muted">
                      Full Name *
                    </label>
                    <input
                      id="adm-stu-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="adm-stu-email" className="mb-1 block text-fg-muted">
                      Email Address *
                    </label>
                    <input
                      id="adm-stu-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="adm-stu-phone" className="mb-1 block text-fg-muted">
                      Phone Number * <span className="text-[10px] text-fg-subtle">(+{phoneHint.callingCode})</span>
                    </label>
                    <PhoneInput
                      id="adm-stu-phone"
                      international
                      defaultCountry="IN"
                      countryCallingCodeEditable={false}
                      value={phone}
                      onChange={setPhone}
                      onCountryChange={(c) => {
                        if (c) setPhoneCountry(c);
                      }}
                      className="pmrg-phone-input rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="adm-stu-dob" className="mb-1 block text-fg-muted">
                      Date of Birth (18+) *
                    </label>
                    <DatePicker
                      id="adm-stu-dob"
                      value={dateOfBirth}
                      onChange={setDateOfBirth}
                      defaultViewYear={2002}
                      required
                      inputClassName="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="adm-stu-cohort" className="block text-fg-muted">
                    Batch / Cohort *
                  </label>
                  <select
                    id="adm-stu-cohort"
                    required
                    value={cohortId}
                    onChange={(e) => setCohortId(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#060D1E] px-3 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
                  >
                    <option value="">Select a batch</option>
                    {cohorts.map((c) => {
                      const prog = programmes.find((p) => p.id === c.programme_id);
                      const avail = Math.max(0, c.max_seats - c.reserved_seats - c.confirmed_seats);
                      return (
                        <option key={c.id} value={c.id} disabled={avail <= 0}>
                          {prog ? `${prog.name} — ` : ""}
                          {c.name} ({avail} seat{avail === 1 ? "" : "s"} left)
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-fg-muted">
                      Specialization Track(s) *{" "}
                      <span className="text-[10px] text-fg-subtle">(select up to {maxTracks})</span>
                    </span>
                    {loadingTracksAndFee && (
                      <span className="text-[11px] text-fg-subtle">Loading tracks...</span>
                    )}
                  </div>
                  {tracks.length === 0 ? (
                    <p className="text-amber-300">No active tracks found for this programme.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {tracks.map((t) => {
                        const checked = selectedTrackIds.includes(t.id);
                        const isPrimary = selectedTrackIds[0] === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => toggleTrack(t.id)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                              checked
                                ? "border-brand-cyan bg-brand/25 text-white"
                                : "border-white/15 bg-white/[0.02] text-fg-muted hover:text-white"
                            }`}
                          >
                            {t.short_title || t.title}
                            {isPrimary ? " ★" : ""}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowOptional((v) => !v)}
                    className="text-xs font-semibold text-brand-cyan hover:underline"
                  >
                    {showOptional ? "− Hide optional profile & password fields" : "+ Add optional college, city, or custom password"}
                  </button>

                  {showOptional && (
                    <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3.5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-fg-muted">College / University (Optional)</label>
                        <input
                          type="text"
                          value={college}
                          onChange={(e) => setCollege(e.target.value)}
                          placeholder="e.g. IIT Delhi"
                          className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-fg-muted">Degree (Optional)</label>
                        <input
                          type="text"
                          value={degree}
                          onChange={(e) => setDegree(e.target.value)}
                          placeholder="e.g. B.Tech CSE"
                          className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-fg-muted">Graduation Year (Optional)</label>
                        <input
                          type="number"
                          min={2000}
                          max={2100}
                          value={graduationYear}
                          onChange={(e) => setGraduationYear(e.target.value)}
                          placeholder="2026"
                          className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-fg-muted">City (Optional)</label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g. Bengaluru"
                          className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-fg-muted">
                          Temporary Password (Optional — auto-generated if blank)
                        </label>
                        <input
                          type="text"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Leave blank to auto-generate"
                          className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-fg-muted">Admin Notes (Optional)</label>
                        <input
                          type="text"
                          maxLength={1000}
                          value={decisionNotes}
                          onChange={(e) => setDecisionNotes(e.target.value)}
                          placeholder="Direct admission rationale..."
                          className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3 rounded-xl border border-brand-cyan/30 bg-brand/5 p-4">
                  <label className="flex cursor-pointer items-center justify-between gap-3">
                    <span className="flex items-center gap-2 font-semibold text-white text-sm">
                      <CreditCard className="h-4 w-4 text-brand-cyan" />
                      Generate payment link immediately
                    </span>
                    <input
                      type="checkbox"
                      checked={generatePaymentLink}
                      onChange={(e) => setGeneratePaymentLink(e.target.checked)}
                      className="h-4 w-4 accent-sky-400"
                    />
                  </label>

                  {generatePaymentLink && (
                    <div className="space-y-3 pt-1">
                      <div className="grid gap-2 sm:grid-cols-3">
                        {plans.map((p) => {
                          const isSelected = internshipPlan === p.code;
                          const modeForCard = normalizePaymentMode(p.code, paymentMode);
                          const baseInst = getPlanInstallmentBasePaise(p, modeForCard);
                          return (
                            <button
                              key={p.code}
                              type="button"
                              onClick={() => handleSelectTierAndMode(p.code, paymentMode)}
                              className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                                isSelected
                                  ? "border-brand-cyan bg-brand/20 text-white"
                                  : "border-white/15 bg-white/[0.02] text-fg-muted hover:text-white"
                              }`}
                            >
                              <span className="block font-semibold">{p.name}</span>
                              <span className="mt-0.5 block text-[11px] opacity-85">
                                {formatRupeesWhole(baseInst)} + GST / inst. ({p.installment_count === 1 || modeForCard === "one_time" ? "1x" : `${p.installment_count}x`})
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {internshipPlan !== "basic" && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleSelectTierAndMode(internshipPlan, "installments")}
                            className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                              paymentMode === "installments"
                                ? "border-brand-cyan bg-brand-cyan/15 text-brand-cyan"
                                : "border-white/15 text-fg-muted hover:text-white"
                            }`}
                          >
                            {getPlanByCode(plans, internshipPlan).installment_count} Installments (
                            {formatRupeesWhole(getPlanByCode(plans, internshipPlan).base_price_paise)} + GST total)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectTierAndMode(internshipPlan, "one_time")}
                            className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                              paymentMode === "one_time"
                                ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                                : "border-white/15 text-fg-muted hover:text-white"
                            }`}
                          >
                            One-Time Discount ({formatRupeesWhole(getPlanByCode(plans, internshipPlan).one_time_price_paise)} + GST · save{" "}
                            {formatRupeesWhole(getPlanByCode(plans, internshipPlan).one_time_discount_paise)})
                          </button>
                        </div>
                      )}

                      <p className="text-[11px] text-fg-muted">
                        Selected billing plan: <strong className="text-white">{formatInstallmentPlan(plan)}</strong>
                        {activeFee ? ` · Programme legacy base: ${money(activeFee.base_amount_paise)}` : ""}
                        {loadingTracksAndFee ? " (loading tracks…)" : ""}
                      </p>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <label className="block">
                          <span className="text-fg-muted">Installment #</span>
                          <select
                            value={installmentNum}
                            onChange={(e) => setInstallmentNum(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                          >
                            {Array.from({ length: getInstallmentCount(plan) }, (_, idx) => idx + 1).map((n) => (
                              <option key={n} value={String(n)}>
                                Installment {n} of {getInstallmentCount(plan)}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="text-fg-muted">Base price (INR, excl. 18% GST) *</span>
                          <input
                            required={generatePaymentLink}
                            inputMode="decimal"
                            value={priceInr}
                            onChange={(e) => setPriceInr(e.target.value)}
                            placeholder="e.g. 15000"
                            className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                          />
                        </label>
                        <label className="block">
                          <span className="text-fg-muted">Link validity (hours) *</span>
                          <input
                            type="number"
                            required={generatePaymentLink}
                            min={1}
                            max={720}
                            value={durationHours}
                            onChange={(e) => setDurationHours(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                          />
                        </label>
                      </div>

                      {gstPreview && (
                        <p className="text-xs text-brand-cyan">
                          Invoice preview: Base {money(gstPreview.basePaise)} + 18% GST {money(gstPreview.gstPaise)} ={" "}
                          <strong>Total Payable {money(gstPreview.totalPaise)}</strong>
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                  <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={submitting || loadingOptions}>
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                        {generatePaymentLink ? "Adding Student & Generating Link..." : "Adding Student..."}
                      </>
                    ) : generatePaymentLink ? (
                      "Add Student & Generate Payment Link"
                    ) : (
                      "Add Student (Reserve Seat)"
                    )}
                  </Button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
