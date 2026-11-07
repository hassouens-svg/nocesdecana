/** Editable content of the Lovus template, stored in weddings.invitation_content. */
export type LovusSectionId = "couple" | "story" | "quote" | "countdown" | "events" | "program" | "gallery" | "palette" | "stay" | "gifts" | "rsvp";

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

export interface LovusDisplay {
  header_names: boolean; hero_eyebrow: boolean; hero_names: boolean; hero_date: boolean; hero_button: boolean;
  middle_names: boolean; couple_names: boolean; footer_names: boolean; hero_offset: number;
  /** Lovus 1: photos framed at the top, texts below on the site background (instead of on the photo). */
  hero_split: boolean;
}
export const STORY_SHAPES = [
  { id: "circle", label: "Rond" }, { id: "arch", label: "Arche" }, { id: "rounded", label: "Coins arrondis" }, { id: "square", label: "Carré" },
] as const;

/** Text size and spacing, in percent of the template's design (100 = original). */
export interface LovusLayout {
  font: number;
  spacing: number;
  /** Per-part overrides keyed by "hero", "footer", a section id or "block:<id>". */
  sections: Record<string, { font: number; space: number }>;
}
export const LOVUS_LIMITS = { font: [60, 160], spacing: [0, 150], sectionFont: [50, 200], sectionSpace: [0, 200] } as const;

/** Per-photo framing of a hero photo: fit = show the whole photo over a blurred copy when the screen would cut it. */
export interface LovusPhotoFit { fit: boolean; blur: number }
export const PHOTO_BLUR = { min: 0, max: 60, default: 24 } as const;
export const DEFAULT_PHOTO_FIT: LovusPhotoFit = { fit: false, blur: PHOTO_BLUR.default };

export function resolvePhotoFits(raw: unknown): Record<string, LovusPhotoFit> {
  const out: Record<string, LovusPhotoFit> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [url, v] of Object.entries(raw as Record<string, any>)) {
    if (!/^https?:\/\//i.test(url) || !v || typeof v !== "object") continue;
    const n = Number(v.blur);
    out[url] = { fit: v.fit === true, blur: Number.isFinite(n) ? Math.max(PHOTO_BLUR.min, Math.min(PHOTO_BLUR.max, Math.round(n))) : PHOTO_BLUR.default };
  }
  return out;
}

export const photoFitOf = (hero: LovusContent["hero"], url: string): LovusPhotoFit => hero.fits[url] || DEFAULT_PHOTO_FIT;

export interface LovusContent {
  header: { rsvp_label: string };
  hero: { slides: string[]; slideshow: boolean; photo: string; eyebrow: string; subtitle: string; title: string; button: string; fits: Record<string, LovusPhotoFit> };
  couple: { bride_photo: string; groom_photo: string; bride_text: string; groom_text: string; message: string };
  story: { title: string; text: string; photo: string; shape: string; side: string };
  quote: { text: string; author: string; background: string };
  countdown: { title: string };
  events: {
    ceremony_title: string; ceremony_photo: string;
    reception_title: string; reception_photo: string;
    map_button: string;
  };
  program: { title: string; background: string; step_photos: string[] };
  /** photos = « Notre mariage », photos2 = « Nos moments » (two separate sets) */
  gallery: { title: string; photos: string[]; photos2: string[]; tab1: string; tab2: string };
  palette: { title: string; text: string; colors: string[]; photos: string[] };
  gifts: { title: string; text: string };
  stay: { title: string; text: string; button: string };
  rsvp: { title: string; intro: string; button: string };
  footer: { text: string; button: string };
  /** Hero placement from top (-50) through centre (0) to bottom (50). */
  display: LovusDisplay;
  layout: LovusLayout;
  hidden: LovusSectionId[];
  blocks: LovusBlock[];
  /** Display order: section ids and "block:<id>" entries (hero first and footer last are fixed) */
  order: string[];
}

