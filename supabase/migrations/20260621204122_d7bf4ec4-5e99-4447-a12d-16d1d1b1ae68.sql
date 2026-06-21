
ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS effects_hearts boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS effects_petals boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS effects_confetti boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS floating_photos_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS floating_photos text[] NOT NULL DEFAULT '{}'::text[];
