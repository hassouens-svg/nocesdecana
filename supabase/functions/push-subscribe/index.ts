import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { ...cors, "Content-Type": "application/json" } });

    const { endpoint, p256dh, auth, user_agent } = await req.json();
    if (!endpoint || !p256dh || !auth) return new Response(JSON.stringify({ error: "missing fields" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });

    await supabase.from("push_subscriptions").upsert(
      { user_id: user.id, endpoint, p256dh, auth, user_agent },
      { onConflict: "user_id,endpoint" }
    );
    // ensure prefs row exists
    await supabase.from("notification_preferences").upsert({ user_id: user.id }, { onConflict: "user_id" });

    return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
