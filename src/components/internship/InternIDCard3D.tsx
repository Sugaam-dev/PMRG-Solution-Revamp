"use client";

import { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "framer-motion";
import { Award, GraduationCap, ShieldCheck } from "lucide-react";
import type { InternProfile } from "@/types/internship";

export function InternIDCard3D({ user }: { user: InternProfile }) {
  const ref = useRef<HTMLDivElement>(null);
  const rotateX = useSpring(useMotionValue(0), { stiffness: 220, damping: 22 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 220, damping: 22 });
  const holoX = useMotionValue(50);
  const holoY = useMotionValue(50);

  const holoBg = useMotionTemplate`radial-gradient(320px circle at ${holoX}% ${holoY}%, rgba(56,189,248,0.28), rgba(99,102,241,0.12) 45%, transparent 72%)`;

  const trackLabels = (user.tracks || [])
    .map((slug) =>
      slug
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    )
    .filter(Boolean)
    .join(", ");

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rotateX.set((0.5 - py) * 16);
    rotateY.set((px - 0.5) * 18);
    holoX.set(px * 100);
    holoY.set(py * 100);
  }

  function handleLeave() {
    rotateX.set(0);
    rotateY.set(0);
    holoX.set(50);
    holoY.set(50);
  }

  return (
    <div style={{ perspective: 1300 }} className="w-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="group relative overflow-hidden rounded-2xl border border-brand-cyan/40 bg-gradient-to-br from-[#0F2350] via-[#0A132A] to-[#050A18] p-5 shadow-[0_20px_50px_rgba(2,6,23,0.8)]"
      >
        {/* Holographic shimmer */}
        <motion.div
          aria-hidden
          style={{ background: holoBg }}
          className="pointer-events-none absolute inset-0 opacity-70 transition-opacity duration-300 group-hover:opacity-100"
        />

        <div style={{ transform: "translateZ(26px)" }} className="relative z-10 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/30 text-brand-cyan border border-brand-cyan/40">
                <GraduationCap className="h-4 w-4" />
              </span>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-brand-cyan">
                PMRG Intern ID
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
              <ShieldCheck className="h-3 w-3" /> Verified
            </span>
          </div>

          <div>
            <p className="font-mono text-xs text-brand-light">{user.internId}</p>
            <h3 className="mt-0.5 text-lg font-bold text-white">{user.fullName}</h3>
            <p className="text-xs text-fg-muted truncate">{user.college}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs">
            <div>
              <p className="font-mono text-[9px] uppercase text-fg-subtle">Tracks</p>
              <p className="font-semibold text-white truncate">{trackLabels || "General"}</p>
            </div>
            <div>
              <p className="font-mono text-[9px] uppercase text-fg-subtle">Pathway</p>
              <p className="flex items-center gap-1 font-semibold text-brand-cyan">
                <Award className="h-3 w-3 shrink-0" />
                {user.pathway === "ppo" ? "PPO Active" : `Month ${user.currentMonth}/6`}
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
