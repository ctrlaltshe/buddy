import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default async function Home() {
  if (isDemoMode) {
    redirect("/dashboard");
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-buddy-forest">
            Buddy
          </h1>
          <p className="text-lg text-gray-600">
            Your smart reminder companion. Tell it what to remember, and it&apos;ll nudge you at the right time.
          </p>
        </div>

        <div className="space-y-4">
          <Link
            href="/login"
            className="block w-full py-3 px-6 rounded-xl bg-buddy-forest text-white font-medium hover:bg-buddy-forest/90 transition"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="block w-full py-3 px-6 rounded-xl border-2 border-buddy-forest text-buddy-forest font-medium hover:bg-buddy-mint/30 transition"
          >
            Create account
          </Link>
        </div>

        <p className="text-sm text-gray-500">
          Try: &quot;Remind me to take vitamins every morning at 7&quot;
        </p>
      </div>
    </main>
  );
}
