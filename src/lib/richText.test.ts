import { describe, expect, it } from "vitest";
import { hasRichMarkup, sanitizePastedRichText, sanitizeRichText, stripRichText } from "./richText";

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

  it("pastes copied text in black instead of importing an invisible white colour", () => {
    const copied = '<p><span style="color:#ffffff;font-size:18px"><strong>Texte biblique</strong></span></p><p><font color="white">Second paragraphe</font></p>';
    const clean = sanitizePastedRichText(copied);
    expect(clean).toContain('style="color:#1C1A17"');
    expect(clean).toContain("<strong>Texte biblique</strong>");
    expect(clean).toMatch(/font-size:\s*18px/);
    expect(clean).toContain("Second paragraphe");
    expect(clean).not.toContain("#ffffff");
    expect(clean).not.toContain("color:white");
  });

  it("extracts plain text with line breaks for PDF", () => {
    expect(stripRichText("<p>Paragraphe 1</p><p><strong>Paragraphe 2</strong></p>")).toBe("Paragraphe 1\nParagraphe 2");
    expect(hasRichMarkup("Texte simple\n\nAvec saut")).toBe(false);
  });
});