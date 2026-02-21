import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * Store web push subscription for the current user.
 * Body: { subscription: PushSubscriptionJSON }
 */
export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { subscription?: { endpoint?: string } };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const subscription = body.subscription;

  if (!subscription || !subscription.endpoint) {
    return NextResponse.json(
      { error: "subscription object with endpoint required" },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      push_token: JSON.stringify(subscription),
      push_platform: "web",
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
