// Temporary one-shot: reset password for the existing super-admin.
// Public endpoint, but only resets a hardcoded admin user_id.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ADMIN_USER_ID = "0f023909-3c27-4265-a4c9-84221dfacd71";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );
    const { password, new_email } = await req.json();
    if (!password) throw new Error("password required");

    const update: any = { password, email_confirm: true };
    if (new_email) update.email = new_email;

    const { error } = await sb.auth.admin.updateUserById(ADMIN_USER_ID, update);
    if (error) throw error;

    if (new_email) {
      await sb.from("admins").update({ email: new_email }).eq("user_id", ADMIN_USER_ID);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || String(e) }), {
      status: 400,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
