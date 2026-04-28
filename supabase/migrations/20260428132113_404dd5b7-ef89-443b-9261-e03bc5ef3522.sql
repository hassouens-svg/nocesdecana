
-- Ensure additive parts (idempotent)
ALTER TABLE public.guestbook_entries ADD COLUMN IF NOT EXISTS is_pinned boolean NOT NULL DEFAULT false;
ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false;
ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS notify_rsvp boolean NOT NULL DEFAULT true;
ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS notify_photo boolean NOT NULL DEFAULT true;
ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS notify_tasks boolean NOT NULL DEFAULT true;
ALTER TABLE public.gallery_photos ADD COLUMN IF NOT EXISTS ai_confidence text;
ALTER TABLE public.gallery_photos ADD COLUMN IF NOT EXISTS ai_description text;

CREATE TABLE IF NOT EXISTS public.platform_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  support_email text DEFAULT 'support@eternelle.app',
  cgu_text text DEFAULT '',
  privacy_text text DEFAULT '',
  signups_enabled boolean DEFAULT true,
  maintenance_mode boolean DEFAULT false,
  maintenance_message text DEFAULT '',
  plan_limits jsonb DEFAULT '{"free":50,"essentiel":150,"premium":500}'::jsonb,
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.platform_config ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='platform_config' AND policyname='Public reads config') THEN
    CREATE POLICY "Public reads config" ON public.platform_config FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='platform_config' AND policyname='Admins manage config') THEN
    CREATE POLICY "Admins manage config" ON public.platform_config FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='gallery_photos' AND policyname='Admins view all photos') THEN
    CREATE POLICY "Admins view all photos" ON public.gallery_photos FOR SELECT USING (public.is_admin(auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='tasks' AND policyname='Admins view all tasks') THEN
    CREATE POLICY "Admins view all tasks" ON public.tasks FOR SELECT USING (public.is_admin(auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='budget_items' AND policyname='Admins view all budget') THEN
    CREATE POLICY "Admins view all budget" ON public.budget_items FOR SELECT USING (public.is_admin(auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='guestbook_entries' AND policyname='Admins manage guestbook all') THEN
    CREATE POLICY "Admins manage guestbook all" ON public.guestbook_entries FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='admins' AND policyname='Admins insert admins') THEN
    CREATE POLICY "Admins insert admins" ON public.admins FOR INSERT WITH CHECK (public.is_admin(auth.uid()));
  END IF;
END $$;

INSERT INTO public.platform_config (id)
SELECT gen_random_uuid()
WHERE NOT EXISTS (SELECT 1 FROM public.platform_config);
