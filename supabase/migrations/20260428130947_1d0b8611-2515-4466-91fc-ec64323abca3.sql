
-- MOODBOARD
CREATE TABLE public.moodboard_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL,
  category text NOT NULL DEFAULT 'ambiance',
  image_url text NOT NULL,
  note text,
  liked_by_p1 boolean NOT NULL DEFAULT false,
  liked_by_p2 boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.moodboard_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages moodboard" ON public.moodboard_items FOR ALL
USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = moodboard_items.wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM weddings w WHERE w.id = moodboard_items.wedding_id AND w.user_id = auth.uid()));

-- JOURNAL
CREATE TABLE public.journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL,
  author text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages journal" ON public.journal_entries FOR ALL
USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = journal_entries.wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM weddings w WHERE w.id = journal_entries.wedding_id AND w.user_id = auth.uid()));

-- GIFTS
CREATE TABLE public.gift_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  price numeric DEFAULT 0,
  image_url text,
  external_url text,
  reserved_by_name text,
  reserved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.gift_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages gifts" ON public.gift_items FOR ALL
USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = gift_items.wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM weddings w WHERE w.id = gift_items.wedding_id AND w.user_id = auth.uid()));
CREATE POLICY "Public can view gifts" ON public.gift_items FOR SELECT USING (true);
CREATE POLICY "Public can reserve gift" ON public.gift_items FOR UPDATE USING (reserved_by_name IS NULL) WITH CHECK (true);

-- CAGNOTTE
CREATE TABLE public.cagnotte (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL UNIQUE,
  title text NOT NULL DEFAULT 'Notre voyage de noces',
  description text,
  goal_amount numeric DEFAULT 0,
  current_amount numeric DEFAULT 0,
  payment_url text,
  iban text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.cagnotte ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages cagnotte" ON public.cagnotte FOR ALL
USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = cagnotte.wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM weddings w WHERE w.id = cagnotte.wedding_id AND w.user_id = auth.uid()));
CREATE POLICY "Public can view cagnotte" ON public.cagnotte FOR SELECT USING (true);

-- ENVELOPE
CREATE TABLE public.envelope_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL,
  style text NOT NULL DEFAULT 'ivory-gold',
  message text,
  token text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text,'-',''),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.envelope_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages envelope" ON public.envelope_invites FOR ALL
USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = envelope_invites.wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM weddings w WHERE w.id = envelope_invites.wedding_id AND w.user_id = auth.uid()));
CREATE POLICY "Public can view envelope by token" ON public.envelope_invites FOR SELECT USING (true);

-- PLAN TABLES
CREATE TABLE public.plan_tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL,
  name text NOT NULL,
  shape text NOT NULL DEFAULT 'round',
  capacity int NOT NULL DEFAULT 8,
  position_x int DEFAULT 100,
  position_y int DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.plan_tables ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages plan_tables" ON public.plan_tables FOR ALL
USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = plan_tables.wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM weddings w WHERE w.id = plan_tables.wedding_id AND w.user_id = auth.uid()));

-- ACTIVITIES
CREATE TABLE public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL,
  type text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner views activities" ON public.activities FOR SELECT
USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = activities.wedding_id AND w.user_id = auth.uid()));
CREATE POLICY "Public can insert activity" ON public.activities FOR INSERT WITH CHECK (true);

-- Storage bucket for moodboard / gifts / contracts
INSERT INTO storage.buckets (id, name, public) VALUES ('moodboard', 'moodboard', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('contracts', 'contracts', false) ON CONFLICT DO NOTHING;

CREATE POLICY "Public read moodboard" ON storage.objects FOR SELECT USING (bucket_id = 'moodboard');
CREATE POLICY "Authenticated upload moodboard" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'moodboard' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated delete own moodboard" ON storage.objects FOR DELETE USING (bucket_id = 'moodboard' AND auth.uid() IS NOT NULL);

CREATE POLICY "Owner read contracts" ON storage.objects FOR SELECT USING (bucket_id = 'contracts' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Owner upload contracts" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'contracts' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Owner delete contracts" ON storage.objects FOR DELETE USING (bucket_id = 'contracts' AND auth.uid()::text = (storage.foldername(name))[1]);
