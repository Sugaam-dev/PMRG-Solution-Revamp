"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarClock,
  ExternalLink,
  LogOut,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { label: "Students & Meetings", href: "/admin", icon: Users },
  { label: "Interview Slots", href: "/admin/slots", icon: CalendarClock },
  { label: "Programme & Rubric", href: "/admin/settings", icon: Settings },
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { role, hydrated, loginAdminDemo, logout } = useAuth();

  if (!hydrated) {
    return (
      <div className="section-dark min-h-[70vh] flex items-center justify-center">
        <p className="font-mono text-sm text-fg-muted">Checking Admin Access...</p>
      </div>
    );
  }

  if (role !== "admin") {
    return (
      <div className="section-dark min-h-[75vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-3xl border border-line-strong/30 bg-[#0A132A] p-8 text-center shadow-2xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Role-Protected Area
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">Admin Access Required</h1>
          <p className="mt-2 text-sm text-fg-muted">
            {role === "student"
              ? "You are currently signed in as a Student. Sign in with an Admin account to access this panel."
              : "Please sign in with an Admin account to manage slots, students, and programme settings."}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button href="/login" size="lg" className="w-full">
              Go to Login
            </Button>
            {role === "student" && (
              <Button href="/dashboard" variant="secondary" size="lg" className="w-full">
                Return to Student Dashboard
              </Button>
            )}
            <button
              type="button"
              onClick={loginAdminDemo}
              className="mt-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-brand-cyan hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" /> Or sign in as Demo Admin
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section-dark min-h-[calc(100vh-80px)] py-6 sm:py-10">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Admin Sidebar */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 rounded-2xl border border-line-strong/30 bg-[#0A132A]/95 p-5 shadow-xl">
              <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/25 text-brand-cyan border border-brand-cyan/40">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-cyan">
                    PMRG Admin
                  </p>
                  <p className="text-sm font-bold text-white">Internship Control</p>
                </div>
              </div>

              <nav className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                {ADMIN_NAV.map((item) => {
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

              <div className="mt-5 border-t border-white/10 pt-4 space-y-2">
                <Link
                  href="/register"
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-semibold text-fg-muted hover:border-brand-cyan/40 hover:text-white"
                >
                  <span>Registration Form</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push("/login");
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-semibold text-fg-muted transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </div>
          </aside>

          {/* Main Admin Content */}
          <div className="lg:col-span-9">{children}</div>
        </div>
      </div>
    </div>
  );
}
