
CREATE OR REPLACE FUNCTION public.get_team_members_by_wedding_slug(_slug text)
RETURNS TABLE(
  id uuid,
  first_name text,
  last_name text,
  email text,
  share_token text,
  pole_id uuid,
  pole_name text,
  pole_color text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.id, m.first_name, m.last_name, m.email, m.share_token,
         m.pole_id, p.name, p.color
  FROM public.team_members m
  JOIN public.weddings w ON w.id = m.wedding_id
  LEFT JOIN public.team_poles p ON p.id = m.pole_id
  WHERE w.slug = _slug AND COALESCE(w.is_suspended, false) = false
  ORDER BY m.first_name, m.last_name;
$$;

CREATE OR REPLACE FUNCTION public.get_wedding_public_by_slug(_slug text)
RETURNS TABLE(id uuid, partner1_name text, partner2_name text, wedding_date date, slug text, primary_color text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT id, partner1_name, partner2_name, wedding_date, slug, primary_color
  FROM public.weddings WHERE slug = _slug AND COALESCE(is_suspended, false) = false LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_team_members_by_wedding_slug(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_wedding_public_by_slug(text) TO anon, authenticated;
