
-- 1) ACTIVITIES: drop anonymous insert policy (no client code uses it; only the owner needs to write)
DROP POLICY IF EXISTS "Public can insert activity for existing wedding" ON public.activities;

-- 2) CAGNOTTE: revoke iban column access from anonymous users
REVOKE SELECT (iban) ON public.cagnotte FROM anon;

-- 3) GIFT_ITEMS: tighten public reservation policy
--    Only allow reserving (setting reserved_by_name from null to not-null).
--    The existing immutable-fields trigger still enforces field-level rules.
DROP POLICY IF EXISTS "Public can reserve gift" ON public.gift_items;
CREATE POLICY "Public can reserve gift"
ON public.gift_items
FOR UPDATE
TO anon, authenticated
USING (
  reserved_by_name IS NULL
  AND EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = gift_items.wedding_id AND w.is_suspended = false)
)
WITH CHECK (
  reserved_by_name IS NOT NULL
  AND EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = gift_items.wedding_id AND w.is_suspended = false)
);

-- 4) WEDDINGS: revoke sensitive columns from anonymous SELECT
REVOKE SELECT (email, user_id, checkin_token, page_password) ON public.weddings FROM anon;

-- 5) GUESTS: replace the over-broad public UPDATE/INSERT policies with a SECURITY DEFINER RPC.
DROP POLICY IF EXISTS "Public can update own RSVP" ON public.guests;
DROP POLICY IF EXISTS "Public can submit RSVP" ON public.guests;

CREATE OR REPLACE FUNCTION public.rsvp_upsert_guest(
  _wedding_id uuid,
  _existing_id uuid,
  _first_name text,
  _last_name text,
  _email text,
  _phone text,
  _rsvp_status text,
  _guest_count integer,
  _starter_choice text,
  _main_choice text,
  _dessert_choice text,
  _dietary text[],
  _message text,
  _rsvp_answers jsonb
)
RETURNS TABLE(id uuid, personal_code text, table_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _id uuid;
  _code text;
  _table uuid;
BEGIN
  -- Basic input validation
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
      first_name = _first_name,
      last_name = _last_name,
      email = _email,
      phone = _phone,
      rsvp_status = COALESCE(_rsvp_status, rsvp_status),
      guest_count = COALESCE(_guest_count, guest_count),
      starter_choice = _starter_choice,
      main_choice = _main_choice,
      dessert_choice = _dessert_choice,
      dietary = _dietary,
      message = _message,
      rsvp_answers = _rsvp_answers,
      rsvp_responded_at = now()
    WHERE public.guests.id = _existing_id;
    _id := _existing_id;
  ELSE
    INSERT INTO public.guests (
      wedding_id, first_name, last_name, email, phone,
      rsvp_status, guest_count, starter_choice, main_choice, dessert_choice,
      dietary, message, rsvp_answers, rsvp_responded_at
    )
    VALUES (
      _wedding_id, _first_name, _last_name, _email, _phone,
      _rsvp_status, _guest_count, _starter_choice, _main_choice, _dessert_choice,
      _dietary, _message, _rsvp_answers, now()
    )
    RETURNING public.guests.id INTO _id;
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
$$;

REVOKE ALL ON FUNCTION public.rsvp_upsert_guest(uuid,uuid,text,text,text,text,text,integer,text,text,text,text[],text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rsvp_upsert_guest(uuid,uuid,text,text,text,text,text,integer,text,text,text,text[],text,jsonb) TO anon, authenticated;

-- Allow the RSVP page to look up an existing guest id by name only (anon SELECT already exists? check). Keep current SELECT policies untouched.
