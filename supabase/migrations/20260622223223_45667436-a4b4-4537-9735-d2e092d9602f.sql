CREATE OR REPLACE FUNCTION public.get_task_notify_info_by_token(_token text, _task_id uuid)
RETURNS TABLE (owner_user_id uuid, task_title text, member_name text, partner1_name text, partner2_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT w.user_id, t.title,
         COALESCE(NULLIF(TRIM(CONCAT_WS(' ', m.first_name, m.last_name)), ''), m.email, 'Un équipier'),
         w.partner1_name, w.partner2_name
  FROM public.team_members m
  JOIN public.weddings w ON w.id = m.wedding_id
  JOIN public.tasks t ON t.id = _task_id AND t.wedding_id = w.id
  WHERE m.share_token = _token
  LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.get_task_notify_info_by_token(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_task_notify_info_by_token(text, uuid) TO anon, authenticated;