import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MAX_BYTES = 50 * 1024 * 1024; // 50 MB
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_EXT: Record<string, string[]> = {
  gallery: ["jpg", "jpeg", "png", "webp", "gif", "heic", "heif", "mp4", "mov", "webm", "m4a", "mp3", "ogg", "wav"],
  vendor_submission: ["jpg", "jpeg", "png", "webp", "gif", "mp4", "mov", "webm"],
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const form = await req.formData();
    const kind = String(form.get("kind") || "");
    const file = form.get("file");
    if (!(file instanceof File)) return json({ error: "Missing file" }, 400);
    if (file.size <= 0 || file.size > MAX_BYTES) return json({ error: "File too large (max 50 MB)" }, 400);
    if (kind !== "gallery" && kind !== "vendor_submission") return json({ error: "Invalid upload kind" }, 400);

    const rawExt = (String(form.get("ext") || "") || file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!ALLOWED_EXT[kind].includes(rawExt)) return json({ error: "Unsupported file type" }, 400);

    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );

    let bucket = "";
    let path = "";
    const contentType = file.type || "application/octet-stream";

    if (kind === "gallery") {
      const weddingId = String(form.get("wedding_id") || "");
      if (!UUID_RE.test(weddingId)) return json({ error: "Invalid wedding_id" }, 400);
      const { data: active, error: actErr } = await sb.rpc("wedding_is_active", { _wedding_id: weddingId });
      if (actErr || !active) return json({ error: "Wedding not found or inactive" }, 403);
      bucket = "gallery";
      path = `${weddingId}/${crypto.randomUUID()}.${rawExt}`;
    } else {
      const safeBase = (file.name || `media.${rawExt}`).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
      bucket = "vendors";
      path = `submissions/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeBase}`;
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const { error: upErr } = await sb.storage.from(bucket).upload(path, bytes, {
      contentType,
      cacheControl: "3600",
      upsert: false,
    });
    if (upErr) return json({ error: upErr.message }, 500);

    const { data: pub } = sb.storage.from(bucket).getPublicUrl(path);
    return json({ path, publicUrl: pub.publicUrl });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Upload failed" }, 500);
  }
});