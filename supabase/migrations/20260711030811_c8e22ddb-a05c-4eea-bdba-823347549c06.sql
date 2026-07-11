
CREATE OR REPLACE FUNCTION public.rsvp_get_roster(_slug text)
RETURNS TABLE(id uuid, first_name text, last_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT r.id, r.first_name, r.last_name
  FROM public.guest_roster r
  JOIN public.weddings w ON w.id = r.wedding_id
  WHERE w.slug = _slug AND COALESCE(w.is_suspended, false) = false
  ORDER BY r.first_name, r.last_name
$$;

GRANT EXECUTE ON FUNCTION public.rsvp_get_roster(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.rsvp_link_roster(_wedding_id uuid, _roster_id uuid, _guest_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = _wedding_id AND COALESCE(w.is_suspended, false) = false) THEN
    RETURN;
  END IF;
  UPDATE public.guest_roster
    SET matched_guest_id = _guest_id
  WHERE id = _roster_id
    AND wedding_id = _wedding_id
    AND EXISTS (SELECT 1 FROM public.guests g WHERE g.id = _guest_id AND g.wedding_id = _wedding_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.rsvp_link_roster(uuid, uuid, uuid) TO anon, authenticated;
