import jsPDF from "jspdf";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

const LOGO_URL = "https://tvjeeorrjrngrleypzyn.supabase.co/storage/v1/object/public/gallery/brand%2Flogo-noces-de-cana-email.png";

async function fetchDataUrl(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { mode: "cors" });
    const b = await r.blob();
    return await new Promise((res) => {
      const f = new FileReader();
      f.onloadend = () => res(f.result as string);
      f.onerror = () => res(null);
      f.readAsDataURL(b);
    });
  } catch { return null; }
}

const STATUS_LABEL: Record<string, string> = {
  todo: "À faire", in_progress: "En cours", waiting: "En attente", done: "Terminé",
};
const PRIORITY_LABEL: Record<string, string> = { high: "Haute", medium: "Moyenne", low: "Basse" };

export interface TasksPdfInput {
  weddingTitle: string;
  weddingDate?: string | null;
  tasks: Array<{
    title: string;
    description?: string | null;
    status?: string | null;
    priority?: string | null;
    due_date?: string | null;
    assignee_name?: string | null;
    pole_name?: string | null;
    progress?: number | null;
  }>;
}

export async function generateTasksPdf(d: TasksPdfInput): Promise<Blob> {
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const M = 14;
  const GOLD = [201, 169, 110] as const;
  const DARK = [26, 26, 26] as const;
  const GREY = [120, 120, 120] as const;

  const logo = await fetchDataUrl(LOGO_URL);

  /* ---------------- Header ---------------- */
  const drawHeader = () => {
    if (logo) {
      try { pdf.addImage(logo, "PNG", M, M - 2, 16, 16); } catch {}
    }
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(...GREY);
    pdf.setFontSize(8);
    pdf.text("NOCES DE CANA", M + 20, M + 4);
    pdf.setTextColor(...DARK);
    pdf.setFontSize(14);
    pdf.setFont("times", "italic");
    pdf.text(d.weddingTitle, M + 20, M + 11);
    if (d.weddingDate) {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(...GREY);
      try {
        pdf.text(format(parseISO(d.weddingDate), "EEEE d MMMM yyyy", { locale: fr }), M + 20, M + 16);
      } catch { pdf.text(d.weddingDate, M + 20, M + 16); }
    }
    pdf.setDrawColor(...GOLD);
    pdf.setLineWidth(0.4);
    pdf.line(M, M + 22, W - M, M + 22);
  };

  /* ---------------- Title ---------------- */
  drawHeader();
  pdf.setFont("times", "italic");
  pdf.setTextColor(...DARK);
  pdf.setFontSize(22);
  pdf.text("Liste des tâches", M, M + 34);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(...GREY);
  pdf.text(`${d.tasks.length} tâche${d.tasks.length > 1 ? "s" : ""} · Édité le ${format(new Date(), "d MMM yyyy", { locale: fr })}`, M, M + 40);

  /* ---------------- Table ---------------- */
  const cols = [
    { key: "title",    label: "Tâche",      w: 58 },
    { key: "pole",     label: "Pôle",       w: 24 },
    { key: "assignee", label: "Responsable", w: 30 },
    { key: "due",      label: "Échéance",   w: 22 },
    { key: "priority", label: "Priorité",   w: 18 },
    { key: "status",   label: "Statut",     w: 30 },
  ];
  const tableX = M;
  const tableW = cols.reduce((s, c) => s + c.w, 0);
  if (tableW > W - 2 * M) {
    const scale = (W - 2 * M) / tableW;
    cols.forEach(c => (c.w = c.w * scale));
  }

  let y = M + 48;
  const rowH = 9;

  const drawRow = (cells: string[], opts: { header?: boolean } = {}) => {
    if (opts.header) {
      pdf.setFillColor(245, 241, 232);
      pdf.rect(tableX, y - 5, W - 2 * M, rowH, "F");
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8);
      pdf.setTextColor(...DARK);
    } else {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(40, 40, 40);
    }
    let x = tableX + 2;
    cells.forEach((txt, i) => {
      const maxW = cols[i].w - 4;
      const lines = pdf.splitTextToSize(txt || "—", maxW);
      pdf.text(lines.slice(0, 2), x, y);
      x += cols[i].w;
    });
    pdf.setDrawColor(230, 230, 230);
    pdf.setLineWidth(0.1);
    pdf.line(tableX, y + 3, tableX + (W - 2 * M), y + 3);
  };

  drawRow(cols.map(c => c.label), { header: true });
  y += rowH;

  for (const t of d.tasks) {
    if (y > H - 20) {
      pdf.addPage();
      drawHeader();
      y = M + 34;
      drawRow(cols.map(c => c.label), { header: true });
      y += rowH;
    }
    const due = t.due_date ? (() => {
      try { return format(parseISO(t.due_date!), "d MMM yy", { locale: fr }); } catch { return t.due_date!; }
    })() : "—";
    drawRow([
      t.title || "—",
      t.pole_name || "—",
      t.assignee_name || "—",
      due,
      PRIORITY_LABEL[t.priority || ""] || "—",
      STATUS_LABEL[t.status || ""] || "—",
    ]);
    y += rowH;
  }

  /* ---------------- Footer page numbers ---------------- */
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...GREY);
    pdf.text(`Page ${i} / ${pages}`, W - M, H - 8, { align: "right" });
    pdf.text("Noces de Cana", M, H - 8);
  }

  return pdf.output("blob");
}
