export type GuestbookStyleId = "marquee" | "spotlight" | "wall";

export interface GuestbookStyleOption {
  id: GuestbookStyleId;
  label: string;
  description: string;
}

export const GUESTBOOK_STYLES: readonly GuestbookStyleOption[] = [
  { id: "marquee", label: "Bandeau défilant", description: "Les mots défilent doucement en continu en bas du site." },
  { id: "spotlight", label: "Apparition douce", description: "Un mot apparaît en grand puis laisse place au suivant." },
  { id: "wall", label: "Mur de mots", description: "Plusieurs cartes élégantes affichées en grille." },
] as const;

const VALID = new Set<string>(GUESTBOOK_STYLES.map((s) => s.id));

export function resolveGuestbookStyle(content: unknown): GuestbookStyleId {
  const raw = content && typeof content === "object" ? (content as Record<string, unknown>).guestbook_style : undefined;
  return typeof raw === "string" && VALID.has(raw) ? (raw as GuestbookStyleId) : "marquee";
}

export function withGuestbookStyle(content: unknown, style: GuestbookStyleId): Record<string, unknown> {
  const base = content && typeof content === "object" && !Array.isArray(content) ? { ...(content as Record<string, unknown>) } : {};
  return { ...base, guestbook_style: style };
}