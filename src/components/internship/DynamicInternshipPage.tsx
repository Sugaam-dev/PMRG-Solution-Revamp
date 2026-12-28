"use client";

import { useEffect, useState } from "react";
import { ArrowRight, GraduationCap, LogIn, Sparkles } from "lucide-react";
import GradientOrb from "@/components/animations/GradientOrb";
import { Reveal } from "@/components/animations/Reveal";
import { Button } from "@/components/ui/Button";
import { Orbit3DShowcase } from "@/components/internship/Orbit3DShowcase";
import { PlanComparisonCards } from "@/components/internship/PlanComparisonCards";
import { Tilt3DCard } from "@/components/internship/Tilt3DCard";
import {
  LiveProgrammeSection,
  type PublicProgrammeResponse,
} from "@/components/internship/LiveProgrammeSection";
import {
  InternshipFAQSection,
  JourneyAndFeeSection,
  RubricAndFoundationSection,
} from "@/components/internship/InternshipClientSections";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";

function formatINR(rupees: number): string {
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export function DynamicInternshipPage() {
  const { session, isAdminOrHR, role } = useAuth();
  const portalHref = isAdminOrHR ? "/admin" : role === "mentor" ? "/interviewer" : "/dashboard";
  const portalLabel = isAdminOrHR ? "Go to Admin Portal" : role === "mentor" ? "Go to Interviewer" : "Go to Dashboard";
  const [data, setData] = useState<PublicProgrammeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    apiFetch<PublicProgrammeResponse>("/public/programme", { signal: ctrl.signal })
      .then((res) => setData(res))
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof ApiError ? err.message : "Unable to load live programme details.");
      })
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, []);

  const primaryProgramme = data?.programmes?.[0] ?? null;
  const primaryCohort = primaryProgramme?.cohorts?.[0] ?? null;
  const faqs = primaryProgramme?.faqs ?? [];

  const durationMonths = primaryCohort?.duration_months;
  const weeklyMin = primaryCohort?.weekly_target_hours_min;
  const weeklyMax = primaryCohort?.weekly_target_hours_max;
  const monthlyFee = primaryCohort?.monthly_fee_paise !== undefined ? Math.round(primaryCohort.monthly_fee_paise / 100) : null;
  const stipendMonthly = primaryCohort?.ppo_stipend_paise !== undefined ? Math.round(primaryCohort.ppo_stipend_paise / 100) : null;
  const ctcLabel = primaryCohort?.indicative_ctc_label || null;

  const placeholder = loading ? "..." : "—";
  const metrics = [
    {
      label: "Programme Duration",
      value: durationMonths ? `${durationMonths} Months` : "6 Months",
      detail: weeklyMin && weeklyMax ? `Hybrid · ${weeklyMin}–${weeklyMax} hrs/week` : "Structured cohorts",
    },
    {
      label: "Three Internship Plans",
      value: "From ₹5,000 + GST",
      detail: "Basic · Standard · Premium",
    },
    {
      label: "Premium Stipend",
      value: "₹12,000",
      detail: "On 3-month assessment pass",
    },
    {
      label: "Full-Time Offer",
      value: ctcLabel ?? placeholder,
      detail: "Standard & Premium PPO path",
    },
  ];

  const glows = [
    "rgba(56, 189, 248, 0.30)",
    "rgba(37, 99, 235, 0.30)",
    "rgba(16, 185, 129, 0.32)",
    "rgba(99, 102, 241, 0.32)",
  ];

  return (
    <>
      {/* ── Hero Section (Dark + 3D Showcase) ── */}
      <section className="section-dark relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-16 lg:pt-20">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: "linear-gradient(135deg, #020617 0%, #09132B 45%, #172554 100%)",
          }}
        />
        <GradientOrb color="blue" size={700} animate className="-left-40 -top-40" />
        <GradientOrb color="cyan" size={540} animate className="-right-32 top-16" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid opacity-90 mask-fade-y" />

        <div className="relative mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-6 xl:col-span-6">
              <Reveal>
                <div className="inline-flex items-center gap-2 rounded-full border border-brand-cyan/35 bg-brand/15 px-4 py-1.5 text-xs font-semibold text-brand-cyan">
                  <GraduationCap className="h-4 w-4" />
                  Open to All Colleges &amp; Universities
                </div>
              </Reveal>

              <Reveal delay={0.06}>
                <h1 className="mt-5 text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl 2xl:text-[4.25rem]">
                  Your Internship.{" "}
                  <span className="bg-gradient-to-r from-brand-light via-brand-cyan to-white bg-clip-text text-transparent">
                    Your Work.
                  </span>{" "}
                  Your Next Step.
                </h1>
              </Reveal>

              <Reveal delay={0.12}>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-fg-muted sm:text-lg">
                  {primaryProgramme?.description || (loading ? "Loading programme details..." : "Programme details unavailable.")}{" "}
                  {stipendMonthly !== null && stipendMonthly > 0 && ctcLabel && (
                    <>
                      Master real engineering sprints in Months 1–3, earn a{" "}
                      <strong className="text-white">{formatINR(stipendMonthly)}/month stipend</strong>{" "}
                      on live projects in Months 4–6, and unlock a merit-based full-time offer (
                      <strong className="text-white">{ctcLabel}</strong>).
                    </>
                  )}
                </p>
              </Reveal>

              <Reveal delay={0.18}>
                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Button href="/register" size="lg">
                    Register Now
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    href={session ? portalHref : "/login"}
                    variant="secondary"
                    size="lg"
                    className="border-white/20 bg-white/10 text-white hover:bg-white/15 hover:text-white"
                  >
                    <LogIn className="h-4 w-4" />
                    {session ? portalLabel : "Candidate Portal Login"}
                  </Button>
                </div>
              </Reveal>

              {/* 3D Key Metrics Strip (DB-driven) */}
              <Reveal delay={0.24}>
                <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {metrics.map((m, idx) => (
                    <Tilt3DCard
                      key={m.label}
                      maxTilt={11}
                      glowColor={glows[idx % glows.length]}
                      className="rounded-xl border-white/15 bg-[#0A132A]/85 p-3.5 sm:p-4 shadow-[0_14px_30px_rgba(2,6,23,0.6)]"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-wider text-fg-subtle">
                        {m.label}
                      </p>
                      <p className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
                        {m.value}
                      </p>
                      <p className="mt-0.5 text-[11px] text-brand-cyan">{m.detail}</p>
                    </Tilt3DCard>
                  ))}
                </div>
              </Reveal>
            </div>

            {/* Right 3D Interactive Showcase */}
            <div className="lg:col-span-6 xl:col-span-6">
              <Orbit3DShowcase cohort={primaryCohort} />
            </div>
          </div>
        </div>
      </section>

      {/* ── Internship Plans Comparison (Basic / Standard / Premium) ── */}
      <section id="plans" className="section-dark border-t border-white/10 py-16 sm:py-24">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
          <div className="max-w-3xl">
            <span className="eyebrow">Transparent Tiered Plans</span>
            <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
              Compare Basic, Standard &amp; Premium Plans
            </h2>
            <p className="mt-3 text-base text-fg-muted sm:text-lg">
              Pick the mentorship depth, project exposure, company email &amp; tools access, stipend eligibility, and payment schedule that fits your goals.
            </p>
          </div>

          <div className="mt-10">
            <PlanComparisonCards mode="showcase" plans={data?.plans} />
          </div>
        </div>
      </section>

      {/* ── Merged Live Programmes, Cohorts & 3D Tracks (DB-driven) ── */}
      <LiveProgrammeSection preloaded={{ data, loading, error }} />

      {/* ── Interactive Journey & Fee Split (DB-driven) ── */}
      <JourneyAndFeeSection cohort={primaryCohort} />

      {/* ── Common Foundation & Evaluation Rubric (DB-driven thresholds) ── */}
      <RubricAndFoundationSection cohort={primaryCohort} />

      {/* ── FAQ Section (DB-driven) ── */}
      <InternshipFAQSection faqs={faqs} loading={loading} />

      {/* ── Final CTA Banner ── */}
      <section className="section-gradient-cta py-16 sm:py-20">
        <div className="mx-auto w-full max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 font-mono text-xs uppercase tracking-widest text-white">
            <Sparkles className="h-3.5 w-3.5" />{" "}
            {primaryCohort?.registration_open ? `${primaryCohort.name} Open` : "Cohort Updates"}
          </div>
          <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
            Ready to build something you can explain in any interview?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-white/90 sm:text-lg">
            Complete your registration, pick your technical track, and unlock your Candidate Registration Portal in under 2 minutes.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button
              href="/register"
              size="lg"
              variant="secondary"
              className="bg-white text-slate-950 hover:bg-slate-100"
            >
              Start Registration
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              href="/login"
              size="lg"
              variant="outline"
              className="border-white/40 text-white hover:bg-white/10"
            >
              Already Registered? Sign In
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
