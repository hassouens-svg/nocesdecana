CREATE OR REPLACE FUNCTION public.guests_merge(_source_id uuid, _target_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _wid uuid; _src public.guests; _uid uuid := auth.uid(); _by uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'auth required'; END IF;
  IF _source_id = _target_id THEN RAISE EXCEPTION 'same guest'; END IF;
  SELECT * INTO _src FROM public.guests WHERE id = _source_id;
  IF _src.id IS NULL THEN RAISE EXCEPTION 'source not found'; END IF;
  _wid := _src.wedding_id;
  IF NOT public.is_wedding_member(_wid, _uid) THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.guests g WHERE g.id = _target_id AND g.wedding_id = _wid) THEN
    RAISE EXCEPTION 'target not in wedding';
  END IF;
  _by := coalesce(_src.answered_by_id, CASE WHEN _src.is_plus_one THEN _src.invited_by_id END);
  IF _by = _target_id THEN _by := NULL; END IF;
  -- The personal code is unique: free it on the card being removed before giving it to the kept card.
  UPDATE public.guests SET personal_code = NULL WHERE id = _source_id;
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
    answered_by_id = CASE WHEN _src.rsvp_status IS NOT NULL THEN _by ELSE answered_by_id END,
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
  IF _src.partner_guest_id IS NOT NULL AND _src.partner_guest_id <> _target_id THEN
    UPDATE public.guests SET partner_guest_id = _target_id WHERE id = _src.partner_guest_id AND wedding_id = _wid;
  END IF;
  UPDATE public.guests SET invited_by_id = _target_id WHERE invited_by_id = _source_id AND id <> _target_id;
  UPDATE public.guests SET partner_guest_id = _target_id WHERE partner_guest_id = _source_id AND id <> _target_id;
  UPDATE public.guests SET answered_by_id = _target_id WHERE answered_by_id = _source_id AND id <> _target_id;
  DELETE FROM public.guests WHERE id = _source_id;
END;
$function$;