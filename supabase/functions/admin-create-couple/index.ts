// Admin-only: create a couple account + initial wedding row.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function requireAdmin(req: Request, sb: any) {
  const auth = req.headers.get("Authorization") || "";
  const token = auth.replace("Bearer ", "");
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) throw new Error("unauthorized");
  const { data: a } = await sb.from("admins").select("id").eq("user_id", user.id).maybeSingle();
  if (!a) throw new Error("forbidden");
  return user;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sb = createClient(SUPABASE_URL, SERVICE_KEY);

    await requireAdmin(req, sb);
    const body = await req.json();
    const { email, password, partner1_name, partner2_name, wedding_date, plan, slug, planner_user_id, client_label } = body;
    if (!partner1_name || !partner2_name || !slug) throw new Error("missing fields");

    // Mariage rattaché à un organisateur existant : pas de nouveau compte utilisateur
    if (planner_user_id) {
      const { data: planner, error: pErr } = await sb
        .from("planner_profiles").select("user_id,email").eq("user_id", planner_user_id).maybeSingle();
      if (pErr) throw pErr;
      if (!planner) throw new Error("organisateur introuvable");
      const { error: wErr } = await sb.from("weddings").insert({
        user_id: planner_user_id, planner_id: planner_user_id,
        client_label: client_label || `${partner1_name} & ${partner2_name}`,
        email: email || planner.email, partner1_name, partner2_name,
        wedding_date: wedding_date || null, plan: plan || "free", slug,
      });
      if (wErr) throw wErr;
      return new Response(JSON.stringify({ success: true, planner_user_id }), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    if (!email || !password) throw new Error("missing fields");


    const { data: created, error: createErr } = await sb.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: { partner1_name, partner2_name },
    });
    if (createErr) throw createErr;

    const { error: wErr } = await sb.from("weddings").insert({
      user_id: created.user.id, email, partner1_name, partner2_name,
      wedding_date: wedding_date || null, plan: plan || "free", slug,
    });
    if (wErr) {
      await sb.auth.admin.deleteUser(created.user.id);
      throw wErr;
    }

    return new Response(JSON.stringify({ success: true, user_id: created.user.id }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e: any) {
    console.error(e);
    return new Response(JSON.stringify({ error: e.message || String(e) }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
