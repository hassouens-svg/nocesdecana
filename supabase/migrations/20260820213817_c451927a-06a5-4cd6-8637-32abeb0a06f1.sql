
-- 1) Profils organisateurs / wedding planners
CREATE TABLE IF NOT EXISTS public.planner_profiles (
  user_id uuid PRIMARY KEY,
  first_name text NOT NULL,
  last_name text,
  company text,
  phone text,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.planner_profiles TO authenticated;
GRANT ALL ON public.planner_profiles TO service_role;

ALTER TABLE public.planner_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Planner manages own profile" ON public.planner_profiles;
CREATE POLICY "Planner manages own profile" ON public.planner_profiles
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins manage planner profiles" ON public.planner_profiles;
CREATE POLICY "Admins manage planner profiles" ON public.planner_profiles
  FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE TRIGGER planner_profiles_updated_at BEFORE UPDATE ON public.planner_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2) Mariages suivis par un organisateur
ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS planner_id uuid;
ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS client_label text;
CREATE INDEX IF NOT EXISTS weddings_planner_id_idx ON public.weddings (planner_id);

-- 3) Traçabilité des documents
ALTER TABLE public.meeting_minutes ADD COLUMN IF NOT EXISTS updated_by_name text;

-- 4) Journal d'activité alimenté automatiquement
CREATE OR REPLACE FUNCTION public.log_activity(_wedding_id uuid, _type text, _description text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.activities (wedding_id, type, description)
  VALUES (_wedding_id, _type, _description);
$$;

CREATE OR REPLACE FUNCTION public.activity_guests()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE nom text;
BEGIN
  nom := trim(coalesce(NEW.first_name,'') || ' ' || coalesce(NEW.last_name,''));
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_activity(NEW.wedding_id, 'guest', nom || ' a été ajouté·e à la liste d''invités');
  ELSE
    IF coalesce(OLD.rsvp_status,'') <> coalesce(NEW.rsvp_status,'') AND NEW.rsvp_status IS NOT NULL THEN
      PERFORM public.log_activity(
        NEW.wedding_id, 'rsvp',
        nom || ' a répondu : ' || CASE NEW.rsvp_status
          WHEN 'confirmed' THEN 'présent·e'
          WHEN 'declined' THEN 'absent·e'
          WHEN 'pending' THEN 'en attente'
          ELSE NEW.rsvp_status END
      );
    END IF;
    IF coalesce(OLD.invitation_sent,false) = false AND NEW.invitation_sent = true THEN
      PERFORM public.log_activity(NEW.wedding_id, 'invitation', 'Invitation envoyée à ' || nom);
    END IF;
    IF coalesce(OLD.checked_in,false) = false AND NEW.checked_in = true THEN
      PERFORM public.log_activity(NEW.wedding_id, 'checkin', nom || ' est arrivé·e (check-in)');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS activity_guests_trg ON public.guests;
CREATE TRIGGER activity_guests_trg AFTER INSERT OR UPDATE ON public.guests
  FOR EACH ROW EXECUTE FUNCTION public.activity_guests();

CREATE OR REPLACE FUNCTION public.activity_documents()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE kind text;
BEGIN
  kind := CASE WHEN NEW.doc_format = 'mission' THEN 'Fiche de mission' ELSE 'Compte rendu' END;
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_activity(NEW.wedding_id, 'document', kind || ' créé : ' || NEW.title);
  ELSIF OLD.content_html IS DISTINCT FROM NEW.content_html
     OR OLD.results_html IS DISTINCT FROM NEW.results_html
     OR OLD.title IS DISTINCT FROM NEW.title
     OR OLD.description IS DISTINCT FROM NEW.description
     OR OLD.mission IS DISTINCT FROM NEW.mission THEN
    PERFORM public.log_activity(
      NEW.wedding_id, 'document',
      kind || ' modifié : ' || NEW.title || coalesce(' (par ' || NEW.updated_by_name || ')', '')
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS activity_documents_trg ON public.meeting_minutes;
CREATE TRIGGER activity_documents_trg AFTER INSERT OR UPDATE ON public.meeting_minutes
  FOR EACH ROW EXECUTE FUNCTION public.activity_documents();

CREATE OR REPLACE FUNCTION public.activity_tasks()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_activity(NEW.wedding_id, 'task', 'Nouvelle tâche : ' || NEW.title);
  ELSIF coalesce(OLD.status,'') <> coalesce(NEW.status,'') THEN
    PERFORM public.log_activity(
      NEW.wedding_id, 'task',
      'Tâche « ' || NEW.title || ' » : ' || CASE NEW.status
        WHEN 'done' THEN 'terminée'
        WHEN 'in_progress' THEN 'en cours'
        WHEN 'todo' THEN 'à faire'
        WHEN 'late' THEN 'en retard'
        ELSE NEW.status END
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS activity_tasks_trg ON public.tasks;
CREATE TRIGGER activity_tasks_trg AFTER INSERT OR UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.activity_tasks();

CREATE OR REPLACE FUNCTION public.activity_vendor_favorites()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE vname text; label text;
BEGIN
  SELECT coalesce(company_name, name) INTO vname FROM public.vendors WHERE id = NEW.vendor_id;
  label := CASE NEW.stage
    WHEN 'favorite' THEN 'ajouté aux favoris'
    WHEN 'contacted' THEN 'contacté'
    WHEN 'quote_received' THEN 'devis reçu'
    WHEN 'quote_validated' THEN 'devis validé'
    WHEN 'confirmed' THEN 'confirmé'
    ELSE NEW.stage END;
  IF TG_OP = 'INSERT' OR OLD.stage IS DISTINCT FROM NEW.stage THEN
    PERFORM public.log_activity(NEW.wedding_id, 'vendor', 'Prestataire ' || coalesce(vname,'') || ' : ' || label);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS activity_vendor_favorites_trg ON public.vendor_favorites;
CREATE TRIGGER activity_vendor_favorites_trg AFTER INSERT OR UPDATE ON public.vendor_favorites
  FOR EACH ROW EXECUTE FUNCTION public.activity_vendor_favorites();

CREATE OR REPLACE FUNCTION public.activity_savings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE wid uuid; pname text;
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.paid) OR (TG_OP = 'UPDATE' AND coalesce(OLD.paid,false) = false AND NEW.paid = true) THEN
    SELECT wedding_id, name INTO wid, pname FROM public.savings_plans WHERE id = NEW.plan_id;
    IF wid IS NOT NULL THEN
      PERFORM public.log_activity(
        wid, 'savings',
        'Épargne « ' || coalesce(pname,'') || ' » : ' || to_char(NEW.period_month, 'MM/YYYY') || ' versé (' || round(NEW.amount) || ' €)'
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS activity_savings_trg ON public.savings_contributions;
CREATE TRIGGER activity_savings_trg AFTER INSERT OR UPDATE ON public.savings_contributions
  FOR EACH ROW EXECUTE FUNCTION public.activity_savings();

CREATE OR REPLACE FUNCTION public.activity_guestbook()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.log_activity(NEW.wedding_id, 'guestbook', NEW.name || ' a laissé un message dans le livre d''or');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS activity_guestbook_trg ON public.guestbook_entries;
CREATE TRIGGER activity_guestbook_trg AFTER INSERT ON public.guestbook_entries
  FOR EACH ROW EXECUTE FUNCTION public.activity_guestbook();

CREATE OR REPLACE FUNCTION public.activity_gallery()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.log_activity(
    NEW.wedding_id, 'souvenir',
    coalesce(NEW.uploader_name, 'Un invité') || ' a déposé un souvenir (' || NEW.media_type || ')'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS activity_gallery_trg ON public.gallery_photos;
CREATE TRIGGER activity_gallery_trg AFTER INSERT ON public.gallery_photos
  FOR EACH ROW EXECUTE FUNCTION public.activity_gallery();

CREATE OR REPLACE FUNCTION public.activity_budget()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_activity(NEW.wedding_id, 'budget', 'Budget : ligne « ' || NEW.category || ' » ajoutée');
  ELSIF coalesce(OLD.actual_amount,0) <> coalesce(NEW.actual_amount,0) THEN
    PERFORM public.log_activity(NEW.wedding_id, 'budget', 'Budget : « ' || NEW.category || ' » mis à jour (' || round(coalesce(NEW.actual_amount,0)) || ' €)');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS activity_budget_trg ON public.budget_items;
CREATE TRIGGER activity_budget_trg AFTER INSERT OR UPDATE ON public.budget_items
  FOR EACH ROW EXECUTE FUNCTION public.activity_budget();

ALTER PUBLICATION supabase_realtime ADD TABLE public.activities;
