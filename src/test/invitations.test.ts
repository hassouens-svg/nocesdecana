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
describe("Royal Élégance", () => {
  it("is the showcase template, listed first, with ivory/gold/brown and Pinyon + Cormorant", () => {
    expect(INVITATION_TEMPLATES[0].id).toBe("royal-elegance");
    expect(getInvitationTemplate("royal-elegance")!.defaultTheme).toEqual({
      primary: "#3B2F2A", secondary: "#FAF6EE", accent: "#C9A45C", headingFont: "Pinyon Script", bodyFont: "Cormorant Garamond",
    });
  });
});
