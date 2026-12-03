/**
 * Content of the guest's PDF invitation, built from what the public site shows.
 * For Lovus invitations, the editor's settings win (photos, titles, texts, hidden
 * sections, order, extra blocks), exactly like on the site; other templates use
 * the "Ma page" fields. Pure: no network, no PDF — see invitationPdf.ts.
 */
import { emailProgram, mapsUrl } from "@/invitations/mapWedding";
import { resolveLovusContent, resolveLovusHeroPhotos } from "@/invitations/lovusContent";
import { siteNames } from "@/lib/envelope";
import { giftSectionLabel, giftVisible, paymentLabel } from "@/lib/gifts";
import { applyPdfParts, pdfParts } from "@/lib/pdfParts";
import { stripRichText } from "@/lib/richText";

export type RecapLink = { label: string; url: string };
export type RecapPlace = { title: string; name: string; address: string; time: string; mapsUrl: string; photo?: string };
export type RecapStep = { time: string; title: string; description?: string; location?: string; address?: string; image_url?: string };
export type RecapSection =
  | { kind: "story"; title: string; text: string; photo?: string }
  | { kind: "quote"; text: string; author: string }
  | { kind: "places"; title: string; places: RecapPlace[]; mapLabel: string }
  | { kind: "dress"; title: string; text: string }
  | { kind: "program"; title: string; steps: RecapStep[] }
  | { kind: "menu"; title: string; starter?: string; main?: string; dessert?: string }
  | { kind: "gallery"; title: string; photos: string[] }
  | { kind: "palette"; title: string; text: string; colors: string[]; photos: string[] }
  | { kind: "stay"; title: string; text: string; button: string; items: { name: string; meta: string; description: string; url?: string; image?: string }[] }
  | { kind: "gifts"; title: string; text: string; links: RecapLink[]; iban?: string }
  | { kind: "block"; title: string; text: string; image?: string; link?: RecapLink };

export interface InvitationRecap {
  names: [string, string];
  date: string | null;
  eyebrow: string;
  welcome: string;
  guestName: string;
  personalCode?: string;
  tableName?: string;
  coverPhotos: string[];
  accent: string;
  siteUrl: string;
  sections: RecapSection[];
}

export interface RecapGuest {
  first_name: string; last_name?: string | null; personal_code?: string | null; table_name?: string | null;
  starter_choice?: string | null; main_choice?: string | null; dessert_choice?: string | null;
}

