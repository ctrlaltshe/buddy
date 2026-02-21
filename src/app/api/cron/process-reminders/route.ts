import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { formatNotificationCopy } from "@/lib/notifier";
import { sendWebPush } from "@/lib/push";
import { nextOccurrence } from "@/lib/recurrence";

/**
 * Scheduler: find due reminders, create in_app delivery, update state.
 * Call this from a cron (e.g. Vercel Cron or cron-job.org) every minute.
 * Secure with CRON_SECRET in production.
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const key = serviceRoleKey ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: "Missing Supabase config" }, { status: 503 });
  }

  // Cron runs with no user session (e.g. Vercel every minute). To write reminder_deliveries for all users we need service_role (bypasses RLS). If not set, this endpoint does nothing — the app still works by processing due reminders in user context when you're on the dashboard.
  const supabase = createClient(url, key);
  const useServiceRole = Boolean(serviceRoleKey);

  const now = new Date().toISOString();

  const { data: due } = await supabase
    .from("reminders")
    .select("id, user_id, title, description, state, scheduled_at, snoozed_until, recurrence, recurrence_meta")
    .in("state", ["scheduled", "snoozed"])
    .lte("scheduled_at", now)
    .or(`snoozed_until.is.null,snoozed_until.lte.${now}`);

  if (!due?.length) {
    return NextResponse.json({ processed: 0, message: "No due reminders" });
  }

  let processed = 0;
  for (const rem of due) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("tone_preference, push_token, push_platform")
      .eq("id", rem.user_id)
      .single();

    const tone = profile?.tone_preference ?? "friendly";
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
      if (insErr.code === "23505") continue; // unique violation = already delivered
      if (!useServiceRole) {
        return NextResponse.json({
          processed: 0,
          message: "Cron needs SUPABASE_SERVICE_ROLE_KEY to write deliveries when no user is logged in. When you use the app, due reminders are processed automatically without it.",
        });
      }
      return NextResponse.json({
        error: "Failed to insert reminder_deliveries",
        details: insErr.message,
      }, { status: 500 });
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
      .eq("id", rem.id);

    if (updErr) {
      return NextResponse.json({
        error: "Failed to update reminder state",
        details: updErr.message,
      }, { status: 500 });
    }

    if (profile?.push_token && profile?.push_platform === "web") {
      const pushResult = await sendWebPush(profile.push_token, {
        title: "Buddy",
        body: copy,
        tag: `rem-${rem.id}`,
      });
      if (!pushResult.ok) {
        // Subscription may be expired; ignore so in-app still works
      }
    }

    processed++;
  }

  return NextResponse.json({ processed, total: due.length });
}
