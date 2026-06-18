ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS demo_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS tour_completed boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_weddings_demo_expires ON public.weddings(demo_expires_at) WHERE is_demo = true;