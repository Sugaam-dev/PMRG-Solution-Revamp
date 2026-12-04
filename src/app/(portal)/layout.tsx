"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  CreditCard,
  LayoutDashboard,
  Lock,
  LogOut,
  UserCircle2,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const PORTAL_NAV = [
  { label: "Dashboard & Application", href: "/dashboard", icon: LayoutDashboard, locked: false },
  { label: "My Profile & Resume", href: "/profile", icon: UserCircle2, locked: false },
  { label: "Performance & PPO", href: "/performance", icon: Award, locked: true },
  { label: "Admission Payments", href: "/payments", icon: CreditCard, locked: false },
] as const;

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, role, hydrated, isAdminOrHR, logout } = useAuth();

  if (!hydrated) {
    return (
      <div className="section-dark min-h-[70vh] flex items-center justify-center">
        <p className="font-mono text-sm text-fg-muted">Loading Intern Portal...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="section-dark min-h-[75vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-3xl border border-line-strong/30 bg-[#0A132A] p-8 text-center shadow-2xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Protected Candidate Portal
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">Sign in to view your portal</h1>
          <p className="mt-2 text-sm text-fg-muted">
            Access your candidate registration, profile, resume upload, and application status.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button href="/login" size="lg" className="w-full">
              Go to Login
            </Button>
            <Button href="/register" variant="secondary" size="lg" className="w-full">
              New Candidate? Register Now
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (role !== "student") {
    return (
      <div className="section-dark min-h-[75vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-3xl border border-line-strong/30 bg-[#0A132A] p-8 text-center shadow-2xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Candidate Portal Only
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">Student Role Required</h1>
          <p className="mt-2 text-sm text-fg-muted">
            You are signed in as <strong className="text-white">{session.roles.join(", ")}</strong>.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            {isAdminOrHR && (
              <Button href="/admin" size="lg" className="w-full">
                Go to Admin Portal
              </Button>
            )}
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

  const initials = session.user.full_name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="section-dark min-h-[calc(100vh-80px)] py-6 sm:py-10">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          <aside className="lg:col-span-3">
            <div className="sticky top-24 rounded-2xl border border-line bg-[#0A132A]/90 p-5 shadow-xl">
              <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-cyan font-display text-base font-bold text-white">
                  {initials || "ST"}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">{session.user.full_name}</p>
                  <p className="truncate font-mono text-[11px] text-brand-cyan">
                    {session.user.primary_email}
                  </p>
                </div>
              </div>

              <nav className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1">
                {PORTAL_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all sm:text-sm",
                        active
                          ? "bg-brand text-white shadow-md shadow-brand/25"
                          : "text-fg-muted hover:bg-white/[0.05] hover:text-white"
                      )}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.locked && <Lock className="h-3.5 w-3.5 shrink-0 opacity-70" />}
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
