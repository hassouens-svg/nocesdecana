// Deletes expired demo weddings and their auth users.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: expired, error } = await sb
      .from("weddings")
      .select("id, user_id")
      .eq("is_demo", true)
      .lt("demo_expires_at", new Date().toISOString());
    if (error) throw error;

    let deleted = 0;
    for (const w of expired ?? []) {
      await sb.from("weddings").delete().eq("id", w.id);
      try { await sb.auth.admin.deleteUser(w.user_id); } catch { /* ignore */ }
      deleted++;
    }
    return new Response(JSON.stringify({ deleted }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e: any) {
    console.error(e);
    return new Response(JSON.stringify({ error: e.message || String(e) }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
