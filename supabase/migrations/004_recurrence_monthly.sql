-- Add 'monthly' to recurrence_type (idempotent: safe if already added)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumlabel = 'monthly'
    AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'recurrence_type')
  ) THEN
    ALTER TYPE recurrence_type ADD VALUE 'monthly';
  END IF;
END
$$;
