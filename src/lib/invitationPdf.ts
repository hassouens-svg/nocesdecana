import jsPDF from "jspdf";
import type { InvitationRecap, RecapSection } from "./invitationRecap";

/**
 * Draws the guest's PDF invitation from an InvitationRecap (built from the site's
 * own settings by buildInvitationRecap). Photos keep their full frame (never cut).
 */

type Img = { data: string; w: number; h: number };
type RGB = [number, number, number];

const CP1252_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
/** jsPDF standard fonts only know Windows-1252: drop emoji and other glyphs they would print as garbage. */
export function pdfText(s: unknown): string {
  return String(s ?? "")
    .replace(/[\u2010-\u2012]/g, "-")
    .split("")
    .filter((ch) => {
      const c = ch.charCodeAt(0);
      return ch === "\n" || (c >= 32 && c < 127) || (c >= 160 && c <= 255) || CP1252_EXTRA.includes(ch);
    })
    .join("")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +\n/g, "\n")
    .trim();
}

async function loadImage(url?: string | null, maxPx = 1500): Promise<Img | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) return null;
    const blob = await res.blob();
    const src = URL.createObjectURL(blob);
    try {
      const im: HTMLImageElement = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = src;
      });
      const r = Math.min(1, maxPx / Math.max(im.naturalWidth, im.naturalHeight));
      const w = Math.max(1, Math.round(im.naturalWidth * r)), h = Math.max(1, Math.round(im.naturalHeight * r));
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      const ctx = cv.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(im, 0, 0, w, h);
      // JPEG for every format (PNG, WebP, HEIC already decoded by the browser…), so jsPDF can embed it.
      return { data: cv.toDataURL("image/jpeg", 0.86), w, h };
    } finally {
      URL.revokeObjectURL(src);
    }
  } catch {
    return null;
  }
}

