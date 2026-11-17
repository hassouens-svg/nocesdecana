import { describe, expect, it } from "vitest";
import { mergePageDraft } from "@/lib/pageDraft";
import { giftVisible, giftProgress, giftSettingsSchema, paymentLabel, giftSectionLabel } from "@/lib/gifts";
import { searchRsvpCandidates } from "@/lib/rsvpSearch";

describe("Envelope drafts", () => {
  it("preserves envelope typing during focus refresh and updates untouched fields", () => {
    const saved = { id: "a", envelope_message: "Initial", partner1_name: "A" };
    expect(mergePageDraft({ ...saved, envelope_message: "Mon nouveau texte" }, saved, { ...saved, partner1_name: "B" })).toEqual({ id: "a", envelope_message: "Mon nouveau texte", partner1_name: "B" });
  });
});
describe("Gifts settings", () => {
  it("independently displays invitation and post RSVP", () => {
    expect(giftVisible({ show_on_invitation: true, show_after_rsvp: false }, "invitation")).toBe(true);
    expect(giftVisible({ show_on_invitation: false, show_after_rsvp: true }, "after")).toBe(true);
    expect(giftVisible({ show_on_invitation: false }, "invitation")).toBe(false);
  });
  it("allows a free Revolut donation with a custom label and no goal", () => {
    const c = { title: "Merci", payment_url: "https://revolut.me/couple", payment_button_label: "Nous faire un cadeau", goal_amount: null, current_amount: 0, show_on_invitation: true, show_after_rsvp: true };
    expect(giftSettingsSchema.safeParse(c).success).toBe(true);
    expect(giftProgress(c)).toBeNull();
    expect(paymentLabel(c)).toBe("Nous faire un cadeau");
    expect(giftSettingsSchema.safeParse({ ...c, payment_url: "javascript:alert(1)" }).success).toBe(false);
  });
});
describe("RSVP suggestions", () => {
  it("finds guest and roster names, partial and accented names, without a six-name cutoff", () => {
    const people = Array.from({ length: 8 }, (_, i) => ({ id: String(i), roster_id: i % 2 ? String(i) : null, first_name: "David", last_name: `Édouard${i}` }));
    expect(searchRsvpCandidates(people, "Da Edou")).toHaveLength(8);
    expect(searchRsvpCandidates(people, "Edouard3 David")[0].id).toBe("3");
  });
});describe("Gift section name", () => {
  it("shows the couple's own section name, or « Cadeaux & dons » when empty", () => {
    expect(giftSectionLabel({ section_label: "Liste de mariage" })).toBe("Liste de mariage");
    expect(giftSectionLabel({ section_label: "   " })).toBe("Cadeaux & dons");
    expect(giftSectionLabel(null)).toBe("Cadeaux & dons");
  });
});
