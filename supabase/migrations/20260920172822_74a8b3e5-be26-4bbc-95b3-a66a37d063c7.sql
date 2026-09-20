-- Helper: does the given first folder segment belong to a wedding the user can manage (owner or planner), or is it the user's own id?
CREATE OR REPLACE FUNCTION public.can_write_wedding_folder(_folder text, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT _user_id IS NOT NULL AND (
    _folder = _user_id::text
    OR EXISTS (
      SELECT 1 FROM public.weddings w
      WHERE w.id::text = _folder
        AND (w.user_id = _user_id OR w.planner_id = _user_id)
    )
    OR public.is_admin(_user_id)
  )
$$;

-- couple-photos
DROP POLICY IF EXISTS "Auth upload couple-photos" ON storage.objects;
DROP POLICY IF EXISTS "Auth update own couple-photos" ON storage.objects;
CREATE POLICY "Owner upload couple-photos" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'couple-photos' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));
CREATE POLICY "Owner update couple-photos" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'couple-photos' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()))
WITH CHECK (bucket_id = 'couple-photos' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));
CREATE POLICY "Owner delete couple-photos" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'couple-photos' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));

-- moodboard
DROP POLICY IF EXISTS "Authenticated upload moodboard" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete own moodboard" ON storage.objects;
CREATE POLICY "Owner upload moodboard" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'moodboard' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));
CREATE POLICY "Owner update moodboard" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'moodboard' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()))
WITH CHECK (bucket_id = 'moodboard' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));
CREATE POLICY "Owner delete moodboard" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'moodboard' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));

-- room-photos
DROP POLICY IF EXISTS "Authenticated can upload room photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can update room photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can delete room photos" ON storage.objects;
CREATE POLICY "Owner upload room photos" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'room-photos' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));
CREATE POLICY "Owner update room photos" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'room-photos' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()))
WITH CHECK (bucket_id = 'room-photos' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));
CREATE POLICY "Owner delete room photos" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'room-photos' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));

-- vendors bucket: only admins may manage listing media (applicants keep anonymous insert into submissions/)
DROP POLICY IF EXISTS "vendors authenticated insert" ON storage.objects;
DROP POLICY IF EXISTS "vendors authenticated update" ON storage.objects;
DROP POLICY IF EXISTS "vendors authenticated delete" ON storage.objects;
CREATE POLICY "vendors admin insert" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'vendors' AND (public.is_admin(auth.uid()) OR (storage.foldername(name))[1] = 'submissions'));
CREATE POLICY "vendors admin update" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'vendors' AND public.is_admin(auth.uid()))
WITH CHECK (bucket_id = 'vendors' AND public.is_admin(auth.uid()));
CREATE POLICY "vendors admin delete" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'vendors' AND public.is_admin(auth.uid()));