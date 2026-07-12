
ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS rsvp_children_message text,
  ADD COLUMN IF NOT EXISTS rsvp_children_message_visible boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS rsvp_companions_message text,
  ADD COLUMN IF NOT EXISTS rsvp_companions_message_visible boolean NOT NULL DEFAULT false;

ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS relation text;

CREATE OR REPLACE FUNCTION public.rsvp_add_plus_ones(_wedding_id uuid, _inviter_id uuid, _people jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _p jsonb;
  _fn text;
  _ln text;
  _rel text;
BEGIN
  IF _wedding_id IS NULL OR _inviter_id IS NULL THEN
    RAISE EXCEPTION 'wedding_id and inviter_id required';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.guests
    WHERE id = _inviter_id AND wedding_id = _wedding_id
  ) THEN
    RAISE EXCEPTION 'inviter not in this wedding';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.weddings w
    WHERE w.id = _wedding_id AND COALESCE(w.is_suspended, false) = false
  ) THEN
    RAISE EXCEPTION 'wedding unavailable';
  END IF;

  IF _people IS NULL OR jsonb_typeof(_people) <> 'array' THEN
    RETURN;
  END IF;

  DELETE FROM public.guests
  WHERE invited_by_id = _inviter_id AND is_plus_one = true;

  FOR _p IN SELECT * FROM jsonb_array_elements(_people) LOOP
    _fn := trim(coalesce(_p->>'first_name', ''));
    _ln := trim(coalesce(_p->>'last_name', ''));
    _rel := NULLIF(trim(coalesce(_p->>'relation', '')), '');
    IF length(_fn) = 0 AND length(_ln) = 0 THEN
      CONTINUE;
    END IF;
    IF length(_fn) > 100 OR length(_ln) > 100 OR length(coalesce(_rel,'')) > 50 THEN
      RAISE EXCEPTION 'field too long';
    END IF;

    INSERT INTO public.guests (
      wedding_id, first_name, last_name,
      rsvp_status, guest_count,
      is_plus_one, invited_by_id,
      side, rsvp_responded_at, relation
    )
    SELECT
      _wedding_id,
      COALESCE(NULLIF(_fn, ''), 'Invité'),
      NULLIF(_ln, ''),
      'yes', 1,
      true, _inviter_id,
      g.side, now(), _rel
    FROM public.guests g
    WHERE g.id = _inviter_id;
  END LOOP;
END;
$function$;
