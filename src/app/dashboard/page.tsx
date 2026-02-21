import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { DashboardContent } from "@/components/DashboardContent";

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default async function DashboardPage() {
  if (!isDemoMode) {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect("/login");
    }
  }

  return (
    <main className="min-h-screen px-4 py-6 md:px-6 md:py-10 max-w-2xl mx-auto">
      <header className="flex items-center justify-between mb-8 md:mb-12">
        <span className="text-xl font-bold text-[var(--buddy-ink)] tracking-tight">
          Buddy
        </span>
        {isDemoMode ? (
          <span className="text-xs font-semibold text-amber-800 bg-amber-100/90 px-3 py-1.5 rounded-full">
            Demo
          </span>
        ) : (
          <nav className="flex items-center gap-1">
            <Link
              href="/settings"
              className="text-sm font-medium text-stone-500 hover:text-[var(--buddy-forest)] px-3 py-2 rounded-lg transition-colors"
            >
              Settings
            </Link>
            <form action="/auth/logout" method="post" className="inline">
              <button
                type="submit"
                className="text-sm font-medium text-stone-500 hover:text-[var(--buddy-forest)] px-3 py-2 rounded-lg transition-colors"
              >
                Sign out
              </button>
            </form>
          </nav>
        )}
      </header>

      <DashboardContent />
    </main>
  );
}
