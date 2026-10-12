ALTER TABLE public.gallery_photos ADD COLUMN IF NOT EXISTS view_count integer NOT NULL DEFAULT 0;

CREATE TABLE public.souvenir_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  photo_id uuid NOT NULL REFERENCES public.gallery_photos(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, DELETE ON public.souvenir_comments TO authenticated;
GRANT ALL ON public.souvenir_comments TO service_role;
ALTER TABLE public.souvenir_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage comments" ON public.souvenir_comments FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.gallery_photos gp JOIN public.weddings w ON w.id = gp.wedding_id
  WHERE gp.id = photo_id AND (w.user_id = auth.uid() OR w.planner_id = auth.uid() OR public.is_admin(auth.uid()))));

CREATE OR REPLACE FUNCTION public.souvenir_is_public(_photo_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.gallery_photos gp JOIN public.weddings w ON w.id = gp.wedding_id
    WHERE gp.id = _photo_id AND gp.is_approved AND COALESCE(w.souvenirs_public,false) AND NOT COALESCE(w.is_suspended,false));
$$;

CREATE OR REPLACE FUNCTION public.souvenir_add_view(_photo_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF public.souvenir_is_public(_photo_id) THEN
    UPDATE public.gallery_photos SET view_count = view_count + 1 WHERE id = _photo_id;
  END IF;
END; $$;

CREATE OR REPLACE FUNCTION public.souvenir_add_comment(_photo_id uuid, _name text, _content text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.souvenir_is_public(_photo_id) THEN RAISE EXCEPTION 'not public'; END IF;
  IF length(trim(coalesce(_name,''))) = 0 OR length(trim(coalesce(_content,''))) = 0 THEN RAISE EXCEPTION 'required'; END IF;
  IF length(_name) > 60 OR length(_content) > 500 THEN RAISE EXCEPTION 'too long'; END IF;
  INSERT INTO public.souvenir_comments (photo_id, author_name, content) VALUES (_photo_id, trim(_name), trim(_content));
END; $$;

CREATE OR REPLACE FUNCTION public.souvenir_get_comments(_photo_id uuid)
RETURNS TABLE(id uuid, author_name text, content text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT c.id, c.author_name, c.content, c.created_at FROM public.souvenir_comments c
  WHERE c.photo_id = _photo_id AND public.souvenir_is_public(_photo_id) ORDER BY c.created_at;
$$;

DROP FUNCTION IF EXISTS public.get_public_souvenir_feed(text, integer);
CREATE FUNCTION public.get_public_souvenir_feed(_slug text, _limit integer DEFAULT 100)
RETURNS TABLE(id uuid, media_type text, storage_path text, caption text, uploader_name text, uploaded_at timestamptz, duration_seconds numeric, view_count integer, comment_count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT gp.id, gp.media_type, gp.storage_path, gp.caption, gp.uploader_name, gp.uploaded_at, gp.duration_seconds, gp.view_count,
    (SELECT count(*) FROM public.souvenir_comments c WHERE c.photo_id = gp.id)
  FROM public.gallery_photos gp JOIN public.weddings w ON w.id = gp.wedding_id
  WHERE w.slug = _slug AND COALESCE(w.souvenirs_public,false) AND NOT COALESCE(w.is_suspended,false) AND gp.is_approved
  ORDER BY gp.uploaded_at DESC LIMIT LEAST(GREATEST(_limit,1),500);
$$;
GRANT EXECUTE ON FUNCTION public.get_public_souvenir_feed(text, integer) TO anon, authenticated;