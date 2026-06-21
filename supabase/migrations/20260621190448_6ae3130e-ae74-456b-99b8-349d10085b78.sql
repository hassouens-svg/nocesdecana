CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE public.meeting_minutes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Réunion',
  meeting_date date,
  pole_id uuid REFERENCES public.team_poles(id) ON DELETE SET NULL,
  content_html text NOT NULL DEFAULT '',
  attendees text,
  inserted_task_ids uuid[] DEFAULT '{}'::uuid[],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.meeting_minutes TO authenticated;
GRANT ALL ON public.meeting_minutes TO service_role;

ALTER TABLE public.meeting_minutes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner can manage their meeting minutes"
ON public.meeting_minutes FOR ALL
TO authenticated
USING (wedding_id IN (SELECT id FROM public.weddings WHERE user_id = auth.uid()))
WITH CHECK (wedding_id IN (SELECT id FROM public.weddings WHERE user_id = auth.uid()));

CREATE TRIGGER update_meeting_minutes_updated_at
BEFORE UPDATE ON public.meeting_minutes
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_meeting_minutes_wedding ON public.meeting_minutes(wedding_id, meeting_date DESC);