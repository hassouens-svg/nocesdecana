import { describe, expect, it } from "vitest";
import { resolveLovusContent } from "@/invitations/lovusContent";
import { emailProgram } from "@/invitations/mapWedding";

describe("Lovus split welcome screen", () => {
  it("separates photos and texts by default, with 'vous invitent' under the names", () => {
    const c = resolveLovusContent({});
    expect(c.display.hero_split).toBe(true);
    expect(c.hero.subtitle).toBe("vous invitent");
  });
  it("keeps the text-on-photo layout when the couple unticks it", () => {
    expect(resolveLovusContent({ display: { hero_split: false } }).display.hero_split).toBe(false);
  });
});

describe("RSVP email programme", () => {
  const items = [
    { time: "14h00", title: "Cérémonie", address: "1 rue de la Paix", image_url: "https://x/own.jpg" },
    { time: "", title: "" },
    { time: "18h00", title: "Réception" },
  ];
  it("sends the same steps as the site, skipping empty ones", () => {
    const p = emailProgram({ program_items: items });
    expect(p.map((s) => s.title)).toEqual(["Cérémonie", "Réception"]);
    expect(p[0].address).toBe("1 rue de la Paix");
  });
  it("uses the step photos chosen in the Lovus editor", () => {
    const p = emailProgram({ invitation_template: "lovus", program_items: items, invitation_content: { program: { step_photos: ["https://x/lovus1.jpg", "https://x/lovus2.jpg"] } } });
    expect(p[0].image_url).toBe("https://x/lovus1.jpg");
    expect(p[1].image_url).toBe("https://x/lovus2.jpg");
  });
  it("reads programmes stored as text", () => {
    expect(emailProgram({ program_items: JSON.stringify(items) })).toHaveLength(2);
  });
  it("sends no programme when it is hidden on the site", () => {
    expect(emailProgram({ program_items: items, sections_enabled: { program: false } })).toEqual([]);
    expect(emailProgram({ invitation_template: "lovus", program_items: items, invitation_content: { hidden: ["program"] } })).toEqual([]);
  });
});
