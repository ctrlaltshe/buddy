import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { updateDemoReminder } from "@/lib/demo-store";
import { SNOOZE_DEFAULT_MINUTES } from "@/lib/constants";

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (isDemoMode) {
    const { id } = await params;
    const body = await request.json();
    const { action, snoozed_until } = body;
    if (!action) {
      return NextResponse.json({ error: "action required" }, { status: 400 });
    }
    const updates =
      action === "complete"
        ? { state: "completed" as const }
        : action === "snooze"
          ? {
              state: "snoozed" as const,
              snoozed_until: snoozed_until || new Date(Date.now() + SNOOZE_DEFAULT_MINUTES * 60 * 1000).toISOString(),
            }
          : null;
    if (!updates) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
    const data = updateDemoReminder(id, updates);
    if (!data) {
      return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
    }
    return NextResponse.json(data);
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();
  const { action, snoozed_until } = body;

  if (!action) {
    return NextResponse.json({ error: "action required" }, { status: 400 });
  }

  const { data: existing } = await supabase
    .from("reminders")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!existing) {
    return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
  }

  let updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (action === "complete") {
    updates.state = "completed";
  } else if (action === "snooze" && snoozed_until) {
    updates.state = "snoozed";
    updates.snoozed_until = snoozed_until;
  } else if (action === "snooze") {
    const until = new Date();
    until.setMinutes(until.getMinutes() + SNOOZE_DEFAULT_MINUTES);
    updates.state = "snoozed";
    updates.snoozed_until = until.toISOString();
  } else {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("reminders")
    .update(updates)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
