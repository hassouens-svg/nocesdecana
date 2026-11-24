import { describe, expect, it } from "vitest";
import { GUESTBOOK_STYLES, resolveGuestbookStyle, withGuestbookStyle } from "./guestbookStyle";

describe("guestbookStyle", () => {
  it("offers 3 distinct display formats", () => {
    expect(GUESTBOOK_STYLES).toHaveLength(3);
    expect(GUESTBOOK_STYLES.map((s) => s.id)).toEqual(["marquee", "spotlight", "wall"]);
  });

  it("defaults to marquee when unset or invalid", () => {
    expect(resolveGuestbookStyle(null)).toBe("marquee");
    expect(resolveGuestbookStyle({ guestbook_style: "unknown" })).toBe("marquee");
  });

  it("reads and preserves other invitation_content fields", () => {
    const next = withGuestbookStyle({ hero: { title: "A & B" } }, "spotlight");
    expect(resolveGuestbookStyle(next)).toBe("spotlight");
    expect((next as any).hero).toEqual({ title: "A & B" });
  });
});