"use client";

import React, { useRef } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { cn } from "@/lib/utils";

type Tilt3DCardProps = {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
  maxTilt?: number;
  theme?: "dark" | "light";
};

export function Tilt3DCard({
  children,
  className,
  maxTilt = 9,
  theme = "dark",
}: Tilt3DCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const rotateX = useSpring(useMotionValue(0), { stiffness: 260, damping: 24 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 260, damping: 24 });

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rotateX.set((0.5 - py) * maxTilt * 2);
    rotateY.set((px - 0.5) * maxTilt * 2);
  }

  function handleLeave() {
    rotateX.set(0);
    rotateY.set(0);
  }

  return (
    <div style={{ perspective: 1200 }} className="flex h-full flex-col">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className={cn(
          "group relative flex h-full flex-1 flex-col rounded-2xl border p-6 sm:p-7 transition-colors duration-300",
          theme === "light"
            ? "border-light-line bg-white text-fg-dark shadow-[0_14px_34px_rgba(37,99,235,0.08)] hover:border-brand/45"
            : "border-line bg-[#0B1328]/90 text-fg shadow-[0_20px_50px_rgba(2,6,23,0.65)] hover:border-brand-cyan/50",
          className
        )}
      >
        <div style={{ transform: "translateZ(24px)" }} className="relative z-10 flex flex-1 flex-col">
          {children}
        </div>
      </motion.div>
    </div>
  );
}
