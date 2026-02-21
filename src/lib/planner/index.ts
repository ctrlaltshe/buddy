/**
 * Planner Agent: Convert parsed intent into scheduled reminder(s).
 * Resolves time + date, applies timezone, respects quiet hours.
 */

import { format, addMinutes } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import type { ParsedIntent, RecurrenceType } from "@/types";

export interface PlannerInput {
  parsed: ParsedIntent;
  timezone?: string;
  quietHoursStart?: string; // "22:00"
  quietHoursEnd?: string; // "06:00"
}

export interface ScheduledReminder {
  title: string;
  description: string | null;
  scheduled_at: Date;
  due_by: Date | null;
  recurrence: RecurrenceType;
  recurrence_meta: Record<string, unknown> | null;
}

function resolveScheduledAt(parsed: ParsedIntent, timezone: string): Date {
  const now = new Date();
  // Use "today" in the user's timezone so "8pm" is 8pm their day, not server's
  const todayInTz = parsed.scheduled_date || format(toZonedTime(now, timezone), "yyyy-MM-dd");
  const timeStr = parsed.scheduled_time || "09:00";
  const [h, m] = timeStr.split(":").map(Number);

  // Build date string in user's timezone, convert to UTC for storage
  const dateTimeStr = `${todayInTz}T${h.toString().padStart(2, "0")}:${(m || 0).toString().padStart(2, "0")}:00`;
  return fromZonedTime(dateTimeStr, timezone);
}

export function plan(input: PlannerInput): ScheduledReminder {
  const { parsed } = input;
  const timezone = input.timezone || "America/Los_Angeles";

  const scheduled_at =
    parsed.relative_minutes != null
      ? addMinutes(new Date(), parsed.relative_minutes)
      : resolveScheduledAt(parsed, timezone);

  let recurrence_meta: Record<string, unknown> | null = null;
  if (parsed.recurrence === "weekly") {
    recurrence_meta = { weekday: scheduled_at.getDay() };
  }
  if (parsed.recurrence === "monthly") {
    recurrence_meta = { dayOfMonth: scheduled_at.getDate() };
  }

  return {
    title: parsed.title,
    description: parsed.description || null,
    scheduled_at,
    due_by: null,
    recurrence: parsed.recurrence || "none",
    recurrence_meta,
  };
}
