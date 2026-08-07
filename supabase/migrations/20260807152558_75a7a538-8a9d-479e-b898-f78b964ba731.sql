CREATE TABLE public.document_folders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT 'minutes' CHECK (format IN ('minutes', 'mission')),
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.document_folders TO authenticated;
GRANT ALL ON public.document_folders TO service_role;

ALTER TABLE public.document_folders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Couple manages own document folders"
ON public.document_folders
FOR ALL
TO authenticated
USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = document_folders.wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = document_folders.wedding_id AND w.user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_document_folders_updated_at
BEFORE UPDATE ON public.document_folders
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.meeting_minutes
  ADD COLUMN IF NOT EXISTS folder_id UUID REFERENCES public.document_folders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS doc_format TEXT NOT NULL DEFAULT 'minutes',
  ADD COLUMN IF NOT EXISTS responsible_member_id UUID REFERENCES public.team_members(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS description TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'meeting_minutes_doc_format_check') THEN
    ALTER TABLE public.meeting_minutes ADD CONSTRAINT meeting_minutes_doc_format_check CHECK (doc_format IN ('minutes', 'mission'));
  END IF;
END $$;