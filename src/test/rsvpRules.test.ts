import { describe, expect, it } from "vitest";
import { rsvpRules, rsvpGuestCount, DEFAULT_CHILDREN_MESSAGE, DEFAULT_PERSONAL_MESSAGE } from "@/lib/rsvpRules";

describe("rsvpRules", () => {
  it("personal invitation always counts one person", () => {
    const r = rsvpRules({ rsvp_personal_only: true });
    expect(r.personalOnly).toBe(true);
    expect(rsvpGuestCount(r, 4)).toBe(1);
  });

  it("without personal invitation the guest count is kept", () => {
    expect(rsvpGuestCount(rsvpRules({}), 3)).toBe(3);
  });

  it("children not invited shows the default friendly text when none is written", () => {
    expect(rsvpRules({ rsvp_children_message_visible: true, rsvp_children_message: "  " }).childrenMessage).toBe(DEFAULT_CHILDREN_MESSAGE);
    expect(rsvpRules({ rsvp_personal_only: true }).personalMessage).toBe(DEFAULT_PERSONAL_MESSAGE);
  });

  it("the couple's own text replaces the default and nothing shows when unchecked", () => {
    expect(rsvpRules({ rsvp_children_message_visible: true, rsvp_children_message: "Sans enfants" }).childrenMessage).toBe("Sans enfants");
    expect(rsvpRules({ rsvp_children_message: "Sans enfants" }).childrenMessage).toBe("");
  });
});

describe("phrases du formulaire de réponse", () => {
  it("la phrase strictement personnelle est en haut par défaut, taille moyenne", () => {
    const r = rsvpRules({ rsvp_personal_only: true, rsvp_personal_message: "Rien que pour vous" });
    expect(r.notices).toEqual([{ key: "personal", text: "Rien que pour vous", position: "top", size: "md" }]);
  });
  it("position, taille et phrases en plus choisies par le couple", () => {
    const r = rsvpRules({
      rsvp_personal_only: true,
      rsvp_notices: { personal: { position: "bottom", size: "lg" }, extras: [{ text: "Tenue blanche", position: "top", size: "sm" }, { text: "  " }] },
    });
    expect(r.notices.map((n) => [n.key, n.position, n.size])).toEqual([["personal", "bottom", "lg"], ["extra-0", "top", "sm"]]);
  });
  it("les régimes alimentaires peuvent être retirés du formulaire", () => {
    expect(rsvpRules({}).dietary).toBe(true);
    expect(rsvpRules({ rsvp_dietary_enabled: false }).dietary).toBe(false);
  });
});

import { rsvpPresenceChoices } from "@/lib/rsvpRules";

describe("réponses proposées aux invités", () => {
  it("propose Oui, Non et Pas encore sûr par défaut", () => {
    expect(rsvpPresenceChoices(rsvpRules({}))).toEqual(["yes", "no", "maybe"]);
  });
  it("ne propose que Oui et Non quand les mariés l'ont choisi", () => {
    expect(rsvpPresenceChoices(rsvpRules({ rsvp_allow_maybe: false }))).toEqual(["yes", "no"]);
  });
});
