"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Save,
  ShieldAlert,
  Upload,
  X,
} from "lucide-react";
import { apiFetch, ApiError, uploadRawFile } from "@/lib/api-client";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";
import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/DatePicker";
import { SearchableDropdown } from "@/components/ui/SearchableDropdown";
import { ChangePasswordCard } from "@/components/auth/ChangePasswordCard";
import {
  COLLEGE_UNIVERSITY_OPTIONS,
  DEGREE_BRANCH_OPTIONS,
  OTHER_OPTION_VALUE,
} from "@/lib/profile-options";
import { getPhoneHint, validatePhone } from "@/lib/validation";
import PhoneInput, { type Country, type Value as PhoneValue } from "react-phone-number-input";
import "react-phone-number-input/style.css";

type StoredFileMeta = {
  file_id?: string;
  id?: string;
  original_filename: string;
  size_bytes: number;
  upload_status: string;
  scan_status: string;
  scan_detail?: string | null;
};

type ProfileResponse = {
  id: string;
  intern_code: string;
  date_of_birth: string;
  college: string;
  degree: string;
  graduation_year: number;
  city: string;
  github_url?: string | null;
  linkedin_url?: string | null;
  resume_file_id?: string | null;
};

type RegistrationResponse = {
  candidate?: {
    name?: string;
    email?: string;
    phone?: string;
    date_of_birth?: string;
  };
  documents?: Array<{
    id: string;
    original_filename: string;
    size_bytes: number;
    upload_status: string;
    scan_status: string;
    scan_detail?: string | null;
  }>;
};

