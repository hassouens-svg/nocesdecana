-- ============================================================
-- Vague 1 : Enrichissement weddings pour la refonte invitation
-- ============================================================

ALTER TABLE public.weddings
  -- Musique d'ambiance
  ADD COLUMN IF NOT EXISTS music_url text,
  ADD COLUMN IF NOT EXISTS music_title text,
  ADD COLUMN IF NOT EXISTS music_artist text,
  ADD COLUMN IF NOT EXISTS music_autoplay boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS music_loop boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS music_enabled boolean NOT NULL DEFAULT false,

  -- Enveloppe d'ouverture enrichie
  ADD COLUMN IF NOT EXISTS envelope_style text DEFAULT 'ivory-gold',
  ADD COLUMN IF NOT EXISTS envelope_paper_color text,
  ADD COLUMN IF NOT EXISTS envelope_flap_color text,
  ADD COLUMN IF NOT EXISTS envelope_seal_color text,
  ADD COLUMN IF NOT EXISTS envelope_monogram text,
  ADD COLUMN IF NOT EXISTS envelope_message text,
  ADD COLUMN IF NOT EXISTS envelope_font text,

  -- Histoire structurée en chapitres
  -- format: [{ id, title, date?, text, photo_url? }]
  ADD COLUMN IF NOT EXISTS story_chapters jsonb NOT NULL DEFAULT '[]'::jsonb,

  -- Mairie (lieu civil distinct de la cérémonie religieuse/laïque)
  ADD COLUMN IF NOT EXISTS mairie_location text,
  ADD COLUMN IF NOT EXISTS mairie_address text,
  ADD COLUMN IF NOT EXISTS mairie_time text,
  ADD COLUMN IF NOT EXISTS mairie_date date,
  ADD COLUMN IF NOT EXISTS mairie_image_url text,
  ADD COLUMN IF NOT EXISTS mairie_message text,
  ADD COLUMN IF NOT EXISTS mairie_gps text,

  -- Lieux enrichis (coordonnées, parking, messages)
  ADD COLUMN IF NOT EXISTS ceremony_gps text,
  ADD COLUMN IF NOT EXISTS ceremony_parking text,
  ADD COLUMN IF NOT EXISTS ceremony_message text,
  ADD COLUMN IF NOT EXISTS reception_gps text,
  ADD COLUMN IF NOT EXISTS reception_parking text,
  ADD COLUMN IF NOT EXISTS reception_message text,

  -- Palette personnalisée libre
  ADD COLUMN IF NOT EXISTS accent_color text,
  ADD COLUMN IF NOT EXISTS background_color text,
  ADD COLUMN IF NOT EXISTS text_color text,

  -- Suivi du wizard de personnalisation
  ADD COLUMN IF NOT EXISTS customization_completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS customization_step integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS customization_completed_at timestamp with time zone;

-- Initialise les couleurs enveloppe à partir des couleurs du couple si non définies
UPDATE public.weddings
SET envelope_paper_color = COALESCE(envelope_paper_color, secondary_color, '#F5F1E8'),
    envelope_flap_color  = COALESCE(envelope_flap_color, secondary_color, '#E8DFC7'),
    envelope_seal_color  = COALESCE(envelope_seal_color, primary_color, '#C9A96E')
WHERE envelope_paper_color IS NULL OR envelope_flap_color IS NULL OR envelope_seal_color IS NULL;

-- Marque les couples existants comme ayant déjà fait la config (ils ont déjà des données)
UPDATE public.weddings
SET customization_completed = true,
    customization_completed_at = COALESCE(customization_completed_at, created_at)
WHERE customization_completed = false
  AND (couple_photo_url IS NOT NULL OR welcome_message IS NOT NULL OR story_text IS NOT NULL);

COMMENT ON COLUMN public.weddings.story_chapters IS
  'Histoire structurée en chapitres: [{id, title, date?, text, photo_url?}]';
