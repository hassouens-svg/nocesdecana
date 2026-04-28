import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

const SHAPES = [
  { id: "round", label: "Ronde", cls: "rounded-full" },
  { id: "rect", label: "Rectangulaire", cls: "rounded" },
  { id: "square", label: "Carrée", cls: "" },
  { id: "u", label: "En U", cls: "rounded-t-full" },
];

export default function SeatingPlan() {
  const { wedding } = useWedding();
  const [tables, setTables] = useState<any[]>([]);
  const [guests, setGuests] = useState<any[]>([]);
  const [draggedGuest, setDraggedGuest] = useState<string | null>(null);

  const load = async () => {
    if (!wedding) return;
    const [{ data: t }, { data: g }] = await Promise.all([
      supabase.from("plan_tables").select("*").eq("wedding_id", wedding.id),
      supabase.from("guests").select("*").eq("wedding_id", wedding.id).eq("rsvp_status", "yes"),
    ]);
    setTables(t || []);
    setGuests(g || []);
  };
  useEffect(() => { load(); }, [wedding]);

  if (!wedding) return null;
  const unassigned = guests.filter(g => !g.table_id);

  const addTable = async () => {
    const name = prompt("Nom de la table :"); if (!name) return;
    await supabase.from("plan_tables").insert({ wedding_id: wedding.id, name, capacity: 8 }); load();
  };
  const delTable = async (id: string) => {
    if (!confirm("Supprimer cette table ?")) return;
    await supabase.from("guests").update({ table_id: null }).eq("table_id", id);
    await supabase.from("plan_tables").delete().eq("id", id); load();
  };
  const updateTable = async (id: string, patch: any) => { await supabase.from("plan_tables").update(patch).eq("id", id); load(); };
  const assignGuest = async (guestId: string, tableId: string | null) => {
    await supabase.from("guests").update({ table_id: tableId }).eq("id", guestId); load();
  };

  return (
    <DashboardLayout title="Plan de table">
      <div className="grid lg:grid-cols-[280px_1fr] gap-6">
        <aside className="bg-card border border-border p-4 lg:sticky lg:top-24 lg:self-start max-h-[80vh] overflow-y-auto">
          <h3 className="display text-lg mb-3">Invités confirmés non assignés ({unassigned.length})</h3>
          <div className="space-y-1">
            {unassigned.map(g => (
              <div key={g.id} draggable onDragStart={() => setDraggedGuest(g.id)} className="px-3 py-2 bg-secondary/40 cursor-grab text-sm flex justify-between items-center hover:bg-secondary">
                <span>{g.first_name} {g.last_name}</span>
                {(g.dietary || []).length > 0 && <span title="Régime spécial" className="text-xs">🥗</span>}
              </div>
            ))}
            {unassigned.length === 0 && <div className="text-xs text-foreground/50">Tous les invités sont assignés.</div>}
          </div>
        </aside>

        <div>
          <div className="flex justify-end mb-4"><button onClick={addTable} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Ajouter une table</button></div>
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {tables.map(t => {
              const tableGuests = guests.filter(g => g.table_id === t.id);
              const full = tableGuests.length >= t.capacity;
              const veggie = tableGuests.some(g => (g.dietary || []).some((d: string) => /veg|allerg|gluten/i.test(d)));
              return (
                <div key={t.id} onDragOver={(e) => e.preventDefault()} onDrop={() => draggedGuest && assignGuest(draggedGuest, t.id)}
                  className={`bg-card border-2 p-4 ${full ? "border-destructive" : "border-border"}`}>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <input value={t.name} onChange={e => updateTable(t.id, { name: e.target.value })} className="display text-lg bg-transparent w-full" />
                      <select value={t.shape} onChange={e => updateTable(t.id, { shape: e.target.value })} className="text-xs bg-transparent text-foreground/60 mt-1">
                        {SHAPES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                      </select>
                    </div>
                    <div className="flex gap-2 items-center">
                      {full && <AlertTriangle className="w-4 h-4 text-destructive" />}
                      {veggie && <span title="Régime spécial à vérifier" className="text-orange-500">🥗</span>}
                      <button onClick={() => delTable(t.id)}><Trash2 className="w-4 h-4 text-foreground/40 hover:text-destructive" /></button>
                    </div>
                  </div>
                  <div className="text-xs text-foreground/60 mb-2">{tableGuests.length} / {t.capacity} places</div>
                  <input type="number" value={t.capacity} min={1} onChange={e => updateTable(t.id, { capacity: +e.target.value })} className="text-xs bg-secondary/40 border border-border py-1 px-2 w-20 mb-3" />
                  <div className={`min-h-[100px] p-3 ${SHAPES.find(s => s.id === t.shape)?.cls || ""} bg-secondary/40 space-y-1`}>
                    {tableGuests.map(g => (
                      <div key={g.id} className="text-xs bg-card px-2 py-1 flex justify-between items-center">
                        <span>{g.first_name} {g.last_name?.[0]}.</span>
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
            <div className="text-sm">{tables.length} tables · {guests.filter(g => g.table_id).length} / {guests.length} invités placés</div>
            <button onClick={() => window.print()} className="mt-3 px-4 py-2 border border-border text-sm">Imprimer / Exporter en PDF</button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
