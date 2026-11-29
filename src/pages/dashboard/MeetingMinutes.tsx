import { useEffect, useRef, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import {
  Plus, Trash2, ChevronLeft, Bold, Italic, Underline, List, ListOrdered,
  Heading1, Heading2, Save, Mail, Loader2, FileText, ListChecks, X, Upload,
  Download, UserPlus, Users, Sparkles, Folder, FolderPlus, FolderInput, FolderOpen,
  CheckCircle2, Circle, Clock, AlertCircle, PanelRight, Table, Highlighter, Palette, ChevronDown, Pencil
} from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { Link } from "react-router-dom";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { splitTaskLines } from "@/lib/taskLines";
import { canEditPole, collaboratorName, isPoleLimited } from "@/lib/collaborators";

const DEFAULT_FOLDERS = [
  { name: "Comptes rendus", format: "minutes" },
  { name: "Fiches de mission", format: "mission" },
];

const TASK_STATUS_LABELS: Record<string, string> = {
  todo: "À faire", in_progress: "En cours", waiting: "En attente", done: "Terminé", late: "En retard",
};

export default function MeetingMinutes() {
  const { wedding, user, collaborator } = useWedding();
  // Access limited to some poles: new documents go to their first pole, and only their poles can be chosen.
  const poleLimited = isPoleLimited(collaborator);
  const myDefaultPole: string | null = poleLimited ? (collaborator?.pole_ids || [])[0] ?? null : null;
  const editorName =
    collaboratorName(collaborator) ||
    (user?.user_metadata?.first_name as string) ||
    (user?.user_metadata?.partner1_name as string) ||
    wedding?.partner1_name ||
    user?.email?.split("@")[0] ||
    "—";
  const [list, setList] = useState<any[]>([]);
  const [folders, setFolders] = useState<any[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [active, setActive] = useState<any>(null);
  const [poles, setPoles] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [editTask, setEditTask] = useState<any>(null);
  const [folderModal, setFolderModal] = useState(false);
  const [moveMenuFor, setMoveMenuFor] = useState<string | null>(null);
  const [recentTasks, setRecentTasks] = useState<any[]>([]);
  const [taskPoles, setTaskPoles] = useState<Record<string, string[]>>({});
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const savedResultsRangeRef = useRef<Range | null>(null);
  const columnsWrapRef = useRef<HTMLDivElement>(null);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [resultsPct, setResultsPct] = useState(45);
  const [tableActive, setTableActive] = useState(false);

  // Ouvre la colonne Résultats si le document en contient déjà ; réinitialise au changement de document.
  useEffect(() => {
    const html = String(active?.results_html || "");
    setResultsOpen(html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").trim().length > 0);
    setTableActive(false);
  }, [active?.id]);

  const load = async () => {
    if (!wedding) return;
    const [m, p, t, f, r] = await Promise.all([
      supabase.from("meeting_minutes").select("*").eq("wedding_id", wedding.id).order("meeting_date", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }),
      supabase.from("team_poles").select("*").eq("wedding_id", wedding.id).order("position"),
      supabase.from("team_members").select("*").eq("wedding_id", wedding.id).order("first_name"),
      (supabase as any).from("document_folders").select("*").eq("wedding_id", wedding.id).order("position").order("created_at"),
      supabase.from("tasks").select("id,title,status,due_date,assigned_to,pole_id,created_at").eq("wedding_id", wedding.id).order("created_at", { ascending: false }).limit(50),
    ]);
    let folderList: any[] = f.data || [];
    // Créer les dossiers par défaut au premier usage (aucun dossier existant)
    if (folderList.length === 0) {
      const { data: created } = await (supabase as any).from("document_folders").insert(
        DEFAULT_FOLDERS.map((d, i) => ({ wedding_id: wedding.id, name: d.name, format: d.format, position: i }))
      ).select();
      if (created) folderList = created;
    }
    setList(m.data || []);
    setPoles(p.data || []);
    setMembers(t.data || []);
    setFolders(folderList);
    setRecentTasks(r.data || []);
    // Liaisons tâches ↔ pôles : une même tâche peut être visible dans plusieurs pôles
    const taskIds = (r.data || []).map((x: any) => x.id);
    const tpMap: Record<string, string[]> = {};
    if (taskIds.length) {
      const { data: tp } = await (supabase as any).from("task_poles").select("task_id, pole_id").in("task_id", taskIds);
      (tp || []).forEach((row: any) => { (tpMap[row.task_id] ||= []).push(row.pole_id); });
    }
    setTaskPoles(tpMap);
  };
  useEffect(() => { load(); }, [wedding]);

  const folderById = (id: string | null) => folders.find((f) => f.id === id) || null;

  const createDoc = async () => {
    if (!wedding) return;
    const folder = folderById(activeFolderId);
    const fmt = folder?.format || "minutes";
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await supabase.from("meeting_minutes").insert({
      wedding_id: wedding.id,
      title: fmt === "mission" ? "Nouvelle fiche de mission" : "Nouvelle réunion",
      meeting_date: today, content_html: "",
      folder_id: folder?.id || null, doc_format: fmt, pole_id: myDefaultPole,
    } as any).select().single();
    if (error) { toast.error("Erreur création"); return; }
    setList((l) => [data, ...l]);
    setActive(data);
  };

  const removeCR = async (id: string) => {
    if (!confirm("Supprimer ce document ?")) return;
    await supabase.from("meeting_minutes").delete().eq("id", id);
    setList((l) => l.filter((x) => x.id !== id));
    if (active?.id === id) setActive(null);
  };

  const removeFolder = async (id: string) => {
    if (!confirm("Supprimer ce dossier ? Les documents qu'il contient seront conservés (sans dossier).")) return;
    const { error } = await (supabase as any).from("document_folders").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    setFolders((fs) => fs.filter((f) => f.id !== id));
    setList((l) => l.map((x) => (x.folder_id === id ? { ...x, folder_id: null } : x)));
    if (activeFolderId === id) setActiveFolderId(null);
    toast.success("Dossier supprimé");
  };

  const moveDoc = async (docId: string, folderId: string | null) => {
    setMoveMenuFor(null);
    setList((l) => l.map((x) => (x.id === docId ? { ...x, folder_id: folderId } : x)));
    const { error } = await supabase.from("meeting_minutes").update({ folder_id: folderId } as any).eq("id", docId);
    if (error) { toast.error(error.message); load(); return; }
    toast.success(folderId ? "Document déplacé dans le dossier" : "Document retiré du dossier");
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  const importPdf = async (file: File) => {
    if (!wedding) return;
    setImporting(true);
    try {
      if (file.size > 15 * 1024 * 1024) throw new Error("PDF trop volumineux (15 Mo maximum)");
      const fileBase64 = await fileToBase64(file);
      toast.info("Analyse IA en cours…");
      const { data: extracted, error: extractionError } = await supabase.functions.invoke("extract-pdf-text", {
        body: { fileName: file.name, fileBase64, poleNames: poles.map((p) => p.name) },
      });
      if (extractionError) throw extractionError;
      const html = String((extracted as any)?.html || "").trim();
      const rawText = String((extracted as any)?.text || "").trim();
      if (!html && !rawText) throw new Error("aucun texte détecté dans ce PDF");
      const finalHtml = html || textToHtml(rawText);
      const detectedNames: string[] = Array.isArray((extracted as any)?.names) ? (extracted as any).names : [];
      const detectedPoles: string[] = Array.isArray((extracted as any)?.poles) ? (extracted as any).poles : [];
      const aiTitle = String((extracted as any)?.title || "").trim();
      const aiDate = (extracted as any)?.meetingDate || null;
      const title = aiTitle || file.name.replace(/\.pdf$/i, "").slice(0, 120) || "Document importé";
      const meeting_date = aiDate || new Date().toISOString().slice(0, 10);
      const folder = folderById(activeFolderId);
      const { data, error } = await supabase.from("meeting_minutes").insert({
        wedding_id: wedding.id, title, meeting_date, content_html: finalHtml,
        detected_entities: { names: detectedNames, poles: detectedPoles } as any,
        folder_id: folder?.id || null, doc_format: folder?.format || "minutes", pole_id: myDefaultPole,
      } as any).select().single();
      if (error) throw error;
      setList((l) => [data, ...l]);
      setActive(data);
      toast.success(`PDF importé — ${detectedNames.length} nom(s), ${detectedPoles.length} pôle(s) détecté(s).`);
    } catch (e: any) {
      console.error(e);
      toast.error("Impossible de lire ce PDF : " + (e?.message || ""));
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // ----- Build PDF (jsPDF instance) -----
  const buildPdf = async (): Promise<jsPDF | null> => {
    if (!active || !editorRef.current) return null;
    const docFolder = folderById(active.folder_id);
    const isMission = active.doc_format === "mission" || docFolder?.format === "mission";
    const responsible = members.find((m) => m.id === active.responsible_member_id);
    const responsibleName = responsible ? `${responsible.first_name} ${responsible.last_name || ""}`.trim() : "";
    const wrapper = document.createElement("div");
    // La largeur est fixée plus bas : plus large (paysage) dès qu'il y a des résultats.
    wrapper.style.padding = "48px";
    wrapper.style.background = "#ffffff";
    wrapper.style.color = "#111";
    wrapper.style.fontFamily = "Georgia, 'Times New Roman', serif";
    wrapper.style.fontSize = "14px";
    wrapper.style.lineHeight = "1.55";
    wrapper.style.position = "fixed";
    wrapper.style.left = "-10000px";
    wrapper.style.top = "0";
    const dateStr = active.meeting_date ? format(parseISO(active.meeting_date), "d MMMM yyyy", { locale: fr }) : "";
    const pole = poles.find((p) => p.id === active.pole_id);
    const metaLine = isMission
      ? [responsibleName ? `Responsable : ${responsibleName}` : "", pole ? pole.name : "", dateStr].filter(Boolean).map(escapeHtml).join(" · ")
      : [dateStr, pole ? pole.name : "", active.attendees || ""].filter(Boolean).map(escapeHtml).join(" · ");
    const resultsHtml = currentResultsHtml();
    const hasResults = resultsHtml.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").trim().length > 0;
    // Deux colonnes (Besoins | Résultats) → PDF en paysage pour laisser respirer les tableaux.
    wrapper.style.width = hasResults ? "1123px" : "794px";
    const colHeader = (label: string) =>
      `<div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#8a6d2f;border-bottom:1px solid #e5ddcf;padding-bottom:4px;margin-bottom:8px;">${label}</div>`;
    const bodyHtml = hasResults
      ? `<div style="display:flex;align-items:flex-start;">
          <div style="flex:1 1 0;min-width:0;">${colHeader("Besoins")}<div class="cr-body">${editorRef.current.innerHTML}</div></div>
          <div style="flex:1 1 0;min-width:0;border-left:1px solid #e5ddcf;padding-left:20px;margin-left:20px;">${colHeader("Résultats")}<div class="cr-body">${resultsHtml}</div></div>
        </div>`
      : `<div class="cr-body">${editorRef.current.innerHTML}</div>`;
    wrapper.innerHTML = `
      <div style="border-bottom:2px solid #C9A961;padding-bottom:12px;margin-bottom:20px;">
        <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#666;">${escapeHtml(docFolder?.name || (isMission ? "Fiche de mission" : "Compte rendu"))}</div>
        <h1 style="font-size:26px;margin:6px 0 4px;font-weight:600;">${escapeHtml(active.title || "")}</h1>
        ${metaLine ? `<div style="font-size:12px;color:#555;">${metaLine}</div>` : ""}
        ${isMission && active.mission ? `<div style="margin-top:10px;font-size:13px;color:#333;background:#FAF7F2;border-left:3px solid #C9A961;padding:8px 12px;"><strong>Mission principale :</strong> ${escapeHtml(active.mission)}</div>` : ""}
        ${isMission && active.description ? `<div style="margin-top:8px;font-size:13px;color:#333;background:#FAF7F2;border-left:3px solid #C9A961;padding:8px 12px;"><strong>Description :</strong> ${escapeHtml(active.description)}</div>` : ""}
      </div>
      ${bodyHtml}
    `;
    const style = document.createElement("style");
    style.textContent = `
      .cr-body h1 { font-size:22px; margin:18px 0 8px; }
      .cr-body h2 { font-size:18px; margin:16px 0 6px; color:#1a1a1a; }
      .cr-body h3 { font-size:15px; margin:12px 0 4px; color:#333; }
      .cr-body p  { margin:6px 0; }
      .cr-body ul { padding-left:22px; margin:6px 0; list-style:disc; }
      .cr-body ol { padding-left:22px; margin:6px 0; list-style:decimal; }
      .cr-body li { margin:3px 0; }
      .cr-body strong { font-weight:700; }
      .cr-body table { width:100%; border-collapse:collapse; margin:8px 0; }
      .cr-body td, .cr-body th { border:1px solid #d8cfbd; padding:5px 8px; font-size:12px; vertical-align:top; }
      .cr-body th { background:#FAF7F2; }
      /* Surlignage & couleurs : rendu net et continu sur plusieurs lignes dans le PDF */
      .cr-body span, .cr-body font, .cr-body mark {
        -webkit-box-decoration-break: clone; box-decoration-break: clone;
        padding: 1px 0;
      }
      .cr-body mark { background: #FFF176; }
    `;
    wrapper.prepend(style);
    document.body.appendChild(wrapper);

    // Points de coupe « sûrs » : bas de chaque bloc (paragraphe, titre, ligne de
    // tableau, bloc de tâche) mesurés dans le DOM → on ne coupe jamais dans un texte.
    const wrapperTop = wrapper.getBoundingClientRect().top;
    const boundaries: number[] = [];
    wrapper.querySelectorAll(".cr-body p, .cr-body h1, .cr-body h2, .cr-body h3, .cr-body li, .cr-body tr, .cr-body div[data-task-id], .cr-body > div, .cr-body table")
      .forEach((el) => {
        const r = (el as HTMLElement).getBoundingClientRect();
        if (r.height > 0) boundaries.push(r.bottom - wrapperTop);
      });
    const wrapperH = wrapper.scrollHeight;

    const canvas = await html2canvas(wrapper, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
    document.body.removeChild(wrapper);

    const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: hasResults ? "landscape" : "portrait" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 40;
    const contentW = pageW - margin * 2;
    const contentH = pageH - margin * 2;
    const pxPerPt = canvas.width / contentW;
    const sliceH = Math.floor(contentH * pxPerPt);
    const domToCanvas = wrapperH > 0 ? canvas.height / wrapperH : 2;
    const cuts = [...new Set(boundaries.map((b) => Math.round(b * domToCanvas)))].sort((a, b) => a - b);

    const findCut = (from: number, ideal: number) => {
      const minY = from + Math.floor(sliceH * 0.35);
      let best = -1;
      for (const c of cuts) {
        if (c > minY && c <= ideal) best = c;
        if (c > ideal) break;
      }
      return best > 0 ? best + Math.round(4 * domToCanvas) : ideal;
    };

    let start = 0;
    let page = 0;
    while (start < canvas.height - 2) {
      let end = Math.min(start + sliceH, canvas.height);
      if (end < canvas.height) end = Math.min(findCut(start, end), canvas.height);
      const h = Math.max(end - start, 1);
      const pageCanvas = document.createElement("canvas");
      pageCanvas.width = canvas.width;
      pageCanvas.height = h;
      const pctx = pageCanvas.getContext("2d")!;
      pctx.fillStyle = "#ffffff";
      pctx.fillRect(0, 0, pageCanvas.width, h);
      pctx.drawImage(canvas, 0, start, canvas.width, h, 0, 0, canvas.width, h);
      const img = pageCanvas.toDataURL("image/jpeg", 0.95);
      if (page > 0) pdf.addPage();
      pdf.addImage(img, "JPEG", margin, margin, contentW, h / pxPerPt);
      start = end;
      page++;
      if (page > 60) break;
    }
    return pdf;
  };

  const pdfFileName = () =>
    (active?.title || "document").replace(/[^\w\-]+/g, "_").slice(0, 60) + ".pdf";

  // ----- Export PDF (download) -----
  const [exporting, setExporting] = useState(false);
  const exportPdf = async () => {
    if (!active) return;
    setExporting(true);
    try {
      const pdf = await buildPdf();
      if (!pdf) return;
      pdf.save(pdfFileName());
    } catch (e: any) {
      toast.error("Export PDF : " + (e?.message || ""));
    } finally {
      setExporting(false);
    }
  };

  // ----- Upload PDF to storage, return public URL -----
  const uploadPdfToStorage = async (): Promise<string | null> => {
    if (!active || !wedding) return null;
    const pdf = await buildPdf();
    if (!pdf) return null;
    const blob = pdf.output("blob");
    const path = `${wedding.id}/meeting-minutes/${active.id}-${Date.now()}.pdf`;
    const { error: upErr } = await supabase.storage.from("gallery").upload(path, blob, {
      contentType: "application/pdf", upsert: true,
    });
    if (upErr) throw upErr;
    return supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl;
  };

  // ----- Add detected name to team -----
  const [addMember, setAddMember] = useState<{ name: string } | null>(null);
  const dismissDetectedName = (name: string) => {
    if (!active) return;
    const det = active.detected_entities || {};
    const nextNames = (det.names || []).filter((n: string) => n !== name);
    const nextDet = { ...det, names: nextNames };
    setActive({ ...active, detected_entities: nextDet });
    supabase.from("meeting_minutes").update({ detected_entities: nextDet }).eq("id", active.id);
  };
  const dismissDetectedPole = (name: string) => {
    if (!active) return;
    const det = active.detected_entities || {};
    const nextPoles = (det.poles || []).filter((n: string) => n !== name);
    const nextDet = { ...det, poles: nextPoles };
    setActive({ ...active, detected_entities: nextDet });
    supabase.from("meeting_minutes").update({ detected_entities: nextDet }).eq("id", active.id);
  };
  const createPoleFromDetected = async (name: string) => {
    if (!wedding) return;
    const existing = poles.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (existing) { toast.info("Ce pôle existe déjà."); dismissDetectedPole(name); return; }
    const { data, error } = await supabase.from("team_poles").insert({
      wedding_id: wedding.id, name, color: "#C9A961", position: poles.length,
    }).select().single();
    if (error) { toast.error(error.message); return; }
    setPoles((ps) => [...ps, data]);
    dismissDetectedPole(name);
    toast.success(`Pôle « ${name} » créé.`);
  };



  // ----- Editor commands -----
  const focusEditor = () => editorRef.current?.focus();
  const saveRange = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };
  const restoreRange = () => {
    focusEditor();
    const r = savedRangeRef.current;
    if (!r || !editorRef.current?.contains(r.commonAncestorContainer)) return;
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
  };
  const exec = (cmd: string, val?: string) => {
    restoreRange();
    // Couleurs de texte / surlignage : on force le rendu en CSS inline (compatible PDF).
    if (cmd === "hiliteColor" || cmd === "foreColor") {
      document.execCommand("styleWithCSS", false, "true");
      if (cmd === "hiliteColor" && !document.queryCommandSupported?.("hiliteColor")) cmd = "backColor";
    }
    document.execCommand(cmd, false, val);
    saveRange();
    setActive((a: any) => ({ ...a, content_html: editorRef.current?.innerHTML || "" }));
  };

  // ----- Colonne « Résultats » -----
  const currentResultsHtml = () =>
    resultsOpen ? (resultsRef.current?.innerHTML || "") : String(active?.results_html || "");

  const saveResultsRange = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && resultsRef.current?.contains(sel.anchorNode)) {
      savedResultsRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };
  const restoreResultsRange = () => {
    // Le focus doit être dans la colonne Résultats pour que execCommand s'y applique.
    resultsRef.current?.focus();
    const r = savedResultsRangeRef.current;
    if (!r || !resultsRef.current?.contains(r.commonAncestorContainer)) return;
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
  };
  const syncResults = () => setActive((a: any) => ({ ...a, results_html: resultsRef.current?.innerHTML || "" }));
  const execResults = (cmd: string, val?: string) => {
    restoreResultsRange();
    if (cmd === "hiliteColor" || cmd === "foreColor") {
      document.execCommand("styleWithCSS", false, "true");
      // Certains navigateurs n'implémentent que backColor pour le surlignage.
      if (cmd === "hiliteColor" && !document.queryCommandSupported?.("hiliteColor")) cmd = "backColor";
    }
    document.execCommand(cmd, false, val);
    saveResultsRange();
    syncResults();
  };

  // ----- Tableaux dans la colonne Résultats -----
  const currentCell = (): HTMLTableCellElement | null => {
    const sel = window.getSelection();
    let node: Node | null = sel && sel.rangeCount > 0 ? sel.anchorNode : null;
    while (node && node !== resultsRef.current) {
      if (node instanceof HTMLTableCellElement) return node;
      node = node.parentNode;
    }
    return null;
  };
  const currentTable = (): HTMLTableElement | null => {
    let node: Node | null = currentCell();
    while (node && node !== resultsRef.current) {
      if (node instanceof HTMLTableElement) return node;
      node = node.parentNode;
    }
    return null;
  };
  const refreshTableState = () => { saveResultsRange(); setTableActive(!!currentTable()); };

  const insertTable = () => {
    restoreResultsRange();
    const th = `<th style="border:1px solid #d8cfbd;padding:6px 8px;font-weight:600;background:#FAF7F2;">&nbsp;</th>`;
    const td = `<td style="border:1px solid #d8cfbd;padding:6px 8px;">&nbsp;</td>`;
    const html = `<table style="width:100%;border-collapse:collapse;margin:8px 0;font-size:14px;"><tbody><tr>${th}${th}</tr><tr>${td}${td}</tr><tr>${td}${td}</tr></tbody></table><p><br/></p>`;
    document.execCommand("insertHTML", false, html);
    saveResultsRange();
    syncResults();
    setTableActive(true);
  };

  const mkCell = (head: boolean) => {
    const c = document.createElement(head ? "th" : "td");
    c.setAttribute("style", head
      ? "border:1px solid #d8cfbd;padding:6px 8px;font-weight:600;background:#FAF7F2;"
      : "border:1px solid #d8cfbd;padding:6px 8px;");
    c.innerHTML = "&nbsp;";
    return c;
  };

  const tableOp = (op: "addRow" | "delRow" | "addCol" | "delCol" | "delTable") => {
    const tbl = currentTable();
    const cellEl = currentCell();
    if (!tbl || !cellEl) { toast.info("Cliquez d'abord dans une cellule du tableau."); return; }
    const row = cellEl.parentElement as HTMLTableRowElement;
    const rows = Array.from(tbl.rows);
    const rIdx = rows.indexOf(row);
    const cIdx = cellEl.cellIndex;
    if (op === "delTable") {
      tbl.remove();
    } else if (op === "addRow") {
      const newRow = tbl.insertRow(rIdx + 1);
      for (let i = 0; i < row.cells.length; i++) newRow.appendChild(mkCell(false));
    } else if (op === "delRow") {
      row.remove();
      if (tbl.rows.length === 0) tbl.remove();
    } else if (op === "addCol") {
      rows.forEach((r) => {
        const head = r.cells[cIdx]?.tagName === "TH";
        r.insertBefore(mkCell(head), r.cells[cIdx + 1] || null);
      });
    } else if (op === "delCol") {
      rows.forEach((r) => { if (r.cells[cIdx]) r.deleteCell(cIdx); });
      if (tbl.rows[0] && tbl.rows[0].cells.length === 0) tbl.remove();
    }
    syncResults();
    setTableActive(!!currentTable());
  };

  // Glisser pour élargir / réduire la colonne Résultats
  const startDividerDrag = (e: any) => {
    e.preventDefault();
    const wrap = columnsWrapRef.current;
    if (!wrap) return;
    const onMove = (ev: MouseEvent) => {
      const rect = wrap.getBoundingClientRect();
      const leftPct = ((ev.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(70, Math.max(30, leftPct));
      setResultsPct(100 - clamped);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // ----- Save doc -----
  const saveCR = async () => {
    if (!active) return;
    setSaving(true);
    const html = editorRef.current?.innerHTML || "";
    const resultsHtml = currentResultsHtml();
    const { error } = await supabase.from("meeting_minutes").update({
      title: active.title, meeting_date: active.meeting_date, pole_id: active.pole_id || null,
      attendees: active.attendees || null, content_html: html, inserted_task_ids: active.inserted_task_ids || [],
      folder_id: active.folder_id || null, doc_format: active.doc_format || "minutes",
      responsible_member_id: active.responsible_member_id || null, description: active.description || null,
      mission: active.mission || null, results_html: resultsHtml || null,
      updated_by_name: editorName, updated_at: new Date().toISOString(),
    } as any).eq("id", active.id);
    setSaving(false);
    if (error) { toast.error(error.message); return null; }
    toast.success("Document enregistré");
    const stamp = { updated_by_name: editorName, updated_at: new Date().toISOString() };
    setActive((a: any) => ({ ...a, content_html: html, results_html: resultsHtml, ...stamp }));
    setList((l) => l.map((x) => x.id === active.id ? { ...x, ...active, content_html: html, results_html: resultsHtml, ...stamp } : x));
    return html;
  };

  const saveAndSend = async () => {
    if (!active) return;
    const html = await saveCR();
    if (html === null) return;
    setSending(true);
    try {
      let pdfUrl: string | null = null;
      try {
        pdfUrl = await uploadPdfToStorage();
      } catch (e: any) {
        console.error("PDF upload failed", e);
        toast.warning("PDF non joint (envoi sans pièce jointe)");
      }
      const resHtml = currentResultsHtml();
      const hasRes = resHtml.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").trim().length > 0;
      const contentHtml = hasRes
        ? `${html}<hr style="margin:18px 0;border:none;border-top:1px solid #ddd;"/><h3 style="margin:0 0 8px;">Résultats</h3>${resHtml}`
        : html;
      const { data, error } = await supabase.functions.invoke("send-meeting-minutes", {
        body: {
          weddingId: wedding!.id,
          minutesId: active.id,
          title: active.title,
          meetingDate: active.meeting_date ? format(parseISO(active.meeting_date), "d MMMM yyyy", { locale: fr }) : "",
          poleId: active.pole_id || null,
          contentHtml,
          pdfUrl,
          pdfFileName: pdfFileName(),
        },
      });
      if (error) throw error;
      const sent = (data as any)?.sent ?? 0;
      if (sent === 0) toast.warning("Aucun destinataire avec email trouvé");
      else toast.success(`Envoyé à ${sent} personne(s)`);
    } catch (e: any) { toast.error("Envoi : " + (e?.message || "")); }
    finally { setSending(false); }
  };

  const insertTaskBlock = (task: any) => {
    const assignee = String(task.assigned_to || "").trim();
    const due = task.due_date ? `Échéance : ${format(parseISO(task.due_date), "d MMM yyyy", { locale: fr })}` : "";
    // Découpe la tâche en lignes : le nom de l'assigné en haut, les missions en dessous.
    const lines = splitTaskLines(task.title);
    const bodyLines = lines.length > 0 ? lines : [String(task.title || "")];
    const linesHtml = bodyLines.map((l: string) => `<div style="margin:2px 0;">• ${escapeHtml(l)}</div>`).join("");
    const html = `<div contenteditable="false" data-task-id="${task.id}" style="border-left:3px solid #C9A961;background:#FAF7F2;padding:10px 14px;margin:10px 0;font-style:normal;">
<div style="font-weight:600;">✓ Tâche créée${assignee ? ` — <span style="color:#8a6d2f;">${escapeHtml(assignee)}</span>` : ""}</div>
<div style="margin-top:4px;">${linesHtml}</div>
${due ? `<div style="color:#666;font-size:13px;margin-top:4px;">${escapeHtml(due)}</div>` : ""}
</div><p><br/></p>`;
    restoreRange();
    document.execCommand("insertHTML", false, html);
    saveRange();
    // On conserve toutes les tâches déjà chargées : la nouvelle vient juste s'ajouter en tête.
    setRecentTasks((r) => [task, ...r.filter((x) => x.id !== task.id)].slice(0, 50));
    // Rattachement pôle immédiat pour que la liste filtrée par pôle reste complète.
    setTaskPoles((tp) => {
      const ids = new Set<string>([...(tp[task.id] || [])]);
      if (task.pole_id) ids.add(task.pole_id);
      if (active?.pole_id) ids.add(active.pole_id);
      return { ...tp, [task.id]: [...ids] };
    });
    setActive((a: any) => ({
      ...a,
      content_html: editorRef.current?.innerHTML || "",
      inserted_task_ids: [...(a.inserted_task_ids || []), task.id],
    }));
  };

  // ====== Render : éditeur ======
  if (active) {
    const pole = poles.find((p) => p.id === active.pole_id);
    const docFolder = folderById(active.folder_id);
    const isMission = active.doc_format === "mission" || docFolder?.format === "mission";
    return (
      <DashboardLayout title={docFolder?.name || (isMission ? "Fiche de mission" : "Compte rendu")}>
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <button onClick={() => setActive(null)} className="flex items-center gap-2 text-sm text-foreground/70 hover:text-foreground">
              <ChevronLeft className="w-4 h-4" /> {docFolder ? `Dossier « ${docFolder.name} »` : "Tous les documents"}
            </button>
            <div className="flex gap-2 flex-wrap">
              <button onClick={exportPdf} disabled={exporting} className="flex items-center gap-2 px-4 py-2 border border-border text-sm hover:bg-secondary disabled:opacity-50">
                {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Télécharger PDF
              </button>
              <button onClick={saveCR} disabled={saving} className="flex items-center gap-2 px-4 py-2 border border-border text-sm hover:bg-secondary disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Enregistrer
              </button>
              <button onClick={saveAndSend} disabled={sending} className="flex items-center gap-2 px-4 py-2 bg-soft-black text-ivory text-sm hover:bg-gradient-gold hover:text-soft-black transition-all disabled:opacity-50">
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />} Enregistrer & envoyer
              </button>
            </div>
          </div>

          {active.updated_at && (
            <div className="flex items-center gap-2 text-xs text-foreground/55">
              <Clock className="w-3.5 h-3.5" />
              Modifié le {format(parseISO(active.updated_at), "dd/MM", { locale: fr })} à {format(parseISO(active.updated_at), "HH:mm")}
              {active.updated_by_name ? ` par ${active.updated_by_name}` : ""}
            </div>
          )}

          {(() => {
            const det = active.detected_entities || {};
            const names: string[] = det.names || [];
            const detPoles: string[] = det.poles || [];
            if (names.length === 0 && detPoles.length === 0) return null;
            return (
              <div className="bg-gradient-to-br from-[#FAF7F2] to-[#F5EFE4] border border-[#C9A961]/40 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground/80">
                  <Sparkles className="w-4 h-4 text-[#C9A961]" /> Détecté par l'IA — cliquez pour ajouter à l'équipe
                </div>
                {names.length > 0 && (
                  <div>
                    <div className="text-[11px] uppercase tracking-widest text-foreground/50 mb-1.5">Personnes</div>
                    <div className="flex flex-wrap gap-2">
                      {names.map((n) => (
                        <div key={n} className="group flex items-center gap-1 bg-background border border-border rounded-full pl-3 pr-1 py-1 text-xs">
                          <button onClick={() => setAddMember({ name: n })} className="flex items-center gap-1 hover:text-[#C9A961]">
                            <UserPlus className="w-3 h-3" /> {n}
                          </button>
                          <button onClick={() => dismissDetectedName(n)} title="Ignorer" className="p-0.5 text-foreground/40 hover:text-foreground opacity-60 hover:opacity-100">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {detPoles.length > 0 && (
                  <div>
                    <div className="text-[11px] uppercase tracking-widest text-foreground/50 mb-1.5">Pôles</div>
                    <div className="flex flex-wrap gap-2">
                      {detPoles.map((n) => (
                        <div key={n} className="group flex items-center gap-1 bg-background border border-border rounded-full pl-3 pr-1 py-1 text-xs">
                          <button onClick={() => createPoleFromDetected(n)} className="flex items-center gap-1 hover:text-[#C9A961]">
                            <Users className="w-3 h-3" /> {n}
                          </button>
                          <button onClick={() => dismissDetectedPole(n)} title="Ignorer" className="p-0.5 text-foreground/40 hover:text-foreground opacity-60 hover:opacity-100">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          <div className="bg-card border border-border p-5 grid md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs uppercase tracking-widest text-foreground/50">Titre</label>
              <input value={active.title} onChange={(e) => setActive({ ...active, title: e.target.value })} className="w-full mt-1 px-3 py-2 border border-border bg-background text-lg" />
            </div>
            {isMission ? (
              <>
                <div>
                  <label className="text-xs uppercase tracking-widest text-foreground/50">Nom du responsable</label>
                  <select value={active.responsible_member_id || ""} onChange={(e) => setActive({ ...active, responsible_member_id: e.target.value || null })} className="w-full mt-1 px-3 py-2 border border-border bg-background">
                    <option value="">— Choisir un membre —</option>
                    {members.map((m) => (<option key={m.id} value={m.id}>{m.first_name} {m.last_name || ""}</option>))}
                  </select>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-foreground/50">Pôle concerné</label>
                  <select value={active.pole_id || ""} onChange={(e) => setActive({ ...active, pole_id: e.target.value || null })} className="w-full mt-1 px-3 py-2 border border-border bg-background">
                    {!poleLimited && <option value="">Toutes les équipes</option>}
                    {poles.filter((p) => canEditPole(collaborator, p.id) || p.id === active.pole_id).map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="text-xs uppercase tracking-widest text-foreground/50">Mission principale</label>
                  <input value={active.mission || ""} onChange={(e) => setActive({ ...active, mission: e.target.value })} placeholder="Ex. Assurer l'accueil des invités à l'église et à la soirée" className="w-full mt-1 px-3 py-2 border border-border bg-background" />
                </div>
                <div className="md:col-span-3">
                  <label className="text-xs uppercase tracking-widest text-foreground/50">Description</label>
                  <textarea value={active.description || ""} onChange={(e) => setActive({ ...active, description: e.target.value })} rows={3} placeholder="Détails de la mission, périmètre, points d'attention…" className="w-full mt-1 px-3 py-2 border border-border bg-background resize-y" />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="text-xs uppercase tracking-widest text-foreground/50">Date</label>
                  <input type="date" value={active.meeting_date || ""} onChange={(e) => setActive({ ...active, meeting_date: e.target.value || null })} className="w-full mt-1 px-3 py-2 border border-border bg-background" />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-foreground/50">Pôle concerné</label>
                  <select value={active.pole_id || ""} onChange={(e) => setActive({ ...active, pole_id: e.target.value || null })} className="w-full mt-1 px-3 py-2 border border-border bg-background">
                    {!poleLimited && <option value="">Toutes les équipes</option>}
                    {poles.filter((p) => canEditPole(collaborator, p.id) || p.id === active.pole_id).map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="text-xs uppercase tracking-widest text-foreground/50">Présents (optionnel)</label>
                  <input value={active.attendees || ""} onChange={(e) => setActive({ ...active, attendees: e.target.value })} placeholder="Noms séparés par des virgules" className="w-full mt-1 px-3 py-2 border border-border bg-background" />
                </div>
              </>
            )}
          </div>

          {/* Toolbar */}
          <div className="bg-card border border-border">
            <div className="flex items-center gap-1 flex-wrap p-2 border-b border-border bg-secondary/30">
              <ToolBtn onClick={() => exec("bold")} title="Gras"><Bold className="w-4 h-4" /></ToolBtn>
              <ToolBtn onClick={() => exec("italic")} title="Italique"><Italic className="w-4 h-4" /></ToolBtn>
              <ToolBtn onClick={() => exec("underline")} title="Souligné"><Underline className="w-4 h-4" /></ToolBtn>
              <Sep />
              <ToolBtn onClick={() => exec("formatBlock", "<h2>")} title="Titre"><Heading1 className="w-4 h-4" /></ToolBtn>
              <ToolBtn onClick={() => exec("formatBlock", "<h3>")} title="Sous-titre"><Heading2 className="w-4 h-4" /></ToolBtn>
              <ToolBtn onClick={() => exec("formatBlock", "<p>")} title="Paragraphe"><span className="text-xs px-1">P</span></ToolBtn>
              <Sep />
              <ToolBtn onClick={() => exec("insertUnorderedList")} title="Liste à puces"><List className="w-4 h-4" /></ToolBtn>
              <ToolBtn onClick={() => exec("insertOrderedList")} title="Liste numérotée"><ListOrdered className="w-4 h-4" /></ToolBtn>
              <Sep />
              <ColorMenu kind="highlight" onPick={(c) => exec("hiliteColor", c)} />
              <ColorMenu kind="text" onPick={(c) => exec("foreColor", c)} />
              <Sep />
              <button onClick={() => { saveRange(); setTaskModal(true); }} className="flex items-center gap-1.5 px-3 py-1.5 bg-soft-black text-ivory text-xs hover:bg-gradient-gold hover:text-soft-black transition-all rounded">
                <ListChecks className="w-3.5 h-3.5" /> Insérer une action
              </button>
              <button
                onClick={() => (resultsOpen ? (syncResults(), setResultsOpen(false)) : setResultsOpen(true))}
                title="Afficher / masquer la colonne Résultats à droite (texte et tableaux, exportés dans le PDF)"
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs border transition-all rounded ${resultsOpen ? "bg-gold-dark text-white border-gold-dark" : "border-border hover:bg-secondary"}`}
              >
                <PanelRight className="w-3.5 h-3.5" /> Insérer des résultats
              </button>
              {pole && <div className="ml-auto text-xs text-foreground/60 flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: pole.color }} />{pole.name}</div>}
            </div>
            <div ref={columnsWrapRef} className={resultsOpen ? "flex flex-col lg:flex-row" : ""}>
              <div
                className={resultsOpen ? "min-w-0 w-full lg:[width:var(--lp)]" : ""}
                style={resultsOpen ? ({ ["--lp" as any]: `${100 - resultsPct}%` } as any) : undefined}
              >
                {resultsOpen && <div className="px-6 pt-3 text-[10px] uppercase tracking-widest text-foreground/50">Besoins</div>}
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={saveRange}
                  onMouseUp={saveRange}
                  onKeyUp={saveRange}
                  className="prose prose-sm max-w-none p-6 min-h-[400px] focus:outline-none [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-medium [&_h3]:mt-3 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2"
                  dangerouslySetInnerHTML={{ __html: active.content_html || (isMission ? "<p>Décrivez ici la mission, les actions à mener, les contacts…</p>" : "<p>Rédigez ici votre compte rendu…</p>") }}
                />
              </div>
              {resultsOpen && (
                <div
                  onMouseDown={startDividerDrag}
                  className="hidden lg:block w-1.5 self-stretch cursor-col-resize bg-border/60 hover:bg-gold-dark/60 transition-colors"
                  title="Glisser pour élargir ou réduire les colonnes"
                />
              )}
              {resultsOpen && (
                <div
                  className="min-w-0 w-full lg:[width:var(--rp)] border-t lg:border-t-0 border-border flex flex-col"
                  style={{ ["--rp" as any]: `${resultsPct}%` } as any}
                >
                  <div className="flex items-center justify-between gap-2 px-4 pt-3">
                    <div className="text-[10px] uppercase tracking-widest text-foreground/50">Résultats</div>
                    <button
                      onClick={() => { syncResults(); setResultsOpen(false); }}
                      title="Masquer la colonne (le contenu est conservé)"
                      className="text-foreground/40 hover:text-foreground p-0.5"
                    ><X className="w-3.5 h-3.5" /></button>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap px-2 py-1.5 border-b border-border bg-secondary/20">
                    <ToolBtn onClick={() => execResults("bold")} title="Gras"><Bold className="w-3.5 h-3.5" /></ToolBtn>
                    <ToolBtn onClick={() => execResults("italic")} title="Italique"><Italic className="w-3.5 h-3.5" /></ToolBtn>
                    <ToolBtn onClick={() => execResults("underline")} title="Souligné"><Underline className="w-3.5 h-3.5" /></ToolBtn>
                    <ToolBtn onClick={() => execResults("insertUnorderedList")} title="Liste à puces"><List className="w-3.5 h-3.5" /></ToolBtn>
                    <ColorMenu kind="highlight" small onPick={(c) => execResults("hiliteColor", c)} />
                    <ColorMenu kind="text" small onPick={(c) => execResults("foreColor", c)} />
                    <Sep />
                    <button
                      onMouseDown={(e) => { e.preventDefault(); insertTable(); }}
                      className="flex items-center gap-1 px-2 py-1 text-[11px] border border-border hover:bg-secondary rounded"
                      title="Insérer un tableau"
                    ><Table className="w-3.5 h-3.5" /> Tableau</button>
                    {tableActive && (
                      <>
                        <Sep />
                        <button onMouseDown={(e) => { e.preventDefault(); tableOp("addRow"); }} className="px-2 py-1 text-[11px] border border-border hover:bg-secondary rounded" title="Ajouter une ligne sous la ligne courante">+ Ligne</button>
                        <button onMouseDown={(e) => { e.preventDefault(); tableOp("delRow"); }} className="px-2 py-1 text-[11px] border border-border hover:bg-secondary rounded" title="Supprimer la ligne courante">− Ligne</button>
                        <button onMouseDown={(e) => { e.preventDefault(); tableOp("addCol"); }} className="px-2 py-1 text-[11px] border border-border hover:bg-secondary rounded" title="Ajouter une colonne à droite">+ Colonne</button>
                        <button onMouseDown={(e) => { e.preventDefault(); tableOp("delCol"); }} className="px-2 py-1 text-[11px] border border-border hover:bg-secondary rounded" title="Supprimer la colonne courante">− Colonne</button>
                        <button onMouseDown={(e) => { e.preventDefault(); tableOp("delTable"); }} className="px-2 py-1 text-[11px] border border-destructive/40 text-destructive hover:bg-destructive/10 rounded" title="Supprimer le tableau"><Trash2 className="w-3.5 h-3.5" /></button>
                      </>
                    )}
                  </div>
                  <div
                    ref={resultsRef}
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={saveResultsRange}
                    onMouseUp={refreshTableState}
                    onKeyUp={refreshTableState}
                    className="prose prose-sm max-w-none p-6 min-h-[400px] flex-1 focus:outline-none [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-medium [&_h3]:mt-3 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2 [&_table]:w-full [&_table]:border-collapse [&_td]:align-top"
                    dangerouslySetInnerHTML={{ __html: active.results_html || "<p>Notez ici les résultats : décisions, chiffres, tableaux…</p>" }}
                  />
                </div>
              )}
            </div>
          </div>

          <p className="text-xs text-foreground/50">Cliquez « Insérer une action » pour créer une tâche réelle (assignation, échéance) : elle est rattachée au pôle de cette fiche, quelle que soit la personne assignée — et aussi au pôle de cette personne s'il est différent. « Insérer des résultats » ouvre une colonne à droite (texte et tableaux modifiables, largeur ajustable par glisser) qui apparaît dans le PDF et l'email, en regard des besoins. À l'envoi, l'email part à tous les membres du pôle concerné (ou à toute l'équipe si « Toutes les équipes »).</p>

          <RecentTasksPanel
            tasks={recentTasks} poles={poles} poleId={active.pole_id || null} taskPoles={taskPoles}
            onEdit={(t: any) => setEditTask(t)}
          />
        </div>

        {taskModal && (
          <TaskQuickModal
            weddingId={wedding!.id}
            defaultPoleId={active.pole_id || null}
            poles={poles}
            members={members}
            onClose={() => setTaskModal(false)}
            onCreated={(task) => { setTaskModal(false); insertTaskBlock(task); }}
          />
        )}
        {editTask && (
          <TaskQuickModal
            weddingId={wedding!.id}
            defaultPoleId={active.pole_id || null}
            poles={poles}
            members={members}
            task={editTask}
            onClose={() => setEditTask(null)}
            onCreated={(task: any) => {
              setEditTask(null);
              setRecentTasks((r) => r.map((x) => (x.id === task.id ? { ...x, ...task } : x)));
              setTaskPoles((tp) => ({ ...tp, [task.id]: task.pole_id ? [task.pole_id] : [] }));
              toast.success("Tâche mise à jour");
            }}
          />
        )}
        {addMember && (
          <AddMemberModal
            weddingId={wedding!.id}
            poles={poles}
            defaultPoleId={active.pole_id || null}
            initialName={addMember.name}
            onClose={() => setAddMember(null)}
            onCreated={(m) => {
              setMembers((ms) => [...ms, m]);
              dismissDetectedName(addMember.name);
              setAddMember(null);
              toast.success(`${m.first_name} ajouté(e) à l'équipe.`);
            }}
          />
        )}
      </DashboardLayout>
    );
  }

  // ====== Render : dossiers & documents ======
  const activeFolder = folderById(activeFolderId);
  const visibleDocs = activeFolder ? list.filter((d) => d.folder_id === activeFolder.id) : list.filter((d) => !d.folder_id);
  const newDocLabel = activeFolder?.format === "mission" ? "Nouvelle fiche de mission" : activeFolder ? "Nouveau compte rendu" : "Nouveau document";

  return (
    <DashboardLayout title="Documents">
      <div className="space-y-5" onClick={() => moveMenuFor && setMoveMenuFor(null)}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-foreground/70 max-w-2xl">Organisez vos documents en dossiers : comptes rendus de réunion, fiches de mission… Rédigez avec l'éditeur riche, insérez des tâches qui se créent automatiquement, puis envoyez par email à l'équipe concernée.</p>
          <div className="flex gap-2 flex-wrap">
            <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) importPdf(f); }} />
            <button onClick={() => setFolderModal(true)} className="flex items-center gap-2 px-4 py-2 border border-border text-sm hover:bg-secondary">
              <FolderPlus className="w-4 h-4" /> Nouveau dossier
            </button>
            <button onClick={() => fileInputRef.current?.click()} disabled={importing}
              className="flex items-center gap-2 px-4 py-2 border border-border text-sm hover:bg-secondary disabled:opacity-50">
              {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Importer un PDF
            </button>
            <button onClick={createDoc} className="flex items-center gap-2 px-4 py-2 bg-soft-black text-ivory text-sm hover:bg-gradient-gold hover:text-soft-black transition-all">
              <Plus className="w-4 h-4" /> {newDocLabel}
            </button>
          </div>
        </div>

        {activeFolder ? (
          <div className="flex items-center gap-3">
            <button onClick={() => setActiveFolderId(null)} className="flex items-center gap-2 text-sm text-foreground/70 hover:text-foreground">
              <ChevronLeft className="w-4 h-4" /> Tous les dossiers
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded flex items-center justify-center text-white bg-gradient-gold">
                <FolderOpen className="w-5 h-5" />
              </div>
              <div>
                <h2 className="display text-2xl leading-tight">{activeFolder.name}</h2>
                <div className="text-xs text-foreground/60">{activeFolder.format === "mission" ? "Format : fiche de mission (responsable + descriptif)" : "Format : compte rendu"}</div>
              </div>
            </div>
          </div>
        ) : (
          folders.length > 0 && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {folders.map((f) => {
                const count = list.filter((d) => d.folder_id === f.id).length;
                return (
                  <div key={f.id} className="bg-card border border-border p-5 hover:shadow-md transition-shadow group">
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-10 h-10 rounded flex items-center justify-center text-white bg-gradient-gold">
                        <Folder className="w-5 h-5" />
                      </div>
                      <button onClick={() => removeFolder(f.id)} className="opacity-0 group-hover:opacity-100 text-foreground/40 hover:text-destructive transition-opacity"><Trash2 className="w-4 h-4" /></button>
                    </div>
                    <button onClick={() => setActiveFolderId(f.id)} className="text-left w-full">
                      <h3 className="display text-lg mb-1">{f.name}</h3>
                      <div className="text-xs text-foreground/60">{count} document{count > 1 ? "s" : ""} · {f.format === "mission" ? "Fiches de mission" : "Comptes rendus"}</div>
                    </button>
                  </div>
                );
              })}
            </div>
          )
        )}

        {visibleDocs.length === 0 ? (
          <div className="bg-card border border-border p-12 text-center">
            <FileText className="w-10 h-10 mx-auto text-foreground/30 mb-3" />
            <div className="text-foreground/60">{activeFolder ? "Aucun document dans ce dossier." : list.length === 0 ? "Aucun document pour l'instant." : "Aucun document sans dossier."}</div>
            <button onClick={createDoc} className="mt-4 px-4 py-2 bg-soft-black text-ivory text-sm">Créer le premier</button>
          </div>
        ) : (
          <>
            {!activeFolder && folders.length > 0 && (
              <div className="text-xs uppercase tracking-widest text-foreground/50">Sans dossier</div>
            )}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleDocs.map((cr) => {
                const pole = poles.find((p) => p.id === cr.pole_id);
                return (
                  <div key={cr.id} className="bg-card border border-border p-5 hover:shadow-md transition-shadow group relative">
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-10 h-10 rounded flex items-center justify-center text-white" style={{ background: pole?.color || "#1A1A1A" }}>
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => { e.stopPropagation(); setMoveMenuFor(moveMenuFor === cr.id ? null : cr.id); }}
                          title="Déplacer vers un dossier"
                          className="text-foreground/40 hover:text-foreground p-0.5"
                        ><FolderInput className="w-4 h-4" /></button>
                        <button onClick={() => removeCR(cr.id)} className="text-foreground/40 hover:text-destructive p-0.5"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                    <button onClick={() => setActive(cr)} className="text-left w-full">
                      <h3 className="display text-lg mb-1">{cr.title}</h3>
                      <div className="text-xs text-foreground/60 flex items-center gap-2 flex-wrap">
                        {cr.doc_format === "mission" && <span className="px-2 py-0.5 bg-secondary rounded-full text-[10px] uppercase tracking-wider">Mission</span>}
                        {cr.meeting_date && <span>{format(parseISO(cr.meeting_date), "d MMMM yyyy", { locale: fr })}</span>}
                        {pole && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: pole.color }} />{pole.name}</span>}
                      </div>
                    </button>
                    {moveMenuFor === cr.id && (
                      <div className="absolute right-3 top-12 z-20 bg-background border border-border shadow-lg w-52" onClick={(e) => e.stopPropagation()}>
                        <div className="px-3 py-2 text-[10px] uppercase tracking-widest text-foreground/50 border-b border-border">Déplacer vers…</div>
                        <button onClick={() => moveDoc(cr.id, null)} className="w-full text-left px-3 py-2 text-sm hover:bg-secondary">Aucun dossier</button>
                        {folders.map((f) => (
                          <button key={f.id} onClick={() => moveDoc(cr.id, f.id)} className="w-full text-left px-3 py-2 text-sm hover:bg-secondary flex items-center gap-2">
                            <Folder className="w-3.5 h-3.5 text-gold-dark" /> {f.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {folderModal && (
        <FolderModal
          weddingId={wedding!.id}
          existingCount={folders.length}
          onClose={() => setFolderModal(false)}
          onCreated={(f: any) => { setFolders((fs) => [...fs, f]); setFolderModal(false); toast.success(`Dossier « ${f.name} » créé.`); }}
        />
      )}
    </DashboardLayout>
  );
}

/* Aperçu des tâches & actions récentes, affiché uniquement dans l'éditeur d'une fiche.
   Si la fiche est rattachée à un pôle, seules les tâches de CE pôle sont listées. */
function RecentTasksPanel({ tasks, poles, poleId, taskPoles = {}, onEdit }: any) {
  const pole = poles.find((p: any) => p.id === poleId);
  const shown = poleId
    ? tasks.filter((t: any) => t.pole_id === poleId || (taskPoles[t.id] || []).includes(poleId))
    : tasks;
  return (
    <div className="bg-card border border-border p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
        <div className="text-xs uppercase tracking-widest text-foreground/50 flex items-center gap-2 flex-wrap">
          Tâches & actions récentes
          {pole && (
            <span className="flex items-center gap-1.5 px-2 py-0.5 bg-secondary rounded-full normal-case tracking-normal text-[11px]">
              <span className="w-2 h-2 rounded-full" style={{ background: pole.color }} /> Pôle {pole.name} uniquement
            </span>
          )}
        </div>
        <Link to="/dashboard/taches" className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-soft-black text-ivory hover:bg-gradient-gold hover:text-soft-black transition-all">
          <ListChecks className="w-3.5 h-3.5" /> Voir toutes les tâches et actions
        </Link>
      </div>
      {shown.length === 0 ? (
        <div className="text-sm text-foreground/50 py-2">{pole ? `Aucune tâche rattachée au pôle « ${pole.name} » pour le moment.` : "Aucune tâche pour le moment."}</div>
      ) : (
        <div className="divide-y divide-border max-h-[420px] overflow-y-auto">
          {shown.map((t: any) => {
            const tPole = poles.find((p: any) => p.id === t.pole_id);
            const late = t.due_date && new Date(t.due_date) < new Date() && t.status !== "done";
            const segs = splitTaskLines(t.title);
            const short = segs.length > 1 ? `${segs[0]}… (+${segs.length - 1})` : (segs[0] || t.title);
            return (
              <div key={t.id} className="py-2.5 flex items-center gap-3">
                {t.status === "done" ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> :
                  t.status === "in_progress" ? <Clock className="w-4 h-4 text-blue-600 shrink-0" /> :
                    late ? <AlertCircle className="w-4 h-4 text-destructive shrink-0" /> :
                      <Circle className="w-4 h-4 text-foreground/40 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <div className="text-sm truncate">{short}</div>
                  <div className="text-[11px] text-foreground/50 flex items-center gap-2 flex-wrap mt-0.5">
                    {t.assigned_to && <span>👤 {t.assigned_to}</span>}
                    {tPole && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: tPole.color }} />{tPole.name}</span>}
                    {t.due_date && <span className={late ? "text-destructive font-medium" : ""}>📅 {format(parseISO(t.due_date), "d MMM yyyy", { locale: fr })}</span>}
                  </div>
                </div>
                <span className="text-[10px] px-2 py-0.5 bg-secondary rounded-full shrink-0">{TASK_STATUS_LABELS[t.status] || t.status}</span>
                {onEdit && (
                  <button
                    onClick={() => onEdit(t)}
                    title="Modifier cette tâche"
                    className="shrink-0 p-1.5 border border-border rounded hover:bg-secondary text-foreground/60 hover:text-foreground"
                  ><Pencil className="w-3.5 h-3.5" /></button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* Palette de couleurs façon Word : surlignage ou couleur du texte.
   Le menu s'ouvre au survol/clic et n'efface pas la sélection en cours
   (onMouseDown + preventDefault sur chaque pastille). */
const HIGHLIGHT_COLORS = [
  { c: "#FFF176", n: "Jaune" }, { c: "#A5F3A0", n: "Vert" }, { c: "#9AD9FF", n: "Bleu" },
  { c: "#FFC1E3", n: "Rose" }, { c: "#FFD59E", n: "Orange" }, { c: "#D9C7FF", n: "Violet" },
  { c: "#E7E0D2", n: "Sable" }, { c: "#D6D6D6", n: "Gris" },
];
const TEXT_COLORS = [
  { c: "#111111", n: "Noir" }, { c: "#8a6d2f", n: "Or" }, { c: "#B3261E", n: "Rouge" },
  { c: "#1D4ED8", n: "Bleu" }, { c: "#15803D", n: "Vert" }, { c: "#7C3AED", n: "Violet" },
  { c: "#B45309", n: "Brun" }, { c: "#6B7280", n: "Gris" },
];

function ColorMenu({ kind, onPick, small }: { kind: "highlight" | "text"; onPick: (c: string) => void; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const colors = kind === "highlight" ? HIGHLIGHT_COLORS : TEXT_COLORS;
  const iconSize = small ? "w-3.5 h-3.5" : "w-4 h-4";
  return (
    <div className="relative" onMouseLeave={() => setOpen(false)}>
      <button
        onMouseDown={(e) => { e.preventDefault(); setOpen((o) => !o); }}
        title={kind === "highlight" ? "Surligner en couleur" : "Couleur du texte"}
        className={`flex items-center gap-1 ${small ? "px-2 py-1" : "px-2 py-1.5"} rounded hover:bg-secondary text-foreground/70 hover:text-foreground`}
      >
        {kind === "highlight" ? <Highlighter className={iconSize} /> : <Palette className={iconSize} />}
        <ChevronDown className="w-3 h-3" />
      </button>
      {open && (
        <div className="absolute z-30 mt-1 left-0 bg-background border border-border shadow-lg p-2 w-[168px]">
          <div className="text-[10px] uppercase tracking-widest text-foreground/50 mb-1.5">
            {kind === "highlight" ? "Surlignage" : "Couleur du texte"}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {colors.map((c) => (
              <button
                key={c.c}
                title={c.n}
                onMouseDown={(e) => { e.preventDefault(); onPick(c.c); setOpen(false); }}
                className="w-7 h-7 rounded border border-border hover:scale-110 transition-transform"
                style={{ background: c.c }}
              />
            ))}
          </div>
          <button
            onMouseDown={(e) => { e.preventDefault(); onPick(kind === "highlight" ? "transparent" : "#111111"); setOpen(false); }}
            className="mt-2 w-full text-[11px] px-2 py-1 border border-border hover:bg-secondary"
          >
            {kind === "highlight" ? "Retirer le surlignage" : "Couleur par défaut"}
          </button>
        </div>
      )}
    </div>
  );
}

function ToolBtn({ children, onClick, title }: any) {
  return (
    <button
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
      title={title}
      className="p-2 hover:bg-secondary rounded text-foreground/70 hover:text-foreground"
    >{children}</button>
  );
}
function Sep() { return <div className="w-px h-5 bg-border mx-1" />; }

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || "").split(",")[1] || "");
    reader.onerror = () => reject(new Error("Lecture du fichier impossible"));
    reader.readAsDataURL(file);
  });
}

function textToHtml(text: string) {
  return text
    .split(/\n{2,}|\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((line) => {
      const safe = escapeHtml(line);
      if (/^\d+\.\s+/.test(line) || (/^[A-ZÀ-Ý0-9][^a-z]{2,}/.test(line) && line.length < 80)) return `<h3>${safe}</h3>`;
      if (/^[-•·]\s+/.test(line)) return `<ul><li>${safe.replace(/^[-•·]\s+/, "")}</li></ul>`;
      return `<p>${safe}</p>`;
    })
    .join("");
}

function FolderModal({ weddingId, existingCount, onClose, onCreated }: any) {
  const [name, setName] = useState("");
  const [fmt, setFmt] = useState("minutes");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) { toast.error("Nom du dossier requis"); return; }
    setSaving(true);
    const { data, error } = await (supabase as any).from("document_folders").insert({
      wedding_id: weddingId, name: name.trim(), format: fmt, position: existingCount,
    }).select().single();
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    onCreated(data);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background border border-border max-w-md w-full p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="display text-xl">Nouveau dossier</h3>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>
        <div>
          <label className="text-xs text-foreground/60">Nom du dossier *</label>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Contrats, Budget, Notes…" className="w-full mt-1 px-3 py-2 border border-border bg-card" />
        </div>
        <div>
          <label className="text-xs text-foreground/60">Format des documents créés dans ce dossier</label>
          <div className="mt-1 space-y-2">
            <label className={`flex items-start gap-2 border p-3 cursor-pointer ${fmt === "minutes" ? "border-gold-dark bg-secondary/40" : "border-border"}`}>
              <input type="radio" name="fmt" checked={fmt === "minutes"} onChange={() => setFmt("minutes")} className="mt-1" />
              <span>
                <span className="block text-sm font-medium">Compte rendu</span>
                <span className="block text-xs text-foreground/60">Éditeur riche classique (gras, listes, titres) avec insertion de tâches.</span>
              </span>
            </label>
            <label className={`flex items-start gap-2 border p-3 cursor-pointer ${fmt === "mission" ? "border-gold-dark bg-secondary/40" : "border-border"}`}>
              <input type="radio" name="fmt" checked={fmt === "mission"} onChange={() => setFmt("mission")} className="mt-1" />
              <span>
                <span className="block text-sm font-medium">Fiche de mission</span>
                <span className="block text-xs text-foreground/60">Responsable + descriptif de la mission en haut, éditeur riche et tâches comme un compte rendu.</span>
              </span>
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-border">Annuler</button>
          <button onClick={save} disabled={saving} className="px-4 py-2 text-sm bg-soft-black text-ivory disabled:opacity-50">{saving ? "…" : "Créer le dossier"}</button>
        </div>
      </div>
    </div>
  );
}

function TaskQuickModal({ weddingId, defaultPoleId, poles, members, task, onClose, onCreated }: any) {
  const isEdit = !!task;
  const [f, setF] = useState<any>({
    title: task?.title || "", assigned_to: task?.assigned_to || "", member_id: task?.member_id || "",
    due_date: task?.due_date || "", priority: task?.priority || "medium",
    status: task?.status || "todo",
    pole_id: task?.pole_id || defaultPoleId || "",
  });
  const [saving, setSaving] = useState(false);

  const onMember = (id: string) => {
    const m = members.find((x: any) => x.id === id);
    // Le pôle reste celui de la fiche : il ne dépend plus du pôle de la personne assignée.
    setF({ ...f, member_id: id, assigned_to: m ? `${m.first_name} ${m.last_name || ""}`.trim() : f.assigned_to });
  };

  const save = async () => {
    if (!f.title.trim()) { toast.error("Titre requis"); return; }
    setSaving(true);
    const payload = {
      title: f.title.trim(),
      assigned_to: f.assigned_to || null,
      member_id: f.member_id || null,
      pole_id: f.pole_id || null,
      due_date: f.due_date || null,
      priority: f.priority,
      status: f.status || "todo",
    };
    let data: any = null;
    if (isEdit) {
      const res = await supabase.from("tasks").update(payload as any).eq("id", task.id).select().single();
      if (res.error) { setSaving(false); toast.error(res.error.message); return; }
      data = res.data;
    } else {
      const res = await supabase.from("tasks").insert({ wedding_id: weddingId, ...payload } as any).select().single();
      if (res.error) { setSaving(false); toast.error(res.error.message); return; }
      data = res.data;
    }

    // Lier l'équipier à la tâche pour qu'elle apparaisse dans le tableau du pôle
    if (f.member_id) {
      await supabase.from("task_assignees").upsert(
        { task_id: data.id, member_id: f.member_id } as any,
        { onConflict: "task_id,member_id", ignoreDuplicates: true }
      );
    }

    // La tâche appartient au pôle de la FICHE, quelle que soit la personne assignée :
    // on ne la rattache jamais au pôle de l'équipier.
    if (f.pole_id) {
      await (supabase as any).from("task_poles").upsert(
        [{ task_id: data.id, pole_id: f.pole_id }],
        { onConflict: "task_id,pole_id", ignoreDuplicates: true }
      );
      // Retirer les autres rattachements héritées (ex. pôle de l'équipier assigné).
      await (supabase as any).from("task_poles").delete().eq("task_id", data.id).neq("pole_id", f.pole_id);
    }
    setSaving(false);




    // Notify the assigned member by email
    if (f.member_id && !isEdit) {
      const m = members.find((x: any) => x.id === f.member_id);
      if (m?.email) {
        supabase.functions.invoke("send-transactional-email", {
          body: {
            templateName: "task-assigned",
            recipientEmail: m.email,
            idempotencyKey: `task-cr-${data.id}-${m.id}`,
            templateData: {
              memberName: m.first_name,
              taskTitle: data.title,
              dueDate: data.due_date || "",
              priority: data.priority,
            },
          },
        }).catch(() => {});
      }
    }
    onCreated(data);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background border border-border max-w-md w-full p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="display text-xl">{isEdit ? "Modifier la tâche" : "Nouvelle tâche"}</h3>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>
        <textarea autoFocus placeholder="Que faire ? Décrivez la tâche…" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} rows={3} className="w-full px-3 py-2 border border-border bg-card resize-y min-h-[80px]" />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-foreground/60">Assigner à</label>
            <select value={f.member_id} onChange={(e) => onMember(e.target.value)} className="w-full px-3 py-2 border border-border bg-card">
              <option value="">— Personne —</option>
              {members.map((m: any) => (<option key={m.id} value={m.id}>{m.first_name} {m.last_name || ""}</option>))}
            </select>
          </div>
          <div>
            <label className="text-xs text-foreground/60">Pôle</label>
            <select value={f.pole_id} onChange={(e) => setF({ ...f, pole_id: e.target.value })} className="w-full px-3 py-2 border border-border bg-card">
              <option value="">—</option>
              {poles.map((p: any) => (<option key={p.id} value={p.id}>{p.name}</option>))}
            </select>
            {defaultPoleId && f.pole_id === defaultPoleId && (
              <p className="text-[10px] text-foreground/50 mt-1">Pôle de cette fiche : la tâche y reste rattachée quelle que soit la personne assignée.</p>
            )}
          </div>
          <div>
            <label className="text-xs text-foreground/60">Échéance</label>
            <input type="date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} className="w-full px-3 py-2 border border-border bg-card" />
          </div>
          <div>
            <label className="text-xs text-foreground/60">Priorité</label>
            <select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} className="w-full px-3 py-2 border border-border bg-card">
              <option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option>
            </select>
          </div>
          {isEdit && (
            <div>
              <label className="text-xs text-foreground/60">Statut</label>
              <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className="w-full px-3 py-2 border border-border bg-card">
                <option value="todo">À faire</option>
                <option value="in_progress">En cours</option>
                <option value="done">Terminé</option>
                <option value="late">En retard</option>
              </select>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-border">Annuler</button>
          <button onClick={save} disabled={saving} className="px-4 py-2 text-sm bg-soft-black text-ivory disabled:opacity-50">{saving ? "…" : isEdit ? "Enregistrer" : "Créer & insérer"}</button>
        </div>
      </div>
    </div>
  );
}

function AddMemberModal({ weddingId, poles, defaultPoleId, initialName, onClose, onCreated }: any) {
  const parts = String(initialName || "").trim().split(/\s+/);
  const [firstName, setFirstName] = useState(parts[0] || "");
  const [lastName, setLastName] = useState(parts.slice(1).join(" "));
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [poleId, setPoleId] = useState<string>(defaultPoleId || "");
  const [role, setRole] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!firstName.trim()) { toast.error("Prénom requis"); return; }
    setSaving(true);
    const { data, error } = await supabase.from("team_members").insert({
      wedding_id: weddingId,
      first_name: firstName.trim(),
      last_name: lastName.trim() || null,
      email: email.trim() || null,
      phone: phone.trim() || null,
      pole_id: poleId || null,
      role_label: role.trim() || null,
    }).select().single();
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    onCreated(data);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background border border-border max-w-md w-full p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="display text-xl">Ajouter à l'équipe</h3>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-foreground/60">Prénom *</label>
            <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full px-3 py-2 border border-border bg-card" />
          </div>
          <div>
            <label className="text-xs text-foreground/60">Nom</label>
            <input value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full px-3 py-2 border border-border bg-card" />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-foreground/60">Pôle</label>
            <select value={poleId} onChange={(e) => setPoleId(e.target.value)} className="w-full px-3 py-2 border border-border bg-card">
              <option value="">— Aucun —</option>
              {poles.map((p: any) => (<option key={p.id} value={p.id}>{p.name}</option>))}
            </select>
          </div>
          <div className="col-span-2">
            <label className="text-xs text-foreground/60">Rôle</label>
            <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Responsable, chorégraphe, coordinateur…" className="w-full px-3 py-2 border border-border bg-card" />
          </div>
          <div>
            <label className="text-xs text-foreground/60">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 border border-border bg-card" />
          </div>
          <div>
            <label className="text-xs text-foreground/60">Téléphone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 border border-border bg-card" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-border">Annuler</button>
          <button onClick={save} disabled={saving} className="px-4 py-2 text-sm bg-soft-black text-ivory disabled:opacity-50">{saving ? "…" : "Ajouter"}</button>
        </div>
      </div>
    </div>
  );
}
