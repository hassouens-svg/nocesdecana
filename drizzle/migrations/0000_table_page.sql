ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS table_page_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS table_page_photo_url text,
  ADD COLUMN IF NOT EXISTS table_page_message text,
  ADD COLUMN IF NOT EXISTS table_page_button_label text,
  ADD COLUMN IF NOT EXISTS table_page_button_url text,
  ADD COLUMN IF NOT EXISTS table_page_footer_text text;