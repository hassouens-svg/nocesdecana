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
  -- Re-read: the delete may have cleared a link to a former companion.
  SELECT * INTO _inv FROM public.guests WHERE id = _inviter_id;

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