import Lovus, { Lovus2, Lovus3 } from "./templates/Lovus";
import type { InvitationTemplateDef } from "./types";

const LOVUS_THEME = { primary: "#626570", secondary: "#FFFFFF", accent: "#D4AF37", headingFont: "Allura", bodyFont: "Merriweather" };

/** Add each new animated template here; every entry receives the same WeddingData. */
export const INVITATION_TEMPLATES: InvitationTemplateDef[] = [
  {
    id: "lovus",
    name: "Lovus",
    description: "Diaporama plein écran, portraits du couple, citation, lieux, galerie et RSVP.",
    defaultTheme: LOVUS_THEME,
    component: Lovus,
  },
  {
    id: "lovus-2",
    name: "Lovus 2",
    description: "Photo ronde du couple sur fond animé, citation et compte à rebours réunis, galerie en bandeau.",
    defaultTheme: LOVUS_THEME,
    component: Lovus2,
  },
  {
    id: "lovus-3",
    name: "Lovus 3",
    description: "Rideaux de satin animés, décors fleuris et photos encadrées, dans les couleurs de votre mariage.",
    defaultTheme: LOVUS_THEME,
    component: Lovus3,
  },
];

/** The three Lovus variants share the same content, editor and RSVP. */
export const isLovus = (id?: string | null) => !!id && /^lovus(-[23])?$/.test(id);

export function getInvitationTemplate(id?: string | null) {
  return INVITATION_TEMPLATES.find((t) => t.id === id) ?? null;
}
