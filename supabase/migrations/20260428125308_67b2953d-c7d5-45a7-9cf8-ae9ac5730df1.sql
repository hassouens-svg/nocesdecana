-- WEDDINGS
CREATE TABLE public.weddings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slug text UNIQUE NOT NULL,
  partner1_name text NOT NULL,
  partner2_name text NOT NULL,
  email text NOT NULL,
  wedding_date date,
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free','essential','premium')),
  template_id text DEFAULT 'ivoire-sauge',
  primary_color text DEFAULT '#C9A96E',
  secondary_color text DEFAULT '#F5F1E8',
  font_pair text DEFAULT 'playfair-inter',
  page_password text,
  ceremony_location text,
  ceremony_address text,
  reception_location text,
  reception_address text,
  ceremony_time text,
  reception_time text,
  couple_photo_url text,
  welcome_message text,
  story_text text,
  rsvp_deadline date,
  donation_text text,
  donation_button_label text,
  donation_url text,
  sections_enabled jsonb DEFAULT '{"story":true,"details":true,"program":true,"gallery":true,"donation":false,"travel":true,"accommodations":true,"faq":true,"guestbook":true}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- GUESTS
CREATE TABLE public.guests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  first_name text NOT NULL,
  last_name text,
  email text,
  phone text,
  side text CHECK (side IN ('partner1','partner2')),
  group_type text CHECK (group_type IN ('famille','amis','collegues','autres')),
  rsvp_status text DEFAULT 'no_response' CHECK (rsvp_status IN ('confirmed','declined','pending','no_response')),
  guest_count int DEFAULT 1,
  starter_choice text,
  main_choice text,
  dessert_choice text,
  dietary text[] DEFAULT '{}',
  message text,
  table_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- TASKS
CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  due_date date,
  priority text DEFAULT 'medium' CHECK (priority IN ('high','medium','low')),
  status text DEFAULT 'todo' CHECK (status IN ('todo','in_progress','waiting','done')),
  assigned_to text CHECK (assigned_to IN ('partner1','partner2','vendor')),
  category text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- BUDGET ITEMS
CREATE TABLE public.budget_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  category text NOT NULL,
  vendor_name text,
  estimated_amount numeric DEFAULT 0,
  actual_amount numeric DEFAULT 0,
  payment_status text DEFAULT 'none' CHECK (payment_status IN ('none','deposit','balance','paid')),
  payment_due_date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- MENUS
CREATE TABLE public.menus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  moment text NOT NULL CHECK (moment IN ('dejeuner','cocktail','diner','brunch')),
  starters jsonb DEFAULT '[]'::jsonb,
  mains jsonb DEFAULT '[]'::jsonb,
  desserts jsonb DEFAULT '[]'::jsonb,
  dietary_options text[] DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- VENDORS
CREATE TABLE public.vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name text NOT NULL,
  service_type text,
  contact_email text,
  contact_phone text,
  contract_amount numeric DEFAULT 0,
  deposit_paid numeric DEFAULT 0,
  payment_due_date date,
  payment_status text,
  notes text,
  contract_url text,
  satisfaction int CHECK (satisfaction BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- GALLERY PHOTOS
CREATE TABLE public.gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  uploader_name text,
  storage_path text NOT NULL,
  is_approved boolean NOT NULL DEFAULT false,
  has_couple boolean NOT NULL DEFAULT false,
  ai_analyzed boolean NOT NULL DEFAULT false,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

-- GUESTBOOK
CREATE TABLE public.guestbook_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name text NOT NULL,
  message text NOT NULL,
  photo_url text,
  is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ADMINS (separate role table)
CREATE TABLE public.admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- has_admin function (security definer)
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.admins WHERE user_id = _user_id)
$$;

-- ENABLE RLS
ALTER TABLE public.weddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guestbook_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

