import { describe, expect, it } from "vitest";
import { photoFitOf, resolveLovusContent } from "@/invitations/lovusContent";
import { shouldContain } from "@/components/public/FitPhoto";

const url = "https://example.com/a.jpg";

describe("hero photo fit", () => {
  it("keeps the fit choice and blur level per photo", () => {
    const c = resolveLovusContent({ hero: { fits: { [url]: { fit: true, blur: 12 } } } });
    expect(photoFitOf(c.hero, url)).toEqual({ fit: true, blur: 12 });
  });

  it("clamps blur between 0 and 60 px and ignores unsafe urls", () => {
    const c = resolveLovusContent({ hero: { fits: { [url]: { fit: true, blur: 500 }, "javascript:x": { fit: true, blur: 1 } } } });
    expect(c.hero.fits[url].blur).toBe(60);
    expect(Object.keys(c.hero.fits)).toEqual([url]);
  });

  it("fills the screen by default (no adjustment)", () => {
    expect(photoFitOf(resolveLovusContent({}).hero, url).fit).toBe(false);
  });

  it("shows a portrait photo whole on a computer screen once adjusted", () => {
    expect(shouldContain(2 / 3, 16 / 9, "fit")).toBe(true);
    expect(shouldContain(2 / 3, 16 / 9, "cover")).toBe(false);
    expect(shouldContain(16 / 9, 16 / 9, "fit")).toBe(false);
  });
});
