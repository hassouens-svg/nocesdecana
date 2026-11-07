ALTER TABLE public.cagnotte ADD COLUMN IF NOT EXISTS show_on_invitation boolean NOT NULL DEFAULT true;
ALTER TABLE public.cagnotte ADD COLUMN IF NOT EXISTS payment_button_label text NOT NULL DEFAULT 'Faire un cadeau';
CREATE OR REPLACE FUNCTION public.validate_cagnotte_input() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF length(coalesce(NEW.payment_button_label,'')) > 100 OR length(coalesce(NEW.title,'')) > 200 OR length(coalesce(NEW.description,'')) > 4000 OR length(coalesce(NEW.intro_message,'')) > 4000 THEN RAISE EXCEPTION 'Texte trop long'; END IF;
 IF coalesce(NEW.payment_url,'') <> '' AND (NEW.payment_url !~ '^https://' OR length(NEW.payment_url) > 2000) THEN RAISE EXCEPTION 'Le lien de paiement doit commencer par https://'; END IF;
 IF coalesce(NEW.goal_amount,0) < 0 OR coalesce(NEW.current_amount,0) < 0 THEN RAISE EXCEPTION 'Montant invalide'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER validate_cagnotte_input_trg BEFORE INSERT OR UPDATE ON public.cagnotte FOR EACH ROW EXECUTE FUNCTION public.validate_cagnotte_input();
CREATE OR REPLACE FUNCTION public.rsvp_get_roster(_slug text)
RETURNS TABLE(id uuid, first_name text, last_name text, already_registered boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 WITH available AS (SELECT w.id FROM public.weddings w WHERE w.slug = _slug AND NOT coalesce(w.is_suspended,false)),
 combined AS (
 SELECT r.id,r.first_name,r.last_name,
 EXISTS (SELECT 1 FROM public.guests g WHERE g.wedding_id=r.wedding_id AND g.rsvp_status IN ('yes','no','maybe','confirmed','declined') AND (g.id=r.matched_guest_id OR public.rsvp_norm(g.first_name || coalesce(g.last_name,'')) = public.rsvp_norm(r.first_name || coalesce(r.last_name,'')))) AS already_registered
 FROM public.guest_roster r JOIN available w ON w.id=r.wedding_id
 UNION ALL
 SELECT g.id,g.first_name,g.last_name,coalesce(g.rsvp_status IN ('yes','no','maybe','confirmed','declined'),false)
 FROM public.guests g JOIN available w ON w.id=g.wedding_id
 WHERE NOT EXISTS (SELECT 1 FROM public.guest_roster r WHERE r.wedding_id=g.wedding_id AND (r.matched_guest_id=g.id OR public.rsvp_norm(r.first_name || coalesce(r.last_name,''))=public.rsvp_norm(g.first_name || coalesce(g.last_name,''))))
 ) SELECT c.id,c.first_name,c.last_name,c.already_registered FROM combined c ORDER BY c.first_name,c.last_name;
$$;
REVOKE ALL ON FUNCTION public.rsvp_get_roster(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rsvp_get_roster(text) TO anon,authenticated,service_role;