import { describe, it, expect } from "vitest";
import { rsvpPartnerEntry, rsvpTotalCount, rsvpRules } from "@/lib/rsvpRules";

const p = { first_name: "Awa", last_name: "Tioguem", relation: "Épouse" };

describe("conjoint·e autorisé·e par les mariés", () => {
  it("n'est ajouté·e que si les mariés l'ont autorisé", () => {
    expect(rsvpPartnerEntry(false, p)).toBeNull();
    expect(rsvpPartnerEntry(true, p)).toEqual({ ...p, partner: true });
  });
  it("compte pour une personne de plus, même avec une invitation strictement personnelle", () => {
    const personal = rsvpRules({ rsvp_personal_only: true } as any);
    expect(rsvpTotalCount(personal, 4, true)).toBe(2);
    expect(rsvpTotalCount(personal, 4, false)).toBe(1);
  });
});

import { searchPartnerCandidates } from "@/lib/rsvpSearch";

describe("suggestions du nom du conjoint·e", () => {
  const roster = [
    { id: "a", roster_id: null, first_name: "Frank", last_name: "Tiogudem" },
    { id: "b", roster_id: null, first_name: "Femme de Frank", last_name: null },
    { id: "c", roster_id: null, first_name: "Awa", last_name: "Diallo" },
  ];
  it("propose les invités de la liste qui correspondent à ce qui est tapé", () => {
    expect(searchPartnerCandidates(roster, "awa").map(r => r.id)).toEqual(["c"]);
  });
  it("ne propose jamais la personne qui répond", () => {
    expect(searchPartnerCandidates(roster, "frank", "a").map(r => r.id)).toEqual(["b"]);
  });
});
