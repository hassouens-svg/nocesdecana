// Edge function servant une page HTML avec meta OG pour les crawlers (WhatsApp, Facebook, Twitter, etc.)
// Usage: https://<project>.supabase.co/functions/v1/og-wedding?slug=<slug>
// Les humains sont redirigés vers le site, les bots reçoivent les meta tags.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const PUBLIC_SITE = "https://nocesdecana.app";

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const isBot = (ua: string) =>
  /bot|crawler|spider|facebookexternalhit|whatsapp|twitterbot|slackbot|telegrambot|linkedinbot|discordbot|pinterest|embedly|googlebot|bingbot|preview/i.test(
    ua
  );

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const url = new URL(req.url);
  const slug = url.searchParams.get("slug");
  const ua = req.headers.get("user-agent") || "";
  const isInvitation = url.searchParams.get("type") === "invitation";
  const guest = url.searchParams.get("guest");
  const target = !slug
    ? PUBLIC_SITE
    : isInvitation
      ? `${PUBLIC_SITE}/invitation/${encodeURIComponent(slug)}${guest ? `?guest=${encodeURIComponent(guest)}` : ""}`
      : `${PUBLIC_SITE}/${slug}`;

  if (!slug) {
    return Response.redirect(PUBLIC_SITE, 302);
  }

  // Si ce n'est pas un bot, redirige vers le site
  if (!isBot(ua)) {
    return Response.redirect(target, 302);
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: w } = await supabase
      .from("weddings")
      .select(
        "partner1_name, partner2_name, wedding_date, hero_image_url, story_image_url, ceremony_image_url, reception_image_url, closing_image_url, couple_photo_url, id"
      )
      .eq("slug", slug)
      .maybeSingle();

    let image = "";

    // Priorité absolue : 1ère photo approuvée de la galerie (= "première photo sur le site")
    if (w?.id) {
      const { data: photo } = await supabase
        .from("gallery_photos")
        .select("storage_path")
        .eq("wedding_id", w.id)
        .eq("is_approved", true)
        .order("uploaded_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (photo?.storage_path) {
        image = /^https?:\/\//.test(photo.storage_path)
          ? photo.storage_path
          : `${SUPABASE_URL}/storage/v1/object/public/gallery/${photo.storage_path}`;
      }
    }

    // Sinon, retombe sur les images du site dans l'ordre d'apparition
    if (!image) {
      image =
        w?.hero_image_url ||
        w?.couple_photo_url ||
        w?.story_image_url ||
        w?.ceremony_image_url ||
        w?.reception_image_url ||
        w?.closing_image_url ||
        "";
    }

    if (!image) {
      image = `${SUPABASE_URL}/storage/v1/object/public/gallery/brand%2Fog-noces-de-cana.png`;
    }

    const title = w
      ? isInvitation
        ? `Invitation au mariage de ${w.partner1_name} & ${w.partner2_name}`
        : `${w.partner1_name} & ${w.partner2_name} — Mariage`
      : "Noces de Cana";
    const dateStr = w?.wedding_date
      ? new Date(w.wedding_date).toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "";
    const desc = w
      ? `Vous êtes invité·e au mariage de ${w.partner1_name} & ${w.partner2_name}${dateStr ? ` le ${dateStr}` : ""}. Découvrez le site et confirmez votre présence.`
      : "Découvrez notre site de mariage.";

    const html = `<!doctype html>
<html lang="fr"><head>
<meta charset="utf-8"/>
<title>${escape(title)}</title>
<meta name="description" content="${escape(desc)}"/>
<meta property="og:type" content="website"/>
<meta property="og:title" content="${escape(title)}"/>
<meta property="og:description" content="${escape(desc)}"/>
<meta property="og:image" content="${escape(image)}"/>
<meta property="og:url" content="${escape(target)}"/>
<meta property="og:site_name" content="Noces de Cana"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${escape(title)}"/>
<meta name="twitter:description" content="${escape(desc)}"/>
<meta name="twitter:image" content="${escape(image)}"/>
<link rel="canonical" href="${escape(target)}"/>
<meta http-equiv="refresh" content="0; url=${escape(target)}"/>
</head><body><a href="${escape(target)}">${escape(title)}</a></body></html>`;

    return new Response(html, {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
    });
  } catch (e) {
    return Response.redirect(target, 302);
  }
});
