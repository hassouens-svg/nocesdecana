const ALLOWED_TAGS = new Set(["P", "BR", "DIV", "STRONG", "B", "EM", "I", "U", "SPAN", "FONT"]);
const COLOR_RE = /^(#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(0|1|0?\.\d+)\s*\)|[a-z]{3,20})$/i;
const FONT_RE = /^[a-z0-9 ,'"-]+$/i;
const SIZE_RE = /^(\d{1,2}(\.\d+)?(px|rem|em|%)|small|medium|large|x-large)$/i;

export function hasRichMarkup(value?: string | null): boolean {
  return Boolean(value && /<[a-z][\s\S]*>/i.test(value));
}

function cleanStyle(raw: string): string {
  const out: string[] = [];
  for (const decl of raw.split(";")) {
    const idx = decl.indexOf(":");
    if (idx < 0) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const val = decl.slice(idx + 1).trim();
    if (!val) continue;
    if (prop === "color" && COLOR_RE.test(val)) out.push(`color:${val}`);
    else if (prop === "font-family" && FONT_RE.test(val)) out.push(`font-family:${val}`);
    else if (prop === "font-size" && SIZE_RE.test(val)) out.push(`font-size:${val}`);
    else if (prop === "font-weight" && /^(bold|normal|[1-9]00)$/.test(val)) out.push(`font-weight:${val}`);
    else if (prop === "font-style" && /^(italic|normal)$/.test(val)) out.push(`font-style:${val}`);
    else if (prop === "text-decoration" && /^(underline|none)$/.test(val)) out.push(`text-decoration:${val}`);
  }
  return out.join(";");
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function serializeNode(node: Node): string {
  if (node.nodeType === 3) return escapeHtml(node.textContent || "");
  if (node.nodeType !== 1) return "";
  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();
  if (tag === "SCRIPT" || tag === "STYLE" || tag === "IFRAME" || tag === "OBJECT") return "";
  const children = Array.from(el.childNodes).map(serializeNode).join("");
  if (!ALLOWED_TAGS.has(tag)) return children;
  if (tag === "BR") return "<br />";

  const outTag = tag === "FONT" ? "span" : tag.toLowerCase();
  const styles: string[] = [];
  if (el.getAttribute("style")) {
    const s = cleanStyle(el.getAttribute("style") || "");
    if (s) styles.push(s);
  }
  if (tag === "FONT") {
    const c = el.getAttribute("color")?.trim();
    if (c && COLOR_RE.test(c)) styles.push(`color:${c}`);
    const face = el.getAttribute("face")?.trim();
    if (face && FONT_RE.test(face)) styles.push(`font-family:${face}`);
  }
  const styleAttr = styles.length ? ` style="${escapeHtml(styles.join(";"))}"` : "";
  return `<${outTag}${styleAttr}>${children}</${outTag}>`;
}

export function sanitizeRichText(input?: string | null): string {
  if (!input) return "";
  if (!hasRichMarkup(input)) return escapeHtml(input);
  if (typeof DOMParser === "undefined") {
    return escapeHtml(stripRichText(input));
  }
  const doc = new DOMParser().parseFromString(`<div>${input}</div>`, "text/html");
  const root = doc.body.firstElementChild;
  if (!root) return "";
  return Array.from(root.childNodes).map(serializeNode).join("");
}

/** Paste only text and line breaks so the invitation's own typography always applies. */
export function sanitizePastedRichText(input?: string | null): string {
  const text = stripRichText(input);
  if (!text) return "";
  return escapeHtml(text).replace(/\n/g, "<br />");
}

/** Save as plain text with line breaks when no bold/italic/colour/font styling is used,
 *  so older cached browsers never display raw <div>/<br /> tags. */
export function serializeRichTextForSave(input?: string | null): string {
  const clean = sanitizeRichText(input);
  if (!clean) return "";
  const hasStyling = /<(strong|b|em|i|u)\b|\sstyle="/i.test(clean);
  return hasStyling ? clean : stripRichText(clean);
}

export function stripRichText(input?: string | null): string {
  if (!input) return "";
  if (!hasRichMarkup(input)) return input;
  return input
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}