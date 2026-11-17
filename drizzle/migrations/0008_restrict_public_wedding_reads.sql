-- ===== Weddings =====
DROP POLICY IF EXISTS "Public can view weddings by slug" ON public.weddings;
CREATE POLICY "Owner or planner can view wedding" ON public.weddings
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR auth.uid() = planner_id);

CREATE OR REPLACE FUNCTION public.get_public_wedding(_slug text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT to_jsonb(w) - ARRAY['page_password','checkin_token','email','planner_id','client_label','notify_rsvp','notify_photo','notify_tasks','demo_expires_at']
  FROM public.weddings w WHERE w.slug = _slug LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.wedding_slug_taken(_slug text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.weddings WHERE slug = _slug);
$$;

CREATE OR REPLACE FUNCTION public.wedding_is_active(_wedding_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.weddings WHERE id = _wedding_id AND COALESCE(is_suspended,false) = false);
$$;

DROP POLICY IF EXISTS "Public can reserve gift" ON public.gift_items;
CREATE POLICY "Public can reserve gift" ON public.gift_items
  FOR UPDATE TO anon, authenticated
  USING (reserved_by_name IS NULL AND public.wedding_is_active(wedding_id))
  WITH CHECK (reserved_by_name IS NOT NULL AND public.wedding_is_active(wedding_id));

-- ===== Menus =====
DROP POLICY IF EXISTS "Public can view menus" ON public.menus;
CREATE OR REPLACE FUNCTION public.get_public_menus(_wedding_id uuid)
RETURNS SETOF public.menus LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT m.* FROM public.menus m WHERE m.wedding_id = _wedding_id AND public.wedding_is_active(_wedding_id);
$$;

-- ===== Moodboard =====
DROP POLICY IF EXISTS "Public can view moodboard" ON public.moodboard_items;
CREATE OR REPLACE FUNCTION public.get_public_moodboard(_wedding_id uuid)
RETURNS TABLE(id uuid, image_url text, category text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT m.id, m.image_url, m.category FROM public.moodboard_items m
  WHERE m.wedding_id = _wedding_id AND public.wedding_is_active(_wedding_id)
  ORDER BY m.created_at DESC;
$$;

-- ===== Cagnotte =====
DROP POLICY IF EXISTS "Public can view cagnotte" ON public.cagnotte;
CREATE OR REPLACE FUNCTION public.get_public_cagnotte(_wedding_id uuid)
RETURNS SETOF public.cagnotte LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT c.* FROM public.cagnotte c WHERE c.wedding_id = _wedding_id AND public.wedding_is_active(_wedding_id) LIMIT 1;
$$;

-- ===== Envelope invites =====
DROP POLICY IF EXISTS "Public can view envelope by token" ON public.envelope_invites;
CREATE OR REPLACE FUNCTION public.get_public_envelope(_wedding_id uuid)
RETURNS TABLE(style text, message text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT e.style, e.message FROM public.envelope_invites e WHERE e.wedding_id = _wedding_id LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_envelope_invite_by_token(_token text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT jsonb_build_object(
    'id', e.id, 'wedding_id', e.wedding_id, 'style', e.style, 'message', e.message, 'created_at', e.created_at,
    'wedding', to_jsonb(w) - ARRAY['page_password','checkin_token','email','planner_id','client_label','notify_rsvp','notify_photo','notify_tasks','demo_expires_at']
  )
  FROM public.envelope_invites e JOIN public.weddings w ON w.id = e.wedding_id
  WHERE _token IS NOT NULL AND length(_token) >= 8 AND e.token = _token
  LIMIT 1;
$$;

-- ===== Platform config =====
DROP POLICY IF EXISTS "Public reads config" ON public.platform_config;
CREATE OR REPLACE FUNCTION public.get_public_config()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT jsonb_build_object(
    'welcome_video_enabled', COALESCE((SELECT welcome_video_enabled FROM public.platform_config LIMIT 1), true),
    'checklist_template_enabled', COALESCE((SELECT checklist_template_enabled FROM public.platform_config LIMIT 1), true)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_public_wedding(text), public.wedding_slug_taken(text), public.wedding_is_active(uuid),
  public.get_public_menus(uuid), public.get_public_moodboard(uuid), public.get_public_cagnotte(uuid),
  public.get_public_envelope(uuid), public.get_envelope_invite_by_token(text), public.get_public_config()
  TO anon, authenticated, service_role;

-- ===== Wedding music storage =====
DROP POLICY IF EXISTS "Wedding music public read" ON storage.objects;
CREATE POLICY "Wedding owner can read music" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'wedding-music' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));