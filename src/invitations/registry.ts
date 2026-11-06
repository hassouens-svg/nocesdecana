import Lovus from "./templates/Lovus";
import type { InvitationTemplateDef } from "./types";

/** Add each new animated template here; every entry receives the same WeddingData. */
export const INVITATION_TEMPLATES: InvitationTemplateDef[] = [
  {
    id: "lovus",
    name: "Lovus",
    description: "Site de mariage une page : diaporama plein écran, portraits du couple, citation, lieux, galerie et RSVP.",
    defaultTheme: { primary: "#626570", secondary: "#FFFFFF", accent: "#D4AF37", headingFont: "Allura", bodyFont: "Merriweather" },
    component: Lovus,
  },
];

export function getInvitationTemplate(id?: string | null) {
  return INVITATION_TEMPLATES.find((t) => t.id === id) ?? null;
}
