"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const router = useRouter();
  const { login, loginDemo, loginAdminDemo } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please enter both your email and password.");
      return;
    }
    const targetRole = login(email);
    router.push(targetRole === "admin" ? "/admin" : "/dashboard");
  }

  function handleDemo() {
    loginDemo();
    router.push("/dashboard");
  }

  function handleAdminDemo() {
    loginAdminDemo();
    router.push("/admin");
  }

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="hidden lg:col-span-5 lg:block">
        <AuthBrandPanel />
      </div>
      <div className="lg:col-span-7">
        <div className="mx-auto w-full max-w-xl rounded-3xl border border-line-strong/30 bg-[#0A132A]/90 p-6 sm:p-9 shadow-[0_24px_70px_rgba(2,6,23,0.85)] backdrop-blur-xl">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
          Intern Portal Access
        </span>
        <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm text-fg-muted">
          Sign in to track your 6-month progress, Month-3 scorecard, and fee installments.
        </p>
      </div>

      {/* 1-Click Demo Banner */}
      <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-brand-cyan/30 bg-brand/15 p-4 sm:flex-row sm:items-center">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-cyan">
            <Sparkles className="h-3.5 w-3.5" /> Role-Based Preview
          </p>
          <p className="mt-0.5 text-xs text-fg-muted">
            Sign in with <strong className="text-white">admin@pmrgsolution.com</strong> for Admin, or any student email for Intern Portal.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDemo}
            className="rounded-full border border-brand-cyan/50 bg-brand-cyan/20 px-3.5 py-2 text-xs font-bold text-white transition-all hover:bg-brand-cyan/30"
          >
            Demo Intern
          </button>
          <button
            type="button"
            onClick={handleAdminDemo}
            className="rounded-full border border-indigo-400/50 bg-indigo-500/20 px-3.5 py-2 text-xs font-bold text-indigo-200 transition-all hover:bg-indigo-500/30"
          >
            Demo Admin
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="block text-xs font-semibold text-fg-muted mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu.in"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-xs font-semibold text-fg-muted">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-brand-light hover:text-brand-cyan"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
            <input
              id="login-password"
              type={showPass ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-11 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              aria-label="Toggle password visibility"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-white"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full">
          Sign In to Portal
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-fg-muted">
        New to PMRG Internship?{" "}
        <Link href="/register" className="font-semibold text-brand-cyan hover:underline">
          Register &amp; Enroll Now
        </Link>
      </div>
        </div>
      </div>
    </div>
  );
}
