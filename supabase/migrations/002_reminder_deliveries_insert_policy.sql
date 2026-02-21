-- Allow users to insert reminder_deliveries for their own reminders (so the app can process due reminders in user context, no service role needed).
CREATE POLICY "Users can insert own deliveries"
  ON public.reminder_deliveries FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.reminders r
      WHERE r.id = reminder_id AND r.user_id = auth.uid()
    )
  );
