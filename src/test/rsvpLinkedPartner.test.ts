import { describe, it, expect } from "vitest";
import { alreadyRegisteredBadge, alreadyRegisteredConfirm, linkedPartnerAsk, linkedPartnerStatus } from "@/lib/rsvpLinkedPartner";
import { guestLinkOf } from "@/lib/guestLinks";
import { rsvpPartnerNote } from "../../supabase/functions/_shared/rsvpNotify";

const frank = { id: "f", first_name: "Frank", last_name: "TIOGUDEM", answered: false };

describe("répondre pour les deux conjoints", () => {
  it("demande seulement après Oui ou Non, quand un conjoint·e est relié·e", () => {
    expect(linkedPartnerAsk("", frank)).toBeNull();
    expect(linkedPartnerAsk("maybe", frank)).toBeNull();
    expect(linkedPartnerAsk("yes", null)).toBeNull();
    expect(linkedPartnerAsk("yes", frank)).toBe("ask");
    expect(linkedPartnerAsk("no", frank)).toBe("ask");
  });
  it("Oui pour les deux confirme aussi le conjoint·e, Seulement moi ne change rien", () => {
    expect(linkedPartnerStatus("yes", "both", frank)).toBe("yes");
    expect(linkedPartnerStatus("no", "both", frank)).toBe("no");
    expect(linkedPartnerStatus("yes", "me", frank)).toBeNull();
    expect(linkedPartnerStatus("yes", null, frank)).toBeNull();
  });
  it("ne touche jamais la réponse que le conjoint·e a déjà donnée", () => {
    const answered = { ...frank, answered: true };
    expect(linkedPartnerAsk("yes", answered)).toBe("answered");
    expect(linkedPartnerStatus("yes", "both", answered)).toBeNull();
  });
  it("laisse la place à « inviter votre conjoint·e » quand les mariés l'ont autorisé", () => {
    expect(linkedPartnerAsk("yes", frank, true)).toBeNull();
    expect(linkedPartnerStatus("yes", "both", frank, true)).toBeNull();
  });
});

describe("liste des invités : conjoint·e de / invité·e de", () => {
  it("affiche « Conjoint·e de » des deux côtés, même si le lien n'est que sur une fiche", () => {
    const f = { id: "f", first_name: "Frank", last_name: "TIOGUDEM" };
    const a = { id: "a", first_name: "Awa", last_name: "TIOGUDEM", partner_guest_id: "f" };
    expect(guestLinkOf(a, [f, a])?.label).toBe("Conjoint·e de Frank TIOGUDEM");
    expect(guestLinkOf(f, [f, a])?.label).toBe("Conjoint·e de Awa TIOGUDEM");
  });
  it("affiche « Invité·e de » pour un accompagnant", () => {
    const s = { id: "s", first_name: "Sarah", last_name: "K" };
    const p = { id: "p", first_name: "Paul", last_name: "M", is_plus_one: true, invited_by_id: "s", relation: "Ami" };
    expect(guestLinkOf(p, [s, p])?.label).toBe("Invité·e de Sarah K");
  });
});

describe("mail aux mariés : ligne Conjoint·e", () => {
  it("précise quand la réponse a été donnée pour les deux", () => {
    expect(rsvpPartnerNote("Frank TIOGUDEM", "yes", true)).toBe("Frank TIOGUDEM — présence confirmée aussi (réponse donnée pour les deux)");
    expect(rsvpPartnerNote("Frank TIOGUDEM", null, false)).toBe("Frank TIOGUDEM — n'a pas encore répondu");
  });
});

describe("Invité déjà inscrit par son conjoint·e", () => {
  it("la liste de noms montre le prénom de celui ou celle qui a inscrit", () => {
    expect(alreadyRegisteredBadge({ registered_by: "Test 3" })).toBe("Inscrit·e par Test 3");
    expect(alreadyRegisteredBadge({ registered_by: null })).toBe("Déjà inscrit");
  });
  it("le message de confirmation nomme celui ou celle qui a inscrit", () => {
    const m = alreadyRegisteredConfirm({ first_name: "Test", last_name: "2", registered_by: "Test 3" });
    expect(m.startsWith("Test 3 a déjà inscrit « Test 2 »")).toBe(true);
    expect(m).toContain("en plus de celle de Test 3");
  });
  it("le cadre le dit dès que le nom est connu, sans réponse demandée pour lui", () => {
    const p = { id: "p", first_name: "Test", last_name: "3", answered: true, registered_me: true };
    expect(linkedPartnerAsk("", p)).toBe("registered");
    expect(linkedPartnerAsk("yes", p, true)).toBe("registered");
    expect(linkedPartnerStatus("yes", "both", p)).toBeNull();
  });
});
