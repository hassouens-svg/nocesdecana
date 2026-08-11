CREATE TABLE public.site_visits (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id text NOT NULL,
  path text NOT NULL,
  referrer text,
  user_agent text,
  duration_seconds numeric,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX site_visits_created_at_idx ON public.site_visits (created_at DESC);
CREATE INDEX site_visits_session_idx ON public.site_visits (session_id);

GRANT INSERT ON public.site_visits TO anon;
GRANT INSERT, SELECT ON public.site_visits TO authenticated;
GRANT ALL ON public.site_visits TO service_role;

ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can log a visit"
ON public.site_visits FOR INSERT TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Admins can read visits"
ON public.site_visits FOR SELECT TO authenticated
USING (public.is_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.site_visit_ping(_id uuid, _duration numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.site_visits
  SET duration_seconds = GREATEST(0, LEAST(COALESCE(_duration, 0), 86400)),
      updated_at = now()
  WHERE id = _id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_site_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL OR NOT public.is_admin(_uid) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  RETURN (
    WITH scoped AS (
      SELECT * FROM public.site_visits
      WHERE path NOT LIKE '/admin%' AND path NOT LIKE '/dashboard%'
    ),
    daily AS (
      SELECT to_char(day::date, 'YYYY-MM-DD') AS d,
             (SELECT count(*) FROM scoped s WHERE s.created_at::date = day::date) AS n
      FROM generate_series((now() - interval '29 days')::date, now()::date, interval '1 day') AS day
    ),
    monthly AS (
      SELECT to_char(m, 'YYYY-MM') AS m,
             (SELECT count(*) FROM scoped s WHERE date_trunc('month', s.created_at) = m) AS n
      FROM generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') AS m
    ),
    top_pages AS (
      SELECT path, count(*) AS n, COALESCE(round(avg(duration_seconds) FILTER (WHERE duration_seconds > 0)), 0) AS avg_dur
      FROM scoped GROUP BY path ORDER BY n DESC LIMIT 12
    )
    SELECT jsonb_build_object(
      'total', (SELECT count(*) FROM scoped),
      'today', (SELECT count(*) FROM scoped WHERE created_at >= date_trunc('day', now())),
      'week', (SELECT count(*) FROM scoped WHERE created_at >= now() - interval '7 days'),
      'month', (SELECT count(*) FROM scoped WHERE created_at >= now() - interval '30 days'),
      'unique_sessions', (SELECT count(DISTINCT session_id) FROM scoped),
      'avg_duration', (SELECT COALESCE(round(avg(duration_seconds) FILTER (WHERE duration_seconds > 0)), 0) FROM scoped),
      'daily', COALESCE((SELECT jsonb_agg(jsonb_build_object('d', d, 'n', n) ORDER BY d) FROM daily), '[]'::jsonb),
      'monthly', COALESCE((SELECT jsonb_agg(jsonb_build_object('m', m, 'n', n) ORDER BY m) FROM monthly), '[]'::jsonb),
      'top_pages', COALESCE((SELECT jsonb_agg(jsonb_build_object('path', path, 'n', n, 'avg_dur', avg_dur)) FROM (SELECT * FROM top_pages) t), '[]'::jsonb)
    )
  );
END;
$$;