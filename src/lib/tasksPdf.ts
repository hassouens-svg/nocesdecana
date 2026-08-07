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
  todo: "À faire", in_progress: "En cours", waiting: "En attente", done: "Terminé", late: "En retard",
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
    start_date?: string | null;
    due_time?: string | null;
    start_time?: string | null;
    assignee_names?: string[] | null;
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
    { key: "title",    label: "Tâche / description", w: 70 },
    { key: "pole",     label: "Pôle",       w: 22 },
    { key: "assignee", label: "Responsable", w: 28 },
    { key: "due",      label: "Échéance",   w: 26 },
    { key: "priority", label: "Priorité",   w: 16 },
    { key: "status",   label: "Statut",     w: 20 },
  ];
  const tableX = M;
  const tableW = cols.reduce((s, c) => s + c.w, 0);
  if (tableW > W - 2 * M) {
    const scale = (W - 2 * M) / tableW;
    cols.forEach(c => (c.w = c.w * scale));
  }

  let y = M + 48;

  const drawHeaderRow = () => {
    pdf.setFillColor(245, 241, 232);
    pdf.rect(tableX, y - 5, W - 2 * M, 9, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...DARK);
    let x = tableX + 2;
    cols.forEach((c) => { pdf.text(c.label, x, y); x += c.w; });
    pdf.setDrawColor(230, 230, 230);
    pdf.setLineWidth(0.1);
    pdf.line(tableX, y + 3, tableX + (W - 2 * M), y + 3);
    y += 9;
  };

  const fmtDue = (t: TasksPdfInput["tasks"][number]) => {
    if (!t.due_date) return "—";
    const isFixed = t.start_date && t.start_date === t.due_date;
    try {
      const timeSuffix = (time?: string | null) => time ? ` ${time.slice(0, 5)}` : "";
      if (isFixed) return format(parseISO(t.due_date), "EEE d MMM yyyy", { locale: fr }) + timeSuffix(t.due_time);
      const end = format(parseISO(t.due_date), "d MMM yy", { locale: fr }) + timeSuffix(t.due_time);
      if (t.start_date && t.start_date !== t.due_date) {
        const start = format(parseISO(t.start_date), "d MMM", { locale: fr }) + timeSuffix(t.start_time);
        return `${start} → ${end}`;
      }
      return end;
    } catch { return t.due_date || "—"; }
  };

  const drawRow = (t: TasksPdfInput["tasks"][number]) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8.5);
    pdf.setTextColor(40, 40, 40);

    let x = tableX + 2;
    const titleLines = pdf.splitTextToSize(t.title || "—", cols[0].w - 4);
    pdf.text(titleLines.slice(0, 2), x, y);
    let firstColH = Math.min(titleLines.length, 2) * 4;
    if (t.description) {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7.5);
      pdf.setTextColor(110, 110, 110);
      const descLines = pdf.splitTextToSize(t.description, cols[0].w - 4);
      pdf.text(descLines.slice(0, 3), x, y + firstColH + 1);
      firstColH += Math.min(descLines.length, 3) * 3.5 + 1;
    }
    const rowH = Math.max(9, firstColH + 4);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(40, 40, 40);
    x = tableX + 2 + cols[0].w;
    const assigneeLabel = t.assignee_names?.length ? t.assignee_names.join(", ") : "—";
    const cells = [
      t.pole_name || "—",
      assigneeLabel,
      fmtDue(t),
      PRIORITY_LABEL[t.priority || ""] || "—",
      STATUS_LABEL[t.status || ""] || "—",
    ];
    cells.forEach((txt, i) => {
      const w = cols[i + 1].w;
      const lines = pdf.splitTextToSize(txt, w - 4);
      pdf.text(lines.slice(0, 2), x, y);
      x += w;
    });

    pdf.setDrawColor(230, 230, 230);
    pdf.setLineWidth(0.1);
    pdf.line(tableX, y + rowH - 4, tableX + (W - 2 * M), y + rowH - 4);
    y += rowH;
  };

  drawHeaderRow();

  for (const t of d.tasks) {
    if (y > H - 24) {
      pdf.addPage();
      drawHeader();
      y = M + 34;
      drawHeaderRow();
    }
    drawRow(t);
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
