ALTER TABLE public.plan_tables
  ADD COLUMN IF NOT EXISTS group_name text,
  ADD COLUMN IF NOT EXISTS group_color text,
  ADD COLUMN IF NOT EXISTS notes text;