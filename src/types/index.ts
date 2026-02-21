export type RecurrenceType = "none" | "daily" | "weekly" | "weekdays" | "monthly";
export type ReminderState =
  | "created"
  | "scheduled"
  | "delivered"
  | "snoozed"
  | "completed"
  | "escalated";

export interface ParsedIntent {
  title: string;
  scheduled_time: string | null; // "HH:mm"
  scheduled_date?: string | null; // "YYYY-MM-DD"
  recurrence: RecurrenceType;
  description?: string | null;
  /** Minutes from now, e.g. for "in 10 mins" */
  relative_minutes?: number | null;
}

export interface Event {
  id: string;
  user_id: string;
  source: string;
  raw_input: string;
  intent_type: string | null;
  parsed_payload: ParsedIntent | null;
  llm_summary: string | null;
  llm_available: boolean;
  trace_id: string;
  created_at: string;
}

export interface Reminder {
  id: string;
  event_id: string | null;
  user_id: string;
  title: string;
  description: string | null;
  scheduled_at: string;
  due_by: string | null;
  recurrence: RecurrenceType;
  recurrence_meta: Record<string, unknown> | null;
  state: ReminderState;
  snoozed_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  email: string;
  timezone: string;
  quiet_hours_start: string;
  quiet_hours_end: string;
  tone_preference: string;
  push_token: string | null;
  push_platform: string | null;
  created_at: string;
  updated_at: string;
}
