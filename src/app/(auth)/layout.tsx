import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import GradientOrb from "@/components/animations/GradientOrb";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="section-dark relative min-h-[calc(100vh-80px)] overflow-hidden py-8 sm:py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: "linear-gradient(135deg, #020617 0%, #09132B 50%, #172554 100%)",
        }}
      />
      <GradientOrb color="blue" size={620} animate className="-left-40 -top-32" />
      <GradientOrb color="cyan" size={480} animate className="-right-28 bottom-0" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid opacity-70 mask-fade-y" />

      <div className="relative mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 2xl:max-w-[1600px]">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/internship"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-fg-muted transition-colors hover:border-brand-cyan/50 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Internship Overview
          </Link>
          <span className="hidden font-mono text-[11px] uppercase tracking-[0.2em] text-brand-cyan sm:inline-block">
            Open to All Colleges · Internship Admissions
          </span>
        </div>

        {children}
      </div>
    </div>
  );
}
