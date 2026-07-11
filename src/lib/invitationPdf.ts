import jsPDF from "jspdf";

export type ProgramItem = {
  time?: string;
  title?: string;
  description?: string;
  location?: string;
  address?: string;
  image_url?: string | null;
};

export type Accommodation = {
  name?: string;
  platform?: string;
  url?: string;
  distance?: string;
  price?: string;
  description?: string;
  image_url?: string | null;
};

export type InvitationData = {
  partner1: string;
  partner2: string;
  date?: string | null;
  ceremonyLocation?: string | null;
  ceremonyAddress?: string | null;
  ceremonyTime?: string | null;
  receptionLocation?: string | null;
  receptionAddress?: string | null;
  receptionTime?: string | null;
  dressCode?: string | null;
  guestName: string;
  guestCount?: number;
  menu?: { starter?: string; main?: string; dessert?: string };
  program?: ProgramItem[];
  accommodations?: Accommodation[];
  photoUrl?: string | null;
  qrUrl?: string; // kept for backwards compat, unused
  primaryColor?: string;
};

async function loadImage(url: string): Promise<{ dataUrl: string; w: number; h: number } | null> {
  try {
    const res = await fetch(url, { mode: "cors" });
    const blob = await res.blob();
    const dataUrl: string = await new Promise((resolve) => {
      const r = new FileReader();
      r.onloadend = () => resolve(r.result as string);
      r.onerror = () => resolve("");
      r.readAsDataURL(blob);
    });
    if (!dataUrl) return null;
    const dims: { w: number; h: number } = await new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve({ w: im.width, h: im.height });
      im.onerror = () => resolve({ w: 1, h: 1 });
      im.src = dataUrl;
    });
    return { dataUrl, ...dims };
  } catch {
    return null;
  }
}

function fitInto(imgW: number, imgH: number, boxW: number, boxH: number) {
  const r = Math.min(boxW / imgW, boxH / imgH);
  const w = imgW * r;
  const h = imgH * r;
  return { w, h, offsetX: (boxW - w) / 2, offsetY: (boxH - h) / 2 };
}

