import TestTemplate from "./templates/TestTemplate";
import RoyalElegance from "./templates/RoyalElegance";
import Lovus from "./templates/Lovus";
import type { InvitationTemplateDef } from "./types";

/** Add each new animated template here; every entry receives the same WeddingData. */
export const INVITATION_TEMPLATES: InvitationTemplateDef[] = [
  {
    id: "royal-elegance",
    name: "Royal Élégance",
    description: "Enveloppe ivoire scellée d'un sceau de cire doré. Classique, religieux, chic.",
    defaultTheme: { primary: "#3B2F2A", secondary: "#FAF6EE", accent: "#C9A45C", headingFont: "Pinyon Script", bodyFont: "Cormorant Garamond" },
    component: RoyalElegance,
  },
  {
    id: "lovus",
    name: "Lovus",
    description: "Site de mariage une page : diaporama plein écran, portraits du couple, citation, lieux, galerie et RSVP.",
    defaultTheme: { primary: "#626570", secondary: "#FFFFFF", accent: "#D4AF37", headingFont: "Allura", bodyFont: "Merriweather" },
    component: Lovus,
  },
  {
    id: "test",
    name: "Modèle de test",
    description: "Base simple pour valider les sections communes.",
    defaultTheme: { primary: "#3F4F38", secondary: "#FBF8F0", accent: "#C9A96E", headingFont: "Cormorant Garamond", bodyFont: "Inter" },
    component: TestTemplate,
  },
];

export function getInvitationTemplate(id?: string | null) {
  return INVITATION_TEMPLATES.find((t) => t.id === id) ?? null;
}
