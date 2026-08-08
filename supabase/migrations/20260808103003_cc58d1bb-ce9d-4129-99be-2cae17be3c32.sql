CREATE TABLE public.task_poles (
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  pole_id uuid NOT NULL REFERENCES public.team_poles(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY (task_id, pole_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_poles TO authenticated;
GRANT ALL ON public.task_poles TO service_role;

ALTER TABLE public.task_poles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Wedding owners manage task_poles"
ON public.task_poles
FOR ALL
TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.tasks t
  JOIN public.weddings w ON w.id = t.wedding_id
  WHERE t.id = task_poles.task_id AND w.user_id = auth.uid()
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.tasks t
  JOIN public.weddings w ON w.id = t.wedding_id
  WHERE t.id = task_poles.task_id AND w.user_id = auth.uid()
));

INSERT INTO public.task_poles (task_id, pole_id)
SELECT id, pole_id FROM public.tasks WHERE pole_id IS NOT NULL
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.sync_task_primary_pole()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.pole_id IS NOT NULL THEN
    INSERT INTO public.task_poles (task_id, pole_id)
    VALUES (NEW.id, NEW.pole_id)
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_task_primary_pole ON public.tasks;
CREATE TRIGGER trg_task_primary_pole
AFTER INSERT OR UPDATE OF pole_id ON public.tasks
FOR EACH ROW EXECUTE FUNCTION public.sync_task_primary_pole();