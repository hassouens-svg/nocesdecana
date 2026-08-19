CREATE OR REPLACE FUNCTION public.update_task_comment_by_token(_token text, _task_id uuid, _comment text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE _member_id uuid;
BEGIN
  SELECT id INTO _member_id FROM public.team_members WHERE share_token = _token;
  IF _member_id IS NULL THEN RAISE EXCEPTION 'invalid token'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.task_assignees WHERE task_id = _task_id AND member_id = _member_id) THEN
    RAISE EXCEPTION 'task not assigned to this member';
  END IF;
  UPDATE public.tasks SET comment = NULLIF(btrim(COALESCE(_comment, '')), '') WHERE id = _task_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_task_poles_by_member_token(_token text)
RETURNS TABLE(task_id uuid, pole_name text, pole_color text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT DISTINCT t.id, p.name, p.color
  FROM public.tasks t
  JOIN public.task_assignees ta ON ta.task_id = t.id
  JOIN public.team_members m ON m.id = ta.member_id
  LEFT JOIN public.task_poles tp ON tp.task_id = t.id
  JOIN public.team_poles p ON p.id = COALESCE(tp.pole_id, t.pole_id)
  WHERE m.share_token = _token;
$function$;

GRANT EXECUTE ON FUNCTION public.update_task_comment_by_token(text, uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_task_poles_by_member_token(text) TO anon, authenticated;