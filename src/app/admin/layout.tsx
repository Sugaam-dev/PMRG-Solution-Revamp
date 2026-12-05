"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarClock,
  CreditCard,
  LogOut,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, role, hydrated, isAdminOrHR, isAdmin, isAAL2, logout } = useAuth();

  useEffect(() => {
    if (hydrated && !session) {
      router.replace("/login");
    }
  }, [hydrated, session, router]);

  if (!hydrated || !session) {
    return (
      <div className="section-dark min-h-[70vh] flex items-center justify-center">
        <p className="font-mono text-sm text-fg-muted">
          {!hydrated ? "Checking Admin Access..." : "Redirecting to login..."}
        </p>
      </div>
    );
  }

  if (!isAdminOrHR) {
    return (
      <div className="section-dark min-h-[75vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-3xl border border-line-strong/30 bg-[#0A132A] p-8 text-center shadow-2xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Role-Protected Area
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">Admin or HR Access Required</h1>
          <p className="mt-2 text-sm text-fg-muted">
            {role === "student"
              ? "You are signed in as a Candidate. Sign in with an Admin or HR account to access this panel."
              : "Please sign in with an authorized Admin or HR account."}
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
            Your current session assurance is <code className="text-white">{session.aal}</code>. Administrative registration management requires <code className="text-white">aal2</code> MFA.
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

  const navItems = [
    { label: "Candidates & Reviews", href: "/admin", icon: Users, visible: true },
    { label: "Interview Slots", href: "/admin/slots", icon: CalendarClock, visible: true },
    { label: "Interview Evaluations", href: "/interviewer", icon: ShieldCheck, visible: true },
    { label: "Payments & Invoices", href: "/admin/payments", icon: CreditCard, visible: isAdmin },
    { label: "Programme & Settings", href: "/admin/settings", icon: Settings, visible: isAdmin },
  ].filter((item) => item.visible);

  return (
    <div className="section-dark min-h-[calc(100vh-80px)] py-6 sm:py-10">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          <aside className="lg:col-span-3">
            <div className="sticky top-24 rounded-2xl border border-line-strong/30 bg-[#0A132A]/95 p-5 shadow-xl">
              <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-cyan/40 bg-brand/25 text-brand-cyan">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-cyan">
                    PMRG {isAdmin ? "Admin" : "HR"} · {session.aal}
                  </p>
                  <p className="truncate text-sm font-bold text-white">{session.user.full_name}</p>
                </div>
              </div>

              <nav className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all sm:text-sm",
                        active
                          ? "bg-brand text-white shadow-md shadow-brand/25"
                          : "text-fg-muted hover:bg-white/[0.05] hover:text-white"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-5 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    router.push("/login");
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-semibold text-fg-muted transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </div>
            </div>
          </aside>

          <main className="lg:col-span-9">{children}</main>
        </div>
      </div>
    </div>
  );
}
