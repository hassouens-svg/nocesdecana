-- 1. Update can_write_wedding_folder to also accept 'wedding-<uuid>' folder prefixes
CREATE OR REPLACE FUNCTION public.can_write_wedding_folder(_folder text, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT _user_id IS NOT NULL AND (
    _folder = _user_id::text
    OR EXISTS (
      SELECT 1 FROM public.weddings w
      WHERE w.id::text = regexp_replace(coalesce(_folder, ''), '^wedding-', '')
        AND (w.user_id = _user_id OR w.planner_id = _user_id OR public.is_wedding_collaborator(w.id, _user_id))
    )
    OR public.is_admin(_user_id)
  )
$function$;

-- 2. gallery_photos: replace WITH CHECK (true) on public INSERT
DROP POLICY IF EXISTS "Public can upload photos" ON public.gallery_photos;
CREATE POLICY "Public can upload photos"
ON public.gallery_photos
FOR INSERT
TO anon, authenticated
WITH CHECK (
  public.wedding_is_active(wedding_id)
  AND is_approved = false
  AND length(trim(coalesce(storage_path, ''))) > 0
);

-- 3. guestbook_entries: replace WITH CHECK (true) on public INSERT
DROP POLICY IF EXISTS "Public can post guestbook" ON public.guestbook_entries;
CREATE POLICY "Public can post guestbook"
ON public.guestbook_entries
FOR INSERT
TO anon, authenticated
WITH CHECK (
  public.wedding_is_active(wedding_id)
  AND is_approved = false
  AND is_pinned = false
  AND length(trim(coalesce(name, ''))) > 0
  AND length(trim(coalesce(message, ''))) > 0
);

-- 4. gift_items: remove USING (true) public SELECT and serve via security-definer RPC
DROP POLICY IF EXISTS "Public can view gifts" ON public.gift_items;

CREATE OR REPLACE FUNCTION public.get_public_gifts(_wedding_id uuid)
RETURNS SETOF public.gift_items
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT g.*
  FROM public.gift_items g
  WHERE g.wedding_id = _wedding_id
    AND public.wedding_is_active(_wedding_id)
  ORDER BY g.created_at DESC;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_gifts(uuid) TO anon, authenticated;

-- 5. storage.objects: remove unbound public/applicant INSERT policies and tighten admin/member policies
DROP POLICY IF EXISTS "Public upload guestbook" ON storage.objects;
DROP POLICY IF EXISTS "Public upload gallery" ON storage.objects;
DROP POLICY IF EXISTS "Vendor applicants can upload submission media" ON storage.objects;
DROP POLICY IF EXISTS "vendors admin insert" ON storage.objects;

CREATE POLICY "Wedding members upload gallery"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'gallery'
  AND public.can_write_wedding_folder(
    CASE
      WHEN (storage.foldername(name))[1] IN ('timelines', 'org-charts', 'gifts')
        THEN (storage.foldername(name))[2]
      ELSE (storage.foldername(name))[1]
    END,
    auth.uid()
  )
);

CREATE POLICY "vendors admin insert"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'vendors'
  AND public.is_admin(auth.uid())
);