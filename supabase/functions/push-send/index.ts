import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const VAPID_PUBLIC = Deno.env.get("VAPID_PUBLIC_KEY")!;
const VAPID_PRIVATE = Deno.env.get("VAPID_PRIVATE_KEY")!;
let VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") || "mailto:contact@nocesdecana.app";
// web-push requires mailto: or https:// URL
if (!/^(mailto:|https?:\/\/)/i.test(VAPID_SUBJECT)) {
  VAPID_SUBJECT = VAPID_SUBJECT.includes("@") ? `mailto:${VAPID_SUBJECT}` : `https://${VAPID_SUBJECT}`;
}
webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

interface Body {
  test?: boolean;
  user_ids?: string[];
  pref_key?: "task_assigned" | "task_updated" | "rsvp_received" | "reminders";
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    const { data: { user } } = await admin.auth.getUser(token);

    const payload = (await req.json()) as Body;
    let userIds: string[] = payload.user_ids || [];
    if (payload.test) {
      if (!user) return new Response("unauthorized", { status: 401, headers: cors });
      userIds = [user.id];
    }
    if (!userIds.length) return new Response(JSON.stringify({ sent: 0 }), { headers: { ...cors, "Content-Type": "application/json" } });

    // Filter by preference
    if (payload.pref_key && !payload.test) {
      const { data: prefs } = await admin.from("notification_preferences").select("user_id").in("user_id", userIds).eq(payload.pref_key, true);
      const allowed = new Set((prefs || []).map((p: any) => p.user_id));
      // users with no prefs row default to all-on, keep them
      const { data: existing } = await admin.from("notification_preferences").select("user_id").in("user_id", userIds);
      const known = new Set((existing || []).map((p: any) => p.user_id));
      userIds = userIds.filter((id) => allowed.has(id) || !known.has(id));
    }
    if (!userIds.length) return new Response(JSON.stringify({ sent: 0, filtered: true }), { headers: { ...cors, "Content-Type": "application/json" } });

    const { data: subs } = await admin.from("push_subscriptions").select("*").in("user_id", userIds);
    let sent = 0;
    const data = JSON.stringify({ title: payload.title, body: payload.body, url: payload.url, tag: payload.tag });
    await Promise.all((subs || []).map(async (s: any) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, data);
        sent++;
      } catch (err: any) {
        if (err.statusCode === 404 || err.statusCode === 410) {
          await admin.from("push_subscriptions").delete().eq("id", s.id);
        }
      }
    }));
    return new Response(JSON.stringify({ sent }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
