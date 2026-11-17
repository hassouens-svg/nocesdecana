/** Shared rules for the intro envelope (initials, names, card, reveal effect). */

export type EnvelopeReveal = "fade" | "fusion" | "morph";
export const ENVELOPE_REVEALS: { id: EnvelopeReveal; label: string; hint: string }[] = [
  { id: "morph", label: "Morphose", hint: "La carte s'agrandit jusqu'à remplir l'écran puis se fond dans le site." },
  { id: "fusion", label: "Fusion", hint: "L'enveloppe se dissout en douceur et le site apparaît en sortant du flou." },
  { id: "fade", label: "Fondu simple", hint: "L'enveloppe s'efface simplement." },
];
export const DEFAULT_ENVELOPE_REVEAL: EnvelopeReveal = "morph";
export function envelopeReveal(v?: string | null): EnvelopeReveal {
  return v === "fade" || v === "fusion" || v === "morph" ? v : DEFAULT_ENVELOPE_REVEAL;
}

/** Initials on the flap: the couple's own text exactly as typed (spaces kept), otherwise "E & H". */
export function envelopeInitials(p1?: string | null, p2?: string | null, monogram?: string | null) {
  if (monogram && monogram.trim()) return monogram.trim();
  const a = (p1 || "?").trim()[0]?.toUpperCase() || "?";
  const b = (p2 || "?").trim()[0]?.toUpperCase() || "?";
  return `${a} & ${b}`;
}

/** Names written on the card and under the envelope: custom text as typed, otherwise "Prénom & Prénom". */
export function envelopeNames(p1?: string | null, p2?: string | null, custom?: string | null) {
  if (custom && custom.trim()) return custom.trim();
  return [p1, p2].map((s) => (s || "").trim()).filter(Boolean).join(" & ");
}

/** Width / height of the card that rises from the envelope (88 % × 90 % of a 16:10 envelope). */
export const ENVELOPE_CARD_RATIO = (0.88 * 16) / (0.9 * 10);

/** Splits "E & H" around the first "&" keeping the spaces the couple typed. */
export function splitAmpersand(text: string): [string, string] | null {
  const i = text.indexOf("&");
  if (i < 0) return null;
  return [text.slice(0, i), text.slice(i + 1)];
}

/** The two names the public site shows: the couple's own "A & B" text when they wrote one, otherwise their first names. */
export function siteNames(p1?: string | null, p2?: string | null, custom?: string | null): [string, string] {
  const parts = custom && custom.trim() ? splitAmpersand(custom.trim()) : null;
  if (parts) {
    const [a, b] = parts.map((s) => s.trim());
    if (a && b) return [a, b];
  }
  return [p1 || "", p2 || ""];
}

/** Same wedding row with partner names replaced by the names the couple wrote for the envelope (shown on the whole site). */
export function withSiteNames<T extends { partner1_name?: string | null; partner2_name?: string | null; envelope_names?: string | null } | null | undefined>(w: T): T {
  if (!w) return w;
  const [partner1_name, partner2_name] = siteNames(w.partner1_name, w.partner2_name, w.envelope_names);
  return { ...w, partner1_name, partner2_name };
}
