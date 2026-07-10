ALTER TABLE public.guest_roster
  ADD COLUMN IF NOT EXISTS matched_guest_id uuid REFERENCES public.guests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS rejected_guest_ids uuid[] NOT NULL DEFAULT '{}';
CREATE INDEX IF NOT EXISTS idx_guest_roster_matched ON public.guest_roster(matched_guest_id);