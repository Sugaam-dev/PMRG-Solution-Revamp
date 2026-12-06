"use client";

import { useEffect, useRef } from "react";
import { checkSyncRevision } from "@/lib/api-client";

type UseLiveSyncOptions = {
  enabled?: boolean;
  pauseWhen?: boolean;
  intervalMs?: number;
  minGapMs?: number;
};

/**
 * Checks the zero-DB backend revision ETag on tab focus and gentle intervals
 * while visible. Only triggers `onSync` when server state actually changed.
 */
export function useLiveSync(
  onSync: () => Promise<void> | void,
  options: UseLiveSyncOptions = {}
): void {
  const {
    enabled = true,
    pauseWhen = false,
    intervalMs = 15000,
    minGapMs = 4000,
  } = options;

  const onSyncRef = useRef(onSync);
  onSyncRef.current = onSync;

  const etagRef = useRef<string | null>(null);
  const lastCheckAtRef = useRef<number>(0);
  const inFlightRef = useRef<boolean>(false);

  useEffect(() => {
    if (!enabled || pauseWhen || typeof window === "undefined") return;

    let cancelled = false;

    const runCheck = async (forceCheck: boolean) => {
      if (cancelled || document.visibilityState === "hidden" || inFlightRef.current) {
        return;
      }
      const now = Date.now();
      if (!forceCheck && now - lastCheckAtRef.current < minGapMs) {
        return;
      }
      lastCheckAtRef.current = now;
      inFlightRef.current = true;
      try {
        const res = await checkSyncRevision(etagRef.current);
        if (cancelled) return;
        etagRef.current = res.etag;
        if (res.changed) {
          await onSyncRef.current();
        }
      } catch {
        // Non-fatal: auth errors trigger pmrg:unauthorized inside checkSyncRevision.
      } finally {
        inFlightRef.current = false;
      }
    };

    // Establish initial ETag baseline without double-fetching initial page data.
    if (!etagRef.current) {
      void runCheck(true);
    }

    const onWake = () => {
      if (document.visibilityState === "visible") {
        void runCheck(false);
      }
    };

    const timer = window.setInterval(() => {
      void runCheck(false);
    }, intervalMs);

    window.addEventListener("focus", onWake);
    document.addEventListener("visibilitychange", onWake);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onWake);
      document.removeEventListener("visibilitychange", onWake);
    };
  }, [enabled, pauseWhen, intervalMs, minGapMs]);
}
