import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sendWebPush } from "@/lib/push";

/**
 * Send a test web push to the current user (if they have a subscription).
 * POST /api/push/test
 */
export async function POST() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("push_token, push_platform")
    .eq("id", user.id)
    .single();

  if (!profile?.push_token || profile.push_platform !== "web") {
    return NextResponse.json(
      { error: "Enable web notifications in Settings first." },
      { status: 400 }
    );
  }

  const result = await sendWebPush(profile.push_token, {
    title: "Buddy",
    body: "If you see this, push notifications are working.",
    tag: "buddy-test",
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error || "Failed to send test notification." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, message: "Test notification sent." });
}
