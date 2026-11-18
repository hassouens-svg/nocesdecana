ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS partner1_email text,
  ADD COLUMN IF NOT EXISTS partner2_email text;

ALTER TABLE public.weddings
  ADD CONSTRAINT weddings_partner_emails_len CHECK (
    coalesce(length(partner1_email),0) <= 255 AND coalesce(length(partner2_email),0) <= 255
  );

-- Keep the partners' private emails out of the public wedding payload.
CREATE OR REPLACE FUNCTION public.get_public_wedding(_slug text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT to_jsonb(w) - ARRAY['page_password','checkin_token','email','partner1_email','partner2_email','planner_id','client_label','notify_rsvp','notify_photo','notify_tasks','demo_expires_at']
  FROM public.weddings w WHERE w.slug = _slug LIMIT 1;
$function$;