import TestTemplate from "./templates/TestTemplate";
import type { InvitationTemplateDef } from "./types";

/** Add each new animated template here; every entry receives the same WeddingData. */
export const INVITATION_TEMPLATES: InvitationTemplateDef[] = [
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
