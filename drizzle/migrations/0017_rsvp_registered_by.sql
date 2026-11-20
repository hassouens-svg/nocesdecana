ALTER TABLE public.guests ADD COLUMN IF NOT EXISTS answered_by_id uuid REFERENCES public.guests(id) ON DELETE SET NULL;
COMMENT ON COLUMN public.guests.answered_by_id IS 'Guest who answered for this one (linked partner); cleared when the guest answers again themselves.';

-- When the guest answers again themselves, the answer is theirs.
CREATE OR REPLACE FUNCTION public.guests_clear_answered_by()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF OLD.answered_by_id IS NOT NULL
     AND NEW.answered_by_id IS NOT DISTINCT FROM OLD.answered_by_id
     AND NEW.rsvp_responded_at IS DISTINCT FROM OLD.rsvp_responded_at THEN
    NEW.answered_by_id := NULL;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guests_clear_answered_by_trg ON public.guests;
CREATE TRIGGER guests_clear_answered_by_trg BEFORE UPDATE ON public.guests
FOR EACH ROW EXECUTE FUNCTION public.guests_clear_answered_by();

-- Who registered a guest: the partner who answered for them, or the guest who added them as companion.
CREATE OR REPLACE FUNCTION public.rsvp_registered_by_name(_guest_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT a.first_name FROM public.guests g
  JOIN public.guests a ON a.id = coalesce(g.answered_by_id, CASE WHEN g.is_plus_one THEN g.invited_by_id END)
  WHERE g.id = _guest_id AND a.wedding_id = g.wedding_id
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.rsvp_registered_by_name(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.rsvp_confirm_linked_partner(_wedding_id uuid, _guest_id uuid, _status text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  _g public.guests; _pid uuid; _code text;
BEGIN
  IF _status NOT IN ('yes','no') THEN RAISE EXCEPTION 'invalid status'; END IF;
  SELECT * INTO _g FROM public.guests WHERE id = _guest_id AND wedding_id = _wedding_id;
  IF _g.id IS NULL THEN RAISE EXCEPTION 'guest not in this wedding'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = _wedding_id AND NOT coalesce(w.is_suspended,false)) THEN
    RAISE EXCEPTION 'wedding unavailable';
  END IF;
  IF _g.rsvp_status IS DISTINCT FROM _status OR _g.rsvp_responded_at IS NULL
     OR _g.rsvp_responded_at < now() - interval '15 minutes' THEN
    RAISE EXCEPTION 'answer first';
  END IF;

  SELECT p.id INTO _pid FROM public.guests p
  WHERE p.wedding_id = _wedding_id AND p.id <> _g.id
    AND (p.id = _g.partner_guest_id OR p.partner_guest_id = _g.id)
  ORDER BY (p.id = _g.partner_guest_id) DESC
  LIMIT 1;
  IF _pid IS NULL THEN RETURN NULL; END IF;

  UPDATE public.guests p SET
    rsvp_status = _status,
    rsvp_responded_at = now(),
    answered_by_id = _g.id,
    guest_count = CASE WHEN _status = 'yes' THEN greatest(coalesce(p.guest_count, 1), 1) ELSE p.guest_count END,
    side = coalesce(p.side, _g.side)
  WHERE p.id = _pid AND coalesce(p.rsvp_status, '') NOT IN ('yes','no','confirmed','declined');
  IF NOT FOUND THEN RETURN NULL; END IF;

  UPDATE public.guests SET partner_guest_id = _pid WHERE id = _g.id AND partner_guest_id IS NULL;
  UPDATE public.guests SET partner_guest_id = _g.id WHERE id = _pid AND partner_guest_id IS NULL;

  IF _status = 'yes' THEN
    SELECT personal_code INTO _code FROM public.guests WHERE id = _pid;
    IF _code IS NULL OR _code = '' THEN
      UPDATE public.guests SET personal_code = 'NDC-' || upper(substr(md5(random()::text || _pid::text), 1, 6)) WHERE id = _pid;
    END IF;
  END IF;
  RETURN _pid;
END;
$function$;

DROP FUNCTION IF EXISTS public.rsvp_get_candidates(text);
CREATE FUNCTION public.rsvp_get_candidates(_slug text)
 RETURNS TABLE(id uuid, roster_id uuid, first_name text, last_name text, already_registered boolean, registered_by text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
 SELECT c.id, r.id, c.first_name, c.last_name, c.already_registered,
   CASE WHEN c.already_registered THEN (
     SELECT public.rsvp_registered_by_name(g.id) FROM public.guests g
     WHERE g.wedding_id = w.id AND g.rsvp_status IN ('yes','no','maybe','confirmed','declined')
       AND (g.id = c.id OR g.id = r.matched_guest_id
            OR (r.id IS NOT NULL AND public.rsvp_norm(g.first_name || coalesce(g.last_name,'')) = public.rsvp_norm(r.first_name || coalesce(r.last_name,''))))
     ORDER BY (g.id = c.id OR g.id = r.matched_guest_id) DESC
     LIMIT 1) END
 FROM public.rsvp_get_roster(_slug) c
 LEFT JOIN public.guest_roster r ON r.id=c.id
 JOIN public.weddings w ON w.slug=_slug AND NOT coalesce(w.is_suspended,false)
 WHERE r.id IS NULL OR r.wedding_id=w.id;
$function$;
GRANT EXECUTE ON FUNCTION public.rsvp_get_candidates(text) TO anon, authenticated;

DROP FUNCTION IF EXISTS public.rsvp_get_linked_partner(text, uuid, text, text);
CREATE FUNCTION public.rsvp_get_linked_partner(_slug text, _candidate_id uuid, _first_name text, _last_name text)
 RETURNS TABLE(id uuid, first_name text, last_name text, answered boolean, registered_me boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH w AS (SELECT wd.id FROM public.weddings wd WHERE wd.slug = _slug AND NOT coalesce(wd.is_suspended,false) LIMIT 1),
  roster AS (SELECT r.matched_guest_id FROM public.guest_roster r, w WHERE r.id = _candidate_id AND r.wedding_id = w.id),
  me AS (
    SELECT g.id, g.partner_guest_id, g.answered_by_id, g.invited_by_id, g.is_plus_one FROM public.guests g, w
    WHERE g.wedding_id = w.id AND (NOT g.is_plus_one OR g.partner_guest_id IS NOT NULL) AND (
      g.id = _candidate_id
      OR g.id = (SELECT matched_guest_id FROM roster)
      OR (length(trim(coalesce(_first_name,''))) > 0 AND length(trim(coalesce(_last_name,''))) > 0
          AND public.rsvp_norm(g.first_name || coalesce(g.last_name,'')) IN (
            public.rsvp_norm(_first_name || _last_name), public.rsvp_norm(_last_name || _first_name)))
    )
    ORDER BY (g.partner_guest_id IS NOT NULL) DESC
    LIMIT 1
  )
  SELECT p.id, p.first_name, p.last_name,
         coalesce(p.rsvp_status, '') IN ('yes','no','confirmed','declined'),
         (me.answered_by_id = p.id OR (me.is_plus_one AND me.invited_by_id = p.id))
  FROM public.guests p, me, w
  WHERE p.wedding_id = w.id AND p.id <> me.id
    AND (p.id = me.partner_guest_id OR p.partner_guest_id = me.id)
  ORDER BY (p.id = me.partner_guest_id) DESC
  LIMIT 1;
$function$;
GRANT EXECUTE ON FUNCTION public.rsvp_get_linked_partner(text, uuid, text, text) TO anon, authenticated;