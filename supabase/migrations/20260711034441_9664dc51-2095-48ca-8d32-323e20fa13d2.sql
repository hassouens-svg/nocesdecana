
-- 1) Update rsvp_get_roster to include already_registered flag
DROP FUNCTION IF EXISTS public.rsvp_get_roster(text);
CREATE OR REPLACE FUNCTION public.rsvp_get_roster(_slug text)
RETURNS TABLE(id uuid, first_name text, last_name text, already_registered boolean)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    r.id,
    r.first_name,
    r.last_name,
    EXISTS (
      SELECT 1
      FROM public.guests g
      WHERE g.wedding_id = r.wedding_id
        AND g.rsvp_status IN ('yes','no','maybe')
        AND (
          g.id = r.matched_guest_id
          OR (
            lower(regexp_replace(coalesce(g.first_name,'') || coalesce(g.last_name,''), '[^A-Za-z0-9]', '', 'g'))
            = lower(regexp_replace(coalesce(r.first_name,'') || coalesce(r.last_name,''), '[^A-Za-z0-9]', '', 'g'))
          )
        )
    ) AS already_registered
  FROM public.guest_roster r
  JOIN public.weddings w ON w.id = r.wedding_id
  WHERE w.slug = _slug AND COALESCE(w.is_suspended, false) = false
  ORDER BY r.first_name, r.last_name
$$;

-- 2) Public read of a guest summary for the confirmation page + PDF (limited fields only)
CREATE OR REPLACE FUNCTION public.rsvp_get_guest_summary(_guest_id uuid, _slug text)
RETURNS TABLE(
  id uuid,
  first_name text,
  last_name text,
  guest_count integer,
  starter_choice text,
  main_choice text,
  dessert_choice text,
  rsvp_status text,
  personal_code text,
  table_name text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    g.id, g.first_name, g.last_name, g.guest_count,
    g.starter_choice, g.main_choice, g.dessert_choice,
    g.rsvp_status, g.personal_code, t.name AS table_name
  FROM public.guests g
  JOIN public.weddings w ON w.id = g.wedding_id
  LEFT JOIN public.plan_tables t ON t.id = g.table_id
  WHERE g.id = _guest_id
    AND w.slug = _slug
    AND COALESCE(w.is_suspended, false) = false
$$;

GRANT EXECUTE ON FUNCTION public.rsvp_get_roster(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rsvp_get_guest_summary(uuid, text) TO anon, authenticated;
