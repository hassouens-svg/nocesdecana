
CREATE OR REPLACE FUNCTION public.rsvp_norm(_s text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT regexp_replace(
    lower(translate(coalesce(_s,''),
      'ÀÁÂÃÄÅàáâãäåÇçÈÉÊËèéêëÌÍÎÏìíîïÑñÒÓÔÕÖØòóôõöøÙÚÛÜùúûüÝýÿ',
      'AAAAAAaaaaaaCcEEEEeeeeIIIIiiiiNnOOOOOOooooooUUUUuuuuYyy')),
    '[^a-z0-9]', '', 'g'
  )
$$;

CREATE OR REPLACE FUNCTION public.rsvp_upsert_guest(
  _wedding_id uuid, _existing_id uuid, _first_name text, _last_name text,
  _email text, _phone text, _rsvp_status text, _guest_count integer,
  _starter_choice text, _main_choice text, _dessert_choice text,
  _dietary text[], _message text, _rsvp_answers jsonb
)
RETURNS TABLE(id uuid, personal_code text, table_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
    -- Level 1: normalized full-name match (accents/spaces/case-insensitive, order-insensitive,
    -- and tolerant of "Roland Kamgue" being stored as first_name only).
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
      -- Level 2: probable duplicate (normalized): same last name OR same first name only.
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
      _code := 'NDC-' || upper(substr(md5(random()::text || _id::text), 1, 6));
      UPDATE public.guests SET personal_code = _code WHERE public.guests.id = _id;
    END IF;
  END IF;

  RETURN QUERY SELECT _id, _code, _table;
END;
$function$;
