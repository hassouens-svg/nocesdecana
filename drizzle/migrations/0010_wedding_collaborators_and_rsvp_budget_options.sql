-- Collaborators
CREATE TABLE public.wedding_collaborators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  first_name text NOT NULL,
  last_name text NOT NULL DEFAULT '',
  email text NOT NULL,
  invited_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wedding_id, user_id)
);
GRANT SELECT, DELETE ON public.wedding_collaborators TO authenticated;
GRANT ALL ON public.wedding_collaborators TO service_role;
ALTER TABLE public.wedding_collaborators ENABLE ROW LEVEL SECURITY;
CREATE INDEX wedding_collaborators_user_idx ON public.wedding_collaborators(user_id);

CREATE OR REPLACE FUNCTION public.is_wedding_collaborator(_wedding_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id IS NOT NULL AND _wedding_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.wedding_collaborators c WHERE c.wedding_id = _wedding_id AND c.user_id = _user_id)
$$;

CREATE OR REPLACE FUNCTION public.is_wedding_member(_wedding_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id IS NOT NULL AND _wedding_id IS NOT NULL AND (
    EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = _wedding_id AND (w.user_id = _user_id OR w.planner_id = _user_id))
    OR EXISTS (SELECT 1 FROM public.wedding_collaborators c WHERE c.wedding_id = _wedding_id AND c.user_id = _user_id))
$$;

CREATE POLICY "Members view collaborators" ON public.wedding_collaborators FOR SELECT TO authenticated
  USING (public.is_wedding_member(wedding_id, auth.uid()));
CREATE POLICY "Owner removes collaborators" ON public.wedding_collaborators FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = wedding_collaborators.wedding_id AND w.user_id = auth.uid()) OR public.is_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.wedding_collaborators_limit()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.wedding_collaborators WHERE wedding_id = NEW.wedding_id) >= 3 THEN
    RAISE EXCEPTION 'Maximum 3 accès par mariage';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER wedding_collaborators_limit BEFORE INSERT ON public.wedding_collaborators
  FOR EACH ROW EXECUTE FUNCTION public.wedding_collaborators_limit();

-- Lookup of an existing account by email, server only
CREATE OR REPLACE FUNCTION public.find_auth_user_id(_email text)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM auth.users WHERE lower(email) = lower(trim(_email)) LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.find_auth_user_id(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_auth_user_id(text) TO service_role;

-- Weddings: collaborators can view and edit, never take ownership
CREATE POLICY "Collaborators view wedding" ON public.weddings FOR SELECT TO authenticated
  USING (public.is_wedding_collaborator(id, auth.uid()));
CREATE POLICY "Collaborators update wedding" ON public.weddings FOR UPDATE TO authenticated
  USING (public.is_wedding_collaborator(id, auth.uid())) WITH CHECK (public.is_wedding_collaborator(id, auth.uid()));

CREATE OR REPLACE FUNCTION public.weddings_protect_owner()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF (NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.planner_id IS DISTINCT FROM OLD.planner_id)
     AND auth.uid() IS NOT NULL AND auth.uid() <> OLD.user_id AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Seul le propriétaire peut changer le propriétaire du mariage';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER weddings_protect_owner BEFORE UPDATE ON public.weddings
  FOR EACH ROW EXECUTE FUNCTION public.weddings_protect_owner();

-- Same rights as the owners on every wedding table
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['budget_items','cagnotte','document_folders','envelope_invites','gallery_photos','gift_items','guest_roster','guestbook_entries','guests','journal_entries','meeting_minutes','menus','moodboard_items','plan_tables','savings_plans','seating_import_drafts','tasks','team_members','team_poles','vendor_favorites','vendors','wedding_timelines']
  LOOP
    EXECUTE format('CREATE POLICY "Collaborators manage %1$s" ON public.%1$I FOR ALL TO authenticated USING (public.is_wedding_collaborator(wedding_id, auth.uid())) WITH CHECK (public.is_wedding_collaborator(wedding_id, auth.uid()))', t);
  END LOOP;
END $$;

CREATE POLICY "Collaborators view activities" ON public.activities FOR SELECT TO authenticated
  USING (public.is_wedding_collaborator(wedding_id, auth.uid()));
CREATE POLICY "Collaborators manage savings_contributions" ON public.savings_contributions FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.savings_plans sp WHERE sp.id = savings_contributions.plan_id AND public.is_wedding_collaborator(sp.wedding_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.savings_plans sp WHERE sp.id = savings_contributions.plan_id AND public.is_wedding_collaborator(sp.wedding_id, auth.uid())));
CREATE POLICY "Collaborators manage souvenir_comments" ON public.souvenir_comments FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.gallery_photos gp WHERE gp.id = souvenir_comments.photo_id AND public.is_wedding_collaborator(gp.wedding_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.gallery_photos gp WHERE gp.id = souvenir_comments.photo_id AND public.is_wedding_collaborator(gp.wedding_id, auth.uid())));
CREATE POLICY "Collaborators manage task_assignees" ON public.task_assignees FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tasks x WHERE x.id = task_assignees.task_id AND public.is_wedding_collaborator(x.wedding_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.tasks x WHERE x.id = task_assignees.task_id AND public.is_wedding_collaborator(x.wedding_id, auth.uid())));
CREATE POLICY "Collaborators manage task_poles" ON public.task_poles FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tasks x WHERE x.id = task_poles.task_id AND public.is_wedding_collaborator(x.wedding_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.tasks x WHERE x.id = task_poles.task_id AND public.is_wedding_collaborator(x.wedding_id, auth.uid())));
CREATE POLICY "Collaborators manage timeline_slots" ON public.timeline_slots FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.wedding_timelines x WHERE x.id = timeline_slots.timeline_id AND public.is_wedding_collaborator(x.wedding_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.wedding_timelines x WHERE x.id = timeline_slots.timeline_id AND public.is_wedding_collaborator(x.wedding_id, auth.uid())));