function gmapsUrl(q: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export async function generateInvitationPdf(d: InvitationData): Promise<Blob> {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const H = 297;
  const M = 18;
  const gold = "#C9A96E";

  const ensureSpace = (needed: number, y: number) => {
    if (y + needed > H - 25) {
      pdf.addPage();
      pdf.setFillColor(245, 241, 232);
      pdf.rect(0, 0, W, H, "F");
      return M;
    }
    return y;
  };

  // ============ PAGE 1: Cover with photo ============
  pdf.setFillColor(245, 241, 232);
  pdf.rect(0, 0, W, H, "F");

  if (d.photoUrl) {
    const img = await loadImage(d.photoUrl);
    if (img) {
      const boxW = W - 2 * M;
      const boxH = 130;
      const { w, h, offsetX, offsetY } = fitInto(img.w, img.h, boxW, boxH);
      try {
        pdf.addImage(img.dataUrl, "JPEG", M + offsetX, M + offsetY, w, h, undefined, "FAST");
      } catch {
        try { pdf.addImage(img.dataUrl, "PNG", M + offsetX, M + offsetY, w, h, undefined, "FAST"); } catch {}
      }
    }
  }

  pdf.setDrawColor(gold);
  pdf.setLineWidth(0.4);
  pdf.line(W / 2 - 20, 160, W / 2 + 20, 160);

  pdf.setTextColor(gold);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text("VOTRE INVITATION", W / 2, 172, { align: "center" });

  pdf.setTextColor(30, 30, 30);
  pdf.setFont("times", "italic");
  pdf.setFontSize(32);
  pdf.text(`${d.partner1} & ${d.partner2}`, W / 2, 190, { align: "center" });

  if (d.date) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.setTextColor(80, 80, 80);
    pdf.text(d.date, W / 2, 202, { align: "center" });
  }

  pdf.setFont("times", "italic");
  pdf.setFontSize(14);
  pdf.setTextColor(30, 30, 30);
  pdf.text(`Cher·e ${d.guestName},`, W / 2, 222, { align: "center" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(90, 90, 90);
  const intro = pdf.splitTextToSize(
    "Nous serions honoré·es de vous compter parmi nous pour célébrer notre union. Vous trouverez dans les pages suivantes toutes les informations pratiques pour partager ce moment avec nous.",
    W - 2 * M - 20
  );
  pdf.text(intro, W / 2, 232, { align: "center" });

  pdf.setDrawColor(gold);
  pdf.line(W / 2 - 15, H - 22, W / 2 + 15, H - 22);
  pdf.setFontSize(8);
  pdf.setTextColor(140, 140, 140);
  pdf.text("Noces de Cana", W / 2, H - 16, { align: "center" });

  // ============ PAGE 2: Informations pratiques ============
  pdf.addPage();
  pdf.setFillColor(245, 241, 232);
  pdf.rect(0, 0, W, H, "F");

  let y = M + 5;
  pdf.setTextColor(gold);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text("INFORMATIONS PRATIQUES", W / 2, y, { align: "center" });
  y += 6;
  pdf.setDrawColor(gold);
  pdf.line(W / 2 - 15, y, W / 2 + 15, y);
  y += 10;

  const section = (title: string) => {
    y = ensureSpace(14, y);
    pdf.setFont("times", "italic");
    pdf.setFontSize(14);
    pdf.setTextColor(30, 30, 30);
    pdf.text(title, M, y);
    y += 6;
  };
  const line = (label: string, value?: string | null) => {
    if (!value) return;
    y = ensureSpace(8, y);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(120, 120, 120);
    pdf.text(label.toUpperCase(), M, y);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(40, 40, 40);
    const wrapped = pdf.splitTextToSize(value, W - 2 * M - 35);
    pdf.text(wrapped, M + 35, y);
    y += Math.max(5, wrapped.length * 4.5) + 1;
  };

  // Small clickable button (rectangle with text) linking to a URL
  const button = (label: string, url: string, x: number, yy: number, width = 36) => {
    const h = 7;
    pdf.setDrawColor(gold);
    pdf.setFillColor(30, 30, 30);
    pdf.rect(x, yy - h + 1.5, width, h, "F");
    pdf.setTextColor(255, 253, 245);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.text(label, x + width / 2, yy + 3, { align: "center" });
    pdf.link(x, yy - h + 1.5, width, h, { url });
  };

  // Centered button on its own row (used inside the practical-info sections)
  const buttonRow = (label: string, url: string, yy: number, width = 70) => {
    const h = 9;
    const x = (W - width) / 2;
    pdf.setFillColor(30, 30, 30);
    pdf.rect(x, yy, width, h, "F");
    pdf.setTextColor(255, 253, 245);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text(label, W / 2, yy + h / 2 + 1.5, { align: "center" });
    pdf.link(x, yy, width, h, { url });
  };

  if (d.ceremonyLocation || d.ceremonyAddress) {
    section("Cérémonie");
    line("Lieu", d.ceremonyLocation);
    line("Adresse", d.ceremonyAddress);
    line("Heure", d.ceremonyTime);
    if (d.ceremonyAddress || d.ceremonyLocation) {
      y += 5;
      y = ensureSpace(14, y);
      buttonRow("📍 Y ALLER", gmapsUrl([d.ceremonyLocation, d.ceremonyAddress].filter(Boolean).join(" ")), y, 70);
      y += 14;
    }
    y += 3;
  }

  if (d.receptionLocation || d.receptionAddress) {
    section("Réception");
    line("Lieu", d.receptionLocation);
    line("Adresse", d.receptionAddress);
    line("Heure", d.receptionTime);
    if (d.receptionAddress || d.receptionLocation) {
      y += 5;
      y = ensureSpace(14, y);
      buttonRow("📍 Y ALLER", gmapsUrl([d.receptionLocation, d.receptionAddress].filter(Boolean).join(" ")), y, 70);
      y += 14;
    }
    y += 3;
  }


  if (d.dressCode) {
    section("Dress code");
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(40, 40, 40);
    const dc = pdf.splitTextToSize(d.dressCode, W - 2 * M);
    pdf.text(dc, M, y);
    y += dc.length * 5 + 4;
  }

  if (d.menu && (d.menu.starter || d.menu.main || d.menu.dessert)) {
    section("Votre menu");
    line("Entrée", d.menu.starter);
    line("Plat", d.menu.main);
    line("Dessert", d.menu.dessert);
    y += 4;
  }

  // Helper: centered button (wider), on its own row
  const buttonCentered = (label: string, url: string, yy: number, width = 70) => {
    const h = 10;
    const x = (W - width) / 2;
    pdf.setFillColor(30, 30, 30);
    pdf.rect(x, yy, width, h, "F");
    pdf.setTextColor(255, 253, 245);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text(label, W / 2, yy + h / 2 + 1.5, { align: "center" });
    pdf.link(x, yy, width, h, { url });
  };

  // ============ Programme: all items on the same page(s), medium-large ============
  if (d.program && d.program.length > 0) {
    // Start a fresh page dedicated to the programme
    pdf.addPage();
    pdf.setFillColor(245, 241, 232);
    pdf.rect(0, 0, W, H, "F");

    let py = M + 5;
    pdf.setTextColor(gold);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.text("PROGRAMME", W / 2, py, { align: "center" });
    py += 5;
    pdf.setDrawColor(gold);
    pdf.line(W / 2 - 15, py, W / 2 + 15, py);
    py += 10;

    const cardH = 70; // medium-large card
    const imgW = 55;

    const startProgramPage = () => {
      pdf.addPage();
      pdf.setFillColor(245, 241, 232);
      pdf.rect(0, 0, W, H, "F");
      let ny = M + 5;
      pdf.setTextColor(gold);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.text("PROGRAMME (SUITE)", W / 2, ny, { align: "center" });
      ny += 5;
      pdf.setDrawColor(gold);
      pdf.line(W / 2 - 15, ny, W / 2 + 15, ny);
      return ny + 10;
    };

    for (const p of d.program) {
      if (py + cardH > H - M) {
        py = startProgramPage();
      }

      // Image on the left
      if (p.image_url) {
        const imgObj = await loadImage(p.image_url);
        if (imgObj) {
          const { w, h, offsetX, offsetY } = fitInto(imgObj.w, imgObj.h, imgW, cardH);
          try {
            pdf.addImage(imgObj.dataUrl, "JPEG", M + offsetX, py + offsetY, w, h, undefined, "FAST");
          } catch {
            try { pdf.addImage(imgObj.dataUrl, "PNG", M + offsetX, py + offsetY, w, h, undefined, "FAST"); } catch {}
          }
        }
      }

      // Text on the right
      const textX = M + imgW + 8;
      const textW = W - textX - M;
      let ty = py + 6;

      if (p.time) {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);
        pdf.setTextColor(gold);
        pdf.text(p.time, textX, ty);
        ty += 6;
      }
      if (p.title) {
        pdf.setFont("times", "italic");
        pdf.setFontSize(15);
        pdf.setTextColor(30, 30, 30);
        const t = pdf.splitTextToSize(p.title, textW);
        pdf.text(t, textX, ty);
        ty += t.length * 6;
      }
      if (p.location) {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.setTextColor(90, 90, 90);
        const loc = pdf.splitTextToSize(p.location, textW);
        pdf.text(loc, textX, ty);
        ty += loc.length * 4.5 + 1;
      }
      if (p.description) {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.setTextColor(110, 110, 110);
        const desc = pdf.splitTextToSize(p.description, textW);
        const maxLines = Math.min(desc.length, 3);
        pdf.text(desc.slice(0, maxLines), textX, ty);
        ty += maxLines * 4.5 + 2;
      }
      if (p.address || p.location) {
        button(
          "📍 Y ALLER",
          gmapsUrl([p.location, p.address].filter(Boolean).join(" ")),
          textX + 36,
          py + cardH - 2,
          36
        );
      }

      // Divider between cards
      py += cardH + 6;
      pdf.setDrawColor(220, 210, 190);
      pdf.setLineWidth(0.2);
      pdf.line(M, py - 3, W - M, py - 3);
    }
  }


  // ============ Hébergements: one large card per page ============
  if (d.accommodations && d.accommodations.length > 0) {
    for (const a of d.accommodations) {
      pdf.addPage();
      pdf.setFillColor(245, 241, 232);
      pdf.rect(0, 0, W, H, "F");

      let py = M + 5;
      pdf.setTextColor(gold);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.text("OÙ LOGER", W / 2, py, { align: "center" });
      py += 5;
      pdf.setDrawColor(gold);
      pdf.line(W / 2 - 15, py, W / 2 + 15, py);
      py += 10;

      if (a.image_url) {
        const imgObj = await loadImage(a.image_url);
        if (imgObj) {
          const boxW = W - 2 * M;
          const boxH = 120;
          const { w, h, offsetX, offsetY } = fitInto(imgObj.w, imgObj.h, boxW, boxH);
          try {
            pdf.addImage(imgObj.dataUrl, "JPEG", M + offsetX, py + offsetY, w, h, undefined, "FAST");
          } catch {
            try { pdf.addImage(imgObj.dataUrl, "PNG", M + offsetX, py + offsetY, w, h, undefined, "FAST"); } catch {}
          }
          py += boxH + 10;
        }
      }

      pdf.setFont("times", "italic");
      pdf.setFontSize(22);
      pdf.setTextColor(30, 30, 30);
      const nm = pdf.splitTextToSize(a.name || "Hébergement", W - 2 * M);
      pdf.text(nm, W / 2, py, { align: "center" });
      py += nm.length * 9;

      const meta = [a.platform, a.distance, a.price].filter(Boolean).join("  ·  ");
      if (meta) {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);
        pdf.setTextColor(120, 120, 120);
        pdf.text(meta, W / 2, py, { align: "center" });
        py += 6;
      }

      if (a.description) {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(11);
        pdf.setTextColor(90, 90, 90);
        const dd = pdf.splitTextToSize(a.description, W - 2 * M - 20);
        pdf.text(dd, W / 2, py + 4, { align: "center" });
      }

      if (a.url) {
        buttonCentered("🏨 RÉSERVER / VOIR", a.url, H - 30, 80);
      }
    }
  }

  // ============ Closing thank-you page (replaces QR page) ============
  pdf.addPage();
  pdf.setFillColor(245, 241, 232);
  pdf.rect(0, 0, W, H, "F");

  pdf.setTextColor(gold);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text("AVEC GRATITUDE", W / 2, H / 2 - 30, { align: "center" });
  pdf.setDrawColor(gold);
  pdf.line(W / 2 - 15, H / 2 - 26, W / 2 + 15, H / 2 - 26);

  pdf.setFont("times", "italic");
  pdf.setFontSize(22);
  pdf.setTextColor(30, 30, 30);
  pdf.text(d.guestName, W / 2, H / 2 - 10, { align: "center" });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.setTextColor(90, 90, 90);
  const thanks = pdf.splitTextToSize(
    "Merci du fond du cœur d'avoir accepté notre invitation. Votre présence sera pour nous le plus précieux des cadeaux, et nous avons hâte de partager ce jour unique à vos côtés.",
    W - 2 * M - 30
  );
  pdf.text(thanks, W / 2, H / 2, { align: "center" });

  pdf.setFont("times", "italic");
  pdf.setFontSize(14);
  pdf.setTextColor(30, 30, 30);
  pdf.text(`${d.partner1} & ${d.partner2}`, W / 2, H / 2 + 30, { align: "center" });

  return pdf.output("blob");
}

// Kept as a no-op export for backwards compatibility with any lingering imports.
export async function generateQrDataUrl(_url: string): Promise<string> {
  return "";
}
