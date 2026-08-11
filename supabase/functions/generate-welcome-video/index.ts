// Génération ponctuelle de la vidéo d'accueil (avatar de bienvenue) via la AI Gateway.
// Usage interne uniquement : protégée par un jeton dédié, jamais appelée depuis le code client.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const GEN_TOKEN = "wvg_7f4a9c2e1b8d4f6a3c5e7b9d2f4a6c8e1b3d5f7a9c2e4b6d8f0a1c3e5b7d9f2";
const GATEWAY = "https://ai.gateway.lovable.dev/v1/videos";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.headers.get("x-gen-token") !== GEN_TOKEN) return json({ error: "unauthorized" }, 401);

  const key = Deno.env.get("LOVABLE_API_KEY");
  if (!key) return json({ error: "missing_lovable_api_key" }, 500);

  const body = await req.json().catch(() => ({} as Record<string, unknown>));

  if (body.action === "create") {
    const res = await fetch(GATEWAY, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: typeof body.model === "string" ? body.model : "google/veo-3.1",
        prompt: body.prompt,
        seconds: "8",
        size: "1280x720",
        input_reference: body.input_reference,
      }),
    });
    const data = await res.json().catch(() => ({ error: "bad_gateway_response" }));
    return json(data, res.status);
  }

  if (body.action === "status") {
    const res = await fetch(`${GATEWAY}/${body.id}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    const job = await res.json().catch(() => null);
    if (!job) return json({ error: "bad_gateway_response" }, 502);
    if (job.status !== "completed") return json(job);

    // Terminé : on télécharge le MP4 (redirection suivie automatiquement) et on le renvoie.
    const vid = await fetch(`${GATEWAY}/${body.id}/content`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!vid.ok || !vid.body) return json({ error: "download_failed", status: vid.status }, 502);
    return new Response(vid.body, {
      headers: { ...corsHeaders, "Content-Type": "video/mp4" },
    });
  }

  return json({ error: "unknown_action" }, 400);
});
