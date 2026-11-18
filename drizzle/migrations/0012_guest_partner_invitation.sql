ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS marital_status text,
  ADD COLUMN IF NOT EXISTS may_invite_partner boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS partner_guest_id uuid REFERENCES public.guests(id) ON DELETE SET NULL;

ALTER TABLE public.guests
  ADD CONSTRAINT guests_marital_status_check CHECK (marital_status IS NULL OR marital_status IN ('single','married','couple'));

-- Public: may this guest (identified on the RSVP form) invite their partner? Returns only a boolean.
CREATE OR REPLACE FUNCTION public.rsvp_partner_invite_allowed(_slug text, _candidate_id uuid, _first_name text, _last_name text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH w AS (SELECT id FROM public.weddings WHERE slug = _slug AND NOT coalesce(is_suspended,false) LIMIT 1),
  roster AS (SELECT r.matched_guest_id, r.first_name, r.last_name FROM public.guest_roster r, w WHERE r.id = _candidate_id AND r.wedding_id = w.id)
  SELECT coalesce((
    SELECT g.may_invite_partner FROM public.guests g, w
    WHERE g.wedding_id = w.id AND NOT g.is_plus_one AND (
      g.id = _candidate_id
      OR g.id = (SELECT matched_guest_id FROM roster)
      OR (length(trim(coalesce(_first_name,''))) > 0 AND length(trim(coalesce(_last_name,''))) > 0
          AND public.rsvp_norm(g.first_name || coalesce(g.last_name,'')) IN (
            public.rsvp_norm(_first_name || _last_name), public.rsvp_norm(_last_name || _first_name)))
    )
    ORDER BY g.may_invite_partner DESC LIMIT 1
  ), false);
$function$;
GRANT EXECUTE ON FUNCTION public.rsvp_partner_invite_allowed(text, uuid, text, text) TO anon, authenticated;

-- Companions + partner. A {"partner": true} entry is only kept when the couple allowed it for this guest.
-- A person whose name already exists (exact) is linked/flagged instead of duplicated; a named partner is
-- flagged against the partner card the couple prepared (e.g. "Femme de Frank") so they can merge it.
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

    -- Already linked to this guest (earlier merge): just refresh it.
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

    -- Someone with exactly this name is already in the list: flag it for a merge.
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
  END LOOP;
END;
$function$;

-- Merge keeps the RSVP; when the source is a companion (e.g. the partner named by the guest) its
-- name replaces the placeholder ("Femme de Frank") and the link to the inviting guest is kept.
CREATE OR REPLACE FUNCTION public.guests_merge(_source_id uuid, _target_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _wid uuid; _src public.guests; _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'auth required'; END IF;
  SELECT * INTO _src FROM public.guests WHERE id = _source_id;
  IF _src.id IS NULL THEN RAISE EXCEPTION 'source not found'; END IF;
  _wid := _src.wedding_id;
  IF NOT public.is_wedding_member(_wid, _uid) THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.guests g WHERE g.id = _target_id AND g.wedding_id = _wid) THEN
    RAISE EXCEPTION 'target not in wedding';
  END IF;
  UPDATE public.guests SET
    first_name     = CASE WHEN _src.is_plus_one THEN _src.first_name ELSE first_name END,
    last_name      = CASE WHEN _src.is_plus_one THEN coalesce(_src.last_name, last_name) ELSE last_name END,
    invited_by_id  = coalesce(invited_by_id, CASE WHEN _src.invited_by_id <> _target_id THEN _src.invited_by_id END),
    relation       = coalesce(_src.relation, relation),
    partner_guest_id = coalesce(partner_guest_id, CASE WHEN _src.partner_guest_id <> _target_id THEN _src.partner_guest_id END),
    side           = coalesce(side, _src.side),
    email          = COALESCE(_src.email, email),
    phone          = COALESCE(_src.phone, phone),
    rsvp_status    = COALESCE(_src.rsvp_status, rsvp_status),
    guest_count    = COALESCE(_src.guest_count, guest_count),
    starter_choice = COALESCE(_src.starter_choice, starter_choice),
    main_choice    = COALESCE(_src.main_choice, main_choice),
    dessert_choice = COALESCE(_src.dessert_choice, dessert_choice),
    dietary        = COALESCE(_src.dietary, dietary),
    message        = COALESCE(_src.message, message),
    rsvp_answers   = COALESCE(_src.rsvp_answers, rsvp_answers),
    rsvp_responded_at = COALESCE(_src.rsvp_responded_at, rsvp_responded_at),
    personal_code  = COALESCE(personal_code, _src.personal_code),
    needs_review = false, possible_match_id = NULL, duplicate_reason = NULL
  WHERE id = _target_id;
  -- The inviting guest now points to the merged partner card.
  IF _src.partner_guest_id IS NOT NULL AND _src.partner_guest_id <> _target_id THEN
    UPDATE public.guests SET partner_guest_id = _target_id WHERE id = _src.partner_guest_id AND wedding_id = _wid;
  END IF;
  -- Guests pointing to the removed card follow the merge.
  UPDATE public.guests SET invited_by_id = _target_id WHERE invited_by_id = _source_id AND id <> _target_id;
  UPDATE public.guests SET partner_guest_id = _target_id WHERE partner_guest_id = _source_id AND id <> _target_id;
  DELETE FROM public.guests WHERE id = _source_id;
END;
$function$;