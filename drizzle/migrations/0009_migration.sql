ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS envelope_names text,
  ADD COLUMN IF NOT EXISTS envelope_card_image_url text,
  ADD COLUMN IF NOT EXISTS envelope_reveal text NOT NULL DEFAULT 'morph';
ALTER TABLE public.weddings DROP CONSTRAINT IF EXISTS weddings_envelope_reveal_check;
ALTER TABLE public.weddings ADD CONSTRAINT weddings_envelope_reveal_check CHECK (envelope_reveal IN ('fade','fusion','morph'));