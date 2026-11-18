/**
 * Answering for both partners on the RSVP form.
 *
 * When the person answering is linked to their partner in the guest list
 * (guests.partner_guest_id, either direction), the form asks whether the answer
 * also stands for the partner. The server (rsvp_confirm_linked_partner) applies
 * it only if the partner has not answered themselves.
 */
export type LinkedPartner = { id: string; first_name: string; last_name: string | null; answered: boolean };
export type PartnerChoice = "both" | "me" | null;
export type LinkedPartnerAsk = "ask" | "answered" | null;

export const linkedPartnerName = (p: Pick<LinkedPartner, "first_name" | "last_name"> | null | undefined) =>
  p ? `${p.first_name || ""} ${p.last_name || ""}`.trim() : "";

/** What to show under the presence buttons. The "invite your partner" box wins when the couple allowed it. */
export function linkedPartnerAsk(presence: string, partner: LinkedPartner | null | undefined, partnerAllowed = false): LinkedPartnerAsk {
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
