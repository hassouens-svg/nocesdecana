
INSERT INTO storage.buckets (id, name, public) VALUES ('vendors','vendors', true) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "vendors public read" ON storage.objects FOR SELECT USING (bucket_id = 'vendors');
CREATE POLICY "vendors authenticated insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'vendors');
CREATE POLICY "vendors authenticated update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'vendors');
CREATE POLICY "vendors authenticated delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'vendors');
