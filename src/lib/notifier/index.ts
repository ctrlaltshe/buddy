/**
 * Notifier: format message and record delivery (in_app).
 * Push (FCM/web) can be added later.
 */

import type { Reminder } from "@/types";

export interface NotifierInput {
  reminder: { id: string; title: string; description?: string | null };
  tone: string;
}

export function formatNotificationCopy(input: NotifierInput): string {
  const { reminder, tone } = input;
  const title = reminder.title;
  if (tone === "brief") return title;
  if (tone === "professional") return `Reminder: ${title}`;
  if (tone === "playful") return `Hey! Don’t forget: ${title}`;
  return `Reminder: ${title}`; // friendly default
}
