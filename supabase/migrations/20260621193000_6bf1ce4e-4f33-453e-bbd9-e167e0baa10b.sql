-- Lecture publique (les invités doivent pouvoir écouter)
CREATE POLICY "Wedding music public read"
ON storage.objects FOR SELECT
USING (bucket_id = 'wedding-music');

-- Upload réservé au propriétaire du mariage (1er segment = wedding_id)
CREATE POLICY "Wedding owner can upload music"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'wedding-music'
  AND EXISTS (
    SELECT 1 FROM public.weddings w
    WHERE w.id::text = (storage.foldername(name))[1]
      AND w.user_id = auth.uid()
  )
);

CREATE POLICY "Wedding owner can update music"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'wedding-music'
  AND EXISTS (
    SELECT 1 FROM public.weddings w
    WHERE w.id::text = (storage.foldername(name))[1]
      AND w.user_id = auth.uid()
  )
);

CREATE POLICY "Wedding owner can delete music"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'wedding-music'
  AND EXISTS (
    SELECT 1 FROM public.weddings w
    WHERE w.id::text = (storage.foldername(name))[1]
      AND w.user_id = auth.uid()
  )
);
