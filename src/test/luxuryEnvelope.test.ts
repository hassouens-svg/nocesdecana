import { describe, it, expect } from "vitest";
import { shade, envelopeTone, isDarkColor, envelopeInitials } from "@/components/public/LuxuryEnvelope";

describe("LuxuryEnvelope colours", () => {
  it("shade returns a hex colour that can be shaded again", () => {
    expect(shade("#808080", 0)).toBe("#808080");
    expect(shade(shade("#808080", -0.5), 1)).toBe("#ffffff");
  });
  it("deep palette colours stay dark, light ones turn ivory", () => {
    expect(isDarkColor(envelopeTone("#046100"))).toBe(true);
    expect(isDarkColor(envelopeTone("#C9A96E"))).toBe(false);
  });
  it("initials use the monogram when set, otherwise first letters", () => {
    expect(envelopeInitials("emmanuella", "Hass")).toBe("E & H");
    expect(envelopeInitials("A", "B", " J&P ")).toBe("J&P");
  });
});

import { envelopeVerseColor } from "@/components/public/LuxuryEnvelope";
describe("verse written on the envelope", () => {
  it("is light gold on a green envelope and deep gold on an ivory one", () => {
    expect(envelopeVerseColor("#046100")).toBe("#F1DB9C");
    expect(envelopeVerseColor("#C9A96E")).toBe("#7A5A1E");
  });
});

import { envelopeNames, envelopeReveal, splitAmpersand } from "@/lib/envelope";
describe("text the couple writes on the envelope", () => {
  it("keeps the initials exactly as typed, spaces included", () => {
    expect(envelopeInitials("Emmanuella", "Hass", "E  &  H")).toBe("E  &  H");
    expect(splitAmpersand("E & H")).toEqual(["E ", " H"]);
  });
  it("uses the names typed by the couple, otherwise both first names", () => {
    expect(envelopeNames("Emmanuella", "Hass", "Emmanuella & Hass Audrey")).toBe("Emmanuella & Hass Audrey");
    expect(envelopeNames("Emmanuella", "Hass", "   ")).toBe("Emmanuella & Hass");
  });
  it("reveals the site with the morph effect unless another one is chosen", () => {
    expect(envelopeReveal(null)).toBe("morph");
    expect(envelopeReveal("fusion")).toBe("fusion");
    expect(envelopeReveal("bogus")).toBe("morph");
  });
});

import { siteNames, withSiteNames } from "@/lib/envelope";
import { toWeddingData } from "@/invitations/mapWedding";

describe("noms du site", () => {
  it("le site reprend les noms écrits pour l'enveloppe", () => {
    expect(siteNames("Emmanuella", "Hass", "Emmanuella & Hass Audrey")).toEqual(["Emmanuella", "Hass Audrey"]);
    const w = withSiteNames({ partner1_name: "emmanuella", partner2_name: "Hass", envelope_names: "Emmanuella & Hass Audrey" });
    expect([w.partner1_name, w.partner2_name]).toEqual(["Emmanuella", "Hass Audrey"]);
    const d = toWeddingData({ id: "1", slug: "x", partner1_name: "emmanuella", partner2_name: "Hass", envelope_names: "Emmanuella & Hass Audrey" });
    expect([d.bride_name, d.groom_name]).toEqual(["Emmanuella", "Hass Audrey"]);
  });
  it("sans noms écrits, ou sans « & », le site garde les prénoms", () => {
    expect(siteNames("Fanny", "Josy", null)).toEqual(["Fanny", "Josy"]);
    expect(siteNames("Fanny", "Josy", "Les Prince")).toEqual(["Fanny", "Josy"]);
  });
});
