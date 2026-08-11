ALTER TABLE public.vendors
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision;

GRANT SELECT ON public.vendors TO anon;

CREATE POLICY "Public view platform vendors"
ON public.vendors
FOR SELECT
TO anon
USING (wedding_id IS NULL);

CREATE INDEX IF NOT EXISTS vendors_platform_idx ON public.vendors (wedding_id) WHERE wedding_id IS NULL;