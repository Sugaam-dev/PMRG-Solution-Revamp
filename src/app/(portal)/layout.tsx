"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  CreditCard,
  LayoutDashboard,
  Lock,
  LogOut,
  Sparkles,
  UserCircle2,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { TECHNICAL_TRACKS } from "@/lib/internship-data";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const PORTAL_NAV = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Profile", href: "/profile", icon: UserCircle2 },
  { label: "Performance & PPO", href: "/performance", icon: Award },
  { label: "Payments & Stipend", href: "/payments", icon: CreditCard },
] as const;

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, hydrated, logout, loginDemo } = useAuth();

  if (!hydrated) {
    return (
      <div className="section-dark min-h-[70vh] flex items-center justify-center">
        <p className="font-mono text-sm text-fg-muted">Loading Intern Portal...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="section-dark min-h-[75vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-3xl border border-line-strong/30 bg-[#0A132A] p-8 text-center shadow-2xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
            Protected Intern Portal
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">Sign in to view your portal</h1>
          <p className="mt-2 text-sm text-fg-muted">
            Access your 6-month progress, Month-3 scorecard, fee installments, and profile.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Button href="/login" size="lg" className="w-full">
              Go to Login
            </Button>
            <Button href="/register" variant="secondary" size="lg" className="w-full">
              New Student? Register Now
            </Button>
            <button
              type="button"
              onClick={loginDemo}
              className="mt-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-brand-cyan hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" /> Or load Demo Intern Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const trackLabels = (user.tracks || [])
    .map((id) => TECHNICAL_TRACKS.find((t) => t.id === id)?.shortTitle)
    .filter(Boolean);
  const isOnboarded = (user.onboardingStage || "onboarded") === "onboarded";

  return (
    <div className="section-dark min-h-[calc(100vh-80px)] py-6 sm:py-10">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Sidebar (Desktop) + Top Nav (Mobile) */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 rounded-2xl border border-line bg-[#0A132A]/90 p-5 shadow-xl">
              {/* Student Mini Card */}
              <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-cyan font-display text-base font-bold text-white">
                  {user.fullName
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">{user.fullName}</p>
                  <p className="truncate font-mono text-[11px] text-brand-cyan">{user.internId}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {trackLabels.map((lbl) => (
                  <span
                    key={lbl}
                    className="rounded-full border border-brand-cyan/30 bg-brand/20 px-2.5 py-0.5 font-mono text-[10px] text-brand-cyan"
                  >
                    {lbl}
                  </span>
                ))}
                <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] text-fg-muted">
                  Month {user.currentMonth} / 6
                </span>
              </div>
              {user.companyEmail && (
                <p className="mt-2 truncate font-mono text-[11px] text-emerald-300">
                  {user.companyEmail}
                </p>
              )}

              {/* Navigation Links */}
              <nav className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1">
                {PORTAL_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  const locked =
                    !isOnboarded && (item.href === "/profile" || item.href === "/performance");
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all sm:text-sm",
                        active
                          ? "bg-brand text-white shadow-md shadow-brand/25"
                          : locked
                          ? "text-fg-subtle hover:bg-white/[0.03]"
                          : "text-fg-muted hover:bg-white/[0.05] hover:text-white"
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {locked && <Lock className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />}
                    </Link>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push("/internship");
                }}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-semibold text-fg-muted transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-9">{children}</div>
        </div>
      </div>
    </div>
  );
}
