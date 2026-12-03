"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";

export default function VerifyEmailPage() {
  const router = useRouter();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [verified, setVerified] = useState(false);

  function handleChange(idx: number, val: string) {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 5) {
      const nextEl = document.getElementById(`otp-${idx + 1}`);
      nextEl?.focus();
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setVerified(true);
    setTimeout(() => router.push("/dashboard"), 900);
  }

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="hidden lg:col-span-5 lg:block">
        <AuthBrandPanel />
      </div>
      <div className="lg:col-span-7">
        <div className="mx-auto w-full max-w-xl rounded-3xl border border-line-strong/30 bg-[#0A132A]/90 p-6 sm:p-9 shadow-[0_24px_70px_rgba(2,6,23,0.85)] backdrop-blur-xl">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/20 text-brand-cyan border border-brand-cyan/30">
        <ShieldCheck className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-2xl font-bold text-white sm:text-3xl">Verify your email</h1>
      <p className="mt-1.5 text-sm text-fg-muted">
        Enter the 6-digit verification code sent to your student email address.
      </p>

      {verified ? (
        <div className="mt-8 flex flex-col items-center py-6 text-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-400" />
          <p className="mt-3 text-lg font-bold text-white">Email Verified!</p>
          <p className="text-sm text-fg-muted">Redirecting to your Intern Portal...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-7 space-y-6">
          <div className="grid grid-cols-6 gap-2 sm:gap-3">
            {otp.map((digit, idx) => (
              <input
                key={idx}
                id={`otp-${idx}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(idx, e.target.value)}
                className="h-12 w-full rounded-xl border border-white/15 bg-white/[0.05] text-center font-mono text-lg font-bold text-white focus:border-brand-cyan focus:outline-none sm:h-14 sm:text-xl"
              />
            ))}
          </div>

          <Button type="submit" size="lg" className="w-full">
            Verify &amp; Continue
          </Button>
          <p className="text-center text-xs text-fg-subtle">
            Frontend preview: enter any digits or click Verify to continue.
          </p>
        </form>
      )}
        </div>
      </div>
    </div>
  );
}
