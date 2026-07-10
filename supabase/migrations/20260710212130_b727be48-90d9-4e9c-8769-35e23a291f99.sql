
CREATE TABLE public.guest_roster (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  side TEXT NOT NULL DEFAULT 'p1',
  first_name TEXT NOT NULL,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.guest_roster TO authenticated;
GRANT ALL ON public.guest_roster TO service_role;
ALTER TABLE public.guest_roster ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage roster"
  ON public.guest_roster FOR ALL
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = wedding_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = wedding_id AND w.user_id = auth.uid()));
CREATE INDEX guest_roster_wedding_side_idx ON public.guest_roster(wedding_id, side);
