-- Allow users to delete their own profile and audit log rows (required for account deletion).
CREATE POLICY "Users can delete own profile" ON public.profiles FOR DELETE USING (auth.uid() = id);
CREATE POLICY "Users can delete own audit log" ON public.audit_log FOR DELETE USING (auth.uid() = user_id);