function scanStatusBadge(scanStatus: string, uploadStatus: string) {
  if (uploadStatus !== "uploaded") {
    return { label: `Upload: ${uploadStatus}`, cls: "border-amber-400/40 bg-amber-500/15 text-amber-200" };
  }
  switch (scanStatus) {
    case "clean":
      return { label: "Scan: Clean", cls: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200" };
    case "infected":
      return { label: "Quarantined (Infected)", cls: "border-rose-500/40 bg-rose-500/15 text-rose-200" };
    case "scan_failed":
      return { label: "Scan Failed (Blocked)", cls: "border-rose-500/40 bg-rose-500/15 text-rose-200" };
    default:
      return { label: `Scan: ${scanStatus}`, cls: "border-amber-400/40 bg-amber-500/15 text-amber-200" };
  }
}

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  useAutoDismiss(success, () => setSuccess(""));
  const [internCode, setInternCode] = useState("");
  const [regAccount, setRegAccount] = useState<{ name: string; email: string }>({
    name: "",
    email: "",
  });
  const [phone, setPhone] = useState<PhoneValue | undefined>(undefined);
  const [phoneCountry, setPhoneCountry] = useState<Country>("IN");

  const [dateOfBirth, setDateOfBirth] = useState("");
  const [collegeSelection, setCollegeSelection] = useState("");
  const [customCollege, setCustomCollege] = useState("");
  const [degreeSelection, setDegreeSelection] = useState("");
  const [customDegree, setCustomDegree] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [city, setCity] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [resumeFileId, setResumeFileId] = useState<string | null>(null);
  const [resumeMeta, setResumeMeta] = useState<StoredFileMeta | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [profRes, regRes] = await Promise.allSettled([
        apiFetch<ProfileResponse>("/student/profile"),
        apiFetch<RegistrationResponse>("/student/registration"),
      ]);
      if (regRes.status === "fulfilled" && regRes.value.candidate) {
        setRegAccount({
          name: regRes.value.candidate.name || "",
          email: regRes.value.candidate.email || "",
        });
        if (regRes.value.candidate.phone) {
          setPhone(regRes.value.candidate.phone as PhoneValue);
        }
      }
      if (profRes.status === "fulfilled") {
        const p = profRes.value;
        setInternCode(p.intern_code || "");
        const regDob = regRes.status === "fulfilled" ? regRes.value.candidate?.date_of_birth || "" : "";
        setDateOfBirth(p.date_of_birth ? String(p.date_of_birth).slice(0, 10) : regDob);
        const savedCollege = (p.college || "").trim();
        const matchedCollege = COLLEGE_UNIVERSITY_OPTIONS.find(
          (opt) => opt.toLowerCase() === savedCollege.toLowerCase()
        );
        if (matchedCollege) {
          setCollegeSelection(matchedCollege);
          setCustomCollege("");
        } else if (savedCollege) {
          setCollegeSelection(OTHER_OPTION_VALUE);
          setCustomCollege(savedCollege);
        } else {
          setCollegeSelection("");
          setCustomCollege("");
        }

        const savedDegree = (p.degree || "").trim();
        const matchedDegree = DEGREE_BRANCH_OPTIONS.find(
          (opt) => opt.toLowerCase() === savedDegree.toLowerCase()
        );
        if (matchedDegree) {
          setDegreeSelection(matchedDegree);
          setCustomDegree("");
        } else if (savedDegree) {
          setDegreeSelection(OTHER_OPTION_VALUE);
          setCustomDegree(savedDegree);
        } else {
          setDegreeSelection("");
          setCustomDegree("");
        }
        setGraduationYear(p.graduation_year ? String(p.graduation_year) : "");
        setCity(p.city || "");
        setGithubUrl(p.github_url || "");
        setLinkedinUrl(p.linkedin_url || "");
        setResumeFileId(p.resume_file_id || null);

        if (p.resume_file_id) {
          try {
            const meta = await apiFetch<StoredFileMeta>(`/files/${p.resume_file_id}/metadata`);
            setResumeMeta(meta);
          } catch {
            if (regRes.status === "fulfilled") {
              const doc = (regRes.value.documents || []).find((d) => d.id === p.resume_file_id);
              if (doc) setResumeMeta(doc);
            }
          }
        }
      } else if (regRes.status === "fulfilled" && regRes.value.candidate?.date_of_birth) {
        setDateOfBirth(String(regRes.value.candidate.date_of_birth).slice(0, 10));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setError("");
    setSuccess("");

    const resolvedCollege =
      collegeSelection === OTHER_OPTION_VALUE ? customCollege.trim() : collegeSelection.trim();
    const resolvedDegree =
      degreeSelection === OTHER_OPTION_VALUE ? customDegree.trim() : degreeSelection.trim();

    const trimmedGradYr = graduationYear.trim();
    if (!dateOfBirth || !resolvedCollege || !resolvedDegree || !city.trim() || !trimmedGradYr) {
      setError("Date of birth, college/university, degree/branch, graduation year, and city are required.");
      return;
    }
    if (!/^\d{4}$/.test(trimmedGradYr)) {
      setError("Please enter a valid 4-digit graduation year (e.g. 2026).");
      return;
    }
    const gradYr = Number(trimmedGradYr);
    if (gradYr < 2000 || gradYr > 2100) {
      setError("Graduation year must be between 2000 and 2100.");
      return;
    }
    if (resolvedCollege.length < 2) {
      setError("College / University name must be at least 2 characters.");
      return;
    }
    const phoneErr = validatePhone(phone, phoneCountry);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }

    setSaving(true);
    try {
      const saved = await apiFetch<ProfileResponse>("/student/profile", {
        method: "PUT",
        body: {
          date_of_birth: dateOfBirth,
          phone,
          college: resolvedCollege,
          degree: resolvedDegree,
          graduation_year: gradYr,
          city: city.trim(),
          github_url: githubUrl.trim(),
          linkedin_url: linkedinUrl.trim(),
          ...(resumeFileId ? { resume_file_id: resumeFileId } : {}),
        },
      });
      setInternCode(saved.intern_code || internCode);
      const hasCleanResume = Boolean(resumeFileId && (!resumeMeta || resumeMeta.scan_status === "clean"));
      if (hasCleanResume) {
        setSuccess("Profile saved! Redirecting to select your Track and Interview Slot...");
        window.setTimeout(() => {
          router.push("/dashboard#application-step");
        }, 700);
      } else {
        setSuccess("Profile saved! Next, upload your PDF resume above to unlock Track & Slot selection.");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleResumeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || uploading) return;
    setError("");
    setSuccess("");

    if (file.size > 5 * 1024 * 1024) {
      setError("Resume exceeds maximum size of 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const init = await apiFetch<{ file_id: string; signed_upload_url: string }>("/files/upload-init", {
        method: "POST",
        body: {
          purpose: "resume",
          filename: file.name,
          mime_type: file.type || "application/pdf",
          size_bytes: file.size,
        },
      });
      await uploadRawFile(init.signed_upload_url, file);
      const completed = await apiFetch<StoredFileMeta>(`/files/${init.file_id}/complete`, {
        method: "POST",
        body: {},
      });
      const meta = await apiFetch<StoredFileMeta>(`/files/${init.file_id}/metadata`);
      setResumeFileId(init.file_id);
      setResumeMeta({ ...completed, ...meta });

      if (meta.scan_status === "clean") {
        setSuccess("Resume uploaded and scanned clean. Save your profile to attach it.");
      } else if (meta.scan_status === "infected") {
        setError("Resume was quarantined by malware scanner and cannot be used for submission.");
      } else {
        setSuccess(`Resume uploaded (scan status: ${meta.scan_status}).`);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Resume upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDownloadResume() {
    if (!resumeFileId) return;
    setError("");
    try {
      const res = await apiFetch<{ download_url: string }>(`/files/${resumeFileId}/download-url`);
      window.open(res.download_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to download resume.");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-[#0A132A] p-8 text-sm text-fg-muted">
        <Loader2 className="h-5 w-5 animate-spin text-brand-cyan" />
        Loading your candidate profile...
      </div>
    );
  }

  const badge = resumeMeta ? scanStatusBadge(resumeMeta.scan_status, resumeMeta.upload_status) : null;

  return (
    <div className="space-y-6">
      {(error || success) && (
        <div className="fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:right-5 sm:w-full sm:max-w-sm">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-500/50 bg-[#1A0E18]/95 px-4 py-3 text-xs font-medium text-rose-200 shadow-2xl backdrop-blur-md"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span className="flex-1">{error}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setError("")}
                className="text-rose-300/70 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          {success && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/50 bg-[#0A1F1C]/95 px-4 py-3 text-xs font-medium text-emerald-200 shadow-2xl backdrop-blur-md">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span className="flex-1">{success}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setSuccess("")}
                className="text-emerald-300/70 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-[#0A132A] p-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Candidate Profile &amp; Resume
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white">Complete Your Profile</h1>
          <p className="mt-1 text-xs text-fg-muted">
            Profile completion and a scanned-clean resume are required before submitting an internship application.
          </p>
        </div>
        {internCode && (
          <div className="rounded-xl border border-brand-cyan/30 bg-brand/15 px-4 py-2 font-mono text-xs font-bold text-brand-cyan">
            {internCode}
          </div>
        )}
      </div>

      {/* Resume Upload Card */}
      <div className="rounded-2xl border border-line bg-[#0A132A] p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-white">Private Resume Document</h2>
            <p className="mt-1 text-xs text-fg-muted">
              Accepted formats: PDF, DOC, DOCX, PNG, JPG (max 5 MB). Files are scanned before download or submission.
            </p>
          </div>
          {badge && (
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-semibold ${badge.cls}`}>
              {resumeMeta?.scan_status === "infected" && <ShieldAlert className="h-3.5 w-3.5" />}
              {badge.label}
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-brand-cyan/40 bg-brand/20 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand/30">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? "Uploading & Scanning..." : "Upload Resume"}
            <input
              type="file"
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
              onChange={handleResumeUpload}
              disabled={uploading}
              className="sr-only"
            />
          </label>

          {resumeMeta && (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs text-fg-muted">
              <FileText className="h-4 w-4 text-brand-cyan" />
              <span className="text-white">{resumeMeta.original_filename}</span>
              <span>({Math.max(1, Math.round(resumeMeta.size_bytes / 1024))} KB)</span>
            </div>
          )}

          {resumeFileId && resumeMeta?.upload_status === "uploaded" && resumeMeta?.scan_status === "clean" && (
            <button
              type="button"
              onClick={handleDownloadResume}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-brand-cyan hover:bg-white/[0.08]"
            >
              <Download className="h-3.5 w-3.5" /> Download Clean Resume
            </button>
          )}
        </div>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSaveProfile} className="rounded-2xl border border-line bg-[#0A132A] p-6 space-y-5">
        {regAccount.email && (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs sm:grid-cols-2">
            <div>
              <p className="text-fg-subtle">Full Name (from registration)</p>
              <p className="mt-0.5 font-semibold text-white">{regAccount.name || "—"}</p>
            </div>
            <div>
              <p className="text-fg-subtle">Email (verified)</p>
              <p className="mt-0.5 font-semibold text-white">{regAccount.email}</p>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-phone" className="mb-1.5 block text-xs font-semibold text-fg-muted">
              Phone Number *
            </label>
            <div className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white focus-within:border-brand-cyan">
              <PhoneInput
                id="prof-phone"
                defaultCountry="IN"
                limitMaxLength
                placeholder={getPhoneHint(phoneCountry).exampleFormatted}
                value={phone}
                onCountryChange={(c) => {
                  if (c) setPhoneCountry(c);
                }}
                onChange={setPhone}
                className="pmrg-phone-input flex items-center gap-2 bg-transparent text-white"
              />
            </div>
            {phone && validatePhone(phone, phoneCountry) && (
              <p className="mt-1 text-[11px] text-rose-300">{validatePhone(phone, phoneCountry)}</p>
            )}
          </div>
          <div>
            <label htmlFor="prof-dob" className="mb-1.5 block text-xs font-semibold text-fg-muted">
              Date of Birth (18+ required)
            </label>
            <DatePicker
              id="prof-dob"
              required
              value={dateOfBirth}
              onChange={setDateOfBirth}
              defaultViewYear={2003}
              minYear={1960}
              maxYear={new Date().getUTCFullYear() - 18}
            />
          </div>

          <div>
            <label htmlFor="prof-city" className="mb-1.5 block text-xs font-semibold text-fg-muted">
              City
            </label>
            <input
              id="prof-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Bengaluru"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-college" className="mb-1.5 block text-xs font-semibold text-fg-muted">
              College / University *
            </label>
            <SearchableDropdown
              id="prof-college"
              options={COLLEGE_UNIVERSITY_OPTIONS}
              selectedOption={collegeSelection}
              customValue={customCollege}
              onSelectOption={setCollegeSelection}
              onCustomValueChange={setCustomCollege}
              placeholder="Select your college or university"
              searchPlaceholder="Search college or university..."
              otherLabel="Others (Enter your college / university)"
              otherInputLabel="Specify College / University Name"
              otherPlaceholder="Type your college or university name"
              maxLength={200}
              required
            />
          </div>

          <div>
            <label htmlFor="prof-degree" className="mb-1.5 block text-xs font-semibold text-fg-muted">
              Degree / Branch *
            </label>
            <SearchableDropdown
              id="prof-degree"
              options={DEGREE_BRANCH_OPTIONS}
              selectedOption={degreeSelection}
              customValue={customDegree}
              onSelectOption={setDegreeSelection}
              onCustomValueChange={setCustomDegree}
              placeholder="Select your degree and branch"
              searchPlaceholder="Search degree or branch (e.g. B.Tech, CSE, MCA)..."
              otherLabel="Others (Enter your degree / branch)"
              otherInputLabel="Specify Degree / Branch"
              otherPlaceholder="Type your degree and branch"
              maxLength={120}
              required
            />
          </div>

          <div>
            <label htmlFor="prof-grad-year" className="mb-1.5 block text-xs font-semibold text-fg-muted">
              Graduation / Passout Year *
            </label>
            <input
              id="prof-grad-year"
              type="text"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              required
              placeholder="e.g. 2026"
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-fg-muted/50 focus:border-brand-cyan focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-github" className="mb-1.5 block text-xs font-semibold text-fg-muted">
              GitHub URL (optional)
            </label>
            <input
              id="prof-github"
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/username"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="prof-linkedin" className="mb-1.5 block text-xs font-semibold text-fg-muted">
              LinkedIn URL (optional)
            </label>
            <input
              id="prof-linkedin"
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/username"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-4">
          {badge && resumeMeta?.scan_status === "clean" && internCode && (
            <Button href="/dashboard#application-step" variant="secondary" size="md">
              Select Track &amp; Slot <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          <Button type="submit" size="md" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </form>

      <ChangePasswordCard />
    </div>
  );
}
