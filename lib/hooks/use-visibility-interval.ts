"use client";

import { useEffect, useRef } from "react";

export function useVisibilityInterval(
  callback: () => void,
  intervalMs: number,
  active = true,
) {
  const callbackRef = useRef(callback);
  const lastTickAtRef = useRef<number | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!active) return;

    let timeoutId: number | null = null;
    let intervalId: number | null = null;

    const clearTimers = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const tick = () => {
      lastTickAtRef.current = Date.now();
      callbackRef.current();
    };

    const syncVisibility = () => {
      if (document.visibilityState !== "visible") {
        clearTimers();
        return;
      }
      if (timeoutId !== null || intervalId !== null) return;

      const elapsed = lastTickAtRef.current === null
        ? intervalMs
        : Math.max(0, Date.now() - lastTickAtRef.current);
      if (elapsed >= intervalMs) {
        tick();
        intervalId = window.setInterval(tick, intervalMs);
        return;
      }

      timeoutId = window.setTimeout(() => {
        timeoutId = null;
        if (document.visibilityState !== "visible") return;
        tick();
        intervalId = window.setInterval(tick, intervalMs);
      }, intervalMs - elapsed);
    };

    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      document.removeEventListener("visibilitychange", syncVisibility);
      clearTimers();
    };
  }, [active, intervalMs]);
}
