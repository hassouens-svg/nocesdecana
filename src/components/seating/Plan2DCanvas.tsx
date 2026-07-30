import { useEffect, useRef, useState } from "react";
import { Move, Save, Square, Circle as CircleIcon, Plus, Trash2, FileDown, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const CANVAS_W = 1400;
const CANVAS_H = 900;

type Decor = {
  id: string;
  shape: "rect" | "square" | "round";
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  color: string;
};

type Props = {
  tables: any[];
  guestsByTable: Record<string, any[]>;
  onChanged: () => void;
  useCategories?: boolean;
  weddingId?: string;
  weddingName?: string;
  initialDecor?: Decor[];
};

/**
 * Plan 2D : disposition libre des tables (glisser-déposer dans l'espace),
 * formes libres (piste de danse, scène, buffet…) et export PDF.
 */
export default function Plan2DCanvas({
  tables,
  guestsByTable,
  onChanged,
  useCategories = false,
  weddingId,
  weddingName = "Plan de salle",
  initialDecor = [],
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<Record<string, { x: number; y: number }>>({});
  const [dragId, setDragId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [decor, setDecor] = useState<Decor[]>(initialDecor);
  const [activeDecor, setActiveDecor] = useState<{ id: string; mode: "move" | "resize" } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => { setDecor(initialDecor); }, [JSON.stringify(initialDecor)]);

  const getPos = (t: any) => pos[t.id] || { x: t.position_x ?? 100, y: t.position_y ?? 100 };

  const toCanvas = (clientX: number, clientY: number) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    const scale = rect.width / CANVAS_W;
    return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale };
  };

  const onPointerDown = (e: React.PointerEvent, t: any) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragId(t.id);
  };

  const onPointerMove = (e: React.PointerEvent, t: any) => {
    if (dragId !== t.id || !wrapRef.current) return;
    const c = toCanvas(e.clientX, e.clientY);
    const x = Math.max(0, Math.min(CANVAS_W - 120, c.x - 60));
    const y = Math.max(0, Math.min(CANVAS_H - 100, c.y - 45));
    setPos(p => ({ ...p, [t.id]: { x: Math.round(x), y: Math.round(y) } }));
    setDirty(true);
  };

  const onPointerUp = () => setDragId(null);

  /* ---------- formes libres ---------- */
  const addDecor = (shape: Decor["shape"]) => {
    const d: Decor = {
      id: crypto.randomUUID(),
      shape,
      x: 500,
      y: 380,
      w: shape === "rect" ? 260 : 160,
      h: 160,
      label: shape === "round" ? "Espace" : "Piste de danse",
      color: "#8A8A8A",
    };
    setDecor(prev => [...prev, d]);
    setDirty(true);
    setEditingId(d.id);
  };

  const updateDecor = (id: string, patch: Partial<Decor>) => {
    setDecor(prev => prev.map(d => (d.id === id ? { ...d, ...patch } : d)));
    setDirty(true);
  };

  const removeDecor = (id: string) => {
    setDecor(prev => prev.filter(d => d.id !== id));
    setDirty(true);
  };

  const onDecorPointerDown = (e: React.PointerEvent, d: Decor, mode: "move" | "resize") => {
    if (editingId === d.id && mode === "move") return;
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setActiveDecor({ id: d.id, mode });
  };

  const onDecorPointerMove = (e: React.PointerEvent, d: Decor) => {
    if (!activeDecor || activeDecor.id !== d.id || !wrapRef.current) return;
    const c = toCanvas(e.clientX, e.clientY);
    if (activeDecor.mode === "move") {
      updateDecor(d.id, {
        x: Math.round(Math.max(0, Math.min(CANVAS_W - d.w, c.x - d.w / 2))),
        y: Math.round(Math.max(0, Math.min(CANVAS_H - d.h, c.y - d.h / 2))),
      });
    } else {
      updateDecor(d.id, {
        w: Math.round(Math.max(60, Math.min(CANVAS_W - d.x, c.x - d.x))),
        h: Math.round(Math.max(50, Math.min(CANVAS_H - d.y, c.y - d.y))),
      });
    }
  };

  const saveAll = async () => {
    setSaving(true);
    for (const t of tables) {
      const p = pos[t.id];
      if (!p) continue;
      await supabase.from("plan_tables").update({ position_x: p.x, position_y: p.y }).eq("id", t.id);
    }
    if (weddingId) {
      await supabase.from("weddings").update({ room_canvas: { decor } as any }).eq("id", weddingId);
    }
    setSaving(false);
    setDirty(false);
    toast.success("Disposition enregistrée");
    onChanged();
  };

  const setShape = async (t: any, shape: string) => {
    await supabase.from("plan_tables").update({ shape }).eq("id", t.id);
    onChanged();
  };

  const autoArrange = () => {
    const perRow = Math.ceil(Math.sqrt(tables.length)) || 1;
    const next: Record<string, { x: number; y: number }> = {};
    tables.forEach((t, i) => {
      next[t.id] = { x: 60 + (i % perRow) * 200, y: 60 + Math.floor(i / perRow) * 170 };
    });
    setPos(next);
    setDirty(true);
  };

  const exportPdf = async () => {
    if (!wrapRef.current) return;
    setExporting(true);
    try {
      setEditingId(null);
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(wrapRef.current, { backgroundColor: "#ffffff", scale: 2 });
      const img = canvas.toDataURL("image/jpeg", 0.92);
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const pw = pdf.internal.pageSize.getWidth();
      const ph = pdf.internal.pageSize.getHeight();
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(14);
      pdf.text(weddingName, pw / 2, 14, { align: "center" });
      pdf.setFontSize(9);
      pdf.setTextColor(120);
      pdf.text("Disposition de la salle", pw / 2, 20, { align: "center" });
      const maxW = pw - 20;
      const maxH = ph - 32;
      const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
      const w = canvas.width * ratio;
      const h = canvas.height * ratio;
      pdf.addImage(img, "JPEG", (pw - w) / 2, 26, w, h);
      pdf.save(`disposition-salle.pdf`);
    } catch (e) {
      toast.error("Export impossible");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="text-xs text-foreground/60 flex items-center gap-1.5">
          <Move className="w-3.5 h-3.5" /> Glisse les tables et les formes pour les positionner dans la salle.
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button onClick={() => addDecor("rect")} className="px-3 py-2 border border-border bg-card text-xs flex items-center gap-1"><Plus className="w-3 h-3" /> Rectangle</button>
          <button onClick={() => addDecor("square")} className="px-3 py-2 border border-border bg-card text-xs flex items-center gap-1"><Plus className="w-3 h-3" /> Carré</button>
          <button onClick={() => addDecor("round")} className="px-3 py-2 border border-border bg-card text-xs flex items-center gap-1"><Plus className="w-3 h-3" /> Rond</button>
          <button onClick={autoArrange} className="px-3 py-2 border border-border bg-card text-xs">Ranger en grille</button>
          <button onClick={exportPdf} disabled={exporting} className="px-3 py-2 border border-border bg-card text-xs flex items-center gap-1.5">
            {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />} Exporter en PDF
          </button>
          <button
            onClick={saveAll}
            disabled={!dirty || saving}
            className={`px-4 py-2 text-xs flex items-center gap-1.5 ${dirty ? "bg-gold-dark text-ivory" : "bg-secondary text-foreground/40"}`}
          >
            <Save className="w-3.5 h-3.5" /> {saving ? "Enregistrement…" : "Enregistrer la disposition"}
          </button>
        </div>
      </div>

      <div
        ref={wrapRef}
        className="relative w-full border border-border bg-[hsl(var(--secondary))]/30 overflow-hidden"
        style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}` }}
      >
        {/* grille */}
        <div
          className="absolute inset-0 opacity-40 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, hsl(var(--border)) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--border)) 1px, transparent 1px)",
            backgroundSize: "5% 7.7%",
          }}
        />

        {/* formes libres */}
        {decor.map(d => (
          <div
            key={d.id}
            onPointerDown={e => onDecorPointerDown(e, d, "move")}
            onPointerMove={e => onDecorPointerMove(e, d)}
            onPointerUp={() => setActiveDecor(null)}
            onDoubleClick={() => setEditingId(d.id)}
            className="absolute select-none touch-none cursor-grab active:cursor-grabbing group z-[5]"
            style={{
              left: `${(d.x / CANVAS_W) * 100}%`,
              top: `${(d.y / CANVAS_H) * 100}%`,
              width: `${(d.w / CANVAS_W) * 100}%`,
              height: `${(d.h / CANVAS_H) * 100}%`,
              background: `${d.color}14`,
              border: `2px dashed ${d.color}`,
              borderRadius: d.shape === "round" ? "50%" : "6px",
            }}
          >
            {editingId === d.id ? (
              <input
                autoFocus
                value={d.label}
                onChange={e => updateDecor(d.id, { label: e.target.value })}
                onBlur={() => setEditingId(null)}
                onKeyDown={e => { if (e.key === "Enter") setEditingId(null); }}
                onPointerDown={e => e.stopPropagation()}
                className="w-full h-full bg-transparent text-center text-[11px] md:text-sm outline-none px-2"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-center px-2 pointer-events-none">
                <span className="text-[10px] md:text-sm uppercase tracking-wider" style={{ color: d.color }}>{d.label}</span>
              </div>
            )}
            {/* poignée de redimensionnement */}
            <div
              onPointerDown={e => onDecorPointerDown(e, d, "resize")}
              onPointerMove={e => onDecorPointerMove(e, d)}
              onPointerUp={() => setActiveDecor(null)}
              title="Redimensionner"
              className="absolute -bottom-1.5 -right-1.5 w-4 h-4 bg-card border border-foreground/40 rounded-sm cursor-nwse-resize touch-none"
            />
            <button
              onPointerDown={e => e.stopPropagation()}
              onClick={() => removeDecor(d.id)}
              title="Supprimer"
              className="absolute -top-2 -left-2 bg-card border border-border rounded-full p-1 opacity-0 group-hover:opacity-100"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}

        <div className="absolute inset-0" style={{ containerType: "size" as any }}>
          {tables.map(t => {
            const p = getPos(t);
            const occ = (guestsByTable[t.id] || []).length;
            const cap = t.capacity ?? 999;
            const color = (useCategories && t.group_color) || "#C9A96E";
            return (
              <div
                key={t.id}
                onPointerDown={e => onPointerDown(e, t)}
                onPointerMove={e => onPointerMove(e, t)}
                onPointerUp={onPointerUp}
                className={`absolute select-none touch-none cursor-grab active:cursor-grabbing shadow-sm ${dragId === t.id ? "z-20 ring-2 ring-gold-dark" : "z-10"}`}
                style={{
                  left: `${(p.x / CANVAS_W) * 100}%`,
                  top: `${(p.y / CANVAS_H) * 100}%`,
                  width: `${(140 / CANVAS_W) * 100}%`,
                  height: `${(100 / CANVAS_H) * 100}%`,
                  background: `${color}22`,
                  border: `2px solid ${color}`,
                  borderRadius: t.shape === "round" ? "50%" : "4px",
                }}
              >
                <div className="w-full h-full flex flex-col items-center justify-center text-center px-1 pointer-events-none">
                  <div className="text-[11px] md:text-sm font-medium truncate max-w-full">{t.name}</div>
                  <div className="text-[9px] md:text-[11px] text-foreground/60">{occ}/{cap === 999 ? "∞" : cap}</div>
                  {useCategories && t.group_name && (
                    <div className="text-[8px] md:text-[10px] uppercase tracking-wider" style={{ color }}>{t.group_name}</div>
                  )}
                </div>
                <button
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setShape(t, t.shape === "round" ? "rect" : "round")}
                  title="Changer la forme"
                  className="absolute -top-2 -right-2 bg-card border border-border rounded-full p-1"
                >
                  {t.shape === "round" ? <Square className="w-3 h-3" /> : <CircleIcon className="w-3 h-3" />}
                </button>
              </div>
            );
          })}
        </div>
        {tables.length === 0 && decor.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-foreground/50">
            Ajoute des tables ou des formes pour les disposer ici.
          </div>
        )}
      </div>
      <p className="text-[11px] text-foreground/50 mt-2">
        Double-clique une forme pour écrire dedans (ex. « Piste de danse »), glisse le petit carré en bas à droite pour la redimensionner.
      </p>
    </div>
  );
}
