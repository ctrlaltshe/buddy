import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = user.id;

  const { error: rErr } = await supabase.from("reminders").delete().eq("user_id", userId);
  if (rErr) return NextResponse.json({ error: "Failed to delete reminders: " + rErr.message }, { status: 500 });

  const { error: eErr } = await supabase.from("events").delete().eq("user_id", userId);
  if (eErr) return NextResponse.json({ error: "Failed to delete events: " + eErr.message }, { status: 500 });

  const { error: pErr } = await supabase.from("user_preferences").delete().eq("user_id", userId);
  if (pErr) return NextResponse.json({ error: "Failed to delete preferences: " + pErr.message }, { status: 500 });

  const { error: aErr } = await supabase.from("audit_log").delete().eq("user_id", userId);
  if (aErr) return NextResponse.json({ error: "Failed to delete audit log: " + aErr.message }, { status: 500 });

  const { error: prErr } = await supabase.from("profiles").delete().eq("id", userId);
  if (prErr) return NextResponse.json({ error: "Failed to delete profile: " + prErr.message }, { status: 500 });

  await supabase.auth.signOut();

  return NextResponse.json({ ok: true, message: "Account and data deleted. Signed out." });
}