export const LOVUS_DEFAULTS: LovusContent = {
  header: { rsvp_label: "RSVP" },
  hero: { slides: [], slideshow: true, photo: "", eyebrow: "Nous vous invitons", subtitle: "vous invitent", title: "", button: "Ouvrir l'invitation", fits: {} },
  couple: { bride_photo: "", groom_photo: "", bride_text: "", groom_text: "", message: "" },
  story: { title: "Notre histoire", text: "", photo: "", shape: "circle", side: "left" },
  quote: {
    text: "L'amour ne connaît pas d'obstacles. Il saute les haies, franchit les clôtures et traverse les murs pour arriver plein d'espoir à destination.",
    author: "Maya Angelou", background: "",
  },
  countdown: { title: "Jour J dans" },
  events: { ceremony_title: "Cérémonie", ceremony_photo: "", reception_title: "Réception", reception_photo: "", map_button: "Voir sur la carte" },
  program: { title: "Le programme", background: "", step_photos: [] },
  gallery: { title: "Notre galerie", photos: [], photos2: [], tab1: "Notre mariage", tab2: "Nos moments" },
  palette: { title: "Notre palette", text: "Pour accorder vos tenues à notre journée, voici les couleurs qui nous inspirent.", colors: ["#D4AF37", "#FAF6EE", "#626570", "#E8D9C5"], photos: [] },
  stay: { title: "Où dormir ?", text: "Quelques adresses proches pour vous reposer après la fête.", button: "Réserver" },
  gifts: { title: "Un cadeau pour les mariés", text: "Votre présence est notre plus beau cadeau. Si vous souhaitez nous gâter, c'est par ici." },
  rsvp: { title: "Confirmez votre présence", intro: "", button: "Je réponds" },
  footer: { text: "", button: "Je réponds" },
  display: { header_names: true, hero_eyebrow: true, hero_names: true, hero_date: true, hero_button: true, middle_names: true, couple_names: true, footer_names: true, hero_offset: 0, hero_split: false },
  layout: { font: 100, spacing: 100, sections: {} },
  hidden: [],
  blocks: [],
  order: [],
};

export const LOVUS_SECTIONS: { id: LovusSectionId | "hero"; label: string }[] = [
  { id: "hero", label: "Diaporama d'accueil" },
  { id: "couple", label: "Les mariés" },
  { id: "story", label: "Notre histoire" },
  { id: "quote", label: "Citation" },
  { id: "countdown", label: "Compte à rebours" },
  { id: "events", label: "Lieux" },
  { id: "program", label: "Programme" },
  { id: "gallery", label: "Galerie" },
  { id: "palette", label: "Palette de couleurs" },
  { id: "stay", label: "Hébergements" },
  { id: "gifts", label: "Cadeaux et dons" },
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
    if (k === "step_photos") out[k] = Array.isArray(r[k]) ? (r[k] as unknown[]).map(safeUrl) : [];
    else if (k === "photos" && "colors" in def) out[k] = urls(r[k]).slice(0, 2);
    else if (Array.isArray(d)) out[k] = k === "colors" ? (Array.isArray(r[k]) ? (r[k] as unknown[]).filter((c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c)) : d) : urls(r[k]);
    else if (typeof d === "boolean") out[k] = typeof r[k] === "boolean" ? r[k] : d;
    else if (/photo|background/.test(k)) out[k] = safeUrl(r[k]);
    else out[k] = str(r[k], d as string);
  }
  return out as T;
}

export function resolveLovusHeroPhotos(hero: LovusContent["hero"], weddingPhotos: string[], examples: string[]): string[] {
  const photos = hero.slides.length ? hero.slides : weddingPhotos.filter(Boolean);
  if (!hero.slideshow) return [hero.photo || photos[0] || examples[0]].filter(Boolean);
  return photos.length ? photos : examples;
}

