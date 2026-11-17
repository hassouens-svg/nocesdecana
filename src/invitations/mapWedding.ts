import type { ProgramStep, Venue, WeddingData } from "./types";
import { resolveLovusContent } from "./lovusContent";
import { rsvpRules } from "@/lib/rsvpRules";
import { siteNames } from "@/lib/envelope";

/** "14h30", "14:30", "14h" -> "14:30" ; otherwise null */
export function parseTime(t?: string | null): string | null {
  if (!t) return null;
  const m = t.trim().match(/^(\d{1,2})\s*[h:]\s*(\d{2})?/i);
  if (!m) return null;
  const h = +m[1], mi = m[2] ? +m[2] : 0;
  if (h > 23 || mi > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
}

export function mapsUrl(gps?: string | null, address?: string | null, name?: string | null): string {
  if (gps && /^https?:\/\//i.test(gps)) return gps;
  const q = [name, address].filter(Boolean).join(", ") || gps || "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

function venue(name?: string | null, address?: string | null, time?: string | null, gps?: string | null): Venue | null {
  if (!name && !address) return null;
  return { name: name || "", address: address || "", time: time || "", maps_url: mapsUrl(gps, address, name) };
}

/** Programme sent in the RSVP confirmation email: exactly the steps shown on the public site
 * (same filtering, same order), with the photo chosen for each step in the Lovus editor. */
export function emailProgram(w: any): { time: string; title: string; description?: string; location?: string; address?: string; image_url?: string }[] {
  const lovus = /^lovus(-[23])?$/.test(w?.invitation_template || "");
  const content = lovus ? resolveLovusContent(w.invitation_content) : null;
  if (w?.sections_enabled?.program === false || content?.hidden.includes("program")) return [];
  let items = w?.program_items;
  if (typeof items === "string") { try { items = JSON.parse(items || "[]"); } catch { items = []; } }
  return toWeddingData({ ...w, program_items: items }).program.map((s, i) => {
    const image = content?.program.step_photos[i] || s.image;
    return { time: s.time, title: s.title, description: s.description, location: s.location, address: s.address, ...(image ? { image_url: image } : {}) };
  });
}

/** Converts a weddings row into the WeddingData shared by all templates. */
export function toWeddingData(w: any, guest?: { id: string; first_name: string } | null): WeddingData {
  const [bride, groom] = siteNames(w.partner1_name, w.partner2_name, w.envelope_names);
  const time = parseTime(w.ceremony_time);
  const program: ProgramStep[] = (Array.isArray(w.program_items) ? w.program_items : [])
    .filter((p: any) => p && (p.title || p.time))
    .map((p: any) => ({ time: p.time || "", title: p.title || "", description: p.description || undefined, location: p.location || undefined, address: p.address || undefined, image: typeof p.image_url === "string" && p.image_url ? p.image_url : undefined }));
  const gallery = ((w.invitation_gallery?.length ? w.invitation_gallery : w.floating_photos) || [])
    .filter((u: unknown) => typeof u === "string" && u)
    .slice(0, 6);
  return {
    wedding_id: w.id,
    slug: w.slug,
    bride_name: bride,
    groom_name: groom,
    wedding_date: w.wedding_date ? (time ? `${w.wedding_date}T${time}` : w.wedding_date) : null,
    timezone: w.timezone || "Europe/Paris",
    ceremony: venue(w.ceremony_location, w.ceremony_address, w.ceremony_time, w.ceremony_gps),
    reception: venue(w.reception_location, w.reception_address, w.reception_time, w.reception_gps),
    invitation_message: w.welcome_message || "Nous avons la joie de vous convier à notre mariage.",
    quote: w.invitation_quote || undefined,
    program,
    photos: { main: w.couple_photo_url || w.hero_image_url || null, gallery },
    dress_code: w.dress_code || undefined,
    music_url: w.music_enabled && w.music_url ? w.music_url : undefined,
    music_autoplay: w.music_autoplay !== false,
    rsvp_deadline: w.rsvp_deadline || null,
    rsvp_rules: rsvpRules(w),
    site_palette: {
      colors: (Array.isArray(w.palette_colors) ? w.palette_colors : []).filter((c: unknown) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c as string)),
      image: w.palette_image_url || null,
      text: w.color_palette_text || "",
    },
    accommodations: (Array.isArray(w.accommodations) ? w.accommodations : []).filter((a: any) => a && a.name),
    sections_enabled: w.sections_enabled && typeof w.sections_enabled === "object" ? w.sections_enabled : {},
    guest_name: guest?.first_name || undefined,
    guest_id: guest?.id || undefined,
    content: w.invitation_content && typeof w.invitation_content === "object" ? w.invitation_content : undefined,
  };
}

/** Sample data for template previews in the picker. */
export const SAMPLE_WEDDING: WeddingData = {
  wedding_id: "sample", slug: "exemple", bride_name: "Fanny", groom_name: "Josy",
  wedding_date: "2027-06-12T15:00", timezone: "Europe/Paris",
  ceremony: { name: "Église Saint-Pierre", address: "Paris", time: "15h00", maps_url: "https://www.google.com/maps/search/?api=1&query=%C3%89glise%20Saint-Pierre%20Paris" },
  reception: { name: "Domaine des Roses", address: "Versailles", time: "19h00", maps_url: "https://www.google.com/maps/search/?api=1&query=Domaine%20des%20Roses%20Versailles" },
  invitation_message: "Nous avons la joie de vous convier à notre mariage.",
  quote: "L'amour est patient, l'amour est bon.",
  program: [{ time: "15h00", title: "Cérémonie" }, { time: "17h00", title: "Vin d'honneur" }, { time: "19h30", title: "Dîner" }],
  photos: { main: null, gallery: [] }, rsvp_deadline: "2027-05-01", guest_name: "Paul",
};

/** Lovus colours follow the site's "Palette personnalisée" (main colour -> accents, background colour -> page background). */
export function lovusThemeOverrides(w: any): Record<string, unknown> {
  const t = w?.invitation_theme && typeof w.invitation_theme === "object" ? { ...w.invitation_theme } : {};
  if (w?.primary_color) t.accent = w.primary_color;
  if (w?.secondary_color) t.secondary = w.secondary_color;
  return t;
}
