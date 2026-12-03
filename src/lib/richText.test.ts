import { describe, expect, it } from "vitest";
import { hasRichMarkup, sanitizePastedRichText, sanitizeRichText, serializeRichTextForSave, stripRichText } from "./richText";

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

  it("pastes plain text so the site's own colour and typography apply", () => {
    const copied = '<p><span style="color:#ffffff;font-size:18px"><strong>Texte biblique</strong></span></p><p><font color="white">Second paragraphe</font></p>';
    const clean = sanitizePastedRichText(copied);
    expect(clean).toBe("Texte biblique<br />Second paragraphe");
    expect(clean).not.toContain("style=");
    expect(clean).not.toContain("font-family");
    expect(clean).not.toContain("<strong>");
  });

  it("extracts plain text with line breaks for PDF", () => {
    expect(stripRichText("<p>Paragraphe 1</p><p><strong>Paragraphe 2</strong></p>")).toBe("Paragraphe 1\nParagraphe 2");
    expect(hasRichMarkup("Texte simple\n\nAvec saut")).toBe(false);
  });

  it("saves plain text without HTML tags when no formatting is applied", () => {
    const unstyled = "Marc 10:9<div><br />Tout a commencé en 2020.</div><div><br />Le 13 février 2022.</div>";
    const saved = serializeRichTextForSave(unstyled);
    expect(saved).not.toContain("<div");
    expect(saved).not.toContain("<br");
    expect(saved).toContain("Tout a commencé en 2020.");
    expect(saved).toContain("Le 13 février 2022.");

    const styled = '<div><span style="color:#A67C37"><strong>Notre histoire</strong></span></div>';
    expect(serializeRichTextForSave(styled)).toContain("<strong>Notre histoire</strong>");
  });
});