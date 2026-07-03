GRANT SELECT ON public.moodboard_items TO anon;
CREATE POLICY "Public can view moodboard" ON public.moodboard_items FOR SELECT USING (true);