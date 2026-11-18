CREATE OR REPLACE FUNCTION public.rsvp_get_linked_partner(_slug text, _candidate_id uuid, _first_name text, _last_name text)
RETURNS TABLE(id uuid, first_name text, last_name text, answered boolean)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH w AS (SELECT wd.id FROM public.weddings wd WHERE wd.slug = _slug AND NOT coalesce(wd.is_suspended,false) LIMIT 1),
  roster AS (SELECT r.matched_guest_id FROM public.guest_roster r, w WHERE r.id = _candidate_id AND r.wedding_id = w.id),
  me AS (
    SELECT g.id, g.partner_guest_id FROM public.guests g, w
    WHERE g.wedding_id = w.id AND NOT g.is_plus_one AND (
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
         coalesce(p.rsvp_status, '') IN ('yes','no','confirmed','declined')
  FROM public.guests p, me, w
  WHERE p.wedding_id = w.id AND p.id <> me.id
    AND (p.id = me.partner_guest_id OR p.partner_guest_id = me.id)
  ORDER BY (p.id = me.partner_guest_id) DESC
  LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.rsvp_confirm_linked_partner(_wedding_id uuid, _guest_id uuid, _status text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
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
  -- Only right after the guest's own answer, and with the same answer.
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

  -- Never overwrite an answer the partner gave themselves.
  UPDATE public.guests p SET
    rsvp_status = _status,
    rsvp_responded_at = now(),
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

GRANT EXECUTE ON FUNCTION public.rsvp_get_linked_partner(text, uuid, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rsvp_confirm_linked_partner(uuid, uuid, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.rsvp_add_plus_ones(_wedding_id uuid, _inviter_id uuid, _people jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _p jsonb; _fn text; _ln text; _rel text; _is_partner boolean;
  _inv public.guests; _same uuid; _exact uuid; _new uuid;
BEGIN
  IF _wedding_id IS NULL OR _inviter_id IS NULL THEN
    RAISE EXCEPTION 'wedding_id and inviter_id required';
  END IF;
  SELECT * INTO _inv FROM public.guests WHERE id = _inviter_id AND wedding_id = _wedding_id;
  IF _inv.id IS NULL THEN RAISE EXCEPTION 'inviter not in this wedding'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = _wedding_id AND COALESCE(w.is_suspended, false) = false) THEN
    RAISE EXCEPTION 'wedding unavailable';
  END IF;
  IF _people IS NULL OR jsonb_typeof(_people) <> 'array' THEN RETURN; END IF;

  DELETE FROM public.guests WHERE invited_by_id = _inviter_id AND is_plus_one = true;

  FOR _p IN SELECT * FROM jsonb_array_elements(_people) LOOP
    _fn := trim(coalesce(_p->>'first_name', ''));
    _ln := trim(coalesce(_p->>'last_name', ''));
    _rel := NULLIF(trim(coalesce(_p->>'relation', '')), '');
    _is_partner := coalesce((_p->>'partner')::boolean, false);
    IF length(_fn) = 0 AND length(_ln) = 0 THEN CONTINUE; END IF;
    IF length(_fn) > 100 OR length(_ln) > 100 OR length(coalesce(_rel,'')) > 50 THEN RAISE EXCEPTION 'field too long'; END IF;
    IF _is_partner AND NOT _inv.may_invite_partner THEN CONTINUE; END IF;

    SELECT g.id INTO _same FROM public.guests g
    WHERE g.wedding_id = _wedding_id AND NOT g.is_plus_one AND g.id <> _inviter_id
      AND (g.invited_by_id = _inviter_id OR g.id = _inv.partner_guest_id)
      AND public.rsvp_norm(g.first_name || coalesce(g.last_name,'')) IN (public.rsvp_norm(_fn || _ln), public.rsvp_norm(_ln || _fn))
    LIMIT 1;
    IF _same IS NOT NULL THEN
      UPDATE public.guests SET rsvp_status = 'yes', rsvp_responded_at = now(),
        invited_by_id = coalesce(invited_by_id, _inviter_id), relation = coalesce(_rel, relation),
        partner_guest_id = CASE WHEN _is_partner THEN coalesce(partner_guest_id, _inviter_id) ELSE partner_guest_id END
      WHERE id = _same;
      IF _is_partner THEN UPDATE public.guests SET partner_guest_id = coalesce(partner_guest_id, _same) WHERE id = _inviter_id; END IF;
      CONTINUE;
    END IF;

    SELECT g.id INTO _exact FROM public.guests g
    WHERE g.wedding_id = _wedding_id AND NOT g.is_plus_one AND g.id <> _inviter_id
      AND public.rsvp_norm(g.first_name || coalesce(g.last_name,'')) IN (public.rsvp_norm(_fn || _ln), public.rsvp_norm(_ln || _fn))
    LIMIT 1;

    INSERT INTO public.guests (
      wedding_id, first_name, last_name, rsvp_status, guest_count, is_plus_one, invited_by_id,
      side, rsvp_responded_at, relation, partner_guest_id,
      needs_review, possible_match_id, duplicate_reason
    ) VALUES (
      _wedding_id, COALESCE(NULLIF(_fn, ''), 'Invité'), NULLIF(_ln, ''), 'yes', 1, true, _inviter_id,
      _inv.side, now(), _rel, CASE WHEN _is_partner THEN _inviter_id END,
      (_exact IS NOT NULL) OR (_is_partner AND _inv.partner_guest_id IS NOT NULL),
      coalesce(_exact, CASE WHEN _is_partner THEN _inv.partner_guest_id END),
      CASE WHEN _exact IS NOT NULL THEN 'same_name' WHEN _is_partner AND _inv.partner_guest_id IS NOT NULL THEN 'partner_named' END
    ) RETURNING id INTO _new;

    -- A partner named without a prepared card: link the inviter back to them.
    IF _is_partner AND _inv.partner_guest_id IS NULL THEN
      UPDATE public.guests SET partner_guest_id = _new WHERE id = _inviter_id AND partner_guest_id IS NULL;
    END IF;
  END LOOP;
END;
$function$;