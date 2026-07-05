
ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS needs_review boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS possible_match_id uuid REFERENCES public.guests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS duplicate_reason text;

CREATE INDEX IF NOT EXISTS idx_guests_needs_review ON public.guests(wedding_id) WHERE needs_review = true;

-- Update the RSVP RPC to detect probable duplicates when no existing id is passed
CREATE OR REPLACE FUNCTION public.rsvp_upsert_guest(
  _wedding_id uuid, _existing_id uuid,
  _first_name text, _last_name text, _email text, _phone text,
  _rsvp_status text, _guest_count integer,
  _starter_choice text, _main_choice text, _dessert_choice text,
  _dietary text[], _message text, _rsvp_answers jsonb
)
RETURNS TABLE(id uuid, personal_code text, table_id uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $function$
DECLARE
  _id uuid;
  _code text;
  _table uuid;
  _match uuid;
  _reason text;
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
    -- Level 1: exact match on (first + last) — auto-link
    SELECT g.id INTO _match FROM public.guests g
    WHERE g.wedding_id = _wedding_id
      AND lower(trim(coalesce(g.first_name,''))) = lower(trim(_first_name))
      AND lower(trim(coalesce(g.last_name,'')))  = lower(trim(_last_name))
    LIMIT 1;

    IF _match IS NOT NULL THEN
      UPDATE public.guests SET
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
      -- Level 2: probable duplicate — same last name (different first) OR same first name (different last)
      SELECT g.id, CASE
          WHEN lower(trim(coalesce(g.last_name,''))) = lower(trim(_last_name))
            AND lower(trim(coalesce(g.first_name,''))) <> lower(trim(_first_name))
          THEN 'same_last_name'
          WHEN lower(trim(coalesce(g.first_name,''))) = lower(trim(_first_name))
            AND lower(trim(coalesce(g.last_name,''))) <> lower(trim(_last_name))
          THEN 'same_first_name'
          ELSE NULL
        END
      INTO _match, _reason
      FROM public.guests g
      WHERE g.wedding_id = _wedding_id
        AND (
          lower(trim(coalesce(g.last_name,''))) = lower(trim(_last_name))
          OR lower(trim(coalesce(g.first_name,''))) = lower(trim(_first_name))
        )
      ORDER BY
        CASE WHEN lower(trim(coalesce(g.last_name,''))) = lower(trim(_last_name)) THEN 0 ELSE 1 END,
        g.created_at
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

-- Merge a duplicate RSVP into an existing guest (owner-only)
CREATE OR REPLACE FUNCTION public.guests_merge(_source_id uuid, _target_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE _wid uuid; _src public.guests; _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'auth required'; END IF;
  SELECT * INTO _src FROM public.guests WHERE id = _source_id;
  IF _src.id IS NULL THEN RAISE EXCEPTION 'source not found'; END IF;
  _wid := _src.wedding_id;

  IF NOT EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = _wid AND w.user_id = _uid) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.guests g WHERE g.id = _target_id AND g.wedding_id = _wid) THEN
    RAISE EXCEPTION 'target not in wedding';
  END IF;

  UPDATE public.guests SET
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

  DELETE FROM public.guests WHERE id = _source_id;
END;
$$;

-- Clear the review flag (keep the RSVP as a separate guest)
CREATE OR REPLACE FUNCTION public.guests_clear_review(_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'auth required'; END IF;
  UPDATE public.guests g SET needs_review = false, possible_match_id = NULL, duplicate_reason = NULL
  WHERE g.id = _id
    AND EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = g.wedding_id AND w.user_id = _uid);
END;
$$;
