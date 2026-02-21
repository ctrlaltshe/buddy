import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getDemoReminders } from "@/lib/demo-store";
import { startOfDay, endOfDay, format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export async function GET(request: Request) {
  if (isDemoMode) {
    const reminders = getDemoReminders();
    const nowIso = new Date().toISOString();
    const completed = reminders.filter((r) => r.state === "completed").map((r) => r.title);
    const upcoming = reminders
      .filter((r) => r.state === "scheduled" && r.scheduled_at > nowIso)
      .map((r) => ({ id: r.id, title: r.title, scheduled_at: r.scheduled_at }));
    const toDo = reminders
      .filter(
        (r) =>
          r.state === "scheduled" ||
          r.state === "delivered" ||
          r.state === "snoozed"
      )
      .filter((r) => (r.state === "scheduled" ? r.scheduled_at <= nowIso : true))
      .map((r) => ({ id: r.id, title: r.title }));
    return NextResponse.json({
      date: format(new Date(), "yyyy-MM-dd"),
      completed,
      upcoming,
      to_do: toDo,
    });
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
    .select("timezone")
    .eq("id", user.id)
    .single();

  const { searchParams } = new URL(request.url);
  const dateParam = searchParams.get("date");
  const timezone = searchParams.get("tz") || profile?.timezone || "America/Los_Angeles";

  const date = dateParam ? new Date(dateParam) : new Date();
  const zoned = toZonedTime(date, timezone);
  const dayStart = startOfDay(zoned);
  const dayEnd = endOfDay(zoned);

  const from = dayStart.toISOString();
  const to = dayEnd.toISOString();

  const { data: reminders } = await supabase
    .from("reminders")
    .select("id, title, state, scheduled_at")
    .eq("user_id", user.id)
    .gte("scheduled_at", from)
    .lte("scheduled_at", to)
    .order("scheduled_at", { ascending: true });

  const nowIso = new Date().toISOString();
  const completed =
    reminders?.filter((r) => r.state === "completed").map((r) => r.title) ?? [];
  // Upcoming = scheduled for later today (no overlap with to_do)
  const upcoming =
    reminders?.filter(
      (r) => r.state === "scheduled" && r.scheduled_at > nowIso
    ) ?? [];
  // To do = due now or overdue (scheduled/delivered/snoozed, scheduled_at <= now or not scheduled)
  const toDo =
    reminders?.filter(
      (r) =>
        r.state === "scheduled" ||
        r.state === "delivered" ||
        r.state === "snoozed"
    ).filter((r) => r.state === "scheduled" ? r.scheduled_at <= nowIso : true) ?? [];

  return NextResponse.json({
    date: format(zoned, "yyyy-MM-dd"),
    completed,
    upcoming: upcoming.map((p) => ({
      id: p.id,
      title: p.title,
      scheduled_at: p.scheduled_at,
    })),
    to_do: toDo.map((r) => ({ id: r.id, title: r.title })),
  });
}
