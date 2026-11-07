import { describe, expect, it } from "vitest";
import { lovusPartScale, resolveLovusContent, resolveLovusLayout } from "@/invitations/lovusContent";

describe("Lovus text size and spacing", () => {
  it("defaults to the original design (100 %)", () => {
    expect(resolveLovusContent({}).layout).toEqual({ font: 100, spacing: 100, sections: {} });
  });

  it("limits the whole-site text size to 60–160 % and spacing to 0–150 %", () => {
    expect(resolveLovusLayout({ font: 20, spacing: -10 })).toMatchObject({ font: 60, spacing: 0 });
    expect(resolveLovusLayout({ font: 400, spacing: 900 })).toMatchObject({ font: 160, spacing: 150 });
  });

  it("lets spacing go down to 0 so sections can touch", () => {
    expect(lovusPartScale(resolveLovusLayout({ spacing: 0 }), "program").space).toBe(0);
  });

  it("combines the site-wide setting with a part's own setting", () => {
    const layout = resolveLovusLayout({ font: 120, spacing: 50, sections: { program: { font: 150, space: 40 } } });
    expect(lovusPartScale(layout, "program").font).toBeCloseTo(1.8);
    expect(lovusPartScale(layout, "program").space).toBeCloseTo(0.2);
    expect(lovusPartScale(layout, "gallery")).toEqual({ font: 1.2, space: 0.5 });
  });

  it("limits a part's text to 50–200 % and its spacing to 0–200 %", () => {
    const layout = resolveLovusLayout({ sections: { hero: { font: 10, space: 999 }, "block:abc": { font: 999, space: -5 } } });
    expect(layout.sections.hero).toEqual({ font: 50, space: 200 });
    expect(layout.sections["block:abc"]).toEqual({ font: 200, space: 0 });
  });
});
