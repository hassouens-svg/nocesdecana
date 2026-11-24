ALTER TABLE public.guestbook_entries
  ADD COLUMN IF NOT EXISTS guest_id uuid REFERENCES public.guests(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS guestbook_entries_wedding_guest_uniq
  ON public.guestbook_entries (wedding_id, guest_id)
  WHERE guest_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.sync_guest_message_to_guestbook()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_msg text;
  v_name text;
BEGIN
  v_msg := trim(coalesce(NEW.message, ''));
  IF length(v_msg) = 0 THEN
    RETURN NEW;
  END IF;

  v_name := trim(concat_ws(' ', NEW.first_name, NEW.last_name));
  IF length(v_name) = 0 THEN
    v_name := 'Invité';
  END IF;

  INSERT INTO public.guestbook_entries (wedding_id, guest_id, name, message, is_approved, is_pinned, created_at)
  VALUES (NEW.wedding_id, NEW.id, v_name, v_msg, false, false, coalesce(NEW.rsvp_responded_at, NEW.created_at, now()))
  ON CONFLICT (wedding_id, guest_id) WHERE guest_id IS NOT NULL
  DO UPDATE SET
    name = EXCLUDED.name,
    message = EXCLUDED.message;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_guest_message_to_guestbook ON public.guests;
CREATE TRIGGER trg_sync_guest_message_to_guestbook
  AFTER INSERT OR UPDATE OF message, first_name, last_name ON public.guests
  FOR EACH ROW
  WHEN (length(trim(coalesce(NEW.message, ''))) > 0)
  EXECUTE FUNCTION public.sync_guest_message_to_guestbook();

-- Backfill existing RSVP messages as pending approval
INSERT INTO public.guestbook_entries (wedding_id, guest_id, name, message, is_approved, is_pinned, created_at)
SELECT
  g.wedding_id,
  g.id,
  CASE
    WHEN length(trim(concat_ws(' ', g.first_name, g.last_name))) > 0
      THEN trim(concat_ws(' ', g.first_name, g.last_name))
    ELSE 'Invité'
  END,
  trim(g.message),
  false,
  false,
  coalesce(g.rsvp_responded_at, g.created_at, now())
FROM public.guests g
WHERE length(trim(coalesce(g.message, ''))) > 0
ON CONFLICT (wedding_id, guest_id) WHERE guest_id IS NOT NULL DO NOTHING;