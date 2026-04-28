// One-time: create the first super-admin if no admin exists yet.
// Public endpoint but only works when the admins table is empty.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { count } = await sb.from("admins").select("*", { count: "exact", head: true });
    if ((count || 0) > 0) {
      return new Response(JSON.stringify({ error: "admin_exists" }), { status: 403, headers: { ...cors, "Content-Type": "application/json" } });
    }

    const { email, password } = await req.json();
    if (!email || !password) throw new Error("email and password required");

    // Try to find existing user, else create
    let userId: string | null = null;
    const { data: list } = await sb.auth.admin.listUsers();
    const found = list.users.find((u: any) => u.email?.toLowerCase() === email.toLowerCase());
    if (found) {
      userId = found.id;
      await sb.auth.admin.updateUserById(userId, { password, email_confirm: true });
    } else {
      const { data: created, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
      if (error) throw error;
      userId = created.user.id;
    }

    await sb.from("admins").insert({ user_id: userId, email });

    return new Response(JSON.stringify({ success: true, email }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || String(e) }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
