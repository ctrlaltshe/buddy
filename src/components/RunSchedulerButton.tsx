"use client";

import { useState } from "react";

/**
 * Triggers the cron endpoint so due reminders get processed and written to reminder_deliveries.
 * Locally, nothing calls the cron automatically — use this to "run scheduler now".
 */
export function RunSchedulerButton({ onDone }: { onDone?: () => void }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleRun() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/cron/process-reminders", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setMessage("Cron is protected. Leave CRON_SECRET unset in .env.local for local testing, or call: curl -H 'Authorization: Bearer YOUR_CRON_SECRET' .../api/cron/process-reminders");
        return;
      }
      if (!res.ok) {
        const msg = data.error || data.details || data.message || "Scheduler failed.";
        setMessage(msg);
        return;
      }
      const count = data.processed ?? 0;
      const total = data.total ?? 0;
      if (count > 0) {
        setMessage(`Processed ${count} reminder(s). Check the green banner above or refresh.`);
        onDone?.();
      } else if (total > 0) {
        setMessage("No new deliveries (already processed).");
      } else {
        setMessage("No due reminders. Create one (e.g. \"remind me in 1 min\"), wait, then run again.");
      }
    } catch {
      setMessage("Request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
      <p className="text-sm text-stone-600 mb-2">
        Notifications only run when the scheduler is called. Locally, nothing calls it automatically.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleRun}
          disabled={loading}
          className="px-3 py-1.5 rounded-lg bg-stone-700 text-white text-sm font-medium hover:bg-stone-600 disabled:opacity-50"
        >
          {loading ? "Running…" : "Run scheduler now"}
        </button>
        {message && (
          <span className="text-sm text-stone-600 max-w-md">{message}</span>
        )}
      </div>
    </div>
  );
}
