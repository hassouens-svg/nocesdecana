-- Organisation accesses linked to poles.
-- scope 'all'   : the person sees and edits the whole wedding (previous behaviour).
-- scope 'poles' : the person sees the whole wedding but edits only their poles
--                 (pole card, tasks, team members, meeting minutes of those poles).
-- No more limit on the number of accesses. Idempotent so it can be re-applied safely.

ALTER TABLE public.wedding_collaborators
  ADD COLUMN IF NOT EXISTS pole_ids uuid[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS scope text NOT NULL DEFAULT 'all';
DO $$ BEGIN
  ALTER TABLE public.wedding_collaborators ADD CONSTRAINT wedding_collaborators_scope_chk CHECK (scope IN ('all', 'poles'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DROP TRIGGER IF EXISTS wedding_collaborators_limit ON public.wedding_collaborators;
DROP FUNCTION IF EXISTS public.wedding_collaborators_limit();

-- The couple (or an admin) can change the poles and rights of an access.
GRANT UPDATE (pole_ids, scope) ON public.wedding_collaborators TO authenticated;
DROP POLICY IF EXISTS "Owner updates collaborators" ON public.wedding_collaborators;
CREATE POLICY "Owner updates collaborators" ON public.wedding_collaborators FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = wedding_collaborators.wedding_id AND w.user_id = auth.uid()) OR public.is_admin(auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = wedding_collaborators.wedding_id AND w.user_id = auth.uid()) OR public.is_admin(auth.uid()));

-- Collaborator with full rights on the wedding.
CREATE OR REPLACE FUNCTION public.is_wedding_full_collaborator(_wedding_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id IS NOT NULL AND _wedding_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.wedding_collaborators c
    WHERE c.wedding_id = _wedding_id AND c.user_id = _user_id AND c.scope = 'all')
$$;

-- Collaborator allowed to edit this pole (full rights, or the pole is one of theirs).
CREATE OR REPLACE FUNCTION public.collaborator_manages_pole(_wedding_id uuid, _pole_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id IS NOT NULL AND _wedding_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.wedding_collaborators c
    WHERE c.wedding_id = _wedding_id AND c.user_id = _user_id
      AND (c.scope = 'all' OR (_pole_id IS NOT NULL AND _pole_id = ANY (c.pole_ids))))
$$;

-- A task belongs to one of the collaborator's poles (main pole or linked through task_poles).
CREATE OR REPLACE FUNCTION public.collaborator_manages_task(_task_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tasks t
    WHERE t.id = _task_id AND (
      public.collaborator_manages_pole(t.wedding_id, t.pole_id, _user_id)
      OR EXISTS (SELECT 1 FROM public.task_poles tp WHERE tp.task_id = t.id
                 AND public.collaborator_manages_pole(t.wedding_id, tp.pole_id, _user_id))))
$$;

-- Every wedding table: all collaborators can view, only full collaborators can edit.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['budget_items','cagnotte','document_folders','envelope_invites','gallery_photos','gift_items','guest_roster','guestbook_entries','guests','journal_entries','meeting_minutes','menus','moodboard_items','plan_tables','savings_plans','seating_import_drafts','tasks','team_members','team_poles','vendor_favorites','vendors','wedding_timelines']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Collaborators manage %1$s" ON public.%1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Collaborators view %1$s" ON public.%1$I', t);
    EXECUTE format('CREATE POLICY "Collaborators view %1$s" ON public.%1$I FOR SELECT TO authenticated USING (public.is_wedding_collaborator(wedding_id, auth.uid()))', t);
    EXECUTE format('CREATE POLICY "Collaborators manage %1$s" ON public.%1$I FOR ALL TO authenticated USING (public.is_wedding_full_collaborator(wedding_id, auth.uid())) WITH CHECK (public.is_wedding_full_collaborator(wedding_id, auth.uid()))', t);
  END LOOP;
END $$;

-- Child tables reached through their parent.
DROP POLICY IF EXISTS "Collaborators manage savings_contributions" ON public.savings_contributions;
DROP POLICY IF EXISTS "Collaborators view savings_contributions" ON public.savings_contributions;
CREATE POLICY "Collaborators view savings_contributions" ON public.savings_contributions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.savings_plans sp WHERE sp.id = savings_contributions.plan_id AND public.is_wedding_collaborator(sp.wedding_id, auth.uid())));
CREATE POLICY "Collaborators manage savings_contributions" ON public.savings_contributions FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.savings_plans sp WHERE sp.id = savings_contributions.plan_id AND public.is_wedding_full_collaborator(sp.wedding_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.savings_plans sp WHERE sp.id = savings_contributions.plan_id AND public.is_wedding_full_collaborator(sp.wedding_id, auth.uid())));

