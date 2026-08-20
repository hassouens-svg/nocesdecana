CREATE TABLE public.vendor_favorites (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  stage text NOT NULL DEFAULT 'favori',
  notes text,
  quote_amount numeric,
  contacted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wedding_id, vendor_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_favorites TO authenticated;
GRANT ALL ON public.vendor_favorites TO service_role;

ALTER TABLE public.vendor_favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their vendor favorites"
ON public.vendor_favorites FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = vendor_favorites.wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = vendor_favorites.wedding_id AND w.user_id = auth.uid()));

CREATE TRIGGER trg_vendor_favorites_updated_at
BEFORE UPDATE ON public.vendor_favorites
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Vendor applicants can upload submission media"
ON storage.objects FOR INSERT TO anon, authenticated
WITH CHECK (bucket_id = 'vendors' AND (storage.foldername(name))[1] = 'submissions');