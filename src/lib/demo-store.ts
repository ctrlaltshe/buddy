/**
 * In-memory store for demo mode when no database is configured.
 * Data is lost on server restart.
 */

import type { Reminder } from "@/types";
import { v4 as uuidv4 } from "uuid";

const reminders: Reminder[] = [];

export function getDemoReminders(): Reminder[] {
  return [...reminders];
}

export function addDemoReminder(
  title: string,
  scheduled_at: string,
  recurrence: Reminder["recurrence"] = "none",
  recurrence_meta: Reminder["recurrence_meta"] = null
): Reminder {
  const r: Reminder = {
    id: uuidv4(),
    event_id: null,
    user_id: "demo",
    title,
    description: null,
    scheduled_at,
    due_by: null,
    recurrence,
    recurrence_meta,
    state: "scheduled",
    snoozed_until: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  reminders.push(r);
  return r;
}

export function updateDemoReminder(
  id: string,
  updates: Partial<Pick<Reminder, "state" | "snoozed_until" | "scheduled_at">>
): Reminder | null {
  const i = reminders.findIndex((r) => r.id === id);
  if (i === -1) return null;
  reminders[i] = { ...reminders[i], ...updates, updated_at: new Date().toISOString() };
  return reminders[i];
}
