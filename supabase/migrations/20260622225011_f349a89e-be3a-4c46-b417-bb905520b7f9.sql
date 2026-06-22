CREATE TABLE public.task_assignees (
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.team_members(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY (task_id, member_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_assignees TO authenticated;
GRANT ALL ON public.task_assignees TO service_role;

ALTER TABLE public.task_assignees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage assignees for their wedding tasks" ON public.task_assignees FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.tasks t
    JOIN public.weddings w ON w.id = t.wedding_id
    WHERE t.id = task_assignees.task_id AND w.user_id = auth.uid()
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.tasks t
    JOIN public.weddings w ON w.id = t.wedding_id
    WHERE t.id = task_assignees.task_id AND w.user_id = auth.uid()
  )
);

-- Migrate existing single assignments into the junction table
INSERT INTO public.task_assignees (task_id, member_id)
SELECT id, member_id FROM public.tasks WHERE member_id IS NOT NULL
ON CONFLICT DO NOTHING;

-- Update the task fetching function to use the junction table
CREATE OR REPLACE FUNCTION public.get_tasks_by_member_token(_token text)
RETURNS SETOF tasks
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT t.* FROM public.tasks t
  JOIN public.task_assignees ta ON ta.task_id = t.id
  JOIN public.team_members m ON m.id = ta.member_id
  WHERE m.share_token = _token;
$$;

-- Helper to get assignees for a task
CREATE OR REPLACE FUNCTION public.get_task_assignees(_task_id uuid)
RETURNS TABLE(member_id uuid, first_name text, last_name text, email text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT m.id, m.first_name, m.last_name, m.email
  FROM public.task_assignees ta
  JOIN public.team_members m ON m.id = ta.member_id
  WHERE ta.task_id = _task_id;
$$;