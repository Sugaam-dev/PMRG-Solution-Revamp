"use client";

import { useEffect, useRef } from "react";

/**
 * Automatically clears a transient notification state after `delayMs` milliseconds.
 */
export function useAutoDismiss(
  value: unknown,
  clear: () => void,
  delayMs = 5000
): void {
  const clearRef = useRef(clear);
  clearRef.current = clear;

  useEffect(() => {
    if (!value) return;
    const timer = window.setTimeout(() => {
      clearRef.current();
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
}
