
-- Restore checkin_token to anon (used by the RSVP confirmation page to display the personal check-in QR link)
GRANT SELECT (checkin_token) ON public.weddings TO anon;

-- Reveal "does this wedding require a password?" without exposing the password value
CREATE OR REPLACE FUNCTION public.wedding_requires_password(_slug text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(NULLIF(page_password, ''), NULL) IS NOT NULL
  FROM public.weddings
  WHERE slug = _slug
  LIMIT 1
$$;

-- Verify the password server-side and return only true/false
CREATE OR REPLACE FUNCTION public.wedding_check_password(_slug text, _password text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _stored text;
BEGIN
  SELECT page_password INTO _stored FROM public.weddings WHERE slug = _slug LIMIT 1;
  IF _stored IS NULL OR _stored = '' THEN
    RETURN true; -- no password required
  END IF;
  RETURN _password IS NOT NULL AND _password = _stored;
END;
$$;

REVOKE ALL ON FUNCTION public.wedding_requires_password(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.wedding_check_password(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.wedding_requires_password(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wedding_check_password(text, text) TO anon, authenticated;