/** Builds a complete, valid display order (missing sections/blocks are appended). */
export function resolveLovusOrder(raw: unknown, blocks: LovusBlock[]): string[] {
  const secs = LOVUS_SECTIONS.map((s) => s.id).filter((id) => id !== "hero") as string[];
  const valid = new Set([...secs, ...blocks.map((b) => `block:${b.id}`)]);
  const out: string[] = [];
  if (Array.isArray(raw)) for (const x of raw) if (typeof x === "string" && valid.has(x) && !out.includes(x)) out.push(x);
  if (!out.length) {
    for (const b of blocks.filter((b) => b.after === "hero")) out.push(`block:${b.id}`);
    for (const s of secs) { out.push(s); for (const b of blocks.filter((b) => b.after === s)) out.push(`block:${b.id}`); }
  }
  for (const v of valid) if (!out.includes(v)) {
    const prev = secs[secs.indexOf(v) - 1];
    if (v === "story" && prev && out.includes(prev)) out.splice(out.indexOf(prev) + 1, 0, v);
    else if (!v.startsWith("block:") && out.includes("rsvp")) out.splice(out.indexOf("rsvp"), 0, v); else out.push(v);
  }
  return out;
}

const clampPct = (v: unknown, [min, max]: readonly [number, number], d = 100) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : d;
};

export function resolveLovusLayout(raw: unknown): LovusLayout {
  const r = raw && typeof raw === "object" ? (raw as Record<string, any>) : {};
  const sections: LovusLayout["sections"] = {};
  if (r.sections && typeof r.sections === "object") {
    for (const [k, v] of Object.entries(r.sections as Record<string, any>)) {
      if (!/^(hero|footer|block:[\w-]+|[a-z]+)$/.test(k) || !v || typeof v !== "object") continue;
      const font = clampPct(v.font, LOVUS_LIMITS.sectionFont), space = clampPct(v.space, LOVUS_LIMITS.sectionSpace);
      if (font !== 100 || space !== 100) sections[k] = { font, space };
    }
  }
  return { font: clampPct(r.font, LOVUS_LIMITS.font), spacing: clampPct(r.spacing, LOVUS_LIMITS.spacing), sections };
}

/** Effective text and spacing multipliers for one part of the page (global × part). */
export function lovusPartScale(layout: LovusLayout, key: string) {
  const s = layout.sections[key];
  return { font: (layout.font / 100) * ((s?.font ?? 100) / 100), space: (layout.spacing / 100) * ((s?.space ?? 100) / 100) };
}

export function resolveLovusContent(raw: unknown): LovusContent {
  const r = raw && typeof raw === "object" ? (raw as Record<string, any>) : {};
  const D = LOVUS_DEFAULTS;
  const ids = LOVUS_SECTIONS.map((s) => s.id);
  const c: Omit<LovusContent, "order"> = {
    header: merge(D.header, r.header),
    hero: { ...merge(D.hero, r.hero), fits: resolvePhotoFits(r.hero?.fits) },
    couple: merge(D.couple, r.couple),
    story: (() => {
      const st = merge(D.story, r.story);
      return { ...st, shape: STORY_SHAPES.some((x) => x.id === st.shape) ? st.shape : "circle", side: st.side === "right" ? "right" : "left" };
    })(),
    quote: merge(D.quote, r.quote),
    countdown: merge(D.countdown, r.countdown),
    events: merge(D.events, r.events),
    program: merge(D.program, r.program),
    gallery: merge(D.gallery, r.gallery),
    palette: merge(D.palette, r.palette),
    gifts: merge(D.gifts, r.gifts),
    stay: merge(D.stay, r.stay),
    rsvp: merge(D.rsvp, r.rsvp),
    footer: merge(D.footer, r.footer),
    display: (() => {
      const raw = r.display && typeof r.display === "object" ? r.display : {};
      const out = { ...D.display };
      for (const k of Object.keys(out) as (keyof LovusDisplay)[]) {
        if (k === "hero_offset") { const n = Number(raw[k]); out.hero_offset = Number.isFinite(n) ? Math.max(-50, Math.min(50, Math.round(n))) : 0; }
        else if (typeof raw[k] === "boolean") (out as any)[k] = raw[k];
      }
      return out;
    })(),
    layout: resolveLovusLayout(r.layout),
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
  return { ...c, order: resolveLovusOrder(r.order, c.blocks) };
}
