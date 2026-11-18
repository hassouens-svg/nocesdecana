/**
 * Who is attached to whom in the guest list.
 *
 * Two kinds of link exist in the database:
 *  - partner  : the two cards are a couple (`guests.partner_guest_id`, or a
 *    partner named on the RSVP form against the card the couple prepared);
 *  - invited  : the person came in with somebody else (`guests.invited_by_id`).
 *
 * This module only reads those fields — it never writes them.
 */

export type GuestLinkKind = "partner" | "invited";

export interface GuestLink {
  kind: GuestLinkKind;
  /** The other person's card id. */
  personId: string;
  /** The other person's card, for a "see their sheet" action. */
  person: any;
  /** "Conjoint·e de Frank TIOGUDEM" / "Invité·e de Sarah". */
  label: string;
  /** The relation the guest gave, when there is one. */
  relation: string | null;
}

const norm = (s?: string | null) => (s || "")
  .toLowerCase()
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z]/g, "");

/** Words that mean "this companion is the guest's partner". */
const PARTNER_WORDS = [
  "epouse", "epoux", "mari", "femme", "fiance", "compagnon", "compagne",
  "conjoint", "partenaire", "convive", "partner", "wife", "husband", "spouse",
];

export function isPartnerRelation(relation?: string | null): boolean {
  const n = norm(relation);
  if (!n) return false;
  return PARTNER_WORDS.some(w => n.includes(w) || (n.length >= 4 && w.includes(n)));
}

export function guestFullName(g: any): string {
  if (!g) return "";
  return `${g.first_name || ""} ${g.last_name || ""}`.trim();
}

export const guestsById = (guests: any[]): Map<string, any> =>
  new Map((guests || []).filter(g => g && g.id).map(g => [g.id, g]));

function makeLink(kind: GuestLinkKind, person: any, relation?: string | null): GuestLink {
  const personName = guestFullName(person) || "invité";
  const rel = (relation || "").trim();
  const who = kind === "partner" ? (isPartnerRelation(rel) ? rel : "Conjoint·e") : "Invité·e";
  return {
    kind,
    personId: person.id,
    person,
    relation: rel || null,
    label: `${who} de ${personName}`,
  };
}

/** The link to show on a guest's card, or null when the guest stands alone. */
export function guestLink(guest: any, byId: Map<string, any>): GuestLink | null {
  if (!guest || !guest.id) return null;

  // 1. The couple link set by the couple (or kept by a merge).
  const partnerId = guest.partner_guest_id && guest.partner_guest_id !== guest.id ? guest.partner_guest_id : null;
  const partner = partnerId ? byId.get(partnerId) : null;
  if (partner && partner.id !== guest.id) return makeLink("partner", partner, guest.relation);

  // 1b. The other card points at this one (link set from the partner's side only).
  for (const other of byId.values()) {
    if (other && other.id !== guest.id && other.partner_guest_id === guest.id) {
      const rel = guest.is_plus_one ? guest.relation : null;
      return makeLink("partner", other, rel);
    }
  }

  // 2. A partner named on the RSVP form against the card the couple prepared.
  if (guest.is_plus_one && guest.duplicate_reason === "partner_named" && guest.invited_by_id) {
    const inviter = byId.get(guest.invited_by_id);
    if (inviter && inviter.id !== guest.id) return makeLink("partner", inviter, guest.relation);
  }

  // 3. A companion whose own relation says partner.
  if (guest.is_plus_one && isPartnerRelation(guest.relation) && guest.invited_by_id) {
    const inviter = byId.get(guest.invited_by_id);
    if (inviter && inviter.id !== guest.id) return makeLink("partner", inviter, guest.relation);
  }

  // 4. Any other companion: invited by somebody.
  if (guest.invited_by_id && guest.invited_by_id !== guest.id) {
    const inviter = byId.get(guest.invited_by_id);
    if (inviter) return makeLink("invited", inviter, guest.relation);
  }

  return null;
}

/** Convenience wrapper when you have the guest array rather than a Map. */
export function guestLinkOf(guest: any, guests: any[]): GuestLink | null {
  return guestLink(guest, guestsById(guests));
}
