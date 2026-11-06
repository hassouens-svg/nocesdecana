import type { CSSProperties } from "react";
import type { InvitationTheme } from "./types";

export const INVITATION_FONTS = [
  { id: "Playfair Display", label: "Playfair (classique)" },
  { id: "Cormorant Garamond", label: "Cormorant (raffiné)" },
  { id: "Italiana", label: "Italiana (élégant)" },
  { id: "Pinyon Script", label: "Pinyon Script (calligraphie)" },
  { id: "Allura", label: "Allura (script fin)" },
  { id: "Merriweather", label: "Merriweather (lisible)" },
  { id: "Inter", label: "Inter (moderne)" },
] as const;

const FONT_IDS = INVITATION_FONTS.map((f) => f.id as string);
const HEX = /^#[0-9a-f]{6}$/i;

/** Merge the couple's overrides onto the template defaults, rejecting invalid values. */
export function resolveTheme(defaults: InvitationTheme, overrides: unknown): InvitationTheme {
  const o = (overrides && typeof overrides === "object" ? overrides : {}) as Record<string, unknown>;
  const color = (k: keyof InvitationTheme) =>
    typeof o[k] === "string" && HEX.test(o[k] as string) ? (o[k] as string) : defaults[k];
  const font = (k: keyof InvitationTheme) =>
    typeof o[k] === "string" && FONT_IDS.includes(o[k] as string) ? (o[k] as string) : defaults[k];
  return {
    primary: color("primary"),
    secondary: color("secondary"),
    accent: color("accent"),
    headingFont: font("headingFont"),
    bodyFont: font("bodyFont"),
  };
}

/** Black or white, whichever reads best on the given background. */
export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.45 ? "#1A1A1A" : "#FFFFFF";
}

/** CSS variables every template reads: --inv-primary, --inv-on-primary, etc. */
export function themeVars(t: InvitationTheme): CSSProperties {
  return {
    "--inv-primary": t.primary,
    "--inv-on-primary": readableOn(t.primary),
    "--inv-secondary": t.secondary,
    "--inv-on-secondary": readableOn(t.secondary),
    "--inv-accent": t.accent,
    "--inv-on-accent": readableOn(t.accent),
    "--inv-heading": `'${t.headingFont}', serif`,
    "--inv-body": `'${t.bodyFont}', sans-serif`,
  } as CSSProperties;
}
