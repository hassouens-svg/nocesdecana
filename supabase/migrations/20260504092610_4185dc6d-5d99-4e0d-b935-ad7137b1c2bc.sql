-- Add unique token per guest for QR code / personal link
ALTER TABLE public.guests 
  ADD COLUMN IF NOT EXISTS access_token text UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
  ADD COLUMN IF NOT EXISTS confirmation_sent_at timestamptz;

-- Backfill any nulls (defensive — DEFAULT covers new rows)
UPDATE public.guests SET access_token = replace(gen_random_uuid()::text, '-', '') WHERE access_token IS NULL;

-- Make NOT NULL after backfill
ALTER TABLE public.guests ALTER COLUMN access_token SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_guests_access_token ON public.guests(access_token);
CREATE INDEX IF NOT EXISTS idx_guests_wedding_name ON public.guests(wedding_id, first_name, last_name);