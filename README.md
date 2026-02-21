# Buddy

**Daily Activity Monitor + Intelligent Reminder Companion**

A smart reminder app that learns your routines and nudges you at the right time. Tell it what to remember in natural language—e.g., *"remind me to take vitamins every morning at 7"*—and it will parse, schedule, and remind you.

## Quick start

1. **Set up Supabase**
   - Create a project at [supabase.com](https://supabase.com)
   - Run the migration: `supabase db push` or run `supabase/migrations/001_initial_schema.sql` in the SQL editor

2. **Configure env**
   ```bash
   cp .env.example .env.local
   # Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
   # Add OPENAI_API_KEY for LLM parsing (optional; fallback parser works without it)
   ```

   **No database?** Set `NEXT_PUBLIC_DEMO_MODE=true` in `.env.local` to bypass login and use in-memory mock data. Visit http://localhost:3000 and you'll go straight to the dashboard.

3. **Run**
   ```bash
   npm install
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000), sign up, and add a reminder.

## Tech stack

- **Next.js 14** (App Router)
- **Supabase** (auth, Postgres, RLS)
- **Tailwind CSS**
- **OpenAI** (optional, for natural-language parsing)

## Features

- Natural-language reminder creation (LLM + rule-based fallback)
- One-time and recurring (daily, weekly, weekdays)
- Snooze and complete
- Daily summary
- Auth (email/password)

## Testing

- **Unit / API tests (Vitest):** `npm test` — intake parser, planner, notifier, health API
- **E2E (Playwright):** `npm run test:e2e:demo` — full demo flow in browser (starts app in demo mode)

## Product blueprint

Full architecture spec: **[docs/PRODUCT_BLUEPRINT.md](docs/PRODUCT_BLUEPRINT.md)**.
