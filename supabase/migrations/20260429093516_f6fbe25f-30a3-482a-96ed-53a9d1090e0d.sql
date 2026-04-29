ALTER TABLE public.guests DROP CONSTRAINT IF EXISTS guests_rsvp_status_check;
ALTER TABLE public.guests DROP CONSTRAINT IF EXISTS guests_side_check;
ALTER TABLE public.guests DROP CONSTRAINT IF EXISTS guests_group_type_check;