const https = (u: unknown): string => (typeof u === "string" && /^https?:\/\//i.test(u.trim()) ? u.trim() : "");
const photos = (v: unknown): string[] => (Array.isArray(v) ? v.map(https).filter(Boolean) : []);
const uniq = (a: string[]) => Array.from(new Set(a.filter(Boolean)));
const list = (v: unknown): any[] => {
  if (typeof v === "string") { try { v = JSON.parse(v || "[]"); } catch { return []; } }
  return Array.isArray(v) ? v : [];
};
const hex = (v: unknown): string[] => (Array.isArray(v) ? v.filter((c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c)) as string[] : []);

export const isLovusTemplate = (t?: string | null) => /^lovus(-[23])?$/.test(t || "");

function formatDate(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(`${iso}T12:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** Gifts block when the couple shows gifts to guests (on the invitation or after the answer). */
function giftsSection(w: any, cag: any, giftCount: number, origin: string, title: string, text: string): RecapSection | null {
  if (!cag) return null;
  if (!giftVisible(cag, "invitation") && !giftVisible(cag, "after")) return null;
  const pay = https(cag.payment_url);
  const iban = typeof cag.iban === "string" && cag.iban.trim() ? cag.iban.trim() : "";
  if (!pay && !iban && giftCount <= 0) return null;
  const links: RecapLink[] = [{ label: giftSectionLabel(cag), url: `${origin}/${w.slug}/cadeaux` }];
  if (pay) links.push({ label: paymentLabel(cag), url: pay });
  return { kind: "gifts", title, text, links, ...(iban ? { iban } : {}) };
}

function staySection(w: any, title: string, text: string, button: string): RecapSection | null {
  const items = list(w.accommodations).filter((a) => a && a.name).map((a) => ({
    name: String(a.name),
    meta: [a.platform, a.distance, a.price].filter(Boolean).join(" · "),
    description: String(a.description || ""),
    ...(https(a.url) ? { url: https(a.url) } : {}),
    ...(https(a.image_url) ? { image: https(a.image_url) } : {}),
  }));
  return items.length ? { kind: "stay", title, text, button, items } : null;
}

function menuSection(g: RecapGuest | null): RecapSection | null {
  if (!g || !(g.starter_choice || g.main_choice || g.dessert_choice)) return null;
  return { kind: "menu", title: "Votre menu", starter: g.starter_choice || undefined, main: g.main_choice || undefined, dessert: g.dessert_choice || undefined };
}

/** The PDF content, limited to the parts the couple chose in Paramètres (essentials by default). */
export function buildInvitationRecap(w: any, guest: RecapGuest | null, cag: any, giftCount: number, origin: string): InvitationRecap {
  return applyPdfParts(buildFullRecap(w, guest, cag, giftCount, origin), pdfParts(w?.invitation_pdf_parts));
}

function buildFullRecap(w: any, guest: RecapGuest | null, cag: any, giftCount: number, origin: string): InvitationRecap {
  const [p1, p2] = siteNames(w.partner1_name, w.partner2_name, w.envelope_names);
  const enabled = (k: string) => w?.sections_enabled?.[k] !== false;
  const gallery = photos(w.invitation_gallery?.length ? w.invitation_gallery : w.floating_photos);
  const main = https(w.couple_photo_url) || https(w.hero_image_url);
  const program = emailProgram(w);
  const dress = typeof w.dress_code === "string" ? w.dress_code.trim() : "";
  const base = {
    names: [p1, p2] as [string, string],
    date: formatDate(w.wedding_date),
    guestName: guest ? `${guest.first_name} ${guest.last_name || ""}`.trim() : "",
    ...(guest?.personal_code ? { personalCode: guest.personal_code } : {}),
    ...(guest?.table_name ? { tableName: guest.table_name } : {}),
    accent: /^#[0-9a-f]{6}$/i.test(w.primary_color || "") ? w.primary_color : "#C9A96E",
    siteUrl: `${origin}/${w.slug}`,
  };
  const defaultWelcome = "Nous serions honoré·es de vous compter parmi nous pour célébrer notre union. Vous trouverez dans les pages suivantes toutes les informations pratiques pour partager ce moment avec nous.";

  if (isLovusTemplate(w.invitation_template)) {
    const c = resolveLovusContent(w.invitation_content);
    const SITE_KEY: Record<string, string> = { program: "program", gallery: "gallery", stay: "accommodations" };
    const shown = (id: string) => !c.hidden.includes(id as never) && (!SITE_KEY[id] || enabled(SITE_KEY[id]));
    const hero = resolveLovusHeroPhotos(c.hero, [main, ...gallery.slice(0, 2)], []);
    const places: RecapPlace[] = [];
    const venue = (title: string, name: string, address: string, time: string, gps: string, photo: string) => {
      if (!name && !address) return;
      places.push({ title, name, address, time, mapsUrl: mapsUrl(gps, address, name), ...(photo ? { photo } : {}) });
    };
    venue(c.events.ceremony_title || "Cérémonie", w.ceremony_location || "", w.ceremony_address || "", w.ceremony_time || "", w.ceremony_gps || "", c.events.ceremony_photo || gallery[2] || "");
    venue(c.events.reception_title || "Réception", w.reception_location || "", w.reception_address || "", w.reception_time || "", w.reception_gps || "", c.events.reception_photo || gallery[3] || "");

    const palColors = hex(w.palette_colors).length ? hex(w.palette_colors) : c.palette.colors;
    const palPhotos = c.palette.photos.length ? c.palette.photos : https(w.palette_image_url) ? [https(w.palette_image_url)] : [];
    const palText = (w.color_palette_text || "").trim() || c.palette.text;
    const galleryPhotos = uniq([...(c.gallery.photos.length ? c.gallery.photos : gallery), ...c.gallery.photos2]);
    const quoteText = w.invitation_content?.quote?.text !== undefined ? c.quote.text : (w.invitation_quote || c.quote.text);
    const quoteAuthor = w.invitation_quote && !w.invitation_content?.quote ? "" : c.quote.author;

    const sections: RecapSection[] = [];
    const push = (s: RecapSection | null) => { if (s) sections.push(s); };
    for (const id of c.order) {
      if (id.startsWith("block:")) {
        const b = c.blocks.find((x) => `block:${x.id}` === id);
        if (b && (b.title || b.text || b.image)) push({ kind: "block", title: b.title, text: b.text, ...(b.image ? { image: b.image } : {}), ...(b.button && b.url ? { link: { label: b.button, url: b.url } } : {}) });
        continue;
      }
      if (id === "gifts") { push(giftsSection(w, cag, giftCount, origin, c.gifts.title, c.gifts.text)); continue; }
      if (!shown(id)) continue;
      if (id === "story" && (c.story.text || c.story.photo)) push({ kind: "story", title: c.story.title, text: stripRichText(c.story.text), ...(c.story.photo ? { photo: c.story.photo } : {}) });
      if (id === "quote" && quoteText) push({ kind: "quote", text: quoteText, author: quoteAuthor });
      if (id === "events") {
        if (places.length) push({ kind: "places", title: "Les lieux", places, mapLabel: c.events.map_button || "Voir sur la carte" });
        if (dress) push({ kind: "dress", title: "Dress code", text: dress });
      }
      if (id === "program") { if (program.length) push({ kind: "program", title: c.program.title || "Le programme", steps: program }); push(menuSection(guest)); }
      if (id === "gallery" && galleryPhotos.length) push({ kind: "gallery", title: c.gallery.title || "Notre galerie", photos: galleryPhotos.slice(0, 6) });
      if (id === "palette" && (palColors.length || palPhotos.length)) push({ kind: "palette", title: c.palette.title || "Notre palette", text: palText, colors: palColors, photos: palPhotos });
      if (id === "stay") push(staySection(w, c.stay.title || "Où dormir ?", c.stay.text, c.stay.button || "Réserver"));
    }
    // Always keep the guest's menu choice, even when the programme is hidden.
    if (!sections.some((s) => s.kind === "menu")) push(menuSection(guest));
    return {
      ...base,
      eyebrow: c.display.hero_eyebrow && c.hero.eyebrow ? c.hero.eyebrow : "Votre invitation",
      welcome: (!c.hidden.includes("couple") && (c.couple.message || w.welcome_message)) || w.welcome_message || defaultWelcome,
      coverPhotos: hero.slice(0, 2),
      sections,
    };
  }

  // Other templates: "Ma page" fields.
  const sections: RecapSection[] = [];
  const push = (s: RecapSection | null) => { if (s) sections.push(s); };
  if (enabled("story") && (w.story_text || https(w.story_image_url))) push({ kind: "story", title: "Notre histoire", text: stripRichText(w.story_text), ...(https(w.story_image_url) ? { photo: https(w.story_image_url) } : {}) });
  if (w.invitation_quote) push({ kind: "quote", text: w.invitation_quote, author: "" });
  const places: RecapPlace[] = [];
  const venue = (title: string, name?: string, address?: string, time?: string, gps?: string, photo?: string) => {
    if (!name && !address) return;
    places.push({ title, name: name || "", address: address || "", time: time || "", mapsUrl: mapsUrl(gps, address, name), ...(https(photo) ? { photo: https(photo) } : {}) });
  };
  venue("Mairie", w.mairie_location, w.mairie_address, [formatDate(w.mairie_date), w.mairie_time].filter(Boolean).join(" · "), w.mairie_gps, w.mairie_image_url);
  venue("Cérémonie", w.ceremony_location, w.ceremony_address, w.ceremony_time, w.ceremony_gps, w.ceremony_image_url);
  venue("Réception", w.reception_location, w.reception_address, w.reception_time, w.reception_gps, w.reception_image_url);
  if (places.length) push({ kind: "places", title: "Les lieux", places, mapLabel: "Y aller" });
  if (dress) push({ kind: "dress", title: "Dress code", text: dress });
  if (program.length) push({ kind: "program", title: "Le programme", steps: program });
  push(menuSection(guest));
  if (enabled("gallery") && gallery.length) push({ kind: "gallery", title: "Notre galerie", photos: gallery.slice(0, 6) });
  const palPhotos = https(w.palette_image_url) ? [https(w.palette_image_url)] : [];
  if (hex(w.palette_colors).length || palPhotos.length) push({ kind: "palette", title: "Notre palette", text: w.color_palette_text || "", colors: hex(w.palette_colors), photos: palPhotos });
  if (enabled("accommodations")) push(staySection(w, "Où loger", "", "Réserver / voir"));
  push(giftsSection(w, cag, giftCount, origin, cag?.title || "Un cadeau pour les mariés",
    cag?.intro_message || "Votre présence est le plus beau des cadeaux. Mais si vous souhaitez nous faire plaisir, voici notre liste et notre cagnotte."));
  return {
    ...base,
    eyebrow: "Votre invitation",
    welcome: w.welcome_message || defaultWelcome,
    coverPhotos: main ? [main] : [],
    sections,
  };
}
