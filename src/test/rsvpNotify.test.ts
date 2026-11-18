import { describe, it, expect } from "vitest";
import { rsvpRecipients, rsvpSideLabel, rsvpSubject } from "../../supabase/functions/_shared/rsvpNotify";

const w = { partner1_name: "Emmanuella", partner2_name: "Hass", email: "contact@ex.fr" };

describe("mail de réponse aux mariés", () => {
  it("les deux mariés reçoivent le mail", () => {
    expect(rsvpRecipients({ ...w, partner1_email: "Emma@ex.fr", partner2_email: "hass@ex.fr" })).toEqual(["emma@ex.fr", "hass@ex.fr"]);
  });
  it("l'email de contact sert seulement si aucun marié n'a mis le sien", () => {
    expect(rsvpRecipients(w)).toEqual(["contact@ex.fr"]);
    expect(rsvpRecipients({ ...w, partner2_email: "hass@ex.fr" })).toEqual(["hass@ex.fr"]);
  });
  it("précise le côté de l'invité", () => {
    expect(rsvpSideLabel("p1", w)).toBe("Côté Emmanuella");
    expect(rsvpSideLabel("p2", w)).toBe("Côté Hass");
    expect(rsvpSideLabel(null, w)).toBe("Côté non précisé");
  });
  it("un doublon possible est signalé dans l'objet", () => {
    expect(rsvpSubject("Marie Kodjo", "yes", "Côté Hass", true)).toBe("À vérifier : Marie Kodjo a confirmé sa présence (côté Hass)");
  });
});
