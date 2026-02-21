import { createServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SettingsForm } from "@/components/SettingsForm";

export default async function SettingsPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone, quiet_hours_start, quiet_hours_end, tone_preference")
    .eq("id", user.id)
    .single();

  return (
    <main className="min-h-screen p-6 md:p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-[var(--buddy-forest)] mb-8">Settings</h1>
        <SettingsForm
          initial={{
            timezone: profile?.timezone ?? "America/Los_Angeles",
            quiet_hours_start: profile?.quiet_hours_start ?? "22:00",
            quiet_hours_end: profile?.quiet_hours_end ?? "06:00",
            tone_preference: profile?.tone_preference ?? "friendly",
          }}
        />
      </div>
    </main>
  );
}
