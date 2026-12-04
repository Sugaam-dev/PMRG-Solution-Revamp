"use client";

import { useState } from "react";
import { CheckCircle2, FileText, Lock, Save, ShieldCheck, Upload } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { TECHNICAL_TRACKS } from "@/lib/internship-data";
import { Button } from "@/components/ui/Button";

type SectionKey = "identity" | "portfolio" | "payout";

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [savedSection, setSavedSection] = useState<SectionKey | null>(null);

  // Section 1: Identity & College
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [college, setCollege] = useState(user?.college || "");
  const [degree, setDegree] = useState(user?.degree || "");
  const [graduationYear, setGraduationYear] = useState(user?.graduationYear || "2027");
  const [city, setCity] = useState(user?.city || "");

  // Section 2: Portfolio & Resume
  const [githubUrl, setGithubUrl] = useState(user?.githubUrl || "");
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl || "");
  const [resumeName, setResumeName] = useState(user?.resumeName || "");
  const [resumeDataUrl, setResumeDataUrl] = useState<string | undefined>(user?.resumeDataUrl);

  // Section 3: Stipend Payout
  const [upiOrBank, setUpiOrBank] = useState(user?.upiOrBank || "");
  const [bankIfsc, setBankIfsc] = useState(user?.bankIfsc || "");

  if (!user) return null;
  const trackLabels = (user.tracks || [])
    .map((id) => TECHNICAL_TRACKS.find((t) => t.id === id)?.shortTitle)
    .filter(Boolean)
    .join(", ");
  const isOnboarded = (user.onboardingStage || "onboarded") === "onboarded";

  if (!isOnboarded) {
    return (
      <div className="rounded-2xl border border-line bg-[#0A132A] p-8 text-center">
        <Lock className="mx-auto h-9 w-9 text-brand-cyan" />
        <h1 className="mt-3 text-xl font-bold text-white">Profile Unlocks After Onboarding</h1>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-fg-muted">
          Once you complete Installment 1 and PMRG assigns your{" "}
          <strong className="text-white">@pmrgsolution.com</strong> email, your full editable profile will unlock here.
        </p>
        <div className="mt-5">
          <Button href="/dashboard" size="md">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  function markSaved(section: SectionKey) {
    setSavedSection(section);
    setTimeout(() => {
      setSavedSection((curr) => (curr === section ? null : curr));
    }, 2500);
  }

  function handleSaveIdentity(e: React.FormEvent) {
    e.preventDefault();
    updateProfile({ fullName, phone, college, degree, graduationYear, city });
    markSaved("identity");
  }

  function handleSavePortfolio(e: React.FormEvent) {
    e.preventDefault();
    updateProfile({ githubUrl, linkedinUrl, resumeName, resumeDataUrl });
    markSaved("portfolio");
  }

  function handleSavePayout(e: React.FormEvent) {
    e.preventDefault();
    updateProfile({ upiOrBank, bankIfsc });
    markSaved("payout");
  }

  function handleResumeFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setResumeName(file.name);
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

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
          Intern Profile
        </span>
        <h1 className="mt-1 text-2xl font-bold text-white">Personal &amp; Academic Details</h1>
        <p className="mt-1 text-xs text-fg-muted">
          Intern ID: <strong className="font-mono text-white">{user.internId}</strong> · Tracks:{" "}
          <strong className="text-brand-cyan">{trackLabels || "General"}</strong>
        </p>
      </div>

      {/* Section 1: Identity & College */}
      <form
        onSubmit={handleSaveIdentity}
        className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-5"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-white">Identity &amp; College (All Colleges)</h2>
            <p className="text-xs text-fg-muted">Your verified contact and academic enrollment info.</p>
          </div>
          <Button type="submit" size="sm" className="w-full sm:w-auto">
            {savedSection === "identity" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {savedSection === "identity" ? "Saved!" : "Save Identity"}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">
              Personal Email (Registration &amp; Receipts)
            </label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full rounded-xl border border-white/10 bg-white/[0.02] px-4 py-2.5 text-sm text-fg-subtle cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-emerald-300 mb-1">
              PMRG Company Email (Portal Login)
            </label>
            <input
              type="email"
              disabled
              value={user.companyEmail || "Pending provisioning"}
              className="w-full rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] px-4 py-2.5 font-mono text-xs text-emerald-200 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">City / State</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-fg-muted mb-1">
              College / University
            </label>
            <input
              type="text"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">Degree &amp; Branch</label>
            <input
              type="text"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">Graduation Year</label>
            <input
              type="text"
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>
        </div>
      </form>

      {/* Section 2: Portfolio & Resume */}
      <form
        onSubmit={handleSavePortfolio}
        className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-5"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-white">Portfolio &amp; Resume</h2>
            <p className="text-xs text-fg-muted">Links &amp; CV used for mentor reviews and PPO shortlisting.</p>
          </div>
          <Button type="submit" size="sm" className="w-full sm:w-auto">
            {savedSection === "portfolio" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {savedSection === "portfolio" ? "Saved!" : "Save Portfolio"}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">GitHub URL</label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/username"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">LinkedIn URL</label>
            <input
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/username"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-fg-muted mb-1.5">
              Resume / CV (PDF or DOCX)
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-brand-cyan/45 bg-brand/10 px-4 py-3 transition-colors hover:border-brand-cyan hover:bg-brand/15">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/25 text-brand-cyan">
                  {resumeName ? <FileText className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
                </div>
                <p className="truncate text-sm font-semibold text-white">
                  {resumeName || "Click to upload updated resume"}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white">
                {resumeName ? "Replace" : "Browse"}
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleResumeFile}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </form>

      {/* Section 3: Stipend Payout Details */}
      <form
        onSubmit={handleSavePayout}
        className="rounded-2xl border border-emerald-400/25 bg-[#0A132A] p-6 space-y-5"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-white">
                Stipend Payout Details (Months 4–6 PPO Pathway)
              </h2>
              <p className="text-xs text-fg-muted">
                Used for your ₹12,000/month stipend once shortlisted after Month-3 evaluation.
              </p>
            </div>
          </div>
          <Button type="submit" size="sm" className="w-full sm:w-auto">
            {savedSection === "payout" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {savedSection === "payout" ? "Saved!" : "Save Payout Details"}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">
              UPI ID or Bank Account Number
            </label>
            <input
              type="text"
              value={upiOrBank}
              onChange={(e) => setUpiOrBank(e.target.value)}
              placeholder="name@okaxis or Account Number"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-fg-muted mb-1">
              Bank IFSC Code (Optional if UPI)
            </label>
            <input
              type="text"
              value={bankIfsc}
              onChange={(e) => setBankIfsc(e.target.value)}
              placeholder="e.g., HDFC0001245"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
            />
          </div>
        </div>
      </form>
    </div>
  );
}
