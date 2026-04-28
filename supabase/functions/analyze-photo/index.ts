// Analyzes a wedding photo via Lovable AI Gateway (vision) to detect the bride/groom.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const { photo_id } = await req.json();
    if (!photo_id) return new Response(JSON.stringify({ error: "photo_id required" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
    const sb = createClient(SUPABASE_URL, SERVICE_KEY);

    const { data: photo, error } = await sb.from("gallery_photos").select("*").eq("id", photo_id).maybeSingle();
    if (error || !photo) throw new Error("photo not found");

    const { data: pub } = sb.storage.from("gallery").getPublicUrl(photo.storage_path);
    const imageUrl = pub.publicUrl;

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "Tu analyses des photos de mariage. Réponds toujours via l'outil fourni." },
          { role: "user", content: [
            { type: "text", text: "Y a-t-il une ou plusieurs personnes vêtues en tenue de mariage (robe blanche, costume marié, voile, tenue de cérémonie) qui semblent être les mariés principaux ?" },
            { type: "image_url", image_url: { url: imageUrl } },
          ]},
        ],
        tools: [{ type: "function", function: {
          name: "report_photo",
          description: "Signale la présence des mariés.",
          parameters: { type: "object", properties: {
            has_couple: { type: "boolean" },
            confidence: { type: "string", enum: ["high","medium","low"] },
            description: { type: "string", description: "Description courte en français" },
          }, required: ["has_couple","confidence","description"], additionalProperties: false } } }],
        tool_choice: { type: "function", function: { name: "report_photo" } },
      }),
    });

    if (!aiRes.ok) {
      const t = await aiRes.text();
      console.error("AI error", aiRes.status, t);
      if (aiRes.status === 429) return new Response(JSON.stringify({ error: "rate_limited" }), { status: 429, headers: { ...cors, "Content-Type": "application/json" } });
      if (aiRes.status === 402) return new Response(JSON.stringify({ error: "credits" }), { status: 402, headers: { ...cors, "Content-Type": "application/json" } });
      throw new Error("ai_failed");
    }
    const ai = await aiRes.json();
    const args = JSON.parse(ai.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments || "{}");

    await sb.from("gallery_photos").update({
      ai_analyzed: true,
      has_couple: !!args.has_couple,
      ai_confidence: args.confidence || "low",
      ai_description: args.description || "",
    }).eq("id", photo_id);

    return new Response(JSON.stringify({ success: true, ...args }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
