"use client";

import { normalizeReminderTitle } from "@/lib/format";
import { useEffect, useState } from "react";

interface SummaryData {
  date: string;
  completed: string[];
  upcoming: { id: string; title: string; scheduled_at: string }[];
  to_do: { id: string; title: string }[];
}

export function Summary({ refreshTrigger = 0 }: { refreshTrigger?: number }) {
  const [data, setData] = useState<SummaryData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    fetch("/api/summary", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Couldn't load summary");
        return res.json();
      })
      .then(setData)
      .catch(() => setError("Couldn't load summary"));
  }, [refreshTrigger]);

  if (error) return null;
  if (!data) return null;

  const hasContent =
    (data.completed?.length ?? 0) > 0 ||
    (data.upcoming?.length ?? 0) > 0 ||
    (data.to_do?.length ?? 0) > 0;
  if (!hasContent) return null;

  return (
    <section className="buddy-card rounded-2xl p-6 md:p-7">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 mb-5">
        Your day at a glance
      </h2>
      <div className="grid gap-4 sm:grid-cols-3 text-sm">
        {data.completed.length > 0 && (
          <div className="rounded-xl bg-emerald-50/90 border border-emerald-100 p-4">
            <p className="font-semibold text-emerald-800 mb-2 text-xs uppercase tracking-wider">
              Done
            </p>
            <ul className="space-y-1.5 text-stone-600">
              {data.completed.map((t, i) => (
                <li key={i} className="truncate">
                  {normalizeReminderTitle(t)}
                </li>
              ))}
            </ul>
          </div>
        )}
        {data.upcoming.length > 0 && (
          <div className="rounded-xl bg-sky-50/90 border border-sky-100 p-4">
            <p className="font-semibold text-sky-800 mb-2 text-xs uppercase tracking-wider">
              Up next
            </p>
            <ul className="space-y-1.5 text-stone-600">
              {data.upcoming.map((p) => (
                <li key={p.id} className="truncate">
                  {normalizeReminderTitle(p.title)}
                </li>
              ))}
            </ul>
          </div>
        )}
        {data.to_do.length > 0 && (
          <div className="rounded-xl bg-amber-50/90 border border-amber-100 p-4">
            <p className="font-semibold text-amber-800 mb-2 text-xs uppercase tracking-wider">
              Still to do
            </p>
            <ul className="space-y-1.5 text-stone-600">
              {data.to_do.map((t) => (
                <li key={t.id} className="truncate">
                  {normalizeReminderTitle(t.title)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
