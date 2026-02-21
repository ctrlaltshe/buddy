"use client";

import { normalizeReminderTitle } from "@/lib/format";
import { SNOOZE_DEFAULT_MINUTES } from "@/lib/constants";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import type { Reminder } from "@/types";

export function ReminderList({ refreshTrigger = 0 }: { refreshTrigger?: number }) {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const isInitialLoad = useRef(true);

  const fetchReminders = useCallback(async () => {
    setError(null);
    const res = await fetch("/api/reminders", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Couldn't load items");
      setReminders([]);
      return;
    }
    setReminders(data.data ?? []);
  }, []);

  useEffect(() => {
    if (isInitialLoad.current) setLoading(true);
    fetchReminders().finally(() => {
      setLoading(false);
      isInitialLoad.current = false;
    });
  }, [fetchReminders, refreshTrigger]);

  async function complete(id: string) {
    const res = await fetch(`/api/reminders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "complete" }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Couldn't complete");
      return;
    }
    setReminders((prev) => prev.filter((r) => r.id !== id));
    setError(null);
    router.refresh();
  }

  async function snooze(id: string) {
    const until = new Date();
    until.setMinutes(until.getMinutes() + SNOOZE_DEFAULT_MINUTES);
    const res = await fetch(`/api/reminders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "snooze",
        snoozed_until: until.toISOString(),
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Couldn't snooze");
      return;
    }
    setError(null);
    await fetchReminders();
    router.refresh();
  }

  const active = reminders.filter(
    (r) =>
      r.state === "scheduled" ||
      r.state === "delivered" ||
      r.state === "snoozed"
  );

  const recurrenceLabel: Record<string, string> = {
    none: "",
    daily: "Every day",
    weekly: "Weekly",
    weekdays: "Weekdays",
    monthly: "Monthly",
  };

  if (loading && reminders.length === 0) {
    return (
      <section className="buddy-card rounded-2xl p-6 md:p-7">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 mb-4">
          On your radar
        </h2>
        <p className="text-stone-400 text-sm">Loading…</p>
      </section>
    );
  }

  return (
    <section className="buddy-card rounded-2xl p-6 md:p-7">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 mb-5">
        On your radar
      </h2>
      {error ? (
        <p className="text-[var(--buddy-coral)] text-sm mb-4 font-medium" role="alert">
          {error}
        </p>
      ) : null}
      {reminders.length === 0 ? (
        <p className="text-stone-400 text-sm leading-relaxed">
          Nothing here yet. Add a reminder above and it will show up here..
        </p>
      ) : (
        <ul className="space-y-3">
          {active.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-4 p-4 rounded-xl bg-stone-50/80 border border-stone-100 hover:border-stone-200 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-stone-800 truncate">
                  {normalizeReminderTitle(r.title)}
                </p>
                <p className="text-sm text-stone-500 mt-1">
                  {format(new Date(r.scheduled_at), "EEE, MMM d 'at' h:mm a")}
                  {r.recurrence !== "none" && (
                    <span className="text-stone-400">
                      {" · "}
                      {recurrenceLabel[r.recurrence] ?? r.recurrence}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => snooze(r.id)}
                  className="px-3.5 py-2 text-sm font-medium rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 transition-colors"
                >
                  Snooze
                </button>
                <button
                  onClick={() => complete(r.id)}
                  className="px-3.5 py-2 text-sm font-semibold rounded-xl bg-[var(--buddy-forest)] text-white hover:bg-[var(--buddy-forest-hover)] transition-colors"
                >
                  Done
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
