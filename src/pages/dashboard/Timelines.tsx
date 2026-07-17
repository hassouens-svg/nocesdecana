import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, Download, Mail, ChevronLeft, GripVertical, Loader2, FileText, Upload } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const LOGO_URL = "https://tvjeeorrjrngrleypzyn.supabase.co/storage/v1/object/public/gallery/brand%2Flogo-noces-de-cana-email.png";
const PALETTE = ["#C9A961", "#7A8B7A", "#B98A6E", "#6E8AB9", "#B96E9C", "#9CB96E", "#6EB9B0", "#8A8A8A"];

function durationLabel(start?: string, end?: string) {
  if (!start || !end) return "";
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return "";
  let mins = (eh * 60 + em) - (sh * 60 + sm);
  if (mins < 0) mins += 24 * 60;
  if (mins === 0) return "";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m} min`;
}
function fmtRange(start?: string, end?: string) {
  const s = (start || "").replace(":", "h");
  const e = (end || "").replace(":", "h");
  if (s && e) return `${s} – ${e}`;
  return s || e || "";
}
async function fetchImageDataUrl(url: string): Promise<string | null> {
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

export default function Timelines() {
  const { wedding } = useWedding();
  const [timelines, setTimelines] = useState<any[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadTimelines = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("wedding_timelines").select("*").eq("wedding_id", wedding.id).order("position");
    setTimelines(data || []);
  };
  useEffect(() => { loadTimelines(); }, [wedding]);

  const loadSlots = async (id: string) => {
    setLoading(true);
    const { data } = await supabase.from("timeline_slots").select("*").eq("timeline_id", id).order("position");
    setSlots(data || []);
    setLoading(false);
  };
  useEffect(() => { if (activeId) loadSlots(activeId); }, [activeId]);

  const createTimeline = async () => {
    if (!wedding) return;
    const name = prompt("Nom du déroulé (ex : Cérémonie nuptiale, Logistique…)");
    if (!name?.trim()) return;
    const color = PALETTE[timelines.length % PALETTE.length];
    const { data, error } = await supabase.from("wedding_timelines").insert({
      wedding_id: wedding.id, name: name.trim(), color, position: timelines.length, event_date: wedding.wedding_date || null,
    }).select().single();
    if (error) { toast.error("Erreur création"); return; }
    setTimelines((t) => [...t, data]);
    setActiveId(data.id);
  };

  const deleteTimeline = async (id: string) => {
    if (!confirm("Supprimer ce déroulé ?")) return;
    await supabase.from("wedding_timelines").delete().eq("id", id);
    setTimelines((t) => t.filter((x) => x.id !== id));
    if (activeId === id) setActiveId(null);
  };

  const updateTimeline = async (id: string, patch: any) => {
    setTimelines((t) => t.map((x) => x.id === id ? { ...x, ...patch } : x));
    await supabase.from("wedding_timelines").update(patch).eq("id", id);
  };

  const addSlot = async () => {
    if (!activeId) return;
    const lastEnd = slots[slots.length - 1]?.end_time || "08:00";
    const { data, error } = await supabase.from("timeline_slots").insert({
      timeline_id: activeId, position: slots.length, start_time: lastEnd, end_time: lastEnd, description: "",
    }).select().single();
    if (error) { toast.error("Erreur"); return; }
    setSlots((s) => [...s, data]);
  };
  const updateSlot = async (id: string, patch: any) => {
    setSlots((s) => s.map((x) => x.id === id ? { ...x, ...patch } : x));
    await supabase.from("timeline_slots").update(patch).eq("id", id);
  };
  const deleteSlot = async (id: string) => {
    setSlots((s) => s.filter((x) => x.id !== id));
    await supabase.from("timeline_slots").delete().eq("id", id);
  };

  const [dragId, setDragId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const importDoc = async (file: File) => {
    if (!activeId) return;
    if (file.size > 15 * 1024 * 1024) { toast.error("Fichier trop volumineux (15 Mo max)"); return; }
    setImporting(true);
    try {
      const buf = await file.arrayBuffer();
      let binary = "";
      const bytes = new Uint8Array(buf);
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)) as any);
      }
      const fileBase64 = btoa(binary);
      const { data, error } = await supabase.functions.invoke("import-timeline-doc", {
        body: { fileBase64, mime: file.type, filename: file.name },
      });
      if (error) throw error;
      const parsed = (data as any)?.slots || [];
      if (!parsed.length) { toast.warning("Aucun créneau détecté dans le document"); return; }
      const startPos = slots.length;
      const rows = parsed.map((s: any, i: number) => ({
        timeline_id: activeId,
        position: startPos + i,
        start_time: s.start_time || "08:00",
        end_time: s.end_time || s.start_time || "08:00",
        description: s.description || "",
        in_charge: s.in_charge || "",
        location: s.location || "",
        comment: s.comment || "",
      }));
      const { data: inserted, error: insErr } = await supabase.from("timeline_slots").insert(rows).select();
      if (insErr) throw insErr;
      setSlots((s) => [...s, ...(inserted || [])]);
      toast.success(`${parsed.length} créneau(x) importés — modifiez librement`);
    } catch (e: any) {
      toast.error("Import impossible : " + (e?.message || ""));
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onDropOn = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    setSlots((s) => {
      const from = s.findIndex((x) => x.id === dragId);
      const to = s.findIndex((x) => x.id === targetId);
      if (from < 0 || to < 0) return s;
      const next = [...s];
      const [m] = next.splice(from, 1);
      next.splice(to, 0, m);
      return next.map((x, i) => ({ ...x, position: i }));
    });
    setDragId(null);
  };

  const saveAll = async () => {
    if (!activeId) return;
    setSaving(true);
    try {
      const results = await Promise.all(slots.map((s, i) => supabase.from("timeline_slots").update({
        position: i,
        start_time: s.start_time,
        end_time: s.end_time,
        description: s.description,
        in_charge: s.in_charge,
        location: s.location,
        comment: s.comment,
        color: s.color,
      }).eq("id", s.id)));
      const err = results.find((r: any) => r.error);
      if (err?.error) throw err.error;
      toast.success("Enregistré");
    } catch (e: any) {
      toast.error("Erreur d'enregistrement : " + (e?.message || ""));
    } finally { setSaving(false); }
  };

  const activeTimeline = timelines.find((t) => t.id === activeId);

  const buildPdf = async (): Promise<{ blob: Blob; filename: string } | null> => {
    if (!wedding || !activeTimeline) return null;
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const W = 210;
    const M = 14;
    const accent = activeTimeline.color || "#C9A961";

    // Header bar
    pdf.setFillColor(26, 26, 26);
    pdf.rect(0, 0, W, 38, "F");

    const logo = await fetchImageDataUrl(LOGO_URL);
    if (logo) {
      try { pdf.addImage(logo, "PNG", M, 6, 26, 26); } catch {}
    }

    if (wedding.couple_photo_url) {
      const photo = await fetchImageDataUrl(wedding.couple_photo_url);
      if (photo) { try { pdf.addImage(photo, "JPEG", W - M - 26, 6, 26, 26, undefined, "FAST"); } catch {} }
    }

    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.text("NOCES DE CANA", W / 2, 14, { align: "center" });
    pdf.setFontSize(16);
    pdf.setFont("helvetica", "bold");
    pdf.text(`${wedding.partner1_name} & ${wedding.partner2_name}`, W / 2, 22, { align: "center" });
    pdf.setFontSize(9);
    pdf.setFont("helvetica", "normal");
    const dateLabel = activeTimeline.event_date
      ? format(parseISO(activeTimeline.event_date), "EEEE d MMMM yyyy", { locale: fr }).toUpperCase()
      : wedding.wedding_date ? format(parseISO(wedding.wedding_date), "EEEE d MMMM yyyy", { locale: fr }).toUpperCase() : "";
    if (dateLabel) pdf.text(dateLabel, W / 2, 30, { align: "center" });

    // Title block
    pdf.setTextColor(26, 26, 26);
    pdf.setFontSize(15);
    pdf.setFont("helvetica", "bold");
    pdf.text(activeTimeline.name.toUpperCase(), W / 2, 50, { align: "center" });
    pdf.setDrawColor(accent);
    pdf.setLineWidth(0.6);
    pdf.line(W / 2 - 20, 53, W / 2 + 20, 53);

    autoTable(pdf, {
      startY: 60,
      head: [["Horaires", "Durée", "Description", "En charge", "Lieu", "Commentaire"]],
      body: slots.map((s) => [
        fmtRange(s.start_time, s.end_time),
        durationLabel(s.start_time, s.end_time),
        s.description || "",
        s.in_charge || "",
        s.location || "",
        s.comment || "",
      ]),
      styles: { fontSize: 9, cellPadding: 2.5, lineColor: [220, 220, 220], lineWidth: 0.2, valign: "middle" },
      headStyles: { fillColor: [26, 26, 26], textColor: 255, fontStyle: "bold", halign: "center" },
      alternateRowStyles: { fillColor: [250, 247, 242] },
      columnStyles: {
        0: { cellWidth: 25, halign: "center", fontStyle: "bold" },
        1: { cellWidth: 16, halign: "center" },
        2: { cellWidth: 55 },
        3: { cellWidth: 30 },
        4: { cellWidth: 28 },
        5: { cellWidth: "auto" as any },
      },
      didParseCell: (data) => {
        if (data.section === "body" && data.column.index === 0) {
          const row = slots[data.row.index];
          if (row?.color) {
            data.cell.styles.fillColor = row.color as any;
            data.cell.styles.textColor = 255 as any;
          }
        }
      },
      margin: { left: M, right: M },
    });

    pdf.setFontSize(8);
    pdf.setTextColor(140);
    pdf.text("Généré avec Noces de Cana — nocesdecana.app", W / 2, 290, { align: "center" });

    const blob = pdf.output("blob");
    const filename = `derouler-${activeTimeline.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;
    return { blob, filename };
  };

  const downloadPdf = async () => {
    const r = await buildPdf();
    if (!r) return;
    const url = URL.createObjectURL(r.blob);
    const a = document.createElement("a"); a.href = url; a.download = r.filename; a.click();
    URL.revokeObjectURL(url);
  };

  const exportAndEmail = async () => {
    if (!wedding || !activeTimeline) return;
    setExporting(true);
    try {
      const r = await buildPdf();
      if (!r) { setExporting(false); return; }
      const path = `timelines/${wedding.id}/${activeTimeline.id}-${Date.now()}.pdf`;
      const { error: upErr } = await supabase.storage.from("gallery").upload(path, r.blob, { contentType: "application/pdf", upsert: true });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("gallery").getPublicUrl(path);
      const pdfUrl = pub.publicUrl;
      // also trigger client download
      const url = URL.createObjectURL(r.blob);
      const a = document.createElement("a"); a.href = url; a.download = r.filename; a.click();
      URL.revokeObjectURL(url);

      const { data, error } = await supabase.functions.invoke("send-timeline-export", {
        body: {
          weddingId: wedding.id,
          timelineId: activeTimeline.id,
          timelineName: activeTimeline.name,
          eventDate: activeTimeline.event_date ? format(parseISO(activeTimeline.event_date), "d MMMM yyyy", { locale: fr }) : "",
          pdfUrl,
        },
      });
      if (error) throw error;
      const sent = (data as any)?.sent ?? 0;
      const failed = (data as any)?.failed ?? 0;
      if (sent === 0) toast.warning("Aucun membre d'équipe avec email — PDF téléchargé uniquement");
      else toast.success(`PDF envoyé à ${sent} membre(s)${failed ? ` (${failed} échec(s))` : ""}`);
    } catch (e: any) {
      toast.error("Erreur export : " + (e?.message || ""));
    } finally { setExporting(false); }
  };

  // ====== Render ======
  if (activeId && activeTimeline) {
    return (
      <DashboardLayout title="Déroulé Jour J">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <button onClick={() => setActiveId(null)} className="flex items-center gap-2 text-sm text-foreground/70 hover:text-foreground">
              <ChevronLeft className="w-4 h-4" /> Tous les déroulés
            </button>
            <div className="flex gap-2 flex-wrap">
              <input ref={fileRef} type="file" accept=".pdf,.doc,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importDoc(f); }} />
              <button onClick={() => fileRef.current?.click()} disabled={importing} className="flex items-center gap-2 px-4 py-2 border border-border text-sm hover:bg-secondary disabled:opacity-50">
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                Importer PDF / Word
              </button>
              <button onClick={saveAll} disabled={saving} className="flex items-center gap-2 px-4 py-2 border border-border text-sm hover:bg-secondary disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                Enregistrer
              </button>
              <button onClick={downloadPdf} className="flex items-center gap-2 px-4 py-2 border border-border text-sm hover:bg-secondary">
                <Download className="w-4 h-4" /> Télécharger PDF
              </button>
              <button onClick={exportAndEmail} disabled={exporting} className="flex items-center gap-2 px-4 py-2 bg-soft-black text-ivory text-sm hover:bg-gradient-gold hover:text-soft-black transition-all disabled:opacity-50">
                {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                Exporter & envoyer aux équipes
              </button>
            </div>
          </div>

          <div className="bg-card border border-border p-5">
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-foreground/50">Nom du déroulé</label>
                <input value={activeTimeline.name} onChange={(e) => updateTimeline(activeTimeline.id, { name: e.target.value })} className="w-full mt-1 px-3 py-2 border border-border bg-background text-lg" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-foreground/50">Date</label>
                <input type="date" value={activeTimeline.event_date || ""} onChange={(e) => updateTimeline(activeTimeline.id, { event_date: e.target.value || null })} className="w-full mt-1 px-3 py-2 border border-border bg-background" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-foreground/50">Couleur accent</label>
                <div className="flex gap-2 mt-2 flex-wrap">
                  {PALETTE.map((c) => (
                    <button key={c} onClick={() => updateTimeline(activeTimeline.id, { color: c })} className={`w-7 h-7 rounded-full border-2 ${activeTimeline.color === c ? "border-foreground" : "border-transparent"}`} style={{ background: c }} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin" /></div>
          ) : (
            <div className="bg-card border border-border overflow-x-auto">
              <table className="w-full text-sm min-w-[900px]">
                <thead className="bg-soft-black text-ivory">
                  <tr>
                    <th className="px-2 py-3"></th>
                    <th className="px-2 py-3 text-left">Début</th>
                    <th className="px-2 py-3 text-left">Fin</th>
                    <th className="px-2 py-3 text-left">Durée</th>
                    <th className="px-2 py-3 text-left">Description</th>
                    <th className="px-2 py-3 text-left">En charge</th>
                    <th className="px-2 py-3 text-left">Lieu</th>
                    <th className="px-2 py-3 text-left">Commentaire</th>
                    <th className="px-2 py-3 text-left">Couleur</th>
                    <th className="px-2 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {slots.map((s) => (
                    <tr
                      key={s.id}
                      className={`border-t border-border ${dragId === s.id ? "opacity-40" : ""}`}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => onDropOn(s.id)}
                    >
                      <td
                        className="px-2 text-foreground/40 cursor-grab active:cursor-grabbing"
                        draggable
                        onDragStart={() => setDragId(s.id)}
                        onDragEnd={() => setDragId(null)}
                        title="Glisser pour réorganiser"
                      ><GripVertical className="w-4 h-4" /></td>
                      <td className="px-2 py-1"><input type="time" value={s.start_time || ""} onChange={(e) => updateSlot(s.id, { start_time: e.target.value })} className="px-2 py-1.5 border border-border bg-background w-28" /></td>
                      <td className="px-2 py-1"><input type="time" value={s.end_time || ""} onChange={(e) => updateSlot(s.id, { end_time: e.target.value })} className="px-2 py-1.5 border border-border bg-background w-28" /></td>
                      <td className="px-2 py-1 text-foreground/70 whitespace-nowrap">{durationLabel(s.start_time, s.end_time)}</td>
                      <td className="px-2 py-1"><input value={s.description || ""} onChange={(e) => updateSlot(s.id, { description: e.target.value })} placeholder="Étape" className="px-2 py-1.5 border border-border bg-background w-full min-w-[180px]" /></td>
                      <td className="px-2 py-1"><input value={s.in_charge || ""} onChange={(e) => updateSlot(s.id, { in_charge: e.target.value })} placeholder="Nom" className="px-2 py-1.5 border border-border bg-background w-full min-w-[120px]" /></td>
                      <td className="px-2 py-1"><input value={s.location || ""} onChange={(e) => updateSlot(s.id, { location: e.target.value })} placeholder="Lieu" className="px-2 py-1.5 border border-border bg-background w-full min-w-[120px]" /></td>
                      <td className="px-2 py-1"><input value={s.comment || ""} onChange={(e) => updateSlot(s.id, { comment: e.target.value })} placeholder="" className="px-2 py-1.5 border border-border bg-background w-full min-w-[140px]" /></td>
                      <td className="px-2 py-1">
                        <div className="flex gap-1">
                          <button onClick={() => updateSlot(s.id, { color: null })} className={`w-5 h-5 rounded-full border ${!s.color ? "border-foreground" : "border-border"}`} style={{ background: "#fff" }} />
                          {["#7F1D1D", "#1E3A8A", "#065F46", "#9333EA", "#C2410C", "#0E7490"].map((c) => (
                            <button key={c} onClick={() => updateSlot(s.id, { color: c })} className={`w-5 h-5 rounded-full border-2 ${s.color === c ? "border-foreground" : "border-transparent"}`} style={{ background: c }} />
                          ))}
                        </div>
                      </td>
                      <td className="px-2"><button onClick={() => deleteSlot(s.id)} className="text-foreground/40 hover:text-destructive"><Trash2 className="w-4 h-4" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="p-3 border-t border-border">
                <button onClick={addSlot} className="flex items-center gap-2 text-sm text-foreground/70 hover:text-foreground"><Plus className="w-4 h-4" /> Ajouter un créneau</button>
              </div>
            </div>
          )}

          <p className="text-xs text-foreground/50">Astuce : la durée se calcule automatiquement à partir de l'heure de début et de fin. À l'export, le PDF est envoyé par email à tous les membres de toutes vos équipes ayant une adresse email.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Déroulé Jour J">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-foreground/70 max-w-2xl">Créez autant de déroulés que nécessaire (cérémonie, logistique, vin d'honneur…). Exportez en PDF élégant et envoyez d'un clic à toutes vos équipes.</p>
          <button onClick={createTimeline} className="flex items-center gap-2 px-4 py-2 bg-soft-black text-ivory text-sm hover:bg-gradient-gold hover:text-soft-black transition-all">
            <Plus className="w-4 h-4" /> Nouveau déroulé
          </button>
        </div>

        {timelines.length === 0 ? (
          <div className="bg-card border border-border p-12 text-center">
            <FileText className="w-10 h-10 mx-auto text-foreground/30 mb-3" />
            <div className="text-foreground/60">Aucun déroulé pour l'instant.</div>
            <button onClick={createTimeline} className="mt-4 px-4 py-2 bg-soft-black text-ivory text-sm">Créer le premier</button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {timelines.map((t) => (
              <div key={t.id} className="bg-card border border-border p-5 hover:shadow-md transition-shadow group">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded flex items-center justify-center text-white" style={{ background: t.color }}>
                    <FileText className="w-5 h-5" />
                  </div>
                  <button onClick={() => deleteTimeline(t.id)} className="opacity-0 group-hover:opacity-100 text-foreground/40 hover:text-destructive transition-opacity"><Trash2 className="w-4 h-4" /></button>
                </div>
                <button onClick={() => setActiveId(t.id)} className="text-left w-full">
                  <h3 className="display text-lg mb-1">{t.name}</h3>
                  {t.event_date && <div className="text-xs text-foreground/60">{format(parseISO(t.event_date), "d MMMM yyyy", { locale: fr })}</div>}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
