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
