
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TABLE public.wedding_timelines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name text NOT NULL,
  event_date date,
  color text DEFAULT '#C9A961',
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wedding_timelines TO authenticated;
GRANT ALL ON public.wedding_timelines TO service_role;
ALTER TABLE public.wedding_timelines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owners manage timelines" ON public.wedding_timelines FOR ALL
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = wedding_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = wedding_id AND w.user_id = auth.uid()));

CREATE TABLE public.timeline_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timeline_id uuid NOT NULL REFERENCES public.wedding_timelines(id) ON DELETE CASCADE,
  position int NOT NULL DEFAULT 0,
  start_time text,
  end_time text,
  description text NOT NULL DEFAULT '',
  in_charge text,
  location text,
  comment text,
  color text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.timeline_slots TO authenticated;
GRANT ALL ON public.timeline_slots TO service_role;
ALTER TABLE public.timeline_slots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owners manage slots" ON public.timeline_slots FOR ALL
  USING (EXISTS (SELECT 1 FROM public.wedding_timelines t JOIN public.weddings w ON w.id = t.wedding_id WHERE t.id = timeline_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.wedding_timelines t JOIN public.weddings w ON w.id = t.wedding_id WHERE t.id = timeline_id AND w.user_id = auth.uid()));

CREATE TRIGGER update_wedding_timelines_updated_at BEFORE UPDATE ON public.wedding_timelines FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_timeline_slots_updated_at BEFORE UPDATE ON public.timeline_slots FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
