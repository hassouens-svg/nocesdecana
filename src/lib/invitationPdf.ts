import jsPDF from "jspdf";
import QRCode from "qrcode";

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
  program?: Array<{ time?: string; title?: string; description?: string }>;
  photoUrl?: string | null;
  qrUrl: string; // url to encode in QR
  primaryColor?: string;
};

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { mode: "cors" });
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onloadend = () => resolve(r.result as string);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generateInvitationPdf(d: InvitationData): Promise<Blob> {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const H = 297;
  const M = 18;
  const gold = "#C9A96E";

  // ============ PAGE 1: Cover with photo ============
  // Background ivory
  pdf.setFillColor(245, 241, 232);
  pdf.rect(0, 0, W, H, "F");

  if (d.photoUrl) {
    const img = await loadImageAsDataUrl(d.photoUrl);
    if (img) {
      try {
        pdf.addImage(img, "JPEG", M, M, W - 2 * M, 130, undefined, "FAST");
      } catch {
        try { pdf.addImage(img, "PNG", M, M, W - 2 * M, 130, undefined, "FAST"); } catch {}
      }
    }
  }

  // Gold divider
  pdf.setDrawColor(gold);
  pdf.setLineWidth(0.4);
  pdf.line(W / 2 - 20, 160, W / 2 + 20, 160);

  // Eyebrow
  pdf.setTextColor(gold);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text("VOTRE INVITATION", W / 2, 172, { align: "center" });

  // Names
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

  // Greeting
  pdf.setFont("times", "italic");
  pdf.setFontSize(14);
  pdf.setTextColor(30, 30, 30);
  pdf.text(`Cher·e ${d.guestName},`, W / 2, 222, { align: "center" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(90, 90, 90);
  const intro = pdf.splitTextToSize(
    "Nous sommes heureux·ses de vous accueillir parmi nous pour célébrer notre union. Cette invitation contient toutes les informations pratiques ainsi que votre QR code personnel à présenter à l'entrée.",
    W - 2 * M - 20
  );
  pdf.text(intro, W / 2, 232, { align: "center" });

  // Footer
  pdf.setDrawColor(gold);
  pdf.line(W / 2 - 15, H - 22, W / 2 + 15, H - 22);
  pdf.setFontSize(8);
  pdf.setTextColor(140, 140, 140);
  pdf.text("Noces de Cana", W / 2, H - 16, { align: "center" });

  // ============ PAGE 2: Details + Programme + QR ============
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
    pdf.setFont("times", "italic");
    pdf.setFontSize(14);
    pdf.setTextColor(30, 30, 30);
    pdf.text(title, M, y);
    y += 6;
  };
  const line = (label: string, value?: string | null) => {
    if (!value) return;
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

  if (d.ceremonyLocation || d.ceremonyAddress) {
    section("Cérémonie");
    line("Lieu", d.ceremonyLocation);
    line("Adresse", d.ceremonyAddress);
    line("Heure", d.ceremonyTime);
    y += 4;
  }

  if (d.receptionLocation || d.receptionAddress) {
    section("Réception");
    line("Lieu", d.receptionLocation);
    line("Adresse", d.receptionAddress);
    line("Heure", d.receptionTime);
    y += 4;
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

  if (d.program && d.program.length > 0) {
    section("Programme");
    d.program.forEach((p) => {
      if (y > H - 60) { pdf.addPage(); pdf.setFillColor(245, 241, 232); pdf.rect(0,0,W,H,"F"); y = M; }
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9);
      pdf.setTextColor(gold);
      pdf.text(p.time || "", M, y);
      pdf.setFont("times", "italic");
      pdf.setFontSize(11);
      pdf.setTextColor(30, 30, 30);
      pdf.text(p.title || "", M + 22, y);
      if (p.description) {
        y += 4;
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.setTextColor(100, 100, 100);
        const desc = pdf.splitTextToSize(p.description, W - 2 * M - 22);
        pdf.text(desc, M + 22, y);
        y += desc.length * 4;
      }
      y += 5;
    });
  }

  // QR Code page
  pdf.addPage();
  pdf.setFillColor(245, 241, 232);
  pdf.rect(0, 0, W, H, "F");

  pdf.setTextColor(gold);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text("VOTRE QR CODE", W / 2, M + 10, { align: "center" });
  pdf.setDrawColor(gold);
  pdf.line(W / 2 - 15, M + 14, W / 2 + 15, M + 14);

  pdf.setFont("times", "italic");
  pdf.setFontSize(20);
  pdf.setTextColor(30, 30, 30);
  pdf.text(d.guestName, W / 2, M + 28, { align: "center" });

  if (d.guestCount && d.guestCount > 1) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(100, 100, 100);
    pdf.text(`${d.guestCount} personnes`, W / 2, M + 36, { align: "center" });
  }

  const qrDataUrl = await QRCode.toDataURL(d.qrUrl, { margin: 1, width: 600, color: { dark: "#1a1a1a", light: "#F5F1E8" } });
  const qrSize = 90;
  pdf.addImage(qrDataUrl, "PNG", (W - qrSize) / 2, M + 50, qrSize, qrSize);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(120, 120, 120);
  pdf.text("Présentez ce QR code à votre arrivée", W / 2, M + 50 + qrSize + 10, { align: "center" });

  pdf.setFontSize(7);
  pdf.text(d.qrUrl, W / 2, M + 50 + qrSize + 16, { align: "center" });

  return pdf.output("blob");
}

export async function generateQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, { margin: 1, width: 400, color: { dark: "#1a1a1a", light: "#ffffff" } });
}
