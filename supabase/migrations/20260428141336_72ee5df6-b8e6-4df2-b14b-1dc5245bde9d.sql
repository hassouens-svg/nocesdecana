
ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS hero_image_url text,
  ADD COLUMN IF NOT EXISTS dress_code text,
  ADD COLUMN IF NOT EXISTS color_palette_text text,
  ADD COLUMN IF NOT EXISTS welcome_notes text,
  ADD COLUMN IF NOT EXISTS accommodations jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS program_items jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS rsvp_questions jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS envelope_intro_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS room_shape text DEFAULT 'rect',
  ADD COLUMN IF NOT EXISTS room_width integer DEFAULT 12,
  ADD COLUMN IF NOT EXISTS room_length integer DEFAULT 16;

ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS seat_number integer,
  ADD COLUMN IF NOT EXISTS rsvp_answers jsonb DEFAULT '{}'::jsonb;

ALTER TABLE public.plan_tables
  ADD COLUMN IF NOT EXISTS chair_count integer DEFAULT 8;