-- WEDDINGS POLICIES
CREATE POLICY "Public can view weddings by slug" ON public.weddings FOR SELECT USING (true);
CREATE POLICY "Owner can insert own wedding" ON public.weddings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner can update own wedding" ON public.weddings FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Owner can delete own wedding" ON public.weddings FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Admins manage weddings" ON public.weddings FOR ALL USING (public.is_admin(auth.uid()));

-- GUESTS POLICIES
CREATE POLICY "Owner manages guests" ON public.guests FOR ALL
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = guests.wedding_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = guests.wedding_id AND w.user_id = auth.uid()));
CREATE POLICY "Public can submit RSVP" ON public.guests FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins manage guests" ON public.guests FOR ALL USING (public.is_admin(auth.uid()));

-- TASKS POLICIES
CREATE POLICY "Owner manages tasks" ON public.tasks FOR ALL
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = tasks.wedding_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = tasks.wedding_id AND w.user_id = auth.uid()));

-- BUDGET POLICIES
CREATE POLICY "Owner manages budget" ON public.budget_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = budget_items.wedding_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = budget_items.wedding_id AND w.user_id = auth.uid()));

-- MENUS POLICIES
CREATE POLICY "Public can view menus" ON public.menus FOR SELECT USING (true);
CREATE POLICY "Owner manages menus" ON public.menus FOR ALL
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = menus.wedding_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = menus.wedding_id AND w.user_id = auth.uid()));

-- VENDORS POLICIES
CREATE POLICY "Owner manages vendors" ON public.vendors FOR ALL
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = vendors.wedding_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = vendors.wedding_id AND w.user_id = auth.uid()));

-- GALLERY POLICIES
CREATE POLICY "Public can view approved photos" ON public.gallery_photos FOR SELECT USING (is_approved = true);
CREATE POLICY "Owner views all own photos" ON public.gallery_photos FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = gallery_photos.wedding_id AND w.user_id = auth.uid()));
CREATE POLICY "Public can upload photos" ON public.gallery_photos FOR INSERT WITH CHECK (true);
CREATE POLICY "Owner updates photos" ON public.gallery_photos FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = gallery_photos.wedding_id AND w.user_id = auth.uid()));
CREATE POLICY "Owner deletes photos" ON public.gallery_photos FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = gallery_photos.wedding_id AND w.user_id = auth.uid()));

-- GUESTBOOK POLICIES
CREATE POLICY "Public views approved guestbook" ON public.guestbook_entries FOR SELECT USING (is_approved = true);
CREATE POLICY "Owner views all guestbook" ON public.guestbook_entries FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = guestbook_entries.wedding_id AND w.user_id = auth.uid()));
CREATE POLICY "Public can post guestbook" ON public.guestbook_entries FOR INSERT WITH CHECK (true);
CREATE POLICY "Owner manages guestbook" ON public.guestbook_entries FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = guestbook_entries.wedding_id AND w.user_id = auth.uid()));
CREATE POLICY "Owner deletes guestbook" ON public.guestbook_entries FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = guestbook_entries.wedding_id AND w.user_id = auth.uid()));

-- ADMINS POLICIES
CREATE POLICY "Admins view admins" ON public.admins FOR SELECT USING (public.is_admin(auth.uid()));

-- STORAGE BUCKETS
INSERT INTO storage.buckets (id, name, public) VALUES ('couple-photos', 'couple-photos', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('gallery', 'gallery', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('guestbook', 'guestbook', true) ON CONFLICT DO NOTHING;

CREATE POLICY "Public read couple-photos" ON storage.objects FOR SELECT USING (bucket_id = 'couple-photos');
CREATE POLICY "Auth upload couple-photos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'couple-photos' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth update own couple-photos" ON storage.objects FOR UPDATE USING (bucket_id = 'couple-photos' AND auth.uid() IS NOT NULL);

CREATE POLICY "Public read gallery" ON storage.objects FOR SELECT USING (bucket_id = 'gallery');
CREATE POLICY "Public upload gallery" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'gallery');

CREATE POLICY "Public read guestbook" ON storage.objects FOR SELECT USING (bucket_id = 'guestbook');
CREATE POLICY "Public upload guestbook" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'guestbook');