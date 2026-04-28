// Admin-only: generate a new password for a couple account and return it once.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function genPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < 14; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s + "!2";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sb = createClient(SUPABASE_URL, SERVICE_KEY);

    const auth = req.headers.get("Authorization") || "";
    const { data: { user } } = await sb.auth.getUser(auth.replace("Bearer ", ""));
    if (!user) throw new Error("unauthorized");
    const { data: adm } = await sb.from("admins").select("id").eq("user_id", user.id).maybeSingle();
    if (!adm) throw new Error("forbidden");

    const { user_id } = await req.json();
    if (!user_id) throw new Error("user_id required");

    const newPwd = genPassword();
    const { error } = await sb.auth.admin.updateUserById(user_id, { password: newPwd });
    if (error) throw error;

    return new Response(JSON.stringify({ success: true, password: newPwd }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || String(e) }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
