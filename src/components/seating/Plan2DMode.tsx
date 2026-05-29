import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Plus, Trash2, Copy, Save, Square, Circle as CircleIcon,
  Type as TypeIcon, MousePointer2, Slash, RotateCw, Download,
} from "lucide-react";

interface Plan2DModeProps {
  wedding: any;
  refreshWedding: () => void;
}

type ShapeType = "rect" | "circle" | "ellipse" | "line" | "text";

interface Shape {
  id: string;
  type: ShapeType;
  x: number; y: number;
  w: number; h: number;
  rotation?: number;
  fill?: string;
  stroke?: string;
  label?: string;
  fontSize?: number;
}

const CANVAS_W = 1200;
const CANVAS_H = 800;
const GOLD = "#C9A96E";

const uid = () => Math.random().toString(36).slice(2, 10);

export default function Plan2DMode({ wedding, refreshWedding }: Plan2DModeProps) {
  const initial = useMemo<Shape[]>(() => {
    const c = wedding?.room_canvas;
    return Array.isArray(c?.shapes) ? c.shapes : [];
  }, [wedding?.id]); // eslint-disable-line

  const [shapes, setShapes] = useState<Shape[]>(initial);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<"select" | ShapeType>("select");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  // Auto-save (debounced)
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => save(), 1200);
    return () => clearTimeout(t);
  }, [shapes, dirty]); // eslint-disable-line

  const save = async () => {
    if (!wedding) return;
    setSaving(true);
    const next = { ...(wedding.room_canvas || {}), shapes };
    const { error } = await supabase.from("weddings").update({ room_canvas: next as any }).eq("id", wedding.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else { setDirty(false); refreshWedding(); }
  };

  const updateShape = (id: string, patch: Partial<Shape>) => {
    setShapes(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s));
    setDirty(true);
  };
  const addShape = (s: Omit<Shape, "id">) => {
    const id = uid();
    setShapes(prev => [...prev, { ...s, id }]);
    setSelectedId(id);
    setDirty(true);
  };
  const deleteSelected = () => {
    if (!selectedId) return;
    setShapes(prev => prev.filter(s => s.id !== selectedId));
    setSelectedId(null);
    setDirty(true);
  };
  const duplicateSelected = () => {
    const s = shapes.find(x => x.id === selectedId);
    if (!s) return;
    const copy: Shape = { ...s, id: uid(), x: s.x + 20, y: s.y + 20, label: s.label };
    setShapes(prev => [...prev, copy]);
    setSelectedId(copy.id);
    setDirty(true);
  };

  /* ---------- pointer interactions ---------- */
  const [drag, setDrag] = useState<{ id: string; offX: number; offY: number; mode: "move" | "resize" } | null>(null);

  const getSvgPoint = (e: React.PointerEvent) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const ctm = svg.getScreenCTM()!.inverse();
    return pt.matrixTransform(ctm);
  };

  const onSvgPointerDown = (e: React.PointerEvent) => {
    if (tool === "select") { setSelectedId(null); return; }
    const p = getSvgPoint(e);
    const defaults: Record<ShapeType, Omit<Shape, "id">> = {
      rect:    { type: "rect",    x: p.x - 60, y: p.y - 40, w: 120, h: 80,  fill: "#FAF7F0", stroke: GOLD, label: `T${shapes.filter(s=>s.type==="rect").length+1}` },
      square:  { type: "rect",    x: p.x - 50, y: p.y - 50, w: 100, h: 100, fill: "#FAF7F0", stroke: GOLD, label: "Carré" } as any,
      circle:  { type: "circle",  x: p.x - 50, y: p.y - 50, w: 100, h: 100, fill: "#FAF7F0", stroke: GOLD, label: `T${shapes.filter(s=>s.type==="circle").length+1}` },
      ellipse: { type: "ellipse", x: p.x - 80, y: p.y - 40, w: 160, h: 80,  fill: "#FAF7F0", stroke: GOLD, label: "Buffet" },
      line:    { type: "line",    x: p.x - 80, y: p.y,      w: 160, h: 0,   stroke: "#333" },
      text:    { type: "text",    x: p.x,      y: p.y,      w: 200, h: 28,  label: "Texte", fontSize: 18 },
    };
    addShape(defaults[tool as ShapeType]);
    setTool("select");
  };

  const onShapePointerDown = (e: React.PointerEvent, s: Shape, mode: "move" | "resize") => {
    e.stopPropagation();
    setSelectedId(s.id);
    const p = getSvgPoint(e);
    setDrag({ id: s.id, offX: p.x - s.x, offY: p.y - s.y, mode });
    (e.target as Element).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const p = getSvgPoint(e);
    const s = shapes.find(x => x.id === drag.id);
    if (!s) return;
    if (drag.mode === "move") {
      updateShape(s.id, { x: Math.round(p.x - drag.offX), y: Math.round(p.y - drag.offY) });
    } else {
      const w = Math.max(20, Math.round(p.x - s.x));
      const h = Math.max(s.type === "line" ? 0 : 20, Math.round(p.y - s.y));
      updateShape(s.id, { w, h });
    }
  };
  const onPointerUp = () => setDrag(null);

  // Keyboard: Delete, Ctrl+D, Ctrl+C/V (basic clipboard)
  const clipboardRef = useRef<Shape | null>(null);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId) { e.preventDefault(); deleteSelected(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && selectedId) { e.preventDefault(); duplicateSelected(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c" && selectedId) {
        const s = shapes.find(x => x.id === selectedId); if (s) clipboardRef.current = s;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v" && clipboardRef.current) {
        e.preventDefault();
        const s = clipboardRef.current;
        addShape({ ...s, x: s.x + 20, y: s.y + 20 });
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selectedId, shapes]); // eslint-disable-line

  const selected = shapes.find(s => s.id === selectedId) || null;

  /* ---------- Export PNG of current SVG ---------- */
  const exportPng = async () => {
    const svg = svgRef.current; if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = CANVAS_W; canvas.height = CANVAS_H;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#FAF7F0"; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(b => {
        if (!b) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(b);
        a.download = "plan-2d.png";
        a.click();
      });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="grid lg:grid-cols-[1fr_280px] gap-4 h-[calc(100vh-14rem)]">
      {/* ---------- Canvas ---------- */}
      <div className="bg-card border border-border flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-1 p-2 border-b border-border bg-secondary/30">
          <ToolBtn active={tool === "select"} onClick={() => setTool("select")} title="Sélection (V)"><MousePointer2 className="w-4 h-4" /></ToolBtn>
          <span className="w-px h-6 bg-border mx-1" />
          <ToolBtn active={tool === "rect"} onClick={() => setTool("rect")} title="Table rectangulaire"><Square className="w-4 h-4" /> <span className="text-xs">Rect.</span></ToolBtn>
          <ToolBtn active={tool === "circle"} onClick={() => setTool("circle")} title="Table ronde"><CircleIcon className="w-4 h-4" /> <span className="text-xs">Ronde</span></ToolBtn>
          <ToolBtn active={tool === "ellipse"} onClick={() => setTool("ellipse")} title="Buffet / Ovale"><CircleIcon className="w-4 h-4" /> <span className="text-xs">Ovale</span></ToolBtn>
          <ToolBtn active={tool === "line"} onClick={() => setTool("line")} title="Trait / mur"><Slash className="w-4 h-4" /></ToolBtn>
          <ToolBtn active={tool === "text"} onClick={() => setTool("text")} title="Texte"><TypeIcon className="w-4 h-4" /></ToolBtn>
          <span className="w-px h-6 bg-border mx-1" />
          <ToolBtn onClick={duplicateSelected} disabled={!selected} title="Dupliquer (Ctrl+D)"><Copy className="w-4 h-4" /></ToolBtn>
          <ToolBtn onClick={deleteSelected} disabled={!selected} title="Supprimer (Suppr)"><Trash2 className="w-4 h-4" /></ToolBtn>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-[11px] text-foreground/50">{saving ? "Enregistrement…" : dirty ? "Modifications non sauvées" : "✓ Enregistré"}</span>
            <button onClick={exportPng} className="px-2 py-1.5 border border-border text-xs flex items-center gap-1 hover:bg-secondary" title="Exporter en image">
              <Download className="w-3.5 h-3.5" /> PNG
            </button>
            <button onClick={save} className="px-3 py-1.5 bg-soft-black text-ivory text-xs flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> Sauvegarder
            </button>
          </div>
        </div>

        {/* SVG canvas */}
        <div className="flex-1 overflow-auto bg-[#1a1a1a] p-4">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
            className={`bg-[#FAF7F0] shadow-2xl mx-auto block ${tool === "select" ? "cursor-default" : "cursor-crosshair"}`}
            style={{ width: "100%", maxWidth: CANVAS_W, height: "auto" }}
            onPointerDown={onSvgPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          >
            {/* grid */}
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E8E0CC" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width={CANVAS_W} height={CANVAS_H} fill="url(#grid)" />

            {shapes.map(s => (
              <ShapeNode
                key={s.id}
                shape={s}
                selected={s.id === selectedId}
                onPointerDown={(e, mode) => onShapePointerDown(e, s, mode)}
              />
            ))}
          </svg>
        </div>

        <div className="p-2 border-t border-border text-[11px] text-foreground/60 flex flex-wrap gap-x-4 gap-y-1">
          <span><kbd className="px-1 bg-secondary border border-border">V</kbd> sélection</span>
          <span><kbd className="px-1 bg-secondary border border-border">Ctrl+C/V</kbd> copier / coller</span>
          <span><kbd className="px-1 bg-secondary border border-border">Ctrl+D</kbd> dupliquer</span>
          <span><kbd className="px-1 bg-secondary border border-border">Suppr</kbd> supprimer</span>
          <span>Glisse le coin pour redimensionner.</span>
        </div>
      </div>

      {/* ---------- Panneau de propriétés ---------- */}
      <aside className="bg-card border border-border p-4 overflow-y-auto">
        <h3 className="display text-lg mb-3">Propriétés</h3>
        {!selected ? (
          <div className="text-xs text-foreground/60 leading-relaxed">
            <p className="mb-3">Choisis un outil dans la barre du haut puis clique sur la zone pour ajouter une forme. Tu peux dupliquer, redimensionner, copier-coller comme dans Excel.</p>
            <p>Tout est sauvegardé automatiquement. Bascule ensuite sur <strong>Mode liste</strong> pour assigner tes invités, puis utilise <strong>Exporter le plan</strong> pour générer le PDF final.</p>
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <Field label="Étiquette">
              <input
                value={selected.label || ""}
                onChange={e => updateShape(selected.id, { label: e.target.value })}
                placeholder="Nom de la table…"
                className="w-full px-2 py-1.5 border border-border bg-background text-sm"
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="X"><NumInput value={selected.x} onChange={v => updateShape(selected.id, { x: v })} /></Field>
              <Field label="Y"><NumInput value={selected.y} onChange={v => updateShape(selected.id, { y: v })} /></Field>
              <Field label="Largeur"><NumInput value={selected.w} onChange={v => updateShape(selected.id, { w: v })} /></Field>
              <Field label="Hauteur"><NumInput value={selected.h} onChange={v => updateShape(selected.id, { h: v })} /></Field>
            </div>
            <Field label="Rotation (°)">
              <input type="range" min={0} max={360} value={selected.rotation || 0}
                onChange={e => updateShape(selected.id, { rotation: parseInt(e.target.value) })}
                className="w-full" />
              <div className="text-[10px] text-foreground/50 mt-1">{selected.rotation || 0}°</div>
            </Field>
            {(selected.type === "rect" || selected.type === "circle" || selected.type === "ellipse") && (
              <div className="grid grid-cols-2 gap-2">
                <Field label="Fond">
                  <input type="color" value={selected.fill || "#FAF7F0"} onChange={e => updateShape(selected.id, { fill: e.target.value })} className="w-full h-9 border border-border" />
                </Field>
                <Field label="Contour">
                  <input type="color" value={selected.stroke || GOLD} onChange={e => updateShape(selected.id, { stroke: e.target.value })} className="w-full h-9 border border-border" />
                </Field>
              </div>
            )}
            {selected.type === "text" && (
              <Field label="Taille texte">
                <NumInput value={selected.fontSize || 18} onChange={v => updateShape(selected.id, { fontSize: v })} />
              </Field>
            )}
            <div className="flex gap-2 pt-2">
              <button onClick={duplicateSelected} className="flex-1 px-2 py-2 border border-border text-xs flex items-center justify-center gap-1 hover:bg-secondary">
                <Copy className="w-3 h-3" /> Dupliquer
              </button>
              <button onClick={deleteSelected} className="flex-1 px-2 py-2 border border-destructive/40 text-destructive text-xs flex items-center justify-center gap-1 hover:bg-destructive/5">
                <Trash2 className="w-3 h-3" /> Supprimer
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

/* ============ small UI helpers ============ */
function ToolBtn({ active, disabled, onClick, title, children }: any) {
  return (
    <button
      onClick={onClick} disabled={disabled} title={title}
      className={`px-2 py-1.5 text-xs flex items-center gap-1 border ${
        active ? "bg-gold-dark text-ivory border-gold-dark" : "border-transparent hover:bg-secondary"
      } ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}>
      {children}
    </button>
  );
}
function Field({ label, children }: any) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-widest text-foreground/60 block mb-1">{label}</span>
      {children}
    </label>
  );
}
function NumInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <input type="number" value={Math.round(value)} onChange={e => onChange(parseFloat(e.target.value) || 0)}
      className="w-full px-2 py-1.5 border border-border bg-background text-sm" />
  );
}

/* ============ Shape rendering ============ */
function ShapeNode({ shape, selected, onPointerDown }: {
  shape: Shape; selected: boolean;
  onPointerDown: (e: React.PointerEvent, mode: "move" | "resize") => void;
}) {
  const transform = shape.rotation ? `rotate(${shape.rotation} ${shape.x + shape.w / 2} ${shape.y + shape.h / 2})` : undefined;
  const handleSize = 10;
  const stroke = selected ? "#C9A96E" : (shape.stroke || "#333");
  const strokeWidth = selected ? 2.5 : 1.5;

  const body = (() => {
    switch (shape.type) {
      case "rect":
        return <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h}
          fill={shape.fill || "#FAF7F0"} stroke={stroke} strokeWidth={strokeWidth} />;
      case "circle":
        return <ellipse cx={shape.x + shape.w / 2} cy={shape.y + shape.h / 2} rx={shape.w / 2} ry={shape.h / 2}
          fill={shape.fill || "#FAF7F0"} stroke={stroke} strokeWidth={strokeWidth} />;
      case "ellipse":
        return <ellipse cx={shape.x + shape.w / 2} cy={shape.y + shape.h / 2} rx={shape.w / 2} ry={shape.h / 2}
          fill={shape.fill || "#FAF7F0"} stroke={stroke} strokeWidth={strokeWidth} />;
      case "line":
        return <line x1={shape.x} y1={shape.y} x2={shape.x + shape.w} y2={shape.y + shape.h}
          stroke={stroke} strokeWidth={strokeWidth + 1} />;
      case "text":
        return null;
    }
  })();

  return (
    <g transform={transform}>
      <g onPointerDown={e => onPointerDown(e, "move")} style={{ cursor: "move" }}>
        {body}
        {shape.label && shape.type !== "text" && (
          <text x={shape.x + shape.w / 2} y={shape.y + shape.h / 2} textAnchor="middle" dominantBaseline="middle"
            fontSize={14} fontFamily="Georgia, serif" fill="#333" pointerEvents="none">
            {shape.label}
          </text>
        )}
        {shape.type === "text" && (
          <text x={shape.x} y={shape.y + (shape.fontSize || 18)} fontSize={shape.fontSize || 18} fontFamily="Georgia, serif" fill="#333">
            {shape.label || "Texte"}
          </text>
        )}
      </g>
      {selected && shape.type !== "text" && (
        <rect
          x={shape.x + shape.w - handleSize / 2}
          y={shape.y + shape.h - handleSize / 2}
          width={handleSize} height={handleSize}
          fill={GOLD} stroke="#fff" strokeWidth={1}
          style={{ cursor: "nwse-resize" }}
          onPointerDown={e => onPointerDown(e, "resize")}
        />
      )}
    </g>
  );
}
