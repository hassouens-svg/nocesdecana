-- Activer l'enveloppe d'intro par défaut pour tous les mariages
ALTER TABLE public.weddings ALTER COLUMN envelope_intro_enabled SET DEFAULT true;
UPDATE public.weddings SET envelope_intro_enabled = true WHERE envelope_intro_enabled = false;