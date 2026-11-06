/** Editable content of the Lovus template, stored in weddings.invitation_content. */
export type LovusSectionId = "couple" | "quote" | "countdown" | "events" | "program" | "gallery" | "palette" | "rsvp";

export interface LovusBlock {
  id: string;
  /** Section after which the block is inserted */
  after: LovusSectionId | "hero";
  title: string;
  text: string;
  image?: string;
  button?: string;
  url?: string;
}

export interface LovusContent {
  header: { rsvp_label: string };
  hero: { slides: string[]; eyebrow: string; title: string; button: string };
  couple: { bride_photo: string; groom_photo: string; bride_text: string; groom_text: string; message: string };
  quote: { text: string; author: string; background: string };
  countdown: { title: string };
  events: {
    ceremony_title: string; ceremony_photo: string;
    reception_title: string; reception_photo: string;
    map_button: string;
  };
  program: { title: string; background: string };
  gallery: { title: string; photos: string[]; tab1: string; tab2: string };
  palette: { title: string; text: string; colors: string[] };
  rsvp: { title: string; intro: string; button: string };
  footer: { text: string; button: string };
  hidden: LovusSectionId[];
  blocks: LovusBlock[];
}

export const LOVUS_DEFAULTS: LovusContent = {
  header: { rsvp_label: "RSVP" },
  hero: { slides: [], eyebrow: "Nous vous invitons", title: "", button: "Ouvrir l'invitation" },
  couple: { bride_photo: "", groom_photo: "", bride_text: "", groom_text: "", message: "" },
  quote: {
    text: "L'amour ne connaît pas d'obstacles. Il saute les haies, franchit les clôtures et traverse les murs pour arriver plein d'espoir à destination.",
    author: "Maya Angelou", background: "",
  },
  countdown: { title: "Jour J dans" },
  events: { ceremony_title: "Cérémonie", ceremony_photo: "", reception_title: "Réception", reception_photo: "", map_button: "Voir sur la carte" },
  program: { title: "Le programme", background: "" },
  gallery: { title: "Notre galerie", photos: [], tab1: "Notre mariage", tab2: "Nos moments" },
  palette: { title: "Notre palette", text: "", colors: [] },
  rsvp: { title: "Confirmez votre présence", intro: "", button: "Je réponds" },
  footer: { text: "", button: "Je réponds" },
  hidden: ["palette"],
  blocks: [],
};

export const LOVUS_SECTIONS: { id: LovusSectionId | "hero"; label: string }[] = [
  { id: "hero", label: "Diaporama d'accueil" },
  { id: "couple", label: "Les mariés" },
  { id: "quote", label: "Citation" },
  { id: "countdown", label: "Compte à rebours" },
  { id: "events", label: "Lieux" },
  { id: "program", label: "Programme" },
  { id: "gallery", label: "Galerie" },
  { id: "palette", label: "Palette de couleurs" },
  { id: "rsvp", label: "Réponse (RSVP)" },
];

const str = (v: unknown, d: string) => (typeof v === "string" ? v : d);
const safeUrl = (v: unknown) => (typeof v === "string" && /^https?:\/\//i.test(v.trim()) ? v.trim() : "");
const urls = (v: unknown) => (Array.isArray(v) ? v.map(safeUrl).filter(Boolean) : []);

function merge<T extends Record<string, unknown>>(def: T, raw: unknown): T {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(def)) {
    const d = def[k];
    if (Array.isArray(d)) out[k] = k === "colors" ? (Array.isArray(r[k]) ? (r[k] as unknown[]).filter((c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c)) : d) : urls(r[k]);
    else if (/photo|background/.test(k)) out[k] = safeUrl(r[k]);
    else out[k] = str(r[k], d as string);
  }
  return out as T;
}

export function resolveLovusContent(raw: unknown): LovusContent {
  const r = raw && typeof raw === "object" ? (raw as Record<string, any>) : {};
  const D = LOVUS_DEFAULTS;
  const ids = LOVUS_SECTIONS.map((s) => s.id);
  return {
    header: merge(D.header, r.header),
    hero: merge(D.hero, r.hero),
    couple: merge(D.couple, r.couple),
    quote: merge(D.quote, r.quote),
    countdown: merge(D.countdown, r.countdown),
    events: merge(D.events, r.events),
    program: merge(D.program, r.program),
    gallery: merge(D.gallery, r.gallery),
    palette: merge(D.palette, r.palette),
    rsvp: merge(D.rsvp, r.rsvp),
    footer: merge(D.footer, r.footer),
    hidden: Array.isArray(r.hidden) ? r.hidden.filter((h: unknown) => ids.includes(h as never)) : D.hidden,
    blocks: Array.isArray(r.blocks)
      ? r.blocks.filter((b: any) => b && typeof b === "object").map((b: any, i: number) => ({
          id: str(b.id, `b${i}`),
          after: ids.includes(b.after) ? b.after : "couple",
          title: str(b.title, ""), text: str(b.text, ""),
          image: safeUrl(b.image), button: str(b.button, ""), url: safeUrl(b.url),
        }))
      : [],
  };
}
