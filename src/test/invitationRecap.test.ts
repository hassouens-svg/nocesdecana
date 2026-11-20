import { describe, it, expect } from "vitest";
import { buildInvitationRecap } from "@/lib/invitationRecap";
import { pdfText } from "@/lib/invitationPdf";
import { PDF_PARTS } from "@/lib/pdfParts";

const allParts = Object.fromEntries(PDF_PARTS.map((p) => [p.key, true]));

const slide1 = "https://x.test/hero1.jpeg", slide2 = "https://x.test/hero2.jpeg";
const lovus = {
  id: "w", slug: "emma-et-hass", invitation_template: "lovus", partner1_name: "Emmanuella", partner2_name: "Hass",
  wedding_date: "2027-04-03", couple_photo_url: "https://x.test/couple.jpg", primary_color: "#007500",
  ceremony_location: "Église", ceremony_address: "Paris", reception_location: "Salle", reception_address: "Lyon",
  palette_colors: ["#007500", "#ffd977"], accommodations: [],
  program_items: [{ time: "14h", title: "Cérémonie" }],
  sections_enabled: { donation: false },
  invitation_pdf_parts: allParts,
  invitation_content: {
    hero: { slides: [slide1, slide2], slideshow: true, eyebrow: "Nous nous marions !" },
    events: { ceremony_title: "La messe", ceremony_photo: "https://x.test/eglise.jpg" },
    palette: { title: "Soyez élégant(es)", text: "Nos couleurs" },
    gifts: { title: "Un cadeau pour les mariés", text: "C'est par ici." },
    hidden: ["quote", "gallery", "couple"],
  },
};
const cag = { show_on_invitation: true, show_after_rsvp: true, payment_url: "https://pay.test/x", section_label: "Voir notre wishlist", payment_button_label: "Participer" };
const kinds = (r: any) => r.sections.map((s: any) => s.kind);

describe("PDF de l'invitation Lovus : les réglages de l'éditeur priment", () => {
  const r = buildInvitationRecap(lovus, { first_name: "Paul", personal_code: "NDC-ABC123", table_name: "Table 4" }, cag, 40, "https://nocesdecana.app");
  it("prend les photos du diaporama de l'éditeur en couverture", () => {
    expect(r.coverPhotos).toEqual([slide1, slide2]);
    expect(r.eyebrow).toBe("Nous nous marions !");
  });
  it("montre le bouton de la liste de cadeaux et celui du paiement, même sans hébergement", () => {
    const g: any = r.sections.find((s) => s.kind === "gifts");
    expect(g.links).toEqual([
      { label: "Voir notre wishlist", url: "https://nocesdecana.app/emma-et-hass/cadeaux" },
      { label: "Participer", url: "https://pay.test/x" },
    ]);
  });
  it("n'affiche pas les parties masquées dans l'éditeur", () => {
    expect(kinds(r)).not.toContain("quote");
    expect(kinds(r)).not.toContain("gallery");
  });
  it("garde le titre et la photo des lieux, et la palette du site", () => {
    const p: any = r.sections.find((s) => s.kind === "places");
    expect(p.places[0]).toMatchObject({ title: "La messe", photo: "https://x.test/eglise.jpg" });
    const pal: any = r.sections.find((s) => s.kind === "palette");
    expect(pal).toMatchObject({ title: "Soyez élégant(es)", colors: ["#007500", "#ffd977"] });
  });
  it("indique le code et la table de l'invité", () => {
    expect(r.personalCode).toBe("NDC-ABC123");
    expect(r.tableName).toBe("Table 4");
  });
});

describe("PDF : cadeaux masqués", () => {
  it("n'ajoute pas de bouton cadeaux si les mariés les cachent partout", () => {
    const r = buildInvitationRecap(lovus, null, { ...cag, show_on_invitation: false, show_after_rsvp: false }, 40, "https://a.test");
    expect(kinds(r)).not.toContain("gifts");
  });
});

describe("PDF : textes", () => {
  it("retire les émojis que le PDF ne sait pas écrire, garde les accents", () => {
    expect(pdfText("Vos petites attentions ☺️")).toBe("Vos petites attentions");
    expect(pdfText("Élégance 🤩 et l’honneur")).toBe("Élégance et l’honneur");
  });
});

describe("PDF : seulement ce que les mariés ont choisi", () => {
  const essentials = { ...lovus, invitation_pdf_parts: null, invitation_content: { ...lovus.invitation_content, hidden: [] } };
  const guest = { first_name: "Paul", personal_code: "NDC-ABC123", table_name: "Table 4" };
  it("par défaut garde l'essentiel : lieux, programme, cadeaux, sans palette ni galerie", () => {
    const r = buildInvitationRecap(essentials, guest, cag, 40, "https://a.test");
    expect(kinds(r)).toEqual(expect.arrayContaining(["places", "program", "gifts"]));
    expect(kinds(r)).not.toContain("palette");
    expect(kinds(r)).not.toContain("gallery");
    expect(kinds(r)).not.toContain("quote");
    expect(r.coverPhotos.length).toBeGreaterThan(0);
    expect(r.personalCode).toBe("NDC-ABC123");
  });
  it("par défaut retire les photos des lieux", () => {
    const r = buildInvitationRecap(essentials, guest, cag, 40, "https://a.test");
    const p: any = r.sections.find((s) => s.kind === "places");
    expect(p.places[0].photo).toBeUndefined();
  });
  it("une partie décochée disparaît, une partie cochée apparaît", () => {
    const r = buildInvitationRecap({ ...essentials, invitation_pdf_parts: { gifts: false, cover: false, palette: true, guest_info: false } }, guest, cag, 40, "https://a.test");
    expect(kinds(r)).not.toContain("gifts");
    expect(kinds(r)).toContain("palette");
    expect(r.coverPhotos).toEqual([]);
    expect(r.personalCode).toBeUndefined();
  });
});
