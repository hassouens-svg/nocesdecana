CREATE TABLE public.call_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text,
  preferred_date date NOT NULL,
  preferred_slot text NOT NULL,
  message text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, UPDATE, DELETE ON public.call_requests TO authenticated;
GRANT ALL ON public.call_requests TO service_role;

ALTER TABLE public.call_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage call requests"
ON public.call_requests
FOR ALL
TO authenticated
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

CREATE TRIGGER update_call_requests_updated_at
BEFORE UPDATE ON public.call_requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();