import { useRef, useState } from "react";
import { Move, Save, Square, Circle as CircleIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const CANVAS_W = 1400;
const CANVAS_H = 900;

type Props = {
  tables: any[];
  guestsByTable: Record<string, any[]>;
  onChanged: () => void;
  useCategories?: boolean;
};

/**
 * Plan 2D : disposition libre des tables (glisser-déposer dans l'espace).
 * Les positions sont stockées dans plan_tables.position_x / position_y.
 */
export default function Plan2DCanvas({ tables, guestsByTable, onChanged, useCategories = false }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<Record<string, { x: number; y: number }>>({});
  const [dragId, setDragId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const getPos = (t: any) => pos[t.id] || { x: t.position_x ?? 100, y: t.position_y ?? 100 };

  const onPointerDown = (e: React.PointerEvent, t: any) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragId(t.id);
  };

  const onPointerMove = (e: React.PointerEvent, t: any) => {
    if (dragId !== t.id || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const scale = rect.width / CANVAS_W;
    const x = Math.max(0, Math.min(CANVAS_W - 120, (e.clientX - rect.left) / scale - 60));
    const y = Math.max(0, Math.min(CANVAS_H - 100, (e.clientY - rect.top) / scale - 45));
    setPos(p => ({ ...p, [t.id]: { x: Math.round(x), y: Math.round(y) } }));
    setDirty(true);
  };

  const onPointerUp = () => setDragId(null);

  const saveAll = async () => {
    setSaving(true);
    for (const t of tables) {
      const p = pos[t.id];
      if (!p) continue;
      await supabase.from("plan_tables").update({ position_x: p.x, position_y: p.y }).eq("id", t.id);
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

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="text-xs text-foreground/60 flex items-center gap-1.5">
          <Move className="w-3.5 h-3.5" /> Glisse les tables pour les positionner dans la salle.
        </div>
        <button onClick={autoArrange} className="ml-auto px-3 py-2 border border-border bg-card text-xs">Ranger en grille</button>
        <button
          onClick={saveAll}
          disabled={!dirty || saving}
          className={`px-4 py-2 text-xs flex items-center gap-1.5 ${dirty ? "bg-gold-dark text-ivory" : "bg-secondary text-foreground/40"}`}
        >
          <Save className="w-3.5 h-3.5" /> {saving ? "Enregistrement…" : "Enregistrer la disposition"}
        </button>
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
        {tables.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-foreground/50">
            Ajoute des tables pour les disposer ici.
          </div>
        )}
      </div>
    </div>
  );
}
