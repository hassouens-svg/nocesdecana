
-- 1) Enrich gallery_photos
ALTER TABLE public.gallery_photos
  ADD COLUMN IF NOT EXISTS media_type text NOT NULL DEFAULT 'photo',
  ADD COLUMN IF NOT EXISTS caption text,
  ADD COLUMN IF NOT EXISTS duration_seconds numeric;

ALTER TABLE public.gallery_photos
  DROP CONSTRAINT IF EXISTS gallery_photos_media_type_check;
ALTER TABLE public.gallery_photos
  ADD CONSTRAINT gallery_photos_media_type_check CHECK (media_type IN ('photo','video','audio'));

-- Allow public to read approved photos already OK. Add index for feed.
CREATE INDEX IF NOT EXISTS gallery_photos_approved_wedding_idx
  ON public.gallery_photos (wedding_id, is_approved, uploaded_at DESC);

-- 2) Add souvenirs opt-in fields on weddings
ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS souvenirs_public boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS souvenirs_cover_path text,
  ADD COLUMN IF NOT EXISTS souvenirs_tagline text;

-- Public function: list weddings opted in (safe minimal fields)
CREATE OR REPLACE FUNCTION public.get_public_souvenir_weddings()
RETURNS TABLE(
  id uuid, slug text, partner1_name text, partner2_name text,
  wedding_date date, cover_path text, tagline text,
  primary_color text, photo_count bigint
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT w.id, w.slug, w.partner1_name, w.partner2_name, w.wedding_date,
         w.souvenirs_cover_path, w.souvenirs_tagline, w.primary_color,
         (SELECT count(*) FROM public.gallery_photos gp WHERE gp.wedding_id = w.id AND gp.is_approved = true)
  FROM public.weddings w
  WHERE COALESCE(w.souvenirs_public, false) = true
    AND COALESCE(w.is_suspended, false) = false
  ORDER BY w.wedding_date DESC NULLS LAST, w.created_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.get_public_souvenir_wedding_by_slug(_slug text)
RETURNS TABLE(
  id uuid, slug text, partner1_name text, partner2_name text,
  wedding_date date, cover_path text, tagline text, primary_color text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT w.id, w.slug, w.partner1_name, w.partner2_name, w.wedding_date,
         w.souvenirs_cover_path, w.souvenirs_tagline, w.primary_color
  FROM public.weddings w
  WHERE w.slug = _slug
    AND COALESCE(w.souvenirs_public, false) = true
    AND COALESCE(w.is_suspended, false) = false
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_public_souvenir_feed(_slug text, _limit int DEFAULT 100)
RETURNS TABLE(
  id uuid, media_type text, storage_path text, caption text,
  uploader_name text, uploaded_at timestamptz, duration_seconds numeric
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT gp.id, gp.media_type, gp.storage_path, gp.caption,
         gp.uploader_name, gp.uploaded_at, gp.duration_seconds
  FROM public.gallery_photos gp
  JOIN public.weddings w ON w.id = gp.wedding_id
  WHERE w.slug = _slug
    AND COALESCE(w.souvenirs_public, false) = true
    AND COALESCE(w.is_suspended, false) = false
    AND gp.is_approved = true
  ORDER BY gp.uploaded_at DESC
  LIMIT LEAST(GREATEST(_limit, 1), 500);
$$;

-- 3) Vendor self-submissions
CREATE TABLE IF NOT EXISTS public.vendor_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  company_name text,
  service_type text,
  contact_email text,
  contact_phone text,
  website text,
  description text,
  city text,
  photos text[] NOT NULL DEFAULT '{}',
  videos text[] NOT NULL DEFAULT '{}',
  youtube_url text,
  status text NOT NULL DEFAULT 'pending',
  admin_note text,
  approved_vendor_id uuid REFERENCES public.vendors(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT vendor_submissions_status_check CHECK (status IN ('pending','approved','rejected'))
);

GRANT SELECT, INSERT ON public.vendor_submissions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_submissions TO authenticated;
GRANT ALL ON public.vendor_submissions TO service_role;

ALTER TABLE public.vendor_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit vendor application"
  ON public.vendor_submissions FOR INSERT
  WITH CHECK (status = 'pending' AND approved_vendor_id IS NULL);

CREATE POLICY "Admins view all submissions"
  ON public.vendor_submissions FOR SELECT
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins update submissions"
  ON public.vendor_submissions FOR UPDATE
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Admins delete submissions"
  ON public.vendor_submissions FOR DELETE
  USING (public.is_admin(auth.uid()));

CREATE TRIGGER vendor_submissions_set_updated_at
  BEFORE UPDATE ON public.vendor_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
