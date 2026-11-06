ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS invitation_template text,
  ADD COLUMN IF NOT EXISTS invitation_theme jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS invitation_quote text,
  ADD COLUMN IF NOT EXISTS invitation_gallery text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'Europe/Paris';

CREATE OR REPLACE FUNCTION public.invitation_guest_by_token(_slug text, _token text)
RETURNS TABLE(id uuid, first_name text, last_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT g.id, g.first_name, g.last_name
  FROM public.guests g
  JOIN public.weddings w ON w.id = g.wedding_id
  WHERE w.slug = _slug AND w.is_suspended = false
    AND _token IS NOT NULL AND length(_token) >= 8
    AND g.access_token = _token
  LIMIT 1
$$;
GRANT EXECUTE ON FUNCTION public.invitation_guest_by_token(text, text) TO anon, authenticated;