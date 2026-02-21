"use client";

import { normalizeReminderTitle } from "@/lib/format";
import { useCallback, useEffect, useState } from "react";

interface Delivery {
  id: string;
  title: string;
}

export function InAppNotifications({ refreshTrigger = 0 }: { refreshTrigger?: number }) {
  const [delivered, setDelivered] = useState<Delivery[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const fetchDelivered = useCallback(async () => {
    const res = await fetch("/api/reminders?state=delivered", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data.data)) {
      setDelivered(data.data.map((r: { id: string; title: string }) => ({ id: r.id, title: r.title })));
    }
  }, []);

  useEffect(() => {
    fetchDelivered();
  }, [fetchDelivered, refreshTrigger]);

  // Refetch delivered every 30s so the banner updates even if process-due runs in another tab or the refresh trigger is missed
  useEffect(() => {
    const t = setInterval(fetchDelivered, 30 * 1000);
    return () => clearInterval(t);
  }, [fetchDelivered]);

  const handleDismiss = useCallback((id: string) => {
    setDismissed((prev) => new Set(prev).add(id));
  }, []);

  const handleDone = useCallback(async (id: string) => {
    const res = await fetch(`/api/reminders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "complete" }),
    });
    if (!res.ok) return;
    setDelivered((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const visible = delivered.filter((d) => !dismissed.has(d.id));
  if (visible.length === 0) return null;

  return (
    <div className="rounded-2xl bg-[var(--buddy-forest)] text-white p-5 shadow-[var(--buddy-shadow-lg)] space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wider opacity-90">
        Due now
      </p>
      {visible.map((d) => (
        <div
          key={d.id}
          className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-white/12 backdrop-blur-sm"
        >
          <span className="font-semibold truncate text-white">
            {normalizeReminderTitle(d.title)}
          </span>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleDismiss(d.id)}
              className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={() => handleDone(d.id)}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white text-[var(--buddy-forest)] hover:bg-white/95 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
