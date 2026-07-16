import jsPDF from "jspdf";

export type MenuItem = { name?: string; description?: string; image_url?: string | null };

export type MenuPdfData = {
  partner1: string;
  partner2: string;
  weddingDate?: string | null;
  moment: string;
  momentTime?: string | null;
  momentLocation?: string | null;
  momentDescription?: string | null;
  cuisineStyles?: string[];
  previewText?: string | null;
  starters?: MenuItem[];
  mains?: MenuItem[];
  desserts?: MenuItem[];
  cocktailItems?: MenuItem[];
  dietaryOptions?: string[];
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
  } catch { return null; }
}

export async function exportMenuPdf(data: MenuPdfData) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 18;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageH - margin) { doc.addPage(); y = margin; }
  };

  // Header brand
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(120, 90, 30);
  doc.text("NOCES DE CANA", pageW / 2, y, { align: "center" });
  y += 8;

  // Couple + date
  doc.setFont("times", "italic");
  doc.setFontSize(22);
  doc.setTextColor(30, 30, 30);
  doc.text(`${data.partner1} & ${data.partner2}`, pageW / 2, y, { align: "center" });
  y += 8;
  if (data.weddingDate) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(new Date(data.weddingDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }), pageW / 2, y, { align: "center" });
    y += 8;
  }

  // Moment title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(30, 30, 30);
  doc.text(`Menu — ${data.moment}`, pageW / 2, y, { align: "center" });
  y += 6;

  // Moment meta (time / location)
  const meta: string[] = [];
  if (data.momentTime) meta.push(data.momentTime);
  if (data.momentLocation) meta.push(data.momentLocation);
  if (meta.length) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);
    doc.text(meta.join(" · "), pageW / 2, y, { align: "center" });
    y += 5;
  }

  if (data.momentDescription) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(10);
    doc.setTextColor(70, 70, 70);
    const lines = doc.splitTextToSize(data.momentDescription, pageW - margin * 2);
    doc.text(lines, pageW / 2, y, { align: "center" });
    y += lines.length * 4.5 + 2;
  }

  if (data.previewText) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(10);
    doc.setTextColor(70, 70, 70);
    const lines = doc.splitTextToSize(data.previewText, pageW - margin * 2);
    doc.text(lines, pageW / 2, y, { align: "center" });
    y += lines.length * 4.5 + 2;
  }

  // Separator
  y += 2;
  doc.setDrawColor(200, 170, 100);
  doc.setLineWidth(0.4);
  doc.line(pageW / 2 - 20, y, pageW / 2 + 20, y);
  y += 8;

  const renderItem = async (item: MenuItem) => {
    ensureSpace(30);
    const hasImg = !!item.image_url;
    const textX = hasImg ? margin + 34 : margin;
    const textW = pageW - textX - margin;

    if (hasImg) {
      const img = await loadImage(item.image_url!);
      if (img) {
        const boxW = 28, boxH = 28;
        try { doc.addImage(img.dataUrl, "JPEG", margin, y, boxW, boxH, undefined, "FAST"); } catch { /* noop */ }
      }
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30, 30, 30);
    doc.text(item.name || "—", textX, y + 5);

    if (item.description) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(80, 80, 80);
      const lines = doc.splitTextToSize(item.description, textW);
      doc.text(lines, textX, y + 11);
    }
    y += hasImg ? 32 : 14;
  };

  const renderSection = async (title: string, items?: MenuItem[]) => {
    if (!items || items.length === 0) return;
    ensureSpace(16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(150, 120, 40);
    doc.text(title.toUpperCase(), margin, y);
    y += 5;
    doc.setDrawColor(220, 220, 220);
    doc.line(margin, y, pageW - margin, y);
    y += 4;
    for (const it of items) await renderItem(it);
    y += 4;
  };

  const isCocktail = /cocktail|vin d'honneur/i.test(data.moment);
  if (isCocktail) {
    await renderSection("Cocktail / Vin d'honneur", data.cocktailItems);
  } else {
    await renderSection("Entrées", data.starters);
    await renderSection("Plats", data.mains);
    await renderSection("Desserts", data.desserts);
  }

  if (data.dietaryOptions && data.dietaryOptions.length) {
    ensureSpace(12);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(150, 120, 40);
    doc.text("OPTIONS RÉGIMES", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);
    doc.text(data.dietaryOptions.join(" · "), margin, y);
    y += 6;
  }

  if (data.cuisineStyles && data.cuisineStyles.length) {
    ensureSpace(12);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text(`Style culinaire : ${data.cuisineStyles.join(", ")}`, margin, y);
    y += 6;
  }

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(160, 160, 160);
    doc.text("Généré avec Noces de Cana · nocesdecana.app", pageW / 2, pageH - 8, { align: "center" });
  }

  const safe = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase();
  doc.save(`menu-${safe(data.moment)}-${safe(data.partner1)}-${safe(data.partner2)}.pdf`);
}
