/**
 * Answering for both partners on the RSVP form.
 *
 * When the person answering is linked to their partner in the guest list
 * (guests.partner_guest_id, either direction), the form asks whether the answer
 * also stands for the partner. The server (rsvp_confirm_linked_partner) applies
 * it only if the partner has not answered themselves.
 */
export type LinkedPartner = { id: string; first_name: string; last_name: string | null; answered: boolean; registered_me?: boolean | null };
export type PartnerChoice = "both" | "me" | null;
export type LinkedPartnerAsk = "ask" | "answered" | "registered" | null;

export const linkedPartnerName = (p: Pick<LinkedPartner, "first_name" | "last_name"> | null | undefined) =>
  p ? `${p.first_name || ""} ${p.last_name || ""}`.trim() : "";

/** What to show under the presence buttons. The "invite your partner" box wins when the couple allowed it. */
export function linkedPartnerAsk(presence: string, partner: LinkedPartner | null | undefined, partnerAllowed = false): LinkedPartnerAsk {
  // The partner already registered the person answering: say so as soon as the name is known.
  if (partner?.registered_me) return "registered";
  if (!partner || partnerAllowed) return null;
  if (presence !== "yes" && presence !== "no") return null;
  return partner.answered ? "answered" : "ask";
}

/** The answer to save for the partner, or null to leave their card alone. */
export function linkedPartnerStatus(presence: string, choice: PartnerChoice, partner: LinkedPartner | null | undefined, partnerAllowed = false): "yes" | "no" | null {
  if (linkedPartnerAsk(presence, partner, partnerAllowed) !== "ask" || choice !== "both") return null;
  return presence === "yes" ? "yes" : "no";
}

export function linkedPartnerTexts(presence: string, name: string) {
  return presence === "no"
    ? { question: `${name} ne pourra pas venir non plus ?`, both: "Oui, aucun de nous deux", me: "Non, il ou elle répondra" }
    : { question: `Confirmez-vous aussi la présence de ${name} ?`, both: "Oui, nous venons tous les deux", me: "Non, seulement moi" };
}

/** Badge of a name already answered in the RSVP name suggestions. */
export function alreadyRegisteredBadge(r: { registered_by?: string | null }) {
  const by = (r.registered_by || "").trim();
  return by ? `Inscrit·e par ${by}` : "Déjà inscrit";
}

/** Question asked before answering again for a name already answered. */
export function alreadyRegisteredConfirm(r: { first_name: string; last_name?: string | null; registered_by?: string | null }) {
  const who = `${r.first_name || ""} ${r.last_name || ""}`.trim();
  const by = (r.registered_by || "").trim();
  return by
    ? `${by} a déjà inscrit « ${who} ».\n\nSouhaitez-vous quand même envoyer votre propre réponse ?\n\n(Les mariés recevront votre réponse en plus de celle de ${by}.)`
    : `Il semble que « ${who} » ait déjà répondu au formulaire.\n\nSouhaitez-vous quand même envoyer une nouvelle réponse ?\n\n(Les mariés recevront votre nouvelle réponse en plus de la précédente.)`;
}

/** Message when the linked partner already registered the person answering. */
export const registeredByPartnerText = (name: string) =>
  `${name} vous a déjà inscrit·e. Vous pouvez quand même envoyer votre propre réponse : les mariés la recevront en plus de celle de ${name}.`;
