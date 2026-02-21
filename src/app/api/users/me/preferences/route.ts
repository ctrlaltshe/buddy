import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone, quiet_hours_start, quiet_hours_end, tone_preference")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return NextResponse.json(
      { timezone: "America/Los_Angeles", quiet_hours_start: "22:00", quiet_hours_end: "06:00", tone_preference: "friendly" }
    );
  }

  return NextResponse.json({
    timezone: profile.timezone,
    quiet_hours_start: profile.quiet_hours_start,
    quiet_hours_end: profile.quiet_hours_end,
    tone_preference: profile.tone_preference,
  });
}

export async function PATCH(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { timezone, quiet_hours_start, quiet_hours_end, tone_preference } = body;

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (timezone != null) updates.timezone = timezone;
  if (quiet_hours_start != null) updates.quiet_hours_start = quiet_hours_start;
  if (quiet_hours_end != null) updates.quiet_hours_end = quiet_hours_end;
  if (tone_preference != null) {
    if (!["friendly", "professional", "brief", "playful"].includes(tone_preference)) {
      return NextResponse.json({ error: "Invalid tone_preference" }, { status: 400 });
    }
    updates.tone_preference = tone_preference;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    timezone: data.timezone,
    quiet_hours_start: data.quiet_hours_start,
    quiet_hours_end: data.quiet_hours_end,
    tone_preference: data.tone_preference,
  });
}
