ALTER TABLE public.platform_config ADD COLUMN IF NOT EXISTS welcome_video_enabled boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.get_public_config()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'welcome_video_enabled',
    COALESCE((SELECT welcome_video_enabled FROM public.platform_config LIMIT 1), true)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_public_config() TO anon, authenticated;