DROP POLICY IF EXISTS "Collaborators manage souvenir_comments" ON public.souvenir_comments;
DROP POLICY IF EXISTS "Collaborators view souvenir_comments" ON public.souvenir_comments;
CREATE POLICY "Collaborators view souvenir_comments" ON public.souvenir_comments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.gallery_photos gp WHERE gp.id = souvenir_comments.photo_id AND public.is_wedding_collaborator(gp.wedding_id, auth.uid())));
CREATE POLICY "Collaborators manage souvenir_comments" ON public.souvenir_comments FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.gallery_photos gp WHERE gp.id = souvenir_comments.photo_id AND public.is_wedding_full_collaborator(gp.wedding_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.gallery_photos gp WHERE gp.id = souvenir_comments.photo_id AND public.is_wedding_full_collaborator(gp.wedding_id, auth.uid())));

DROP POLICY IF EXISTS "Collaborators manage timeline_slots" ON public.timeline_slots;
DROP POLICY IF EXISTS "Collaborators view timeline_slots" ON public.timeline_slots;
CREATE POLICY "Collaborators view timeline_slots" ON public.timeline_slots FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.wedding_timelines x WHERE x.id = timeline_slots.timeline_id AND public.is_wedding_collaborator(x.wedding_id, auth.uid())));
CREATE POLICY "Collaborators manage timeline_slots" ON public.timeline_slots FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.wedding_timelines x WHERE x.id = timeline_slots.timeline_id AND public.is_wedding_full_collaborator(x.wedding_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.wedding_timelines x WHERE x.id = timeline_slots.timeline_id AND public.is_wedding_full_collaborator(x.wedding_id, auth.uid())));

DROP POLICY IF EXISTS "Collaborators manage task_assignees" ON public.task_assignees;
DROP POLICY IF EXISTS "Collaborators view task_assignees" ON public.task_assignees;
CREATE POLICY "Collaborators view task_assignees" ON public.task_assignees FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tasks x WHERE x.id = task_assignees.task_id AND public.is_wedding_collaborator(x.wedding_id, auth.uid())));
CREATE POLICY "Collaborators manage task_assignees" ON public.task_assignees FOR ALL TO authenticated
  USING (public.collaborator_manages_task(task_id, auth.uid()))
  WITH CHECK (public.collaborator_manages_task(task_id, auth.uid()));

DROP POLICY IF EXISTS "Collaborators manage task_poles" ON public.task_poles;
DROP POLICY IF EXISTS "Collaborators view task_poles" ON public.task_poles;
CREATE POLICY "Collaborators view task_poles" ON public.task_poles FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tasks x WHERE x.id = task_poles.task_id AND public.is_wedding_collaborator(x.wedding_id, auth.uid())));
CREATE POLICY "Collaborators manage task_poles" ON public.task_poles FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tasks x WHERE x.id = task_poles.task_id AND public.collaborator_manages_pole(x.wedding_id, task_poles.pole_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.tasks x WHERE x.id = task_poles.task_id AND public.collaborator_manages_pole(x.wedding_id, task_poles.pole_id, auth.uid())));

-- Pole-scoped edits: their poles' card, tasks, team members and meeting minutes.
DROP POLICY IF EXISTS "Pole collaborators edit their poles" ON public.team_poles;
CREATE POLICY "Pole collaborators edit their poles" ON public.team_poles FOR UPDATE TO authenticated
  USING (public.collaborator_manages_pole(wedding_id, id, auth.uid()))
  WITH CHECK (public.collaborator_manages_pole(wedding_id, id, auth.uid()));

DROP POLICY IF EXISTS "Pole collaborators manage their tasks" ON public.tasks;
CREATE POLICY "Pole collaborators manage their tasks" ON public.tasks FOR ALL TO authenticated
  USING (public.collaborator_manages_task(id, auth.uid()))
  WITH CHECK (public.collaborator_manages_pole(wedding_id, pole_id, auth.uid()) OR public.collaborator_manages_task(id, auth.uid()));

DROP POLICY IF EXISTS "Pole collaborators manage their team" ON public.team_members;
CREATE POLICY "Pole collaborators manage their team" ON public.team_members FOR ALL TO authenticated
  USING (public.collaborator_manages_pole(wedding_id, pole_id, auth.uid()))
  WITH CHECK (public.collaborator_manages_pole(wedding_id, pole_id, auth.uid()));

DROP POLICY IF EXISTS "Pole collaborators manage their meetings" ON public.meeting_minutes;
CREATE POLICY "Pole collaborators manage their meetings" ON public.meeting_minutes FOR ALL TO authenticated
  USING (public.collaborator_manages_pole(wedding_id, pole_id, auth.uid()))
  WITH CHECK (public.collaborator_manages_pole(wedding_id, pole_id, auth.uid()));

-- The wedding itself (Ma page, settings…): only full collaborators edit it.
DROP POLICY IF EXISTS "Collaborators update wedding" ON public.weddings;
CREATE POLICY "Collaborators update wedding" ON public.weddings FOR UPDATE TO authenticated
  USING (public.is_wedding_full_collaborator(id, auth.uid())) WITH CHECK (public.is_wedding_full_collaborator(id, auth.uid()));
