ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS is_traditional_african boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS curtain_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS curtain_style text NOT NULL DEFAULT 'wax',
  ADD COLUMN IF NOT EXISTS african_dot_text text,
  ADD COLUMN IF NOT EXISTS african_dresscode_text text,
  ADD COLUMN IF NOT EXISTS african_pagne_image_url text,
  ADD COLUMN IF NOT EXISTS african_families_text text,
  ADD COLUMN IF NOT EXISTS african_program_text text,
  ADD COLUMN IF NOT EXISTS african_ambiance_images jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS theme_color_query text;