import { useEffect, useRef, useState, useCallback } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, AlertTriangle, Save, RotateCw, LayoutGrid, Move } from "lucide-react";
import { toast } from "sonner";

const SHAPES = [
  { id: "round", label: "Ronde" },
  { id: "rect",  label: "Rectangulaire" },
  { id: "square",label: "Carrée" },
  { id: "u",     label: "En U" },
];

const ROOM_SHAPES = [
  { id: "rect",  label: "Rectangulaire" },
  { id: "square",label: "Carrée" },
  { id: "L",     label: "En L" },
  { id: "U",     label: "En U" },
];

// Visual scale: 1 meter = N pixels in the canvas
const PX_PER_METER = 28;

export default function SeatingPlan() {
  const { wedding, refresh } = useWedding();
  const [tables, setTables] = useState<any[]>([]);
  const [guests, setGuests] = useState<any[]>([]);
  const [draggedGuest, setDraggedGuest] = useState<string | null>(null);
  const [room, setRoom] = useState({ shape: "rect", width: 12, length: 16 });
  const [view, setView] = useState<"canvas" | "list">("canvas");
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);

  const load = async () => {
    if (!wedding) return;
    const [{ data: t }, { data: g }] = await Promise.all([
      supabase.from("plan_tables").select("*").eq("wedding_id", wedding.id),
      supabase.from("guests").select("*").eq("wedding_id", wedding.id).eq("rsvp_status", "yes"),
    ]);
    setTables(t || []);
    setGuests(g || []);
    setRoom({ shape: wedding.room_shape || "rect", width: wedding.room_width || 12, length: wedding.room_length || 16 });
  };
  useEffect(() => { load(); }, [wedding]);

  if (!wedding) return null;
  const unassigned = guests.filter(g => !g.table_id);

  const saveRoom = async () => {
    await supabase.from("weddings").update({ room_shape: room.shape, room_width: room.width, room_length: room.length }).eq("id", wedding.id);
    toast.success("Salle enregistrée"); refresh();
  };

  const addTable = async () => {
    const name = prompt("Nom de la table :", `Table ${tables.length + 1}`); if (!name) return;
    await supabase.from("plan_tables").insert({
      wedding_id: wedding.id, name, capacity: 8, chair_count: 8,
      position_x: 100 + (tables.length % 4) * 80, position_y: 100 + Math.floor(tables.length / 4) * 80,
      rotation: 0,
    });
    load();
  };
  const delTable = async (id: string) => {
    if (!confirm("Supprimer cette table ?")) return;
    await supabase.from("guests").update({ table_id: null, seat_number: null }).eq("table_id", id);
    await supabase.from("plan_tables").delete().eq("id", id); load();
  };
  const updateTable = async (id: string, patch: any) => { await supabase.from("plan_tables").update(patch).eq("id", id); load(); };

  // Optimistic local move (no DB write per pixel) — DB write on drag end
  const moveTableLocal = (id: string, x: number, y: number) =>
    setTables(prev => prev.map(t => t.id === id ? { ...t, position_x: Math.round(x), position_y: Math.round(y) } : t));

  const persistMove = (id: string, x: number, y: number) => {
    supabase.from("plan_tables").update({ position_x: Math.round(x), position_y: Math.round(y) }).eq("id", id);
  };

  const assignGuest = async (guestId: string, tableId: string | null) => {
    let seatNumber: number | null = null;
    if (tableId) {
      const tableGuests = guests.filter(g => g.table_id === tableId).map(g => g.seat_number || 0);
      const used = new Set(tableGuests);
      for (let i = 1; i <= 99; i++) { if (!used.has(i)) { seatNumber = i; break; } }
    }
    await supabase.from("guests").update({ table_id: tableId, seat_number: seatNumber }).eq("id", guestId); load();
  };

  const selectedTable = tables.find(t => t.id === selectedTableId) || null;

  return (
    <DashboardLayout title="Plan de table">
      {/* Room shape */}
      <div className="bg-card border border-border p-4 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">Forme de la salle</label>
          <select value={room.shape} onChange={e => setRoom({ ...room, shape: e.target.value })} className="bg-background border border-border py-2 px-3">
            {ROOM_SHAPES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">Largeur (m)</label>
          <input type="number" min={4} max={50} value={room.width} onChange={e => setRoom({ ...room, width: +e.target.value })} className="w-24 bg-background border border-border py-2 px-3" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">Longueur (m)</label>
          <input type="number" min={4} max={50} value={room.length} onChange={e => setRoom({ ...room, length: +e.target.value })} className="w-24 bg-background border border-border py-2 px-3" />
        </div>
        <button onClick={saveRoom} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><Save className="w-4 h-4" /> Enregistrer la salle</button>
        <div className="ml-auto flex items-center gap-3">
          <RoomPreview shape={room.shape} />
          <div className="text-xs text-foreground/60">{room.width}m × {room.length}m · ≈ {Math.round(room.width * room.length)} m²</div>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        <button onClick={() => setView("canvas")} className={`px-4 py-2 text-sm flex items-center gap-2 ${view==="canvas"?"bg-soft-black text-ivory":"border border-border bg-card"}`}><Move className="w-4 h-4"/> Plan interactif</button>
        <button onClick={() => setView("list")} className={`px-4 py-2 text-sm flex items-center gap-2 ${view==="list"?"bg-soft-black text-ivory":"border border-border bg-card"}`}><LayoutGrid className="w-4 h-4"/> Liste & sièges</button>
        <button onClick={addTable} className="ml-auto px-4 py-2 bg-gold-dark text-ivory text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Ajouter une table</button>
      </div>

      <div className="grid lg:grid-cols-[280px_1fr] gap-6">
        <aside className="bg-card border border-border p-4 lg:sticky lg:top-24 lg:self-start max-h-[80vh] overflow-y-auto">
          <h3 className="display text-lg mb-3">Confirmés non assignés ({unassigned.length})</h3>
          <div className="space-y-1">
            {unassigned.map(g => (
              <div key={g.id} draggable onDragStart={() => setDraggedGuest(g.id)} className="px-3 py-2 bg-secondary/40 cursor-grab text-sm flex justify-between items-center hover:bg-secondary">
                <span>{g.first_name} {g.last_name}</span>
                {(g.dietary || []).length > 0 && <span title="Régime spécial">🥗</span>}
              </div>
            ))}
            {unassigned.length === 0 && <div className="text-xs text-foreground/50">Tous les invités sont assignés.</div>}
          </div>

          {selectedTable && view === "canvas" && (
            <div className="mt-6 pt-6 border-t border-border">
              <h3 className="display text-lg mb-3">Table sélectionnée</h3>
              <input value={selectedTable.name} onChange={e => updateTable(selectedTable.id, { name: e.target.value })} className="display text-lg bg-secondary/40 border border-border w-full mb-2 px-2 py-1" />
              <label className="text-xs block mb-2">
                Forme
                <select value={selectedTable.shape} onChange={e => updateTable(selectedTable.id, { shape: e.target.value })} className="ml-2 bg-secondary/40 border border-border py-1 px-2">
                  {SHAPES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </label>
              <label className="text-xs block mb-2">
                Chaises
                <input type="number" min={1} max={20} value={selectedTable.chair_count || selectedTable.capacity} onChange={e => updateTable(selectedTable.id, { chair_count: +e.target.value, capacity: +e.target.value })} className="ml-2 w-16 bg-secondary/40 border border-border py-1 px-2" />
              </label>
              <button onClick={() => updateTable(selectedTable.id, { rotation: ((selectedTable.rotation || 0) + 15) % 360 })} className="px-3 py-1 border border-border text-xs flex items-center gap-1 mb-2"><RotateCw className="w-3 h-3" /> Pivoter +15°</button>
              <button onClick={() => delTable(selectedTable.id)} className="px-3 py-1 border border-destructive text-destructive text-xs flex items-center gap-1"><Trash2 className="w-3 h-3" /> Supprimer</button>
              <div className="text-xs text-foreground/60 mt-3">Glisse un invité du panneau ci-dessus directement sur la table.</div>
            </div>
          )}
        </aside>

        <div>
          {view === "canvas" ? (
            <RoomCanvas
              room={room}
              tables={tables}
              guests={guests}
              selectedId={selectedTableId}
              onSelect={setSelectedTableId}
              onMoveLocal={moveTableLocal}
              onMovePersist={persistMove}
              onDropGuest={(tableId) => draggedGuest && assignGuest(draggedGuest, tableId)}
            />
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {tables.map(t => {
                const tableGuests = guests.filter(g => g.table_id === t.id).sort((a,b) => (a.seat_number||0)-(b.seat_number||0));
                const full = tableGuests.length >= (t.chair_count || t.capacity);
                const veggie = tableGuests.some(g => (g.dietary || []).some((d: string) => /veg|allerg|gluten/i.test(d)));
                return (
                  <div key={t.id} onDragOver={(e) => e.preventDefault()} onDrop={() => draggedGuest && assignGuest(draggedGuest, t.id)}
                    className={`bg-card border-2 p-4 ${full ? "border-destructive" : "border-border"}`}>
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <input value={t.name} onChange={e => updateTable(t.id, { name: e.target.value })} className="display text-lg bg-transparent w-full" />
                        <select value={t.shape} onChange={e => updateTable(t.id, { shape: e.target.value })} className="text-xs bg-transparent text-foreground/60 mt-1">
                          {SHAPES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                        </select>
                      </div>
                      <div className="flex gap-2 items-center">
                        {full && <AlertTriangle className="w-4 h-4 text-destructive" />}
                        {veggie && <span title="Régime spécial">🥗</span>}
                        <button onClick={() => delTable(t.id)}><Trash2 className="w-4 h-4 text-foreground/40 hover:text-destructive" /></button>
                      </div>
                    </div>
                    <div className="text-xs text-foreground/60 mb-2">{tableGuests.length} / {t.chair_count || t.capacity} chaises</div>
                    <div className="flex gap-2 mb-3">
                      <label className="text-[10px] uppercase tracking-widest text-foreground/50">Chaises<input type="number" min={1} value={t.chair_count || t.capacity} onChange={e => updateTable(t.id, { chair_count: +e.target.value, capacity: +e.target.value })} className="ml-1 w-16 bg-secondary/40 border border-border py-1 px-2 text-foreground" /></label>
                    </div>
                    <TableShape shape={t.shape} chairs={t.chair_count || t.capacity} guests={tableGuests} />
                    <div className="mt-3 space-y-1">
                      {tableGuests.map(g => (
                        <div key={g.id} className="text-xs bg-secondary/40 px-2 py-1 flex justify-between items-center">
                          <span><span className="text-gold-dark font-medium mr-2">#{g.seat_number || "?"}</span>{g.first_name} {g.last_name?.[0]}.</span>
                          <button onClick={() => assignGuest(g.id, null)} className="text-foreground/40 hover:text-destructive"><Trash2 className="w-3 h-3" /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
              {tables.length === 0 && <div className="col-span-full text-center text-foreground/50 py-12">Aucune table — créez votre première table</div>}
            </div>
          )}

          <div className="mt-6 bg-card border border-border p-4">
            <h3 className="display text-lg mb-2">Récapitulatif</h3>
            <div className="text-sm">{tables.length} tables · {guests.filter(g => g.table_id).length} / {guests.length} invités placés · chaque invité a un numéro de chaise unique sur sa table</div>
            <button onClick={() => window.print()} className="mt-3 px-4 py-2 border border-border text-sm">Imprimer / Exporter en PDF</button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

/* -------- Interactive canvas (CAD-style room with draggable tables) -------- */

function RoomCanvas({ room, tables, guests, selectedId, onSelect, onMoveLocal, onMovePersist, onDropGuest }: any) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);

  const w = room.width * PX_PER_METER;
  const h = room.length * PX_PER_METER;

  const onPointerDownTable = (e: React.PointerEvent, t: any) => {
    e.stopPropagation();
    onSelect(t.id);
    const rect = wrapRef.current!.getBoundingClientRect();
    const px = e.clientX - rect.left - t.position_x;
    const py = e.clientY - rect.top - t.position_y;
    dragRef.current = { id: t.id, offsetX: px, offsetY: py };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const rect = wrapRef.current!.getBoundingClientRect();
    let nx = e.clientX - rect.left - dragRef.current.offsetX;
    let ny = e.clientY - rect.top - dragRef.current.offsetY;
    nx = Math.max(20, Math.min(w - 20, nx));
    ny = Math.max(20, Math.min(h - 20, ny));
    onMoveLocal(dragRef.current.id, nx, ny);
  };
  const onPointerUp = () => {
    if (!dragRef.current) return;
    const t = tables.find((x: any) => x.id === dragRef.current!.id);
    if (t) onMovePersist(t.id, t.position_x, t.position_y);
    dragRef.current = null;
  };

  const roomPath = useCallback(() => {
    if (room.shape === "L") return `M0 0 L${w*0.6} 0 L${w*0.6} ${h*0.55} L${w} ${h*0.55} L${w} ${h} L0 ${h} Z`;
    if (room.shape === "U") return `M0 0 L${w*0.3} 0 L${w*0.3} ${h*0.6} L${w*0.7} ${h*0.6} L${w*0.7} 0 L${w} 0 L${w} ${h} L0 ${h} Z`;
    return `M0 0 L${w} 0 L${w} ${h} L0 ${h} Z`;
  }, [room.shape, w, h]);

  return (
    <div className="bg-card border border-border p-4 overflow-auto">
      <div className="text-xs text-foreground/60 mb-2 flex items-center gap-2">
        <Move className="w-3 h-3" /> Glisse les tables pour les disposer dans la salle. Clique pour sélectionner et modifier.
      </div>
      <div
        ref={wrapRef}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onClick={() => onSelect(null)}
        className="relative mx-auto bg-[repeating-linear-gradient(0deg,transparent,transparent_27px,rgba(0,0,0,0.04)_27px,rgba(0,0,0,0.04)_28px),repeating-linear-gradient(90deg,transparent,transparent_27px,rgba(0,0,0,0.04)_27px,rgba(0,0,0,0.04)_28px)] touch-none select-none"
        style={{ width: w, height: h, minWidth: 400, minHeight: 300 }}
      >
        {/* Room outline (SVG, supports L/U) */}
        <svg className="absolute inset-0 pointer-events-none" width={w} height={h}>
          <path d={roomPath()} fill="rgba(201,169,110,0.06)" stroke="hsl(var(--gold-dark))" strokeWidth={2} strokeDasharray="6 4" />
          {/* Door indicator */}
          <g transform={`translate(${w/2 - 20}, ${h - 4})`}>
            <rect width={40} height={4} fill="hsl(var(--background))" />
            <text x={20} y={-4} textAnchor="middle" fontSize={10} fill="hsl(var(--foreground))" opacity={0.5}>Entrée</text>
          </g>
        </svg>

        {/* Tables */}
        {tables.map((t: any) => {
          const tableGuests = guests.filter((g: any) => g.table_id === t.id);
          const full = tableGuests.length >= (t.chair_count || t.capacity);
          const isSelected = selectedId === t.id;
          return (
            <div
              key={t.id}
              onPointerDown={(e) => onPointerDownTable(e, t)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDropGuest(t.id)}
              className={`absolute cursor-move ${isSelected ? "ring-2 ring-gold-dark" : ""}`}
              style={{
                left: t.position_x,
                top: t.position_y,
                transform: `translate(-50%, -50%) rotate(${t.rotation || 0}deg)`,
              }}
            >
              <CanvasTable shape={t.shape} chairs={t.chair_count || t.capacity} guests={tableGuests} name={t.name} full={full} />
            </div>
          );
        })}
      </div>
      <div className="mt-2 text-[11px] text-foreground/50 text-center">{room.width}m × {room.length}m · échelle 1m = {PX_PER_METER}px</div>
    </div>
  );
}

function CanvasTable({ shape, chairs, guests, name, full }: any) {
  // Diameter of the table & ring of chairs scales mildly with chair count.
  const baseSize = shape === "round" || shape === "square" ? 80 : 110;
  const size = Math.min(160, baseSize + Math.max(0, chairs - 6) * 6);
  const taken = new Map<number, any>((guests as any[]).map((g) => [g.seat_number, g]));

  if (shape === "round") {
    const r = size * 0.55;
    return (
      <div className="relative" style={{ width: size * 1.5, height: size * 1.5 }}>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 flex items-center justify-center text-[10px]"
             style={{ width: size, height: size, backgroundColor: "hsl(var(--background))", borderColor: full ? "hsl(var(--destructive))" : "hsl(var(--gold-dark))" }}>
          <div className="text-center px-1 leading-tight">
            <div className="font-medium truncate" style={{ maxWidth: size - 16 }}>{name}</div>
            <div className="opacity-60">{guests.length}/{chairs}</div>
          </div>
        </div>
        {Array.from({ length: chairs }).map((_, i) => {
          const a = (i / chairs) * 2 * Math.PI - Math.PI / 2;
          const cx = size * 0.75 + Math.cos(a) * r - 7;
          const cy = size * 0.75 + Math.sin(a) * r - 7;
          const g = taken.get(i + 1);
          return (
            <div key={i} title={g ? `${g.first_name} ${g.last_name || ""}` : `Chaise ${i + 1}`}
              className={`absolute w-3.5 h-3.5 rounded-full border ${g ? "bg-gold-dark border-gold-dark" : "bg-background border-foreground/30"}`}
              style={{ left: cx, top: cy }} />
          );
        })}
      </div>
    );
  }

  // Rectangular / square
  const tableW = shape === "square" ? size : size * 1.4;
  const tableH = size * 0.7;
  return (
    <div className="relative" style={{ width: tableW + 28, height: tableH + 28 }}>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border-2 flex items-center justify-center text-[10px]"
           style={{ width: tableW, height: tableH, backgroundColor: "hsl(var(--background))", borderColor: full ? "hsl(var(--destructive))" : "hsl(var(--gold-dark))" }}>
        <div className="text-center px-1 leading-tight">
          <div className="font-medium truncate" style={{ maxWidth: tableW - 12 }}>{name}</div>
          <div className="opacity-60">{guests.length}/{chairs}</div>
        </div>
      </div>
      {/* Chairs along top & bottom */}
      {Array.from({ length: chairs }).map((_, i) => {
        const half = Math.ceil(chairs / 2);
        const isTop = i < half;
        const idxInRow = isTop ? i : i - half;
        const cols = isTop ? half : chairs - half;
        const x = (tableW / (cols + 1)) * (idxInRow + 1) + 14 - 7;
        const y = isTop ? 0 : tableH + 14;
        const g = taken.get(i + 1);
        return (
          <div key={i} title={g ? `${g.first_name} ${g.last_name || ""}` : `Chaise ${i + 1}`}
            className={`absolute w-3.5 h-3.5 rounded-sm border ${g ? "bg-gold-dark border-gold-dark" : "bg-background border-foreground/30"}`}
            style={{ left: x, top: y }} />
        );
      })}
    </div>
  );
}

function RoomPreview({ shape }: { shape: string }) {
  const cls = "w-12 h-10 border-2 border-gold-dark";
  if (shape === "L") return <div className="relative w-12 h-10"><div className="absolute inset-y-0 left-0 w-6 border-2 border-gold-dark" /><div className="absolute bottom-0 left-0 right-0 h-5 border-2 border-gold-dark" /></div>;
  if (shape === "U") return <div className="relative w-14 h-10"><div className="absolute inset-y-0 left-0 w-3 border-2 border-gold-dark" /><div className="absolute inset-y-0 right-0 w-3 border-2 border-gold-dark" /><div className="absolute bottom-0 left-0 right-0 h-3 border-2 border-gold-dark" /></div>;
  if (shape === "square") return <div className="w-10 h-10 border-2 border-gold-dark" />;
  return <div className={cls} />;
}

function TableShape({ shape, chairs, guests }: any) {
  const seats = Array.from({ length: chairs }, (_, i) => i + 1);
  const taken = new Map<number, any>((guests as any[]).map((g) => [g.seat_number, g]));

  if (shape === "round") {
    const r = 60;
    return (
      <div className="relative mx-auto" style={{ width: 160, height: 160 }}>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border-2 border-foreground/30" />
        {seats.map(n => {
          const a = (n - 1) / chairs * 2 * Math.PI - Math.PI / 2;
          const x = 80 + Math.cos(a) * r - 10;
          const y = 80 + Math.sin(a) * r - 10;
          const g = taken.get(n);
          return <div key={n} title={g ? `${g.first_name} ${g.last_name || ''}` : `Chaise ${n}`} className={`absolute w-5 h-5 rounded-full text-[9px] flex items-center justify-center ${g ? "bg-gold-dark text-ivory" : "bg-secondary text-foreground/50"}`} style={{ left: x, top: y }}>{n}</div>;
        })}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-6 gap-1 text-[9px]">
      {seats.map(n => {
        const g = taken.get(n);
        return <div key={n} className={`w-7 h-7 flex items-center justify-center ${g ? "bg-gold-dark text-ivory" : "bg-secondary text-foreground/50"}`} title={g ? `${g.first_name} ${g.last_name || ''}` : `Chaise ${n}`}>{n}</div>;
      })}
    </div>
  );
}
