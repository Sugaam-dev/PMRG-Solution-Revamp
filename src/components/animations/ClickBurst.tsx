"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

type Ripple = {
  id: number;
  x: number;
  y: number;
};

export default function ClickBurst() {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let nextId = 0;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const id = nextId++;
      setRipples((prev) => [...prev.slice(-3), { id, x: event.clientX, y: event.clientY }]);

      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 560);
    };

    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      <AnimatePresence>
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            initial={{ opacity: 0.8, scale: 0.2 }}
            animate={{ opacity: 0, scale: 1.15 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            style={{
              left: r.x - 23,
              top: r.y - 23,
              width: 46,
              height: 46,
            }}
            className="absolute rounded-full border-[1.5px] border-[#38BDF8] bg-[#38BDF8]/15 shadow-[0_0_16px_rgba(56,189,248,0.45)]"
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
