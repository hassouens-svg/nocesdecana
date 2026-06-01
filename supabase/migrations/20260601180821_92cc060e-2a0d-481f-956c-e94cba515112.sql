
-- Allow vendors managed globally by admins (wedding_id NULL = platform-wide)
ALTER TABLE public.vendors ALTER COLUMN wedding_id DROP NOT NULL;

-- Admins can fully manage vendors
CREATE POLICY "Admins manage vendors"
ON public.vendors
FOR ALL
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Anyone authenticated (i.e. couples) can read platform vendors
CREATE POLICY "Authenticated view platform vendors"
ON public.vendors
FOR SELECT
USING (wedding_id IS NULL);

GRANT SELECT ON public.vendors TO anon;
