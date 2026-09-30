// Admin only: send a branded email (reply or new message) from the project domain.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";

const Body = z.object({
  to: z.string().trim().email().max(255),
  name: z.string().trim().max(120).optional().default(""),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(8000),
  originalMessage: z.string().max(4000).optional().default(""),
  supportMessageId: z.string().uuid().optional(),
});

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sb = createClient(url, service);

    const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const { data: { user } } = await sb.auth.getUser(token);
    if (!user) return json({ error: "Non connecté" }, 401);
    const { data: adm } = await sb.from("admins").select("id").eq("user_id", user.id).maybeSingle();
    if (!adm) return json({ error: "Accès refusé" }, 403);

    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Champs invalides", details: parsed.error.flatten().fieldErrors }, 400);
    const b = parsed.data;

    const res = await fetch(`${url}/functions/v1/send-transactional-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: service, Authorization: `Bearer ${service}` },
      body: JSON.stringify({
        templateName: "admin-reply",
        recipientEmail: b.to,
        idempotencyKey: `admin-mail-${crypto.randomUUID()}`,
        templateData: { name: b.name, subject: b.subject, message: b.message, originalMessage: b.originalMessage },
      }),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error("send failed", res.status, text);
      return json({ error: "Envoi impossible", details: text }, 502);
    }
    if (b.supportMessageId) {
      await sb.from("support_messages").update({ read: true }).eq("id", b.supportMessageId);
    }
    return json({ success: true });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
