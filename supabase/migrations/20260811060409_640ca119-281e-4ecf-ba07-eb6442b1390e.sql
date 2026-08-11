ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS features_enabled jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS traditional_enabled boolean NOT NULL DEFAULT false;
UPDATE public.weddings SET traditional_enabled = true WHERE is_traditional_african = true;