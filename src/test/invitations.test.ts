import { describe, expect, it } from "vitest";
import { buildIcs } from "@/invitations/ics";
import { resolveTheme, readableOn } from "@/invitations/theme";
import { toWeddingData, SAMPLE_WEDDING } from "@/invitations/mapWedding";

const defaults = { primary: "#3F4F38", secondary: "#FBF8F0", accent: "#C9A96E", headingFont: "Inter", bodyFont: "Inter" };

describe("invitation base", () => {
  it("couple colours override the template, invalid values fall back", () => {
    const t = resolveTheme(defaults, { primary: "#112233", accent: "red", headingFont: "Comic Sans" });
    expect(t.primary).toBe("#112233");
    expect(t.accent).toBe("#C9A96E");
    expect(t.headingFont).toBe("Inter");
  });

  it("text stays readable on dark and light colours", () => {
    expect(readableOn("#000000")).toBe("#FFFFFF");
    expect(readableOn("#FFFFFF")).toBe("#1A1A1A");
  });

  it("calendar file starts at the ceremony time in the wedding timezone", () => {
    const ics = buildIcs(SAMPLE_WEDDING)!;
    expect(ics).toContain("DTSTART;TZID=Europe/Paris:20270612T150000");
  });

  it("gallery keeps 6 photos maximum", () => {
    const d = toWeddingData({ id: "x", slug: "s", partner1_name: "A", partner2_name: "B", invitation_gallery: Array(9).fill("https://x/y.jpg") });
    expect(d.photos.gallery).toHaveLength(6);
  });

  it("music is off unless the couple enabled it", () => {
    const d = toWeddingData({ id: "x", slug: "s", music_url: "https://x/a.mp3", music_enabled: false });
    expect(d.music_url).toBeUndefined();
  });
});

import { getInvitationTemplate, INVITATION_TEMPLATES } from "@/invitations/registry";
describe("Animated templates", () => {
  it("offers the three Lovus variants and Royal Élégance", () => {
    expect(INVITATION_TEMPLATES.map((t) => t.id)).toEqual(["lovus", "lovus-2", "lovus-3", "royal-elegance"]);
  });

  it("keeps the Lovus editor reserved to the Lovus variants", async () => {
    const { isLovus } = await import("@/invitations/registry");
    expect(isLovus("lovus-3")).toBe(true);
    expect(isLovus("royal-elegance")).toBe(false);
    expect(getInvitationTemplate("royal-elegance")?.name).toBe("Royal Élégance");
  });
});

import { TEMPLATES } from "@/lib/templates";
describe("Premium site templates", () => {
  it("still exist so Ma page can offer them next to the animated ones", () => {
    expect(TEMPLATES.filter((t) => t.tier === "premium").map((t) => t.id)).toEqual(
      ["editorial-blanc", "cinema-doree", "noir-couture", "ivory-elegance", "midnight-garden", "blush-moderne"],
    );
  });
});

import { resolveLovusContent, resolveLovusHeroPhotos } from "@/invitations/lovusContent";
describe("Lovus content", () => {
  it("shows exactly the chosen photo when the slideshow is disabled, without discarding slides", () => {
    const c = resolveLovusContent({ hero: { slideshow: false, photo: "https://a.fr/unique.jpg", slides: ["https://a.fr/1.jpg", "https://a.fr/2.jpg"] } });
    expect(c.hero.slideshow).toBe(false);
    expect(resolveLovusHeroPhotos(c.hero, ["https://a.fr/main.jpg"], ["https://a.fr/example.jpg"])).toEqual(["https://a.fr/unique.jpg"]);
    expect(c.hero.slides).toHaveLength(2);
  });
  it("uses the existing first photo when no dedicated single photo is chosen", () => {
    const c = resolveLovusContent({ hero: { slideshow: false, slides: ["https://a.fr/1.jpg", "https://a.fr/2.jpg"] } });
    expect(resolveLovusHeroPhotos(c.hero, [], ["https://a.fr/example.jpg"])).toEqual(["https://a.fr/1.jpg"]);
  });
  it("preserves existing slideshows and never adds sample photos to a couple's single photo", () => {
    const c = resolveLovusContent({});
    expect(c.hero.slideshow).toBe(true);
    expect(resolveLovusHeroPhotos(c.hero, ["https://a.fr/main.jpg"], ["https://a.fr/example.jpg"])).toEqual(["https://a.fr/main.jpg"]);
  });
  it("keeps defaults and drops payment-unsafe links", () => {
    const c = resolveLovusContent({ hero: { button: "Entrer" }, blocks: [{ id: "a", after: "quote", title: "Dons", text: "", button: "Donner", url: "javascript:alert(1)" }] });
    expect(c.hero.button).toBe("Entrer");
    expect(c.quote.author).toBe("Maya Angelou");
    expect(c.blocks[0].url).toBe("");
  });
});

describe("Lovus section order", () => {
  it("keeps a saved order and appends new sections, gifts before RSVP", () => {
    const c = resolveLovusContent({ order: ["gallery", "couple", "rsvp"], blocks: [{ id: "x", title: "Hébergement" }] });
    expect(c.order.slice(0, 2)).toEqual(["gallery", "couple"]);
    expect(c.order).toContain("block:x");
    expect(c.order.indexOf("gifts")).toBeLessThan(c.order.indexOf("rsvp"));
  });
  it("limits palette photos to 2", () => {
    const c = resolveLovusContent({ palette: { photos: ["https://a/1.jpg", "https://a/2.jpg", "https://a/3.jpg"] } });
    expect(c.palette.photos).toHaveLength(2);
  });
});

describe("Lovus gallery", () => {
  it("keeps « Notre mariage » and « Nos moments » photos separate", () => {
    const c = resolveLovusContent({ gallery: { photos: ["https://a.fr/1.jpg"], photos2: ["https://a.fr/2.jpg", "javascript:x"] } });
    expect(c.gallery.photos).toEqual(["https://a.fr/1.jpg"]);
    expect(c.gallery.photos2).toEqual(["https://a.fr/2.jpg"]);
  });
});

import { resolveLovusContent as _rlc } from "@/invitations/lovusContent";
describe("Lovus display options", () => {
  it("keeps names hidden and clamps the hero offset to the bottom", () => {
    const c = _rlc({ display: { hero_names: false, header_names: false, hero_offset: 90 } });
    expect(c.display.hero_names).toBe(false);
    expect(c.display.header_names).toBe(false);
    expect(c.display.footer_names).toBe(true);
    expect(c.display.hero_offset).toBe(50);
  });
  it("allows text to reach the top or centre", () => {
    expect(_rlc({ display: { hero_offset: -50 } }).display.hero_offset).toBe(-50);
    expect(_rlc({ display: { hero_offset: 0 } }).display.hero_offset).toBe(0);
  });
  it("inserts Notre histoire right after the couple in an existing order", () => {
    const c = _rlc({ order: ["couple", "quote", "rsvp"] });
    expect(c.order.indexOf("story")).toBe(c.order.indexOf("couple") + 1);
  });
});
