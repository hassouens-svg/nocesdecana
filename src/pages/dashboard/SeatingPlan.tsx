import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, AlertTriangle, Save } from "lucide-react";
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

export default function SeatingPlan() {
  const { wedding, refresh } = useWedding();
  const [tables, setTables] = useState<any[]>([]);
  const [guests, setGuests] = useState<any[]>([]);
  const [draggedGuest, setDraggedGuest] = useState<string | null>(null);
  const [room, setRoom] = useState({ shape: "rect", width: 12, length: 16 });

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
    const name = prompt("Nom de la table :"); if (!name) return;
    await supabase.from("plan_tables").insert({ wedding_id: wedding.id, name, capacity: 8, chair_count: 8 }); load();
  };
  const delTable = async (id: string) => {
    if (!confirm("Supprimer cette table ?")) return;
    await supabase.from("guests").update({ table_id: null, seat_number: null }).eq("table_id", id);
    await supabase.from("plan_tables").delete().eq("id", id); load();
  };
  const updateTable = async (id: string, patch: any) => { await supabase.from("plan_tables").update(patch).eq("id", id); load(); };

  const assignGuest = async (guestId: string, tableId: string | null) => {
    let seatNumber: number | null = null;
    if (tableId) {
      const tableGuests = guests.filter(g => g.table_id === tableId).map(g => g.seat_number || 0);
      const used = new Set(tableGuests);
      for (let i = 1; i <= 99; i++) { if (!used.has(i)) { seatNumber = i; break; } }
    }
    await supabase.from("guests").update({ table_id: tableId, seat_number: seatNumber }).eq("id", guestId); load();
  };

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
        </aside>

        <div>
          <div className="flex justify-end mb-4"><button onClick={addTable} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Ajouter une table</button></div>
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

function RoomPreview({ shape }: { shape: string }) {
  const cls = "w-12 h-10 border-2 border-gold-dark";
  if (shape === "L") return <div className="relative w-12 h-10"><div className="absolute inset-y-0 left-0 w-6 border-2 border-gold-dark" /><div className="absolute bottom-0 left-0 right-0 h-5 border-2 border-gold-dark" /></div>;
  if (shape === "U") return <div className="relative w-14 h-10"><div className="absolute inset-y-0 left-0 w-3 border-2 border-gold-dark" /><div className="absolute inset-y-0 right-0 w-3 border-2 border-gold-dark" /><div className="absolute bottom-0 left-0 right-0 h-3 border-2 border-gold-dark" /></div>;
  if (shape === "square") return <div className="w-10 h-10 border-2 border-gold-dark" />;
  return <div className={cls} />;
}

function TableShape({ shape, chairs, guests }: any) {
  const seats = Array.from({ length: chairs }, (_, i) => i + 1);
  const taken = new Map(guests.map((g: any) => [g.seat_number, g]));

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
          return <div key={n} title={g ? `${g.first_name} ${g.last_name}` : `Chaise ${n}`} className={`absolute w-5 h-5 rounded-full text-[9px] flex items-center justify-center ${g ? "bg-gold-dark text-ivory" : "bg-secondary text-foreground/50"}`} style={{ left: x, top: y }}>{n}</div>;
        })}
      </div>
    );
  }
  // rect / square / u — show as a rectangle with chairs around
  return (
    <div className="grid grid-cols-6 gap-1 text-[9px]">
      {seats.map(n => {
        const g = taken.get(n);
        return <div key={n} className={`w-7 h-7 flex items-center justify-center ${g ? "bg-gold-dark text-ivory" : "bg-secondary text-foreground/50"}`} title={g ? `${g.first_name} ${g.last_name}` : `Chaise ${n}`}>{n}</div>;
      })}
    </div>
  );
}
