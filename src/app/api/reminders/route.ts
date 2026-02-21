import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getDemoReminders } from "@/lib/demo-store";

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export async function GET(request: Request) {
  if (isDemoMode) {
    let data = getDemoReminders();
    const { searchParams } = new URL(request.url);
    const stateParam = searchParams.get("state");
    if (stateParam) {
      data = data.filter((r) => r.state === stateParam);
    }
    return NextResponse.json({ data, meta: { total: data.length } });
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const VALID_STATES = ["created", "scheduled", "delivered", "snoozed", "completed", "escalated"] as const;
  const { searchParams } = new URL(request.url);
  const stateParam = searchParams.get("state");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const limitRaw = parseInt(searchParams.get("limit") || "50", 10);
  const limit = Number.isNaN(limitRaw) ? 50 : Math.min(Math.max(0, limitRaw), 100);

  let query = supabase
    .from("reminders")
    .select("*")
    .eq("user_id", user.id)
    .order("scheduled_at", { ascending: true })
    .limit(limit);

  if (stateParam && VALID_STATES.includes(stateParam as (typeof VALID_STATES)[number])) {
    query = query.eq("state", stateParam);
  }
  if (from && /^\d{4}-\d{2}-\d{2}/.test(from)) {
    query = query.gte("scheduled_at", from);
  }
  if (to && /^\d{4}-\d{2}-\d{2}/.test(to)) {
    query = query.lte("scheduled_at", to);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    data: data ?? [],
    meta: { total: data?.length ?? 0 },
  });
}

export async function POST(request: Request) {
  if (isDemoMode) {
    const body = await request.json();
    const { title, scheduled_at, recurrence } = body;
    if (!title || !scheduled_at) {
      return NextResponse.json(
        { error: "title and scheduled_at required" },
        { status: 400 }
      );
    }
    const { addDemoReminder } = await import("@/lib/demo-store");
    const data = addDemoReminder(title, scheduled_at, recurrence || "none");
    return NextResponse.json(data, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { title, scheduled_at, recurrence, recurrence_meta, description } =
    body;

  if (!title || !scheduled_at) {
    return NextResponse.json(
      { error: "title and scheduled_at required" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("reminders")
    .insert({
      user_id: user.id,
      title,
      description: description ?? null,
      scheduled_at,
      recurrence: recurrence || "none",
      recurrence_meta: recurrence_meta ?? null,
      state: "scheduled",
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
