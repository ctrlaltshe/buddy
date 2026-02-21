-- Buddy: Daily Activity Monitor + Intelligent Reminder Companion
-- Initial schema per PRODUCT_BLUEPRINT.md

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- User profiles (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  timezone TEXT DEFAULT 'America/Los_Angeles',
  quiet_hours_start TIME DEFAULT '22:00',
  quiet_hours_end TIME DEFAULT '06:00',
  tone_preference TEXT DEFAULT 'friendly' CHECK (tone_preference IN ('friendly', 'professional', 'brief', 'playful')),
  push_token TEXT,
  push_platform TEXT CHECK (push_platform IN ('ios', 'android', 'web')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Events (user inputs)
CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source TEXT DEFAULT 'manual' CHECK (source IN ('manual', 'calendar', 'email', 'passive')),
  raw_input TEXT NOT NULL,
  intent_type TEXT CHECK (intent_type IN ('reminder', 'task', 'routine', 'note')),
  parsed_payload JSONB,
  llm_summary TEXT,
  llm_available BOOLEAN DEFAULT FALSE,
  trace_id UUID DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_events_user_created ON public.events(user_id, created_at DESC);

-- Reminders
CREATE TYPE reminder_state AS ENUM ('created', 'scheduled', 'delivered', 'snoozed', 'completed', 'escalated');
CREATE TYPE recurrence_type AS ENUM ('none', 'daily', 'weekly', 'weekdays');

CREATE TABLE public.reminders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  scheduled_at TIMESTAMPTZ NOT NULL,
  due_by TIMESTAMPTZ,
  recurrence recurrence_type DEFAULT 'none',
  recurrence_meta JSONB,
  state reminder_state DEFAULT 'created',
  snoozed_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_reminders_user_state_scheduled ON public.reminders(user_id, state, scheduled_at);

-- Reminder deliveries (audit trail)
CREATE TABLE public.reminder_deliveries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reminder_id UUID NOT NULL REFERENCES public.reminders(id) ON DELETE CASCADE,
  delivered_at TIMESTAMPTZ DEFAULT NOW(),
  channel TEXT CHECK (channel IN ('push', 'in_app', 'email')),
  delivery_result TEXT CHECK (delivery_result IN ('success', 'failed', 'skipped')),
  idempotency_key TEXT UNIQUE,
  escalation_count INT DEFAULT 0
);

CREATE INDEX idx_deliveries_reminder ON public.reminder_deliveries(reminder_id);

-- User preferences (key-value)
CREATE TABLE public.user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, key)
);

-- Audit log
CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trace_id UUID,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  reasoning_summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read/update own
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Events: users can CRUD own
CREATE POLICY "Users can manage own events" ON public.events FOR ALL USING (auth.uid() = user_id);

-- Reminders: users can CRUD own
CREATE POLICY "Users can manage own reminders" ON public.reminders FOR ALL USING (auth.uid() = user_id);

-- Deliveries: users can read (via reminder ownership)
CREATE POLICY "Users can view own deliveries" ON public.reminder_deliveries FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.reminders r WHERE r.id = reminder_id AND r.user_id = auth.uid()));

-- User preferences: users can CRUD own
CREATE POLICY "Users can manage own preferences" ON public.user_preferences FOR ALL USING (auth.uid() = user_id);

-- Audit log: users can read own
CREATE POLICY "Users can view own audit log" ON public.audit_log FOR SELECT USING (auth.uid() = user_id);

-- Trigger: create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
