import { describe, expect, it } from "vitest";
import { normalizeHexColor } from "@/lib/colorNames";

describe("saisie des codes couleur", () => {
  it("accepte un code hexadécimal à six chiffres et le normalise", () => {
    expect(normalizeHexColor("c9a96e")).toBe("#C9A96E");
    expect(normalizeHexColor("#0f6b4a")).toBe("#0F6B4A");
  });

  it("développe un code court à trois chiffres", () => {
    expect(normalizeHexColor("#f0a")).toBe("#FF00AA");
  });

  it("refuse les codes incomplets ou invalides", () => {
    expect(normalizeHexColor("#1234")).toBeNull();
    expect(normalizeHexColor("vert")).toBeNull();
    expect(normalizeHexColor("#GG0000")).toBeNull();
  });
});
