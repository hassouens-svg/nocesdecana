// Notifie l'administrateur : messages de contact, nouveaux comptes, sessions démo.
// Fonction publique (appelée depuis la landing page par des visiteurs non connectés) :
// les entrées sont strictement validées et l'email admin reste côté serveur.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";

const BodySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("support_message"),
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().email().max(255),
    subject: z.string().trim().max(200).optional().default(""),
    message: z.string().trim().min(1).max(4000),
    source: z.string().trim().max(300).optional().default(""),
  }),
  z.object({
    kind: z.literal("new_signup"),
    email: z.string().trim().email().max(255),
    partner1: z.string().trim().min(1).max(80),
    partner2: z.string().trim().min(1).max(80),
    slug: z.string().trim().max(60),
  }),
  z.object({
    kind: z.literal("new_demo"),
    first_name: z.string().trim().max(80).optional().default(""),
    last_name: z.string().trim().max(80).optional().default(""),
    email: z.string().trim().email().max(255).optional().or(z.literal("")).default(""),
  }),
  z.object({
    kind: z.literal("call_request"),
    first_name: z.string().trim().min(1).max(80),
    last_name: z.string().trim().min(1).max(80),
    email: z.string().trim().email().max(255),
    phone: z.string().trim().max(50).optional().default(""),
    preferred_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    preferred_slot: z.string().trim().min(1).max(20),
    message: z.string().trim().max(2000).optional().default(""),
  }),
]);

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);

  try {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Requête invalide." }, 400);
    const body = parsed.data;

    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const sb = createClient(url, serviceKey);

    // Email de contact enregistré dans l'admin (Configuration de la plateforme)
    const { data: cfg } = await sb
      .from("platform_config")
      .select("support_email")
      .limit(1)
      .maybeSingle();
    const adminEmail = (cfg?.support_email || "").trim();

    let templateName = "";
    let templateData: Record<string, unknown> = {};
    let idempotencyKey = "";

    if (body.kind === "support_message") {
      const { data: row, error } = await sb
        .from("support_messages")
        .insert({
          name: body.name,
          email: body.email,
          subject: body.subject || null,
          message: body.message,
          source: body.source || null,
        })
        .select("id")
        .single();
      if (error) {
        console.error("support_messages insert failed", error);
        return json({ error: "Impossible d'enregistrer le message." }, 500);
      }
      templateName = "admin-support-message";
      templateData = {
        name: body.name,
        email: body.email,
        subject: body.subject,
        message: body.message,
        source: body.source,
      };
      idempotencyKey = `support-${row.id}`;
    } else if (body.kind === "new_signup") {
      templateName = "admin-new-signup";
      templateData = {
        kind: "signup",
        partner1: body.partner1,
        partner2: body.partner2,
        email: body.email,
        slug: body.slug,
      };
      idempotencyKey = `signup-${body.slug}`;
    } else if (body.kind === "call_request") {
      const { data: row, error } = await sb
        .from("call_requests")
        .insert({
          first_name: body.first_name,
          last_name: body.last_name,
          email: body.email,
          phone: body.phone || null,
          preferred_date: body.preferred_date,
          preferred_slot: body.preferred_slot,
          message: body.message || null,
        })
        .select("id")
        .single();
      if (error) {
        console.error("call_requests insert failed", error);
        return json({ error: "Impossible d'enregistrer la demande." }, 500);
      }
      templateName = "admin-call-request";
      templateData = {
        firstName: body.first_name,
        lastName: body.last_name,
        email: body.email,
        phone: body.phone,
        preferredDate: body.preferred_date,
        preferredSlot: body.preferred_slot,
        message: body.message,
      };
      idempotencyKey = `call-request-${row.id}`;
    } else {
      templateName = "admin-new-signup";
      templateData = {
        kind: "demo",
        firstName: body.first_name,
        lastName: body.last_name,
        email: body.email,
      };
      idempotencyKey = `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }

    if (adminEmail) {
      const res = await fetch(`${url}/functions/v1/send-transactional-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
        body: JSON.stringify({
          templateName,
          recipientEmail: adminEmail,
          idempotencyKey,
          templateData,
        }),
      });
      if (!res.ok) {
        console.error("send-transactional-email failed", res.status, await res.text());
      }
    } else {
      console.warn("Aucun email de contact configuré — notification email non envoyée.");
    }

    return json({ success: true });
  } catch (e) {
    return json({ error: (e as Error)?.message || "Erreur serveur" }, 500);
  }
});
