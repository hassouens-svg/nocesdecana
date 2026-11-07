CREATE OR REPLACE FUNCTION public.rsvp_get_candidates(_slug text)
RETURNS TABLE(id uuid, roster_id uuid, first_name text, last_name text, already_registered boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT c.id, r.id, c.first_name, c.last_name, c.already_registered
 FROM public.rsvp_get_roster(_slug) c
 LEFT JOIN public.guest_roster r ON r.id=c.id
 JOIN public.weddings w ON w.slug=_slug AND NOT coalesce(w.is_suspended,false)
 WHERE r.id IS NULL OR r.wedding_id=w.id;
$$;
REVOKE ALL ON FUNCTION public.rsvp_get_candidates(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rsvp_get_candidates(text) TO anon,authenticated,service_role;