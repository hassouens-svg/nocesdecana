ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS rsvp_personal_only boolean NOT NULL DEFAULT false;
ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS rsvp_personal_message text;