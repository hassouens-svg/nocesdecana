CREATE TABLE public.seating_import_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  filename text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.seating_import_drafts TO authenticated;
GRANT ALL ON public.seating_import_drafts TO service_role;

ALTER TABLE public.seating_import_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their seating drafts"
ON public.seating_import_drafts FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = wedding_id AND w.user_id = auth.uid()));

CREATE TRIGGER seating_import_drafts_updated_at
BEFORE UPDATE ON public.seating_import_drafts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX seating_import_drafts_wedding_idx ON public.seating_import_drafts(wedding_id);