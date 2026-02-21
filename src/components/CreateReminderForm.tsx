"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RecurrenceType } from "@/types";

const SUGGESTIONS = [
  "Walk in 20 mins",
  "Take medicine at 9am",
  "Call Mom on Sunday",
];

const RECURRENCE_OPTIONS: { value: RecurrenceType; label: string }[] = [
  { value: "none", label: "One time" },
  { value: "daily", label: "Every day" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export function CreateReminderForm({ onSuccess }: { onSuccess?: () => void }) {
  const [input, setInput] = useState("");
  const [recurrence, setRecurrence] = useState<RecurrenceType>("none");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          raw_input: input.trim(),
          source: "manual",
          recurrence: recurrence !== "none" ? recurrence : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      setInput("");
      onSuccess?.();
      router.refresh();
    } catch {
      setError("Couldn't add that. Try again?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. Take vitamins at 7am, or order dinner at 6pm"
            className="buddy-input w-full pl-5 pr-28 py-4 rounded-2xl border border-stone-200/90 bg-white shadow-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[var(--buddy-forest)]/20 focus:border-[var(--buddy-forest)] text-[var(--buddy-ink)] text-base transition-all"
            disabled={loading}
            aria-label="Reminder description"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="buddy-btn-primary absolute right-2 top-1/2 -translate-y-1/2 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm disabled:opacity-40 disabled:pointer-events-none"
            aria-busy={loading}
          >
            {loading ? "Adding…" : "Add"}
          </button>
        </div>

        <div>
          <p className="text-xs font-medium text-stone-500 uppercase tracking-wider mb-2.5">
            Repeat
          </p>
          <div className="flex flex-wrap gap-2">
            {RECURRENCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRecurrence(opt.value)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  recurrence === opt.value
                    ? "bg-[var(--buddy-forest)] text-white shadow-sm"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-800"
                }`}
                aria-pressed={recurrence === opt.value}
                aria-label={`Repeat: ${opt.label}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-sm text-[var(--buddy-coral)] px-1" role="alert">
            {error}
          </p>
        )}
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-stone-400 font-medium uppercase tracking-wider">
          Try
        </span>
        {SUGGESTIONS.map((text) => (
          <button
            key={text}
            type="button"
            onClick={() => setInput(text)}
            className="text-xs px-3.5 py-2 rounded-xl bg-white/80 border border-stone-200 text-stone-500 hover:border-[var(--buddy-forest)]/40 hover:text-[var(--buddy-forest)] transition-colors"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
