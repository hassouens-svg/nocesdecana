-- A personal code no other guest has (codes are unique across all weddings).
CREATE OR REPLACE FUNCTION public.rsvp_new_personal_code()
RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _c text;
BEGIN
  LOOP
    _c := 'NDC-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.guests WHERE personal_code = _c);
  END LOOP;
  RETURN _c;
END $$;
REVOKE ALL ON FUNCTION public.rsvp_new_personal_code() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.rsvp_upsert_guest(_wedding_id uuid, _existing_id uuid, _first_name text, _last_name text, _email text, _phone text, _rsvp_status text, _guest_count integer, _starter_choice text, _main_choice text, _dessert_choice text, _dietary text[], _message text, _rsvp_answers jsonb)
 RETURNS TABLE(id uuid, personal_code text, table_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _id uuid; _code text; _table uuid; _match uuid; _reason text;
  _nf text; _nl text; _nfull text; _nswap text;
BEGIN
  IF _wedding_id IS NULL THEN RAISE EXCEPTION 'wedding_id required'; END IF;
  IF _first_name IS NULL OR length(trim(_first_name)) = 0 THEN RAISE EXCEPTION 'first_name required'; END IF;
  IF _last_name  IS NULL OR length(trim(_last_name))  = 0 THEN RAISE EXCEPTION 'last_name required'; END IF;
  IF length(coalesce(_first_name,'')) > 100 OR length(coalesce(_last_name,'')) > 100
     OR length(coalesce(_email,'')) > 255 OR length(coalesce(_phone,'')) > 50
     OR length(coalesce(_message,'')) > 2000 THEN
    RAISE EXCEPTION 'field too long';
  END IF;
  IF _rsvp_status IS NOT NULL AND _rsvp_status NOT IN ('yes','no','maybe','pending') THEN
    RAISE EXCEPTION 'invalid rsvp_status';
  END IF;
  IF _guest_count IS NOT NULL AND (_guest_count < 0 OR _guest_count > 20) THEN
    RAISE EXCEPTION 'invalid guest_count';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = _wedding_id AND w.is_suspended = false) THEN
    RAISE EXCEPTION 'wedding unavailable';
  END IF;

  _nf := public.rsvp_norm(_first_name);
  _nl := public.rsvp_norm(_last_name);
  _nfull := _nf || _nl;
  _nswap := _nl || _nf;

  IF _existing_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.guests g WHERE g.id = _existing_id AND g.wedding_id = _wedding_id) THEN
      RAISE EXCEPTION 'guest not in this wedding';
    END IF;
    UPDATE public.guests SET
      first_name = _first_name, last_name = _last_name,
      email = _email, phone = _phone,
      rsvp_status = COALESCE(_rsvp_status, rsvp_status),
      guest_count = COALESCE(_guest_count, guest_count),
      starter_choice = _starter_choice, main_choice = _main_choice, dessert_choice = _dessert_choice,
      dietary = _dietary, message = _message, rsvp_answers = _rsvp_answers,
      rsvp_responded_at = now(),
      needs_review = false, possible_match_id = NULL, duplicate_reason = NULL
    WHERE public.guests.id = _existing_id;
    _id := _existing_id;
  ELSE
    SELECT g.id INTO _match FROM public.guests g
    WHERE g.wedding_id = _wedding_id
      AND (
        (public.rsvp_norm(g.first_name) || public.rsvp_norm(g.last_name)) IN (_nfull, _nswap)
      )
    LIMIT 1;

    IF _match IS NOT NULL THEN
      UPDATE public.guests SET
        first_name = _first_name, last_name = _last_name,
        email = COALESCE(_email, email), phone = COALESCE(_phone, phone),
        rsvp_status = COALESCE(_rsvp_status, rsvp_status),
        guest_count = COALESCE(_guest_count, guest_count),
        starter_choice = _starter_choice, main_choice = _main_choice, dessert_choice = _dessert_choice,
        dietary = _dietary, message = _message, rsvp_answers = _rsvp_answers,
        rsvp_responded_at = now(),
        needs_review = false, possible_match_id = NULL, duplicate_reason = NULL
      WHERE public.guests.id = _match;
      _id := _match;
    ELSE
      SELECT g.id, CASE
          WHEN public.rsvp_norm(g.last_name) = _nl AND public.rsvp_norm(g.first_name) <> _nf THEN 'same_last_name'
          WHEN public.rsvp_norm(g.first_name) = _nf AND public.rsvp_norm(g.last_name) <> _nl THEN 'same_first_name'
          ELSE NULL
        END
      INTO _match, _reason
      FROM public.guests g
      WHERE g.wedding_id = _wedding_id
        AND (public.rsvp_norm(g.last_name) = _nl OR public.rsvp_norm(g.first_name) = _nf)
        AND _nl <> '' AND _nf <> ''
      ORDER BY CASE WHEN public.rsvp_norm(g.last_name) = _nl THEN 0 ELSE 1 END, g.created_at
      LIMIT 1;

      INSERT INTO public.guests (
        wedding_id, first_name, last_name, email, phone,
        rsvp_status, guest_count, starter_choice, main_choice, dessert_choice,
        dietary, message, rsvp_answers, rsvp_responded_at,
        needs_review, possible_match_id, duplicate_reason
      )
      VALUES (
        _wedding_id, _first_name, _last_name, _email, _phone,
        _rsvp_status, _guest_count, _starter_choice, _main_choice, _dessert_choice,
        _dietary, _message, _rsvp_answers, now(),
        _match IS NOT NULL, _match, _reason
      )
      RETURNING public.guests.id INTO _id;
    END IF;
  END IF;

  IF _rsvp_status = 'yes' THEN
    SELECT g.personal_code, g.table_id INTO _code, _table FROM public.guests g WHERE g.id = _id;
    IF _code IS NULL OR _code = '' THEN
      _code := public.rsvp_new_personal_code();
      UPDATE public.guests SET personal_code = _code WHERE public.guests.id = _id;
    END IF;
  END IF;

  RETURN QUERY SELECT _id, _code, _table;
END;
$function$;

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
      UPDATE public.guests SET personal_code = public.rsvp_new_personal_code() WHERE id = _pid;
    END IF;
  END IF;
  RETURN _pid;
END;
$function$;