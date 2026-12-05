"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardCheck, LogOut, ShieldAlert, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";

export default function InterviewerLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session, role, hydrated, isAdminOrHR, isAAL2, logout } = useAuth();
  const isStaff = Boolean(
    session?.roles?.some((r) => r === "mentor" || r === "hr" || r === "admin")
  );

  useEffect(() => {
    if (hydrated && !session) {
      router.replace("/login");
    }
  }, [hydrated, session, router]);

  if (!hydrated || !session) {
    return (
      <div className="section-dark min-h-[70vh] flex items-center justify-center">
        <p className="font-mono text-sm text-fg-muted">
          {!hydrated ? "Checking Interviewer Access..." : "Redirecting to login..."}
        </p>
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="section-dark min-h-[75vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-3xl border border-line-strong/30 bg-[#0A132A] p-8 text-center shadow-2xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Role-Protected Area
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">Authorized Interviewer Access Required</h1>
          <p className="mt-2 text-sm text-fg-muted">
            {role === "student"
              ? "Candidates cannot access interviewer evaluation routes."
              : "Please sign in with an authorized Mentor, HR, or Admin account."}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button href="/login" size="lg" className="w-full">
              Go to Login
            </Button>
            {role === "student" && (
              <Button href="/dashboard" variant="secondary" size="lg" className="w-full">
                Return to Candidate Dashboard
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!isAAL2) {
    return (
      <div className="section-dark min-h-[75vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-3xl border border-amber-400/35 bg-[#0A132A] p-8 text-center shadow-2xl">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-400" />
          <h1 className="mt-3 text-2xl font-bold text-white">MFA Verification Required (AAL2)</h1>
          <p className="mt-2 text-sm text-fg-muted">
            Your current session assurance is <code className="text-white">{session.aal}</code>. Interview evaluation requires <code className="text-white">aal2</code> MFA.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button href="/login" size="lg" className="w-full">
              Complete MFA at Sign In
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="w-full"
              onClick={async () => {
                await logout();
                router.push("/login");
              }}
            >
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section-dark min-h-[calc(100vh-80px)] py-6 sm:py-10">
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line-strong/30 bg-[#0A132A]/95 p-4 sm:p-5 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-cyan/40 bg-brand/25 text-brand-cyan">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-cyan">
                Interviewer Workbench · {session.roles.join(", ")} · {session.aal}
              </p>
              <p className="text-sm font-bold text-white">{session.user.full_name}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAdminOrHR && (
              <Link
                href="/admin/slots"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10"
              >
                <ShieldCheck className="h-4 w-4 text-brand-cyan" /> Admin Slots &amp; Selection
              </Link>
            )}
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push("/login");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
