/**
 * Compute the next occurrence of a recurring reminder after a given time.
 * Used after delivery to reschedule the same reminder.
 */

import { addDays, addMonths, setHours, setMinutes, setSeconds } from "date-fns";
import type { RecurrenceType } from "@/types";

export interface ReminderRecurrenceInput {
  scheduled_at: string; // ISO
  recurrence: RecurrenceType;
  recurrence_meta: { weekday?: number; dayOfMonth?: number } | null;
}

/** Get the time-of-day (hours, minutes, seconds) from an ISO date string. */
function getTimeOfDay(d: Date): { h: number; m: number; s: number } {
  return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
}

/** Set time-of-day on a date (preserves date part). */
function setTimeOfDay(d: Date, { h, m, s }: { h: number; m: number; s: number }): Date {
  return setSeconds(setMinutes(setHours(d, h), m), s);
}

/**
 * Returns the next run date for a recurring reminder. "after" is typically now (or the delivery time).
 * For one-time (none), returns null.
 */
export function nextOccurrence(
  rem: ReminderRecurrenceInput,
  after: Date
): Date | null {
  if (rem.recurrence === "none") return null;

  const prev = new Date(rem.scheduled_at);
  const timeOfDay = getTimeOfDay(prev);

  if (rem.recurrence === "daily") {
    const next = addDays(after, 1);
    return setTimeOfDay(next, timeOfDay);
  }

  if (rem.recurrence === "weekly" && typeof rem.recurrence_meta?.weekday === "number") {
    const weekday = rem.recurrence_meta.weekday; // 0 = Sunday
    let next = addDays(after, 1);
    next.setHours(timeOfDay.h, timeOfDay.m, timeOfDay.s, 0);
    while (next.getDay() !== weekday) {
      next = addDays(next, 1);
    }
    return next;
  }

  if (rem.recurrence === "weekdays") {
    let next = addDays(after, 1);
    next = setTimeOfDay(next, timeOfDay);
    const d = next.getDay();
    if (d === 0) next = addDays(next, 1); // Sun -> Mon
    if (d === 6) next = addDays(next, 2);  // Sat -> Mon
    return next;
  }

  if (rem.recurrence === "monthly") {
    const dayOfMonth = rem.recurrence_meta?.dayOfMonth ?? prev.getDate();
    let next = addMonths(after, 1);
    next = setTimeOfDay(next, timeOfDay);
    const maxDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(dayOfMonth, maxDay));
    return next;
  }

  return null;
}
