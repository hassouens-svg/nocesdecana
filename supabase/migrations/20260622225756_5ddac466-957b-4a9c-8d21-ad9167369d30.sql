CREATE OR REPLACE FUNCTION public.update_task_progress_by_token(_token text, _task_id uuid, _progress integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE _member_id uuid; _p integer;
BEGIN
  SELECT id INTO _member_id FROM public.team_members WHERE share_token = _token;
  IF _member_id IS NULL THEN RAISE EXCEPTION 'invalid token'; END IF;
  -- Verify member is assigned to the task via the junction table
  IF NOT EXISTS (SELECT 1 FROM public.task_assignees WHERE task_id = _task_id AND member_id = _member_id) THEN
    RAISE EXCEPTION 'task not assigned to this member';
  END IF;
  _p := GREATEST(0, LEAST(100, COALESCE(_progress, 0)));
  UPDATE public.tasks
  SET progress = _p,
      status = CASE WHEN _p >= 100 THEN 'done' WHEN _p > 0 THEN 'in_progress' ELSE 'todo' END
  WHERE id = _task_id;
END;
$$;