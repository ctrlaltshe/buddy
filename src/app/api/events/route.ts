import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { intake } from "@/lib/intake";
import { plan } from "@/lib/planner";
import { addDemoReminder } from "@/lib/demo-store";
import { v4 as uuidv4 } from "uuid";
import type { RecurrenceType } from "@/types";

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const VALID_RECURRENCE: RecurrenceType[] = ["none", "daily", "weekly", "weekdays", "monthly"];

export async function POST(request: Request) {
  let body: { raw_input?: string; source?: string; recurrence?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const raw_input = body.raw_input?.trim();
  const source = body.source || "manual";
  const recurrenceOverride =
    body.recurrence && VALID_RECURRENCE.includes(body.recurrence as RecurrenceType)
      ? (body.recurrence as RecurrenceType)
      : undefined;

  if (!raw_input || raw_input.length > 500) {
    return NextResponse.json(
      { error: "raw_input required (max 500 chars)" },
      { status: 400 }
    );
  }

  const traceId = uuidv4();

  // Intake: parse intent
  const { parsed, llm_available, llm_summary } = await intake(raw_input);

  if (!parsed.title) {
    return NextResponse.json(
      { error: "Could not parse reminder from input" },
      { status: 400 }
    );
  }

  if (recurrenceOverride !== undefined) {
    parsed.recurrence = recurrenceOverride;
  }

  if (isDemoMode) {
    const planned = plan({
      parsed,
      timezone: "America/Los_Angeles",
    });
    const reminder = addDemoReminder(
      planned.title,
      planned.scheduled_at.toISOString(),
      planned.recurrence,
      planned.recurrence_meta
    );
    return NextResponse.json(
      {
        id: "demo-" + uuidv4(),
        intent_type: "reminder",
        parsed_payload: parsed,
        llm_summary: null,
        created_at: new Date().toISOString(),
        reminder: {
          id: reminder.id,
          title: reminder.title,
          scheduled_at: reminder.scheduled_at,
          state: reminder.state,
        },
      },
      { status: 201 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone, quiet_hours_start, quiet_hours_end")
    .eq("id", user.id)
    .single();

  // Planner: schedule
  const planned = plan({
    parsed,
    timezone: profile?.timezone || "America/Los_Angeles",
    quietHoursStart: profile?.quiet_hours_start || "22:00",
    quietHoursEnd: profile?.quiet_hours_end || "06:00",
  });

  // Insert event
  const { data: event, error: eventError } = await supabase
    .from("events")
    .insert({
      user_id: user.id,
      source,
      raw_input,
      intent_type: "reminder",
      parsed_payload: parsed,
      llm_summary,
      llm_available,
      trace_id: traceId,
    })
    .select()
    .single();

  if (eventError) {
    return NextResponse.json({ error: eventError.message }, { status: 500 });
  }

  // Insert reminder
  const { data: reminder, error: reminderError } = await supabase
    .from("reminders")
    .insert({
      event_id: event.id,
      user_id: user.id,
      title: planned.title,
      description: planned.description,
      scheduled_at: planned.scheduled_at.toISOString(),
      due_by: planned.due_by?.toISOString() ?? null,
      recurrence: planned.recurrence,
      recurrence_meta: planned.recurrence_meta,
      state: "scheduled",
    })
    .select()
    .single();

  if (reminderError) {
    return NextResponse.json({ error: reminderError.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      id: event.id,
      user_id: user.id,
      intent_type: "reminder",
      parsed_payload: parsed,
      llm_summary,
      created_at: event.created_at,
      reminder: {
        id: reminder.id,
        title: reminder.title,
        scheduled_at: reminder.scheduled_at,
        state: reminder.state,
      },
    },
    { status: 201 }
  );
}

export async function GET(request: Request) {
  if (isDemoMode) {
    return NextResponse.json({ data: [], meta: { total: 0 } });
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const limit = Math.min(parseInt(searchParams.get("limit") || "20", 10), 50);

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data, meta: { total: data?.length ?? 0 } });
}
