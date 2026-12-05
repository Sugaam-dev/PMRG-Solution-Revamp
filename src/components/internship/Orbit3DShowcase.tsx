"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { Award, Briefcase, Code2, IndianRupee, Layers, Sparkles } from "lucide-react";
import type { PublicCohortDTO } from "@/components/internship/LiveProgrammeSection";

function formatINR(rupees: number): string {
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export function Orbit3DShowcase({ cohort }: { cohort?: PublicCohortDTO | null }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [enable3D, setEnable3D] = useState(false);

  const monthlyFee = cohort?.monthly_fee_paise !== undefined ? Math.round(cohort.monthly_fee_paise / 100) : null;
  const stipendMonthly = cohort?.ppo_stipend_paise !== undefined ? Math.round(cohort.ppo_stipend_paise / 100) : null;
  const ctcLabel = cohort?.indicative_ctc_label || "—";

  const rotateX = useSpring(useMotionValue(0), { stiffness: 180, damping: 22 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 180, damping: 22 });

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => {
      const active = mq.matches;
      setEnable3D(active);
      rotateX.set(0);
      rotateY.set(0);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [rotateX, rotateY]);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!enable3D || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rotateX.set(-py * 14);
    rotateY.set(px * 16);
  }

  function handleLeave() {
    if (!enable3D) return;
    rotateX.set(0);
    rotateY.set(0);
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={enable3D ? { perspective: 1400 } : undefined}
      className="relative mx-auto w-full max-w-[540px] py-4 sm:py-6 select-none"
    >
      {/* Ambient backdrop halo */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-brand/30 via-brand-cyan/20 to-indigo-500/20 blur-3xl"
      />

      <motion.div
        style={
          enable3D
            ? { rotateX, rotateY, transformStyle: "preserve-3d" }
            : undefined
        }
        className="relative rounded-3xl border border-brand-cyan/30 bg-gradient-to-br from-[#0F1B38]/95 via-[#091229]/95 to-[#040814]/95 p-5 sm:p-7 shadow-[0_30px_80px_rgba(2,6,23,0.85)]"
      >
        {/* Top bar */}
        <div
          style={enable3D ? { transform: "translateZ(20px)" } : undefined}
          className="flex items-center justify-between border-b border-white/10 pb-4"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand/20 text-brand-cyan border border-brand-cyan/30">
              <Layers className="h-4 w-4" />
            </span>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-cyan">
                6-Month Blueprint
              </p>
              <p className="text-sm font-semibold text-white">Open to All Colleges</p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-medium text-emerald-300">
            PPO Pathway
          </span>
        </div>

        {/* Phase Cards */}
        <div
          className="mt-5 space-y-3.5"
          style={enable3D ? { transformStyle: "preserve-3d" } : undefined}
        >
          <motion.div
            animate={enable3D ? { y: [0, -4, 0] } : undefined}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
            style={enable3D ? { transform: "translateZ(36px)" } : undefined}
            className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  <Code2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                    Months 1 – 3 · Foundation &amp; Track
                  </p>
                  <p className="text-sm font-semibold text-white">
                    Engineering Sprints + Integrated Capstone
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs text-white">
                {monthlyFee !== null ? `${formatINR(monthlyFee)}/mo` : "—"}
              </span>
            </div>
          </motion.div>

          <motion.div
            animate={enable3D ? { y: [0, 4, 0] } : undefined}
            transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
            style={enable3D ? { transform: "translateZ(52px)" } : undefined}
            className="rounded-2xl border border-brand-cyan/40 bg-gradient-to-r from-brand/25 via-sky-500/15 to-transparent p-4 shadow-lg shadow-brand/10 backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/40">
                  <IndianRupee className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-brand-cyan">
                    Months 4 – 6 · Merit PPO Track
                  </p>
                  <p className="text-sm font-semibold text-white">
                    Supervised Live Projects &amp; Paid Stipend
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300">
                {stipendMonthly !== null ? `+${formatINR(stipendMonthly)}/mo` : "—"}
              </span>
            </div>
          </motion.div>

          <motion.div
            animate={enable3D ? { y: [0, -3, 0] } : undefined}
            transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
            style={enable3D ? { transform: "translateZ(30px)" } : undefined}
            className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-indigo-300">
                    Post-Completion Outcome
                  </p>
                  <p className="text-sm font-semibold text-white">
                    Full-Time Employment Offer (PPO)
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-indigo-500/20 border border-indigo-400/30 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-200">
                {ctcLabel}
              </span>
            </div>
          </motion.div>
        </div>

        {/* Bottom Floating Pill */}
        <div
          style={enable3D ? { transform: "translateZ(42px)" } : undefined}
          className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs text-fg-muted"
        >
          <span className="flex items-center gap-1.5">
            <Award className="h-4 w-4 text-brand-cyan" />
            70/100 + 85% Attendance for PPO
          </span>
          <span className="flex items-center gap-1 font-mono text-[11px] text-sky-300">
            <Sparkles className="h-3.5 w-3.5" /> Hybrid · 35–40 hrs/wk
          </span>
        </div>
      </motion.div>
    </div>
  );
}
