export type VendorStage = "favori" | "contacte" | "devis_recu" | "devis_valide" | "confirme";

export const VENDOR_STAGES: { key: VendorStage; label: string; short: string; hint: string }[] = [
  { key: "favori", label: "Favoris", short: "Favori", hint: "Prestataires repérés, à contacter." },
  { key: "contacte", label: "Contactés", short: "Contacté", hint: "Premier échange envoyé, en attente de réponse." },
  { key: "devis_recu", label: "Devis reçus", short: "Devis reçu", hint: "Une proposition chiffrée est arrivée." },
  { key: "devis_valide", label: "Devis validés", short: "Devis validé", hint: "Vous avez accepté la proposition." },
  { key: "confirme", label: "Prestataires confirmés", short: "Confirmé", hint: "Contrat signé / acompte versé." },
];

export const stageInfo = (s?: string | null) =>
  VENDOR_STAGES.find((x) => x.key === s) || VENDOR_STAGES[0];

export const nextStage = (s: string): VendorStage | null => {
  const i = VENDOR_STAGES.findIndex((x) => x.key === s);
  return i >= 0 && i < VENDOR_STAGES.length - 1 ? VENDOR_STAGES[i + 1].key : null;
};
