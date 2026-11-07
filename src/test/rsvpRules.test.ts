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
