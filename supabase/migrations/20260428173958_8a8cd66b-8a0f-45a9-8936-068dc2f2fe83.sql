
ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS ceremony_image_url text,
  ADD COLUMN IF NOT EXISTS reception_image_url text,
  ADD COLUMN IF NOT EXISTS closing_image_url text,
  ADD COLUMN IF NOT EXISTS story_image_url text,
  ADD COLUMN IF NOT EXISTS section_images jsonb NOT NULL DEFAULT '{}'::jsonb;
