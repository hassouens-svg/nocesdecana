import jsPDF from "jspdf";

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

export interface OrgChartInput {
  weddingTitle: string;          // "Anna & Pierre"
  weddingDate?: string;          // "27 juin 2026"
  direction: { name: string; role?: string; phone?: string } | null;
  adjoints: { name: string; role?: string; phone?: string; color?: string }[];
  poles: {
    id: string;
    name: string;
    color: string;
    chef?: { name: string; phone?: string };
    adjoints: { name: string; phone?: string }[];
    members: { name: string; phone?: string }[];
  }[];
}

function lighten(hex: string, alpha = 0.18): [number, number, number] {
  // returns rgb tint blended with white
  const m = hex.replace("#", "");
  const r = parseInt(m.substring(0, 2), 16);
  const g = parseInt(m.substring(2, 4), 16);
  const b = parseInt(m.substring(4, 6), 16);
  return [Math.round(r + (255 - r) * (1 - alpha)), Math.round(g + (255 - g) * (1 - alpha)), Math.round(b + (255 - b) * (1 - alpha))];
}
function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace("#", "");
  return [parseInt(m.substring(0, 2), 16), parseInt(m.substring(2, 4), 16), parseInt(m.substring(4, 6), 16)];
}

export async function buildOrgChartPdf(input: OrgChartInput): Promise<{ blob: Blob; filename: string }> {
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const W = 297, H = 210, M = 10;

  // Header
  pdf.setFillColor(26, 26, 26);
  pdf.rect(0, 0, W, 22, "F");
  const logo = await fetchDataUrl(LOGO_URL);
  if (logo) { try { pdf.addImage(logo, "PNG", M, 3, 16, 16); } catch {} }
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(9);
  pdf.text("NOCES DE CANA", W / 2, 9, { align: "center" });
  pdf.setFont("helvetica", "bold"); pdf.setFontSize(13);
  pdf.text(input.weddingTitle, W / 2, 15, { align: "center" });
  if (input.weddingDate) {
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(8);
    pdf.text(input.weddingDate.toUpperCase(), W / 2, 20, { align: "center" });
  }

  pdf.setTextColor(26, 26, 26);
  pdf.setFont("helvetica", "bold"); pdf.setFontSize(14);
  pdf.text("ORGANIGRAMME DE L'ÉVÉNEMENT", W / 2, 32, { align: "center" });
  pdf.setDrawColor(201, 169, 97); pdf.setLineWidth(0.5);
  pdf.line(W / 2 - 30, 34, W / 2 + 30, 34);

  // === Direction box (top center) ===
  const dirW = 90, dirH = 22, dirX = (W - dirW) / 2, dirY = 40;
  pdf.setDrawColor(40, 80, 160); pdf.setLineWidth(0.6);
  pdf.setFillColor(40, 80, 160);
  pdf.rect(dirX, dirY, dirW, 6, "F");
  pdf.setTextColor(255, 255, 255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(9);
  pdf.text("DIRECTION DE L'ÉVÉNEMENT", dirX + dirW / 2, dirY + 4, { align: "center" });
  pdf.setFillColor(255, 255, 255);
  pdf.rect(dirX, dirY + 6, dirW, dirH - 6, "FD");
  pdf.setTextColor(20, 20, 20); pdf.setFontSize(11); pdf.setFont("helvetica", "bold");
  pdf.text(input.direction?.name || `${input.weddingTitle}`, dirX + dirW / 2, dirY + 12.5, { align: "center" });
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(8);
  if (input.direction?.phone) pdf.text(input.direction.phone, dirX + dirW / 2, dirY + 16.5, { align: "center" });
  pdf.setTextColor(120, 120, 120); pdf.setFontSize(7);
  pdf.text(input.direction?.role || "Direction de l'événement", dirX + dirW / 2, dirY + 20, { align: "center" });

  // === Adjoints row ===
  let adjY = dirY + dirH;
  let polesStartY = adjY + 8;
  if (input.adjoints.length > 0) {
    adjY += 8;
    pdf.setDrawColor(180); pdf.setLineWidth(0.3);
    pdf.line(W / 2, dirY + dirH, W / 2, adjY - 2);
    const aW = Math.min(60, (W - 2 * M) / Math.max(input.adjoints.length, 1) - 4);
    const aH = 18;
    const totalW = aW * input.adjoints.length + 6 * (input.adjoints.length - 1);
    const startX = (W - totalW) / 2;
    // horizontal connector
    if (input.adjoints.length > 1) {
      pdf.line(startX + aW / 2, adjY - 2, startX + totalW - aW / 2, adjY - 2);
    }
    input.adjoints.forEach((a, i) => {
      const x = startX + i * (aW + 6);
      // vertical drop
      pdf.line(x + aW / 2, adjY - 2, x + aW / 2, adjY);
      const col = a.color ? hexToRgb(a.color) : [100, 160, 130];
      pdf.setDrawColor(col[0], col[1], col[2]); pdf.setLineWidth(0.5);
      pdf.setFillColor(col[0], col[1], col[2]);
      pdf.rect(x, adjY, aW, 5, "F");
      pdf.setFillColor(255, 255, 255);
      pdf.rect(x, adjY + 5, aW, aH - 5, "FD");
      pdf.setTextColor(20, 20, 20); pdf.setFont("helvetica", "bold"); pdf.setFontSize(8);
      pdf.text(a.name, x + aW / 2, adjY + 10, { align: "center", maxWidth: aW - 4 });
      pdf.setFont("helvetica", "normal"); pdf.setFontSize(7);
      if (a.phone) pdf.text(a.phone, x + aW / 2, adjY + 13.5, { align: "center" });
      pdf.setTextColor(120); pdf.setFontSize(6.5);
      pdf.text(a.role || "Directeur(trice) adjoint(e)", x + aW / 2, adjY + 16.5, { align: "center" });
    });
    polesStartY = adjY + aH + 8;
  }

  // === Poles grid ===
  const cols = Math.min(input.poles.length, 6) || 1;
  const cardW = (W - 2 * M - (cols - 1) * 4) / cols;
  let curX = M, curY = polesStartY;
  let rowMaxH = 0;

  for (let i = 0; i < input.poles.length; i++) {
    const p = input.poles[i];
    const lines: { text: string; bold?: boolean; small?: boolean }[] = [];
    if (p.chef) {
      lines.push({ text: "Chef(fe) d'équipe", bold: true, small: true });
      lines.push({ text: p.chef.name });
      if (p.chef.phone) lines.push({ text: p.chef.phone, small: true });
    }
    if (p.adjoints.length > 0) {
      lines.push({ text: " " });
      lines.push({ text: "Adjoint(e)s", bold: true, small: true });
      p.adjoints.forEach((a) => {
        lines.push({ text: a.name });
        if (a.phone) lines.push({ text: a.phone, small: true });
      });
    }
    if (p.members.length > 0) {
      lines.push({ text: " " });
      lines.push({ text: "Membres", bold: true, small: true });
      p.members.forEach((m) => lines.push({ text: "• " + m.name + (m.phone ? "  " + m.phone : "") }));
    }

    // Compute card height
    const lineH = 3.6;
    const headerH = 6;
    const padding = 3;
    const cardH = headerH + padding + lines.length * lineH + padding;

    // Wrap to new row if needed
    if (curX + cardW > W - M + 0.1) {
      curX = M;
      curY += rowMaxH + 4;
      rowMaxH = 0;
    }
    if (curY + cardH > H - 8) {
      pdf.addPage();
      curX = M; curY = M + 6; rowMaxH = 0;
    }

    const [tr, tg, tb] = lighten(p.color, 0.12);
    const [br, bg, bb] = hexToRgb(p.color);
    pdf.setDrawColor(br, bg, bb); pdf.setLineWidth(0.4);
    pdf.setFillColor(br, bg, bb);
    pdf.rect(curX, curY, cardW, headerH, "F");
    pdf.setTextColor(255, 255, 255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(8);
    pdf.text(p.name.toUpperCase(), curX + cardW / 2, curY + 4, { align: "center", maxWidth: cardW - 4 });

    pdf.setFillColor(tr, tg, tb);
    pdf.rect(curX, curY + headerH, cardW, cardH - headerH, "FD");

    let ty = curY + headerH + padding + 2.5;
    pdf.setTextColor(20, 20, 20);
    lines.forEach((l) => {
      if (l.text === " ") { ty += 1.5; return; }
      pdf.setFont("helvetica", l.bold ? "bold" : "normal");
      pdf.setFontSize(l.small ? 6.5 : 7.2);
      if (l.bold && l.small) pdf.setTextColor(br, bg, bb);
      else pdf.setTextColor(30, 30, 30);
      pdf.text(l.text, curX + 2, ty, { maxWidth: cardW - 4 });
      ty += lineH;
    });

    rowMaxH = Math.max(rowMaxH, cardH);
    curX += cardW + 4;
  }

  // Legend
  pdf.setFontSize(7); pdf.setTextColor(140);
  pdf.text("Généré avec Noces de Cana — nocesdecana.app", W / 2, H - 4, { align: "center" });

  const blob = pdf.output("blob");
  const filename = `organigramme-${input.weddingTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;
  return { blob, filename };
}

/** Build the org chart structure from raw poles+members. */
export function buildOrgChartData(opts: {
  weddingTitle: string;
  weddingDate?: string;
  poles: any[];
  members: any[];
}): OrgChartInput {
  const { weddingTitle, weddingDate, poles, members } = opts;
  const isAdjoint = (r?: string) => !!r && /adjoint/i.test(r);
  const isChef = (r?: string) => !!r && /(chef|cheffe|responsable)/i.test(r);
  const isDirector = (r?: string) => !!r && /(directeur|directrice|direction)/i.test(r);

  const unassigned = members.filter((m: any) => !m.pole_id);
  const direction =
    unassigned.find((m: any) => isDirector(m.role_label) && !isAdjoint(m.role_label)) || null;
  const adjoints = unassigned.filter((m: any) => isAdjoint(m.role_label));

  const dirObj = direction
    ? { name: `${direction.first_name} ${direction.last_name || ""}`.trim(), phone: direction.phone, role: direction.role_label || "Direction de l'événement" }
    : null;

  const adjObjs = adjoints.map((a: any) => ({
    name: `${a.first_name} ${a.last_name || ""}`.trim(),
    phone: a.phone,
    role: a.role_label || "Directeur(trice) adjoint(e)",
  }));

  const polesOut = poles.map((p: any) => {
    const mine = members.filter((m: any) => m.pole_id === p.id);
    const chef = mine.find((m: any) => isChef(m.role_label));
    const ads = mine.filter((m: any) => !isChef(m.role_label) && isAdjoint(m.role_label));
    const rest = mine.filter((m: any) => m !== chef && !ads.includes(m));
    return {
      id: p.id,
      name: p.name,
      color: p.color || "#7A8B7A",
      chef: chef ? { name: `${chef.first_name} ${chef.last_name || ""}`.trim(), phone: chef.phone } : undefined,
      adjoints: ads.map((a: any) => ({ name: `${a.first_name} ${a.last_name || ""}`.trim(), phone: a.phone })),
      members: rest.map((m: any) => ({ name: `${m.first_name} ${m.last_name || ""}`.trim(), phone: m.phone })),
    };
  });

  return { weddingTitle, weddingDate, direction: dirObj, adjoints: adjObjs, poles: polesOut };
}
