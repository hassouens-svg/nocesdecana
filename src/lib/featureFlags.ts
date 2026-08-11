// Modules du tableau de bord que l'admin peut activer/masquer par mariage.
// La clé correspond au dernier segment de la route /dashboard/<clé>.
export const FEATURE_FLAGS: { key: string; label: string }[] = [
  { key: "invites", label: "Invités" },
  { key: "plan-de-table", label: "Plan de table" },
  { key: "taches", label: "Tâches" },
  { key: "derouler", label: "Déroulé Jour J" },
  { key: "comptes-rendus", label: "Documents" },
  { key: "budget", label: "Budget" },
  { key: "menus", label: "Menus" },
  { key: "prestataires", label: "Prestataires" },
  { key: "ma-page", label: "Ma Page" },
  { key: "galerie", label: "Galerie" },
  { key: "invitation", label: "Personnaliser invitation" },
  { key: "cadeaux", label: "Cadeaux & Dons" },
  { key: "moodboard", label: "Moodboard" },
  { key: "journal", label: "Journal" },
  { key: "livre-dor", label: "Livre d'or" },
  { key: "guides", label: "Guides" },
];

// Une fonctionnalité est visible sauf si l'admin l'a explicitement masquée (false).
export function isFeatureEnabled(wedding: any, key: string): boolean {
  const fe = wedding?.features_enabled;
  if (!fe || typeof fe !== "object") return true;
  return fe[key] !== false;
}
