"use client";

import { useEffect, useRef } from "react";

/**
 * Process due reminders for the current user on mount and every 60s.
 * No cron, no manual button — the app handles it while you're here.
 */
export function useProcessDueReminders(enabled: boolean, onProcessed?: () => void) {
  const onProcessedRef = useRef(onProcessed);
  onProcessedRef.current = onProcessed;

  useEffect(() => {
    if (!enabled) return;

    function run() {
      fetch("/api/reminders/process-due", { method: "POST", cache: "no-store" })
        .then((res) => res.json().then((data) => ({ res, data })))
        .then(({ res, data }) => {
          if (res.ok && data != null && typeof data.processed === "number" && data.processed > 0) {
            onProcessedRef.current?.();
          }
          if (!res.ok && data?.error) {
            console.warn("[process-due]", data.error);
          }
        })
        .catch(() => {});
    }

    run();
    const interval = setInterval(run, 60 * 1000);
    return () => clearInterval(interval);
  }, [enabled]);
}
