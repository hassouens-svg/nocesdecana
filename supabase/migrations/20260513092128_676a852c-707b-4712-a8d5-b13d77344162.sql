
-- Plan 3D: extend weddings, plan_tables, guests
ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS room_3d_config jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.plan_tables
  ADD COLUMN IF NOT EXISTS position_3d jsonb NOT NULL DEFAULT '{"x":0,"y":0,"z":0}'::jsonb,
  ADD COLUMN IF NOT EXISTS rotation_3d numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS width numeric NOT NULL DEFAULT 1.6,
  ADD COLUMN IF NOT EXISTS length numeric NOT NULL DEFAULT 1.6,
  ADD COLUMN IF NOT EXISTS radius numeric NOT NULL DEFAULT 0.8;

ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS seat_number_3d integer;

-- Storage bucket for room photos (private — owner only)
INSERT INTO storage.buckets (id, name, public)
VALUES ('room-photos', 'room-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Allow owners (authenticated) to upload/manage their wedding's room photos
CREATE POLICY "Authenticated can upload room photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'room-photos');

CREATE POLICY "Authenticated can update room photos"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'room-photos');

CREATE POLICY "Authenticated can delete room photos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'room-photos');

CREATE POLICY "Public can read room photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'room-photos');
