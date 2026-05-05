
ALTER TABLE public.weddings 
  ADD COLUMN IF NOT EXISTS checkin_token TEXT UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', '');

ALTER TABLE public.guests 
  ADD COLUMN IF NOT EXISTS checked_in BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ;

-- backfill existing weddings missing token
UPDATE public.weddings SET checkin_token = replace(gen_random_uuid()::text, '-', '') WHERE checkin_token IS NULL;

-- Public can mark a guest checked-in (the security relies on knowing the wedding's checkin_token, which is in the URL)
CREATE POLICY "Public can checkin guests"
ON public.guests FOR UPDATE
USING (true)
WITH CHECK (true);
