ALTER TABLE public.guests ADD COLUMN IF NOT EXISTS invitation_sent boolean NOT NULL DEFAULT false;
ALTER TABLE public.guests ADD COLUMN IF NOT EXISTS invitation_sent_at timestamptz;