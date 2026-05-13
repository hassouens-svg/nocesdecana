// Analyse 3 photos d'une salle de réception et estime ses dimensions/couleurs
// pour générer une représentation 3D paramétrique.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface Body {
  photoUrls: string[]; // 3 URLs publiques
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY missing" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { photoUrls } = (await req.json()) as Body;
    if (!Array.isArray(photoUrls) || photoUrls.length === 0) {
      return new Response(JSON.stringify({ error: "photoUrls required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const content: any[] = [
      {
        type: "text",
        text: `Tu es un expert en architecture d'intérieur. Analyse ces ${photoUrls.length} photo(s) d'une salle de réception/mariage et estime :
- Les dimensions approximatives (largeur, longueur, hauteur en mètres). Si incertain, donne une estimation raisonnable pour une salle de mariage (typiquement 10-20m de côté, hauteur 3-5m).
- La couleur dominante des murs (hex).
- La couleur dominante du sol (hex).
- Le style (moderne, rustique, classique, château, grange, salle des fêtes...).
- Une attribution probable de chaque photo à un mur (front, back, left, right) — si tu ne sais pas, mets "front", "back", "left" dans l'ordre.

Réponds STRICTEMENT en JSON valide, sans markdown, sans explication, format :
{"width_m": number, "length_m": number, "height_m": number, "wall_color": "#XXXXXX", "floor_color": "#XXXXXX", "style": "string", "wall_assignments": ["front"|"back"|"left"|"right", ...]}`,
      },
      ...photoUrls.map((url) => ({ type: "image_url", image_url: { url } })),
    ];

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content }],
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      return new Response(JSON.stringify({ error: "AI gateway error", status: aiRes.status, detail: errText }), {
        status: aiRes.status === 429 || aiRes.status === 402 ? aiRes.status : 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiJson = await aiRes.json();
    const raw: string = aiJson?.choices?.[0]?.message?.content || "";
    // Strip eventual ```json fences
    const cleaned = raw.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();
    let parsed: any;
    try { parsed = JSON.parse(cleaned); } catch {
      // Fallback to safe defaults
      parsed = { width_m: 12, length_m: 16, height_m: 4, wall_color: "#F5F1E8", floor_color: "#8B7355", style: "classique", wall_assignments: ["front", "back", "left"] };
    }

    return new Response(JSON.stringify(parsed), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
