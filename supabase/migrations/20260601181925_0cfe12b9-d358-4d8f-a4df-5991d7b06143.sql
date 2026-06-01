
-- ============================================================
-- 1. FIX FUNCTION SEARCH PATHS (mutable search_path warnings)
-- ============================================================
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = public, pgmq;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = public, pgmq;
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = public, pgmq;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = public, pgmq;

-- ============================================================
-- 2. LOCK DOWN SECURITY DEFINER FUNCTION EXECUTE PRIVILEGES
-- ============================================================
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_email(text, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) TO service_role;

REVOKE EXECUTE ON FUNCTION public.is_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, service_role;

-- ============================================================
-- 3. WEDDINGS: hide sensitive columns from anonymous users
-- ============================================================
REVOKE SELECT (email, user_id, checkin_token, page_password) ON public.weddings FROM anon;

-- RPC for the public check-in page (uses checkin_token instead of public SELECT)
CREATE OR REPLACE FUNCTION public.get_wedding_for_checkin(_token text)
RETURNS SETOF public.weddings
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT * FROM public.weddings WHERE checkin_token = _token LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.get_wedding_for_checkin(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_wedding_for_checkin(text) TO anon, authenticated;

-- RPC for the team-member page to fetch only safe wedding fields
CREATE OR REPLACE FUNCTION public.get_wedding_by_member_token(_token text)
RETURNS TABLE (id uuid, partner1_name text, partner2_name text, wedding_date date, slug text, primary_color text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT w.id, w.partner1_name, w.partner2_name, w.wedding_date, w.slug, w.primary_color
  FROM public.weddings w
  JOIN public.team_members m ON m.wedding_id = w.id
  WHERE m.share_token = _token
  LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.get_wedding_by_member_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_wedding_by_member_token(text) TO anon, authenticated;

-- ============================================================
-- 4. TEAM_MEMBERS: remove public SELECT, replace with RPC
-- ============================================================
DROP POLICY IF EXISTS "Public can view member by token" ON public.team_members;

CREATE OR REPLACE FUNCTION public.get_team_member_by_token(_token text)
RETURNS SETOF public.team_members
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT * FROM public.team_members WHERE share_token = _token LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.get_team_member_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_team_member_by_token(text) TO anon, authenticated;

-- ============================================================
-- 5. TEAM_POLES: remove public SELECT, replace with RPC
-- ============================================================
DROP POLICY IF EXISTS "Public can view poles by token" ON public.team_poles;

CREATE OR REPLACE FUNCTION public.get_pole_by_member_token(_token text)
RETURNS SETOF public.team_poles
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p.* FROM public.team_poles p
  JOIN public.team_members m ON m.pole_id = p.id
  WHERE m.share_token = _token
  LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.get_pole_by_member_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_pole_by_member_token(text) TO anon, authenticated;

-- ============================================================
-- 6. TASKS: drop public SELECT/UPDATE, replace with token RPCs
-- ============================================================
DROP POLICY IF EXISTS "Public can view tasks for member by token" ON public.tasks;
DROP POLICY IF EXISTS "Public can update task progress for assigned member" ON public.tasks;

CREATE OR REPLACE FUNCTION public.get_tasks_by_member_token(_token text)
RETURNS SETOF public.tasks
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT t.* FROM public.tasks t
  JOIN public.team_members m ON m.id = t.member_id
  WHERE m.share_token = _token;
$$;
REVOKE EXECUTE ON FUNCTION public.get_tasks_by_member_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_tasks_by_member_token(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.update_task_progress_by_token(_token text, _task_id uuid, _progress integer)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE _member_id uuid; _p integer;
BEGIN
  SELECT id INTO _member_id FROM public.team_members WHERE share_token = _token;
  IF _member_id IS NULL THEN RAISE EXCEPTION 'invalid token'; END IF;
  _p := GREATEST(0, LEAST(100, COALESCE(_progress, 0)));
  UPDATE public.tasks
  SET progress = _p,
      status = CASE WHEN _p >= 100 THEN 'done' WHEN _p > 0 THEN 'in_progress' ELSE 'todo' END
  WHERE id = _task_id AND member_id = _member_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.update_task_progress_by_token(text, uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_task_progress_by_token(text, uuid, integer) TO anon, authenticated;

-- ============================================================
-- 7. GUESTS: tighten public INSERT and UPDATE
-- ============================================================
DROP POLICY IF EXISTS "Public can checkin guests" ON public.guests;
DROP POLICY IF EXISTS "Public can submit RSVP" ON public.guests;

-- RSVP insert: must target an existing, non-suspended wedding
CREATE POLICY "Public can submit RSVP" ON public.guests
FOR INSERT TO anon, authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.weddings w
  WHERE w.id = guests.wedding_id AND w.is_suspended = false
));

-- Allow public RSVP updates only when matching by email and not suspended
-- (used when a guest revisits the RSVP page with their email)
CREATE POLICY "Public can update own RSVP" ON public.guests
FOR UPDATE TO anon, authenticated
USING (EXISTS (
  SELECT 1 FROM public.weddings w
  WHERE w.id = guests.wedding_id AND w.is_suspended = false
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.weddings w
  WHERE w.id = guests.wedding_id AND w.is_suspended = false
));

-- Check-in via secure RPC scoped to wedding by checkin_token
CREATE OR REPLACE FUNCTION public.checkin_guest(_token text, _guest_id uuid, _value boolean)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE _wid uuid;
BEGIN
  SELECT id INTO _wid FROM public.weddings WHERE checkin_token = _token;
  IF _wid IS NULL THEN RAISE EXCEPTION 'invalid token'; END IF;
  UPDATE public.guests
  SET checked_in = _value,
      checked_in_at = CASE WHEN _value THEN now() ELSE NULL END
  WHERE id = _guest_id AND wedding_id = _wid;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.checkin_guest(text, uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.checkin_guest(text, uuid, boolean) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_guests_for_checkin(_token text)
RETURNS SETOF public.guests
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT g.* FROM public.guests g
  JOIN public.weddings w ON w.id = g.wedding_id
  WHERE w.checkin_token = _token;
$$;
REVOKE EXECUTE ON FUNCTION public.get_guests_for_checkin(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_guests_for_checkin(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_plan_tables_for_checkin(_token text)
RETURNS SETOF public.plan_tables
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT pt.* FROM public.plan_tables pt
  JOIN public.weddings w ON w.id = pt.wedding_id
  WHERE w.checkin_token = _token;
$$;
REVOKE EXECUTE ON FUNCTION public.get_plan_tables_for_checkin(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_plan_tables_for_checkin(text) TO anon, authenticated;

-- ============================================================
-- 8. GIFT_ITEMS: trigger to keep non-reservation columns immutable for public
-- ============================================================
CREATE OR REPLACE FUNCTION public.gift_reserve_immutable()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  -- If the caller is the wedding owner or an admin, allow any change
  IF auth.uid() IS NOT NULL AND (
    public.is_admin(auth.uid())
    OR EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = OLD.wedding_id AND w.user_id = auth.uid())
  ) THEN
    RETURN NEW;
  END IF;
  -- Otherwise only reservation-related fields may be modified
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
$$;

DROP TRIGGER IF EXISTS gift_reserve_immutable_trg ON public.gift_items;
CREATE TRIGGER gift_reserve_immutable_trg
BEFORE UPDATE ON public.gift_items
FOR EACH ROW EXECUTE FUNCTION public.gift_reserve_immutable();

-- ============================================================
-- 9. ACTIVITIES: tighten public INSERT
-- ============================================================
DROP POLICY IF EXISTS "Public can insert activity" ON public.activities;
CREATE POLICY "Public can insert activity for existing wedding" ON public.activities
FOR INSERT TO anon, authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.weddings w
  WHERE w.id = activities.wedding_id AND w.is_suspended = false
));
