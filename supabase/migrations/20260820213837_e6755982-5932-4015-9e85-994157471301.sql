
REVOKE EXECUTE ON FUNCTION public.log_activity(uuid, text, text) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.activity_guests() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.activity_documents() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.activity_tasks() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.activity_vendor_favorites() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.activity_savings() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.activity_guestbook() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.activity_gallery() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.activity_budget() FROM anon, authenticated;
