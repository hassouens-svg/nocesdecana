/** Top-level sections of the Noces de Cana app itself (not a couple's guest-facing invitation). */
const APP_SECTIONS = new Set([
  "", "inscription", "connexion", "mot-de-passe-oublie", "reset-password", "organisateur",
  "onboarding", "dashboard", "admin", "prestataires", "equipe", "souvenirs", "unsubscribe",
]);

/**
 * The help chat and contact buttons are for couples and visitors of the platform.
 * They must never appear on pages seen by wedding guests (invitation, RSVP, gifts,
 * photos, table QR, invite links, check-in).
 */
export function showSiteHelpers(pathname: string): boolean {
  const first = pathname.split("/").filter(Boolean)[0] ?? "";
  return APP_SECTIONS.has(first.toLowerCase());
}
