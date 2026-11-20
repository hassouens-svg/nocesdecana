/**
 * Which parts of the guest's PDF invitation the couple keeps (Paramètres → PDF de l'invitation).
 * Stored in weddings.invitation_pdf_parts as { key: boolean }; missing keys use the default,
 * which is "the essentials only".
 */
import type { InvitationRecap, RecapSection } from "./invitationRecap";

export type PdfPartKey =
  | "cover" | "welcome" | "guest_info" | "places" | "program" | "dress" | "menu" | "gifts"
  | "photos" | "story" | "quote" | "gallery" | "palette" | "stay" | "blocks";

export const PDF_PARTS: { key: PdfPartKey; label: string; hint?: string; essential: boolean }[] = [
  { key: "cover", label: "Photo de couverture", essential: true },
  { key: "welcome", label: "Mot d'accueil", essential: true },
  { key: "guest_info", label: "Code personnel et table de l'invité", essential: true },
  { key: "places", label: "Les lieux", hint: "Adresses et boutons « Y aller »", essential: true },
  { key: "program", label: "Le programme", essential: true },
  { key: "dress", label: "Dress code", essential: true },
  { key: "menu", label: "Menu choisi par l'invité", essential: true },
  { key: "gifts", label: "Cadeaux & dons", hint: "Boutons liste de cadeaux et paiement", essential: true },
  { key: "photos", label: "Photos des lieux et du programme", essential: false },
  { key: "story", label: "Notre histoire / vision", essential: false },
  { key: "quote", label: "Citation ou verset", essential: false },
  { key: "gallery", label: "Galerie photos", essential: false },
  { key: "palette", label: "Palette de couleurs", essential: false },
  { key: "stay", label: "Où dormir", essential: false },
  { key: "blocks", label: "Parties que vous avez ajoutées", essential: false },
];

export type PdfParts = Record<PdfPartKey, boolean>;

export const essentialPdfParts = (): PdfParts =>
  Object.fromEntries(PDF_PARTS.map((p) => [p.key, p.essential])) as PdfParts;

export function pdfParts(stored: unknown): PdfParts {
  const out = essentialPdfParts();
  if (stored && typeof stored === "object" && !Array.isArray(stored)) {
    for (const p of PDF_PARTS) {
      const v = (stored as Record<string, unknown>)[p.key];
      if (typeof v === "boolean") out[p.key] = v;
    }
  }
  return out;
}

const SECTION_PART: Record<RecapSection["kind"], PdfPartKey> = {
  story: "story", quote: "quote", places: "places", dress: "dress", program: "program", menu: "menu",
  gallery: "gallery", palette: "palette", stay: "stay", gifts: "gifts", block: "blocks",
};

/** Removes what the couple unticked. */
export function applyPdfParts(r: InvitationRecap, parts: PdfParts): InvitationRecap {
  const sections = r.sections
    .filter((s) => parts[SECTION_PART[s.kind]])
    .map((s): RecapSection => {
      if (parts.photos) return s;
      if (s.kind === "places") return { ...s, places: s.places.map(({ photo: _p, ...p }) => p) };
      if (s.kind === "program") return { ...s, steps: s.steps.map(({ image_url: _i, ...st }) => st) };
      return s;
    });
  const { personalCode, tableName, ...rest } = r;
  return {
    ...rest,
    ...(parts.guest_info && personalCode ? { personalCode } : {}),
    ...(parts.guest_info && tableName ? { tableName } : {}),
    coverPhotos: parts.cover ? r.coverPhotos : [],
    welcome: parts.welcome ? r.welcome : "",
    sections,
  };
}