-- Storage: wedding folders and music
CREATE OR REPLACE FUNCTION public.can_write_wedding_folder(_folder text, _user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT _user_id IS NOT NULL AND (
    _folder = _user_id::text
    OR EXISTS (
      SELECT 1 FROM public.weddings w
      WHERE w.id::text = _folder
        AND (w.user_id = _user_id OR w.planner_id = _user_id OR public.is_wedding_collaborator(w.id, _user_id))
    )
    OR public.is_admin(_user_id)
  )
$function$;
CREATE POLICY "Collaborators upload music" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'wedding-music' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));
CREATE POLICY "Collaborators update music" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'wedding-music' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));
CREATE POLICY "Collaborators delete music" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'wedding-music' AND public.can_write_wedding_folder((storage.foldername(name))[1], auth.uid()));

-- Owner-only helper functions now also accept collaborators
CREATE OR REPLACE FUNCTION public.guests_clear_review(_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'auth required'; END IF;
  UPDATE public.guests g SET needs_review = false, possible_match_id = NULL, duplicate_reason = NULL
  WHERE g.id = _id AND public.is_wedding_member(g.wedding_id, _uid);
END;
$function$;

CREATE OR REPLACE FUNCTION public.guests_merge(_source_id uuid, _target_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE _wid uuid; _src public.guests; _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'auth required'; END IF;
  SELECT * INTO _src FROM public.guests WHERE id = _source_id;
  IF _src.id IS NULL THEN RAISE EXCEPTION 'source not found'; END IF;
  _wid := _src.wedding_id;
  IF NOT public.is_wedding_member(_wid, _uid) THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.guests g WHERE g.id = _target_id AND g.wedding_id = _wid) THEN
    RAISE EXCEPTION 'target not in wedding';
  END IF;
  UPDATE public.guests SET
    email          = COALESCE(_src.email, email),
    phone          = COALESCE(_src.phone, phone),
    rsvp_status    = COALESCE(_src.rsvp_status, rsvp_status),
    guest_count    = COALESCE(_src.guest_count, guest_count),
    starter_choice = COALESCE(_src.starter_choice, starter_choice),
    main_choice    = COALESCE(_src.main_choice, main_choice),
    dessert_choice = COALESCE(_src.dessert_choice, dessert_choice),
    dietary        = COALESCE(_src.dietary, dietary),
    message        = COALESCE(_src.message, message),
    rsvp_answers   = COALESCE(_src.rsvp_answers, rsvp_answers),
    rsvp_responded_at = COALESCE(_src.rsvp_responded_at, rsvp_responded_at),
    personal_code  = COALESCE(personal_code, _src.personal_code),
    needs_review = false, possible_match_id = NULL, duplicate_reason = NULL
  WHERE id = _target_id;
  DELETE FROM public.guests WHERE id = _source_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.gift_reserve_immutable()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND (public.is_admin(auth.uid()) OR public.is_wedding_member(OLD.wedding_id, auth.uid())) THEN
    RETURN NEW;
  END IF;
  IF NEW.title IS DISTINCT FROM OLD.title
     OR NEW.description IS DISTINCT FROM OLD.description
     OR NEW.price IS DISTINCT FROM OLD.price
     OR NEW.image_url IS DISTINCT FROM OLD.image_url
     OR NEW.external_url IS DISTINCT FROM OLD.external_url
     OR NEW.wedding_id IS DISTINCT FROM OLD.wedding_id THEN
    RAISE EXCEPTION 'Only reservation fields may be updated by the public';
  END IF;
  RETURN NEW;
END;
$function$;

-- Activity history: who did it
ALTER TABLE public.activities ADD COLUMN actor_id uuid, ADD COLUMN actor_name text;

CREATE OR REPLACE FUNCTION public.activity_set_actor()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _name text;
BEGIN
  IF NEW.actor_id IS NULL THEN NEW.actor_id := _uid; END IF;
  IF NEW.actor_name IS NULL AND NEW.actor_id IS NOT NULL THEN
    SELECT nullif(trim(c.first_name || ' ' || c.last_name), '') INTO _name
      FROM public.wedding_collaborators c WHERE c.wedding_id = NEW.wedding_id AND c.user_id = NEW.actor_id LIMIT 1;
    IF _name IS NULL THEN
      SELECT nullif(trim(coalesce(u.raw_user_meta_data->>'first_name','') || ' ' || coalesce(u.raw_user_meta_data->>'last_name','')), '')
        INTO _name FROM auth.users u WHERE u.id = NEW.actor_id;
    END IF;
    IF _name IS NULL THEN
      SELECT w.partner1_name || ' & ' || w.partner2_name INTO _name
        FROM public.weddings w WHERE w.id = NEW.wedding_id AND w.user_id = NEW.actor_id;
    END IF;
    NEW.actor_name := _name;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER activities_set_actor BEFORE INSERT ON public.activities
  FOR EACH ROW EXECUTE FUNCTION public.activity_set_actor();

-- RSVP options
ALTER TABLE public.weddings
  ADD COLUMN rsvp_dietary_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN rsvp_notices jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Hidden menus are not sent to public pages
CREATE OR REPLACE FUNCTION public.get_public_menus(_wedding_id uuid)
 RETURNS SETOF menus LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT m.* FROM public.menus m
  WHERE m.wedding_id = _wedding_id AND m.show_on_public IS DISTINCT FROM false AND public.wedding_is_active(_wedding_id);
$function$;

-- Budget: amount already paid for partial payments
ALTER TABLE public.budget_items ADD COLUMN paid_amount numeric;