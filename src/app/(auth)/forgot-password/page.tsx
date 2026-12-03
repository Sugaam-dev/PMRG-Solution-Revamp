"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
  }

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="hidden lg:col-span-5 lg:block">
        <AuthBrandPanel />
      </div>
      <div className="lg:col-span-7">
        <div className="mx-auto w-full max-w-xl rounded-3xl border border-line-strong/30 bg-[#0A132A]/90 p-6 sm:p-9 shadow-[0_24px_70px_rgba(2,6,23,0.85)] backdrop-blur-xl">
      <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan">
        Account Recovery
      </span>
      <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Reset your password</h1>
      <p className="mt-1.5 text-sm text-fg-muted">
        Enter your registered email address and we&apos;ll send a reset link to get you back into your Intern Portal.
      </p>

      {sent ? (
        <div className="mt-7 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
          <h2 className="mt-3 text-lg font-bold text-white">Reset Link Sent</h2>
          <p className="mt-1 text-sm text-fg-muted">
            Check <strong className="text-white">{email}</strong> for password reset instructions.
          </p>
          <div className="mt-6">
            <Button href="/login" variant="secondary" className="w-full">
              Return to Login
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="reset-email" className="block text-xs font-semibold text-fg-muted mb-1.5">
              Registered Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu.in"
                className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-fg-subtle focus:border-brand-cyan focus:outline-none"
              />
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full">
            <Send className="h-4 w-4" />
            Send Reset Link
          </Button>
        </form>
      )}

      <div className="mt-6 border-t border-white/10 pt-5 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Sign In
        </Link>
      </div>
        </div>
      </div>
    </div>
  );
}