function hexToRgb(hex: string): RGB {
  const s = (hex || "").replace("#", "").trim();
  const h = s.length === 3 ? s.split("").map((c) => c + c).join("") : s;
  const n = parseInt(h || "c9a96e", 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;

export async function generateInvitationPdf(r: InvitationRecap): Promise<Blob> {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, H = 297, M = 18, BOTTOM = H - 22, CW = W - 2 * M;
  const accent = hexToRgb(r.accent);
  const dark = mix(accent, [0, 0, 0], 0.3);
  const bg: RGB = [250, 247, 240];
  const names = `${pdfText(r.names[0])} & ${pdfText(r.names[1])}`;

  // Preload every photo once, in parallel.
  const urls = new Set<string>(r.coverPhotos);
  for (const s of r.sections) {
    if (s.kind === "story" && s.photo) urls.add(s.photo);
    if (s.kind === "block" && s.image) urls.add(s.image);
    if (s.kind === "places") s.places.forEach((p) => p.photo && urls.add(p.photo));
    if (s.kind === "program") s.steps.forEach((p) => p.image_url && urls.add(p.image_url));
    if (s.kind === "gallery") s.photos.forEach((p) => urls.add(p));
    if (s.kind === "palette") s.photos.forEach((p) => urls.add(p));
    if (s.kind === "stay") s.items.forEach((p) => p.image && urls.add(p.image));
  }
  const imgs = new Map<string, Img | null>();
  await Promise.all([...urls].map(async (u) => imgs.set(u, await loadImage(u))));
  const img = (u?: string) => (u ? imgs.get(u) || null : null);

  let y = M;
  const paint = () => {
    pdf.setFillColor(...bg);
    pdf.rect(0, 0, W, H, "F");
    pdf.setDrawColor(...accent);
    pdf.setLineWidth(0.3);
    pdf.rect(7, 7, W - 14, H - 14);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.setTextColor(150, 150, 150);
    pdf.text(`${names}  ·  Noces de Cana`, W / 2, H - 11, { align: "center" });
  };
  const newPage = () => { pdf.addPage(); paint(); y = M + 2; };
  const ensure = (h: number) => { if (y + h > BOTTOM) newPage(); };

  /** Draws a photo whole inside the box, centred; returns the height used. */
  const photo = (u: string | undefined, x: number, top: number, boxW: number, boxH: number, centreV = false) => {
    const im = img(u);
    if (!im) return 0;
    const k = Math.min(boxW / im.w, boxH / im.h);
    const w = im.w * k, h = im.h * k;
    try { pdf.addImage(im.data, "JPEG", x + (boxW - w) / 2, top + (centreV ? (boxH - h) / 2 : 0), w, h, undefined, "FAST"); } catch { return 0; }
    return centreV ? boxH : h;
  };
  const label = (text: string) => {
    ensure(22);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(...dark);
    pdf.text(pdfText(text).toUpperCase(), W / 2, y, { align: "center", charSpace: 0.6 });
    y += 3.5;
    pdf.setDrawColor(...accent);
    pdf.setLineWidth(0.4);
    pdf.line(W / 2 - 15, y, W / 2 + 15, y);
    y += 9;
  };
  const para = (text: string, o: { size?: number; font?: "helvetica" | "times"; style?: string; color?: RGB; width?: number; align?: "center" | "left"; x?: number; gap?: number } = {}) => {
    const t = pdfText(text);
    if (!t) return;
    const size = o.size ?? 10.5, lh = size * 0.47;
    pdf.setFont(o.font ?? "helvetica", o.style ?? "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(...(o.color ?? ([70, 70, 70] as RGB)));
    const width = o.width ?? CW - 16;
    const lines: string[] = pdf.splitTextToSize(t, width);
    const align = o.align ?? "center";
    const x = o.x ?? (align === "center" ? W / 2 : M);
    for (const ln of lines) {
      ensure(lh + 1);
      pdf.text(ln, x, y, { align });
      y += lh;
    }
    y += o.gap ?? 3;
  };
  const button = (text: string, url: string, x = W / 2, width?: number) => {
    const t = pdfText(text).toUpperCase() || "OUVRIR";
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    const w = width ?? Math.min(CW, Math.max(55, pdf.getTextWidth(t) + 18));
    const h = 10;
    ensure(h + 4);
    const left = x - w / 2;
    pdf.setFillColor(...accent);
    pdf.roundedRect(left, y, w, h, 5, 5, "F");
    const lum = 0.299 * accent[0] + 0.587 * accent[1] + 0.114 * accent[2];
    pdf.setTextColor(...((lum > 160 ? [30, 30, 30] : [255, 253, 245]) as RGB));
    pdf.text(t, x, y + h / 2 + 1.4, { align: "center", maxWidth: w - 6 });
    pdf.link(left, y, w, h, { url });
    y += h + 5;
  };
  const sectionStart = (min = 70) => { if (y > M + 10 && y + min > BOTTOM) newPage(); else if (y > M + 10) y += 8; };

  // ============ Cover ============
  paint();
  y = M + 2;
  // The same picture uploaded twice (different links) is shown once.
  const seen = new Set<string>();
  const covers = r.coverPhotos.filter((u) => { const im = img(u); if (!im || seen.has(im.data)) return false; seen.add(im.data); return true; });
  if (covers.length >= 2) {
    const gap = 5, bw = (CW - gap) / 2;
    const used = Math.max(photo(covers[0], M, y, bw, 125, true), photo(covers[1], M + bw + gap, y, bw, 125, true));
    y += used + 10;
  } else if (covers.length === 1) {
    y += photo(covers[0], M, y, CW, 135) + 10;
  } else y = 80;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(...dark);
  pdf.text(pdfText(r.eyebrow).toUpperCase(), W / 2, y, { align: "center", charSpace: 0.6 });
  y += 13;
  pdf.setFont("times", "italic");
  pdf.setTextColor(30, 30, 30);
  let ns = 34;
  pdf.setFontSize(ns);
  while (pdf.getTextWidth(names) > CW && ns > 20) { ns -= 2; pdf.setFontSize(ns); }
  pdf.text(names, W / 2, y, { align: "center" });
  y += 9;
  if (r.date) para(r.date.charAt(0).toUpperCase() + r.date.slice(1), { size: 11, color: [90, 90, 90], gap: 6 });
  pdf.setDrawColor(...accent);
  pdf.line(W / 2 - 20, y, W / 2 + 20, y);
  y += 10;
  if (r.guestName) para(`Cher·e ${r.guestName},`, { font: "times", style: "italic", size: 15, color: [30, 30, 30], gap: 2 });
  para(r.welcome, { size: 10.5, gap: 5 });
  const info = [r.personalCode && `Votre code : ${r.personalCode}`, r.tableName && `Votre table : ${r.tableName}`].filter(Boolean).join("   ·   ");
  if (info) para(info, { size: 10, style: "bold", color: dark, gap: 5 });
  button("Voir l'invitation en ligne", r.siteUrl);

  // ============ Sections, in the site's order ============
  newPage();
  for (const s of r.sections) drawSection(s);

  function drawSection(s: RecapSection) {
    switch (s.kind) {
      case "story": {
        sectionStart(90);
        label(s.title || "Notre histoire");
        if (s.photo && img(s.photo)) { ensure(85); y += photo(s.photo, M, y, CW, 80) + 6; }
        para(s.text, { size: 10.5, gap: 4 });
        break;
      }
      case "quote": {
        sectionStart(40);
        para(`« ${pdfText(s.text)} »`, { font: "times", style: "italic", size: 13, color: [50, 50, 50], gap: 2 });
        if (s.author) para(`— ${s.author}`, { size: 9, color: dark, gap: 4 });
        break;
      }
      case "places": {
        sectionStart(90);
        label(s.title);
        for (const p of s.places) {
          ensure(p.photo && img(p.photo) ? 100 : 40);
          if (p.photo && img(p.photo)) y += photo(p.photo, M, y, CW, 65) + 6;
          para(p.title, { font: "times", style: "italic", size: 17, color: [30, 30, 30], gap: 1 });
          para(p.name, { size: 11, style: "bold", color: [50, 50, 50], gap: 0.5 });
          para(p.address, { size: 10, color: [100, 100, 100], gap: 0.5 });
          if (p.time) para(p.time, { size: 10, style: "bold", color: dark, gap: 2 });
          button(s.mapLabel, p.mapsUrl);
          y += 4;
        }
        break;
      }
      case "dress": {
        sectionStart(35);
        label(s.title);
        para(s.text, { gap: 4 });
        break;
      }
      case "menu": {
        sectionStart(40);
        label(s.title);
        for (const [k, v] of [["Entrée", s.starter], ["Plat", s.main], ["Dessert", s.dessert]] as const) if (v) para(`${k} : ${v}`, { gap: 1.5 });
        y += 3;
        break;
      }
      case "program": {
        sectionStart(80);
        label(s.title);
        const imgW = 48, cardH = 48;
        for (const st of s.steps) {
          const hasImg = !!(st.image_url && img(st.image_url));
          const tx = hasImg ? M + imgW + 8 : M + 6, tw = W - M - tx;
          // Measure the text to size the card.
          pdf.setFontSize(9);
          const desc: string[] = st.description ? pdf.splitTextToSize(pdfText(st.description), tw) : [];
          pdf.setFontSize(15);
          const tl: string[] = pdf.splitTextToSize(pdfText(st.title), tw);
          const textH = (st.time ? 6 : 0) + tl.length * 6.5 + (st.location ? 5 : 0) + Math.min(desc.length, 6) * 4.3 + (st.location || st.address ? 14 : 2);
          const h = Math.max(hasImg ? cardH : 0, textH + 4);
          ensure(h + 6);
          const top = y;
          if (hasImg) photo(st.image_url, M, top, imgW, cardH, true);
          let ty = top + 6;
          if (st.time) { pdf.setFont("helvetica", "bold"); pdf.setFontSize(10); pdf.setTextColor(...dark); pdf.text(pdfText(st.time), tx, ty); ty += 6; }
          pdf.setFont("times", "italic"); pdf.setFontSize(15); pdf.setTextColor(30, 30, 30); pdf.text(tl, tx, ty); ty += tl.length * 6.5;
          if (st.location) { pdf.setFont("helvetica", "normal"); pdf.setFontSize(9); pdf.setTextColor(90, 90, 90); pdf.text(pdfText(st.location), tx, ty, { maxWidth: tw }); ty += 5; }
          if (desc.length) { pdf.setFont("helvetica", "normal"); pdf.setFontSize(9); pdf.setTextColor(110, 110, 110); pdf.text(desc.slice(0, 6), tx, ty); ty += Math.min(desc.length, 6) * 4.3 + 2; }
          if (st.location || st.address) {
            const q = [st.location, st.address].filter(Boolean).join(" ");
            const by = y; y = Math.min(ty, top + h - 10);
            const bw = 38;
            button("Y aller", `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`, tx + bw / 2, bw);
            y = by;
          }
          y = top + h + 3;
          pdf.setDrawColor(...mix(accent, [255, 255, 255], 0.4));
          pdf.setLineWidth(0.2);
          pdf.line(M, y, W - M, y);
          y += 5;
        }
        break;
      }
      case "gallery": {
        const ok = s.photos.filter((u) => img(u));
        if (!ok.length) break;
        sectionStart(100);
        label(s.title);
        const gap = 5, cw = (CW - gap) / 2, ch = 80;
        for (let i = 0; i < ok.length; i += 2) {
          ensure(ch + gap);
          photo(ok[i], M, y, cw, ch, true);
          if (ok[i + 1]) photo(ok[i + 1], M + cw + gap, y, cw, ch, true);
          y += ch + gap;
        }
        y += 3;
        break;
      }
      case "palette": {
        sectionStart(70);
        label(s.title);
        para(s.text, { gap: 6 });
        if (s.colors.length) {
          const n = Math.min(s.colors.length, 8), d = Math.min(22, (CW - (n - 1) * 6) / n), gap = 6;
          ensure(d + 6);
          let x = W / 2 - (n * d + (n - 1) * gap) / 2;
          for (const col of s.colors.slice(0, 8)) {
            pdf.setFillColor(...hexToRgb(col));
            pdf.setDrawColor(255, 255, 255);
            pdf.setLineWidth(1.2);
            pdf.circle(x + d / 2, y + d / 2, d / 2, "FD");
            x += d + gap;
          }
          y += d + 8;
        }
        const ph = s.photos.filter((u) => img(u));
        if (ph.length) {
          ensure(90);
          if (ph.length > 1) { const cw = (CW - 5) / 2; photo(ph[0], M, y, cw, 85, true); photo(ph[1], M + cw + 5, y, cw, 85, true); y += 90; }
          else y += photo(ph[0], M, y, CW, 85) + 5;
        }
        break;
      }
      case "stay": {
        sectionStart(80);
        label(s.title);
        para(s.text, { gap: 5 });
        for (const a of s.items) {
          ensure(a.image && img(a.image) ? 95 : 35);
          if (a.image && img(a.image)) y += photo(a.image, M, y, CW, 60) + 5;
          para(a.name, { font: "times", style: "italic", size: 16, color: [30, 30, 30], gap: 1 });
          if (a.meta) para(a.meta, { size: 9.5, color: dark, gap: 1 });
          para(a.description, { size: 10, gap: 2 });
          if (a.url) button(s.button, a.url);
          y += 4;
        }
        break;
      }
      case "gifts": {
        sectionStart(60);
        label(s.title || "Cadeaux");
        para(s.text, { gap: 5 });
        for (const l of s.links) button(l.label, l.url);
        if (s.iban) para(`IBAN : ${s.iban}`, { size: 10, style: "bold", color: [60, 60, 60], gap: 4 });
        break;
      }
      case "block": {
        sectionStart(60);
        if (s.title) label(s.title);
        if (s.image && img(s.image)) { ensure(80); y += photo(s.image, M, y, CW, 75) + 5; }
        para(s.text, { gap: 4 });
        if (s.link) button(s.link.label, s.link.url);
        break;
      }
    }
  }

  // ============ Closing (same page when there is room) ============
  if (y + 95 > BOTTOM) { newPage(); y = H / 2 - 30; } else y += 22;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(...dark);
  pdf.text("AVEC GRATITUDE", W / 2, y, { align: "center", charSpace: 0.6 });
  y += 4;
  pdf.setDrawColor(...accent);
  pdf.line(W / 2 - 15, y, W / 2 + 15, y);
  y += 14;
  if (r.guestName) para(r.guestName, { font: "times", style: "italic", size: 22, color: [30, 30, 30], gap: 4 });
  para("Merci du fond du cœur d'avoir accepté notre invitation. Votre présence sera pour nous le plus précieux des cadeaux, et nous avons hâte de partager ce jour unique à vos côtés.", { size: 11, gap: 10 });
  para(names, { font: "times", style: "italic", size: 16, color: [30, 30, 30] });

  return pdf.output("blob");
}
