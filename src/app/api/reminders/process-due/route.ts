import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatNotificationCopy } from "@/lib/notifier";
import { sendWebPush } from "@/lib/push";
import { nextOccurrence } from "@/lib/recurrence";
import { getDemoReminders, updateDemoReminder } from "@/lib/demo-store";

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

/**
 * Process due reminders for the current user. Runs with your session — no cron, no service role.
 * Call this when the app loads and on an interval so reminders "just work" while you're using the app.
 */
export async function POST() {
  if (isDemoMode) {
    const reminders = getDemoReminders();
    const now = new Date().toISOString();
    const due = reminders.filter(
      (r) =>
        (r.state === "scheduled" || r.state === "snoozed") &&
        r.scheduled_at <= now &&
        (r.snoozed_until == null || r.snoozed_until <= now)
    );
    let processed = 0;
    for (const rem of due) {
      const next = rem.recurrence !== "none"
        ? nextOccurrence(
            { scheduled_at: rem.scheduled_at, recurrence: rem.recurrence, recurrence_meta: rem.recurrence_meta },
            new Date()
          )
        : null;
      if (next) {
        updateDemoReminder(rem.id, {
          state: "scheduled",
          snoozed_until: null,
          scheduled_at: next.toISOString(),
        });
      } else {
        updateDemoReminder(rem.id, { state: "delivered", snoozed_until: null });
      }
      processed++;
    }
    return NextResponse.json({ processed, total: due.length });
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date().toISOString();

  const { data: due } = await supabase
    .from("reminders")
    .select("id, title, description, state, scheduled_at, snoozed_until, recurrence, recurrence_meta")
    .eq("user_id", user.id)
    .in("state", ["scheduled", "snoozed"])
    .lte("scheduled_at", now)
    .or(`snoozed_until.is.null,snoozed_until.lte.${now}`);

  if (!due?.length) {
    return NextResponse.json({ processed: 0 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("tone_preference, push_token, push_platform")
    .eq("id", user.id)
    .single();

  const tone = profile?.tone_preference ?? "friendly";
  let processed = 0;

  for (const rem of due) {
    const copy = formatNotificationCopy({
      reminder: { id: rem.id, title: rem.title, description: rem.description },
      tone,
    });

    const idempotencyKey = `rem-${rem.id}-${rem.scheduled_at}`;
    const { error: insErr } = await supabase.from("reminder_deliveries").insert({
      reminder_id: rem.id,
      channel: "in_app",
      delivery_result: "success",
      idempotency_key: idempotencyKey,
    });

    if (insErr) {
      if (insErr.code === "23505") continue; // already delivered
      const hint =
        insErr.message?.includes("policy") || insErr.code === "42501"
          ? " Run migration 002 (reminder_deliveries INSERT policy) in Supabase."
          : "";
      return NextResponse.json(
        { error: insErr.message + hint, code: insErr.code },
        { status: 500 }
      );
    }

    const next = rem.recurrence !== "none"
      ? nextOccurrence(
          {
            scheduled_at: rem.scheduled_at,
            recurrence: rem.recurrence as "daily" | "weekly" | "weekdays" | "monthly",
            recurrence_meta: rem.recurrence_meta as { weekday?: number; dayOfMonth?: number } | null,
          },
          new Date()
        )
      : null;

    const nextState = next ? "scheduled" : "delivered";
    const updates: Record<string, unknown> = { state: nextState, updated_at: now };
    if (next) {
      updates.scheduled_at = next.toISOString();
      updates.snoozed_until = null;
    }

    const { error: updErr } = await supabase
      .from("reminders")
      .update(updates)
      .eq("id", rem.id)
      .eq("user_id", user.id);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    if (profile?.push_token && profile?.push_platform === "web") {
      await sendWebPush(profile.push_token, {
        title: "Buddy",
        body: copy,
        tag: `rem-${rem.id}`,
      }).catch(() => {});
    }

    processed++;
  }

  return NextResponse.json({ processed, total: due.length });
}
