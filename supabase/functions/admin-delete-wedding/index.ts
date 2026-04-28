// Admin-only: fully delete a wedding and the linked auth user.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const auth = req.headers.get("Authorization") || "";
    const { data: { user } } = await sb.auth.getUser(auth.replace("Bearer ", ""));
    if (!user) throw new Error("unauthorized");
    const { data: adm } = await sb.from("admins").select("id").eq("user_id", user.id).maybeSingle();
    if (!adm) throw new Error("forbidden");

    const { wedding_id } = await req.json();
    const { data: w } = await sb.from("weddings").select("user_id").eq("id", wedding_id).maybeSingle();
    if (!w) throw new Error("not found");

    // Cascade delete (no FK cascade in schema, do it manually for child tables)
    const tables = ["guests","tasks","budget_items","menus","vendors","gallery_photos","guestbook_entries","moodboard_items","journal_entries","gift_items","cagnotte","envelope_invites","plan_tables","activities"];
    for (const t of tables) {
      await sb.from(t).delete().eq("wedding_id", wedding_id);
    }
    await sb.from("weddings").delete().eq("id", wedding_id);
    await sb.auth.admin.deleteUser(w.user_id);

    return new Response(JSON.stringify({ success: true }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || String(e) }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
