ALTER TABLE public.menus
  ADD COLUMN IF NOT EXISTS moment_time text,
  ADD COLUMN IF NOT EXISTS moment_location text,
  ADD COLUMN IF NOT EXISTS moment_description text,
  ADD COLUMN IF NOT EXISTS cocktail_items jsonb NOT NULL DEFAULT '[]'::jsonb;