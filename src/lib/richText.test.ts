import { describe, expect, it } from "vitest";
import { hasRichMarkup, sanitizeRichText, stripRichText } from "./richText";

describe("richText", () => {
  it("preserves bold, color, font-family, font-size and line breaks", () => {
    const html = '<p>Ligne 1<br><span style="color:#A67C37;font-family:\'Playfair Display\', serif;font-size:22px"><strong>Gras</strong></span></p>';
    const clean = sanitizeRichText(html);
    expect(clean).toContain("color:#A67C37");
    expect(clean).toContain("font-family:");
    expect(clean).toContain("font-size:22px");
    expect(clean).toContain("<strong>Gras</strong>");
    expect(clean).toContain("<br />");
  });

  it("strips scripts and unsafe attributes", () => {
    const dirty = '<p onclick="alert(1)">Texte<script>alert(2)</script></p>';
    const clean = sanitizeRichText(dirty);
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("script");
    expect(clean).toContain("Texte");
  });

  it("extracts plain text with line breaks for PDF", () => {
    expect(stripRichText("<p>Paragraphe 1</p><p><strong>Paragraphe 2</strong></p>")).toBe("Paragraphe 1\nParagraphe 2");
    expect(hasRichMarkup("Texte simple\n\nAvec saut")).toBe(false);
  });
});