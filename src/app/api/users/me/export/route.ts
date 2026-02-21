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

  const [profilesRes, eventsRes, remindersRes, prefsRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id),
    supabase.from("events").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("reminders").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("user_preferences").select("*").eq("user_id", user.id),
  ]);

  const deliveries =
    remindersRes.data?.length
      ? await supabase
          .from("reminder_deliveries")
          .select("*")
          .in("reminder_id", remindersRes.data.map((r) => r.id))
      : { data: [] };

  const exportData = {
    exported_at: new Date().toISOString(),
    user_id: user.id,
    email: user.email,
    profile: profilesRes.data?.[0] ?? null,
    events: eventsRes.data ?? [],
    reminders: remindersRes.data ?? [],
    reminder_deliveries: deliveries.data ?? [],
    user_preferences: prefsRes.data ?? [],
  };

  return NextResponse.json(exportData, {
    headers: {
      "Content-Disposition": `attachment; filename="buddy-export-${user.id.slice(0, 8)}.json"`,
    },
  });
}
