/**
 * Intake Agent: Fallback deterministic parser when LLM is unavailable.
 * Extracts: title, scheduled_time, recurrence from natural language.
 */

import type { ParsedIntent, RecurrenceType } from "@/types";

const TIME_RE =
  /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?|at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/gi;
const RECURRENCE_PATTERNS: Record<string, RecurrenceType> = {
  "every day": "daily",
  "daily": "daily",
  "each day": "daily",
  "every morning": "daily",
  "every night": "daily",
  "every evening": "daily",
  "every week": "weekly",
  "weekly": "weekly",
  "each week": "weekly",
  "weekdays": "weekdays",
  "week days": "weekdays",
  "mon-fri": "weekdays",
  "monday to friday": "weekdays",
  "every month": "monthly",
  "monthly": "monthly",
  "each month": "monthly",
};

function parseTime(text: string): string | null {
  const match = text.match(
    /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?|at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i
  );
  if (!match) return null;

  let hour = parseInt(match[1] || match[4], 10);
  const min = parseInt(match[2] || match[5] || "0", 10);
  const period = (match[3] || match[6] || "").toLowerCase();

  if (period === "pm" && hour < 12) hour += 12;
  if (period === "am" && hour === 12) hour = 0;
  if (!period && hour && hour < 8) hour += 12; // assume PM for small numbers like 7

  return `${hour.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`;
}

function parseRecurrence(text: string): RecurrenceType {
  const lower = text.toLowerCase();
  for (const [pattern, recurrence] of Object.entries(RECURRENCE_PATTERNS)) {
    if (lower.includes(pattern)) return recurrence;
  }
  return "none";
}

/** Match "in 10 min", "in 5 mins", "in 30 minutes", or "from now" / "now" (= 0 mins). */
function parseRelativeMinutes(text: string): number | null {
  const lower = text.toLowerCase();
  if (/\b(?:from\s+)?now\b/.test(lower)) return 0;
  const match = text.match(/\bin\s+(\d+)\s*min(?:ute)?s?\b/i);
  return match ? Math.min(parseInt(match[1], 10), 60 * 24) : null;
}

function extractTitle(
  text: string,
  scheduledTime: string | null,
  relativeMinutes: number | null
): string {
  let title = text
    .replace(/remind\s+me\s+(?:to\s+)?/i, "")
    .replace(/at\s+\d{1,2}(?::\d{2})?\s*(am|pm)?/gi, "")
    .replace(/in\s+\d+\s*min(?:ute)?s?\b/gi, "")
    .replace(/\b(?:from\s+)?now\b/gi, "")
    .replace(/every\s+(day|morning|night|week|weekday|week\s+day)/gi, "")
    .replace(/daily|weekly|each\s+(day|week)/gi, "")
    .trim();

  if (scheduledTime) {
    title = title.replace(
      new RegExp(`\\d{1,2}(?::\\d{2})?\\s*(am|pm)?`, "gi"),
      ""
    );
  }

  title = title.replace(/\s+/g, " ").trim();
  if (!title || title.toLowerCase() === "remind me") return "Reminder";
  return title;
}

export function parseIntentFallback(rawInput: string): ParsedIntent {
  const clean = rawInput.trim().slice(0, 500);
  const scheduledTime = parseTime(clean);
  const relativeMinutes = parseRelativeMinutes(clean);
  const recurrence = parseRecurrence(clean);
  const title = extractTitle(clean, scheduledTime, relativeMinutes);

  return {
    title,
    scheduled_time: scheduledTime,
    recurrence,
    description: null,
    relative_minutes: relativeMinutes ?? undefined,
  };
}
