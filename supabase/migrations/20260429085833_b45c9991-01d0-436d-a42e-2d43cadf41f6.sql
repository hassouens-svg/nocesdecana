-- Ajouter palette de couleurs personnalisée et image programme
ALTER TABLE public.weddings 
  ADD COLUMN IF NOT EXISTS palette_colors jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Ajouter mode aperçu et styles culinaires aux menus
ALTER TABLE public.menus
  ADD COLUMN IF NOT EXISTS display_only boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cuisine_styles text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS preview_text text;