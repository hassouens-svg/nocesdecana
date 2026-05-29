import { useEffect, useMemo, useState, lazy, Suspense } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, AlertTriangle, Users, Search, Wand2, X, Printer, QrCode, Copy, List, Box, Loader2, LayoutGrid, FileDown } from "lucide-react";
import { toast } from "sonner";

const Plan3DMode = lazy(() => import("@/components/seating/Plan3DMode"));
const Plan2DMode = lazy(() => import("@/components/seating/Plan2DMode"));

/**
 * Plan de table — 3 modes : Liste (drag-drop), 2D (dessin Excel-like) et 3D (vue immersive).
 */
export default function SeatingPlan() {
  const { wedding, refresh: refreshWedding } = useWedding();
  const [mode, setMode] = useState<"list" | "2d" | "3d">("list");
  const [tables, setTables] = useState<any[]>([]);
  const [guests, setGuests] = useState<any[]>([]);
  const [draggedGuest, setDraggedGuest] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "yes" | "no_response" | "unassigned">("yes");
  const [search, setSearch] = useState("");
  const [exportOpen, setExportOpen] = useState(false);


  const load = async () => {
    if (!wedding) return;
    const [{ data: t }, { data: g }] = await Promise.all([
      supabase.from("plan_tables").select("*").eq("wedding_id", wedding.id).order("name"),
      supabase.from("guests").select("*").eq("wedding_id", wedding.id).order("first_name"),
    ]);
    setTables(t || []);
    setGuests(g || []);
  };
  useEffect(() => { load(); }, [wedding]);

  const guestsByTable = useMemo(() => {
    const m: Record<string, any[]> = {};
    guests.forEach(g => {
      if (g.table_id) (m[g.table_id] = m[g.table_id] || []).push(g);
    });
    return m;
  }, [guests]);

  if (!wedding) return null;

  /* ---------- Filtrage du panneau invités ---------- */
  const filteredGuests = guests.filter(g => {
    if (search && !`${g.first_name} ${g.last_name || ""} ${g.email || ""}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === "yes") return g.rsvp_status === "yes";
    if (filter === "no_response") return !g.rsvp_status || g.rsvp_status === "no_response";
    if (filter === "unassigned") return !g.table_id;
    return true;
  });

  const counts = {
    yes: guests.filter(g => g.rsvp_status === "yes").length,
    pending: guests.filter(g => !g.rsvp_status || g.rsvp_status === "no_response").length,
    unassigned: guests.filter(g => !g.table_id).length,
    total: guests.length,
  };

  /* ---------- Tables ---------- */
  const addTable = async () => {
    const name = prompt("Nom / numéro de la table :", `Table ${tables.length + 1}`);
    if (!name) return;
    const capStr = prompt("Capacité max (laisser vide pour aucune limite) :", "8");
    const capacity = capStr && capStr.trim() ? Math.max(1, parseInt(capStr) || 8) : 999;
    const { error } = await supabase.from("plan_tables").insert({
      wedding_id: wedding.id, name, capacity, chair_count: capacity,
      shape: "round", position_x: 100, position_y: 100, rotation: 0,
    });
    if (error) toast.error(error.message); else load();
  };

  const updateTable = async (id: string, patch: any) => {
    await supabase.from("plan_tables").update(patch).eq("id", id);
    load();
  };

  const deleteTable = async (id: string) => {
    if (!confirm("Supprimer cette table ? Les invités seront remis dans la liste non assignés.")) return;
    await supabase.from("guests").update({ table_id: null, seat_number: null }).eq("table_id", id);
    await supabase.from("plan_tables").delete().eq("id", id);
    load();
  };

  /* ---------- Affectation ---------- */
  const assignGuest = async (guestId: string, tableId: string | null) => {
    if (tableId) {
      const table = tables.find(t => t.id === tableId);
      const occupied = (guestsByTable[tableId] || []).length;
      const cap = table?.capacity ?? 999;
      const guest = guests.find(g => g.id === guestId);
      // Si déjà à cette table : rien à faire
      if (guest?.table_id === tableId) return;
      if (occupied >= cap) {
        toast.error(`${table?.name} est complète (${cap} places max)`);
        return;
      }
    }
    await supabase.from("guests").update({ table_id: tableId, seat_number: null }).eq("id", guestId);
    load();
  };

  const autoAssignConfirmed = async () => {
    if (!tables.length) { toast.error("Ajoute d'abord au moins une table"); return; }
    if (!confirm("Affecter automatiquement tous les invités confirmés non assignés aux tables disponibles ?")) return;
    const confirmedUnassigned = guests.filter(g => g.rsvp_status === "yes" && !g.table_id);
    let placed = 0;
    const localCounts: Record<string, number> = {};
    tables.forEach(t => { localCounts[t.id] = (guestsByTable[t.id] || []).length; });

    for (const g of confirmedUnassigned) {
      const table = tables.find(t => localCounts[t.id] < (t.capacity ?? 999));
      if (!table) break;
      await supabase.from("guests").update({ table_id: table.id }).eq("id", g.id);
      localCounts[table.id]++;
      placed++;
    }
    toast.success(`${placed} invité(s) confirmé(s) placés. ${confirmedUnassigned.length - placed} restant(s).`);
    load();
  };

  return (
    <DashboardLayout title="Plan de table">
      {/* Onglets Mode liste / Mode 2D / Mode 3D */}
      <div className="flex border-b border-border mb-6 overflow-x-auto">
        <TabBtn active={mode === "list"} onClick={() => setMode("list")} icon={<List className="w-4 h-4" />} label="Mode liste" />
        <TabBtn active={mode === "2d"} onClick={() => setMode("2d")} icon={<LayoutGrid className="w-4 h-4" />} label="Mode 2D" />
        <TabBtn active={mode === "3d"} onClick={() => setMode("3d")} icon={<Box className="w-4 h-4" />} label="Mode 3D" badge="Nouveau" />
      </div>

      {mode === "2d" ? (
        <Suspense fallback={<div className="flex items-center justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>}>
          <Plan2DMode wedding={wedding} refreshWedding={refreshWedding} />
        </Suspense>
      ) : mode === "3d" ? (
        <Suspense fallback={<div className="flex items-center justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>}>
          <Plan3DMode wedding={wedding} refreshWedding={refreshWedding} />
        </Suspense>
      ) : (
        <>

      {/* Stats + actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Tables" value={tables.length} />
        <Stat label="Confirmés" value={counts.yes} color="text-green-600" />
        <Stat label="Sans réponse" value={counts.pending} color="text-orange-600" />
        <Stat label="Non assignés" value={counts.unassigned} color="text-gold-dark" />
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <button onClick={addTable} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Nouvelle table</button>
        <button onClick={autoAssignConfirmed} className="px-4 py-2 border border-gold-dark text-gold-dark text-sm flex items-center gap-2 hover:bg-gold-dark/5">
          <Wand2 className="w-4 h-4" /> Auto-assigner les confirmés
        </button>
        <button onClick={() => setExportOpen(true)} className="px-4 py-2 bg-gold-dark text-ivory text-sm flex items-center gap-2 ml-auto"><FileDown className="w-4 h-4" /> Exporter le plan</button>
        <button onClick={() => window.print()} className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2"><Printer className="w-4 h-4" /> Imprimer</button>
      </div>

      {/* Lien hôtesses / check-in */}
      {wedding.checkin_token && (
        <div className="bg-gold-soft/20 border border-gold-dark/30 p-4 mb-6 flex flex-wrap items-center gap-3">
          <QrCode className="w-5 h-5 text-gold-dark shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium">Lien check-in pour les hôtesses</div>
            <div className="text-xs text-foreground/60 mt-0.5">À partager le jour J. Les hôtesses scannent le QR de chaque invité (ou cherchent par nom) et voient instantanément la table assignée.</div>
            <code className="block mt-2 text-[11px] bg-card border border-border px-2 py-1 truncate select-all">{`${window.location.origin}/checkin/${wedding.checkin_token}`}</code>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/checkin/${wedding.checkin_token}`); toast.success("Lien copié"); }}
              className="text-xs px-3 py-2 border border-gold-dark/40 bg-card flex items-center gap-1.5 hover:bg-gold-soft/40">
              <Copy className="w-3.5 h-3.5" /> Copier
            </button>
            <a href={`/checkin/${wedding.checkin_token}`} target="_blank" rel="noreferrer" className="text-xs px-3 py-2 bg-soft-black text-ivory flex items-center gap-1.5">
              Ouvrir
            </a>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-[320px_1fr] gap-6">
        {/* ---------- Panneau invités ---------- */}
        <aside className="bg-card border border-border p-4 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-8rem)] flex flex-col">
          <h3 className="display text-lg mb-3 flex items-center gap-2"><Users className="w-4 h-4" /> Invités</h3>

          <div className="relative mb-3">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-foreground/40" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher…"
              className="w-full pl-10 pr-3 py-2 bg-secondary/40 border border-border text-sm focus:border-gold-dark focus:outline-none" />
          </div>

          <div className="grid grid-cols-2 gap-1 mb-3 text-[10px] uppercase tracking-widest">
            {[
              { k: "yes",         l: `Confirmés (${counts.yes})` },
              { k: "no_response", l: `Sans rép. (${counts.pending})` },
              { k: "unassigned",  l: `Non assignés (${counts.unassigned})` },
              { k: "all",         l: `Tous (${counts.total})` },
            ].map(o => (
              <button key={o.k} onClick={() => setFilter(o.k as any)}
                className={`py-1.5 px-2 border ${filter === o.k ? "bg-gold-dark text-ivory border-gold-dark" : "border-border bg-card hover:bg-secondary"}`}>
                {o.l}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {filteredGuests.map((g, idx) => {
              const table = tables.find(t => t.id === g.table_id);
              return (
                <div
                  key={g.id}
                  draggable
                  onDragStart={() => setDraggedGuest(g.id)}
                  onDragEnd={() => setDraggedGuest(null)}
                  className={`px-3 py-2 bg-secondary/40 cursor-grab active:cursor-grabbing text-sm border-l-2 hover:bg-secondary transition-colors ${
                    g.table_id ? "border-l-green-600" : "border-l-transparent"
                  } ${draggedGuest === g.id ? "opacity-40" : ""}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-foreground/40 text-xs w-6">#{idx + 1}</span>
                        <span className="truncate font-medium">{g.first_name} {g.last_name || ""}</span>
                      </div>
                      {table && <div className="text-[10px] text-green-700 ml-8 mt-0.5">→ {table.name}</div>}
                      {g.rsvp_status !== "yes" && <div className="text-[10px] text-orange-600 ml-8 mt-0.5">{g.rsvp_status === "no" ? "✗ refusé" : "Sans réponse"}</div>}
                    </div>
                    {g.table_id && (
                      <button onClick={() => assignGuest(g.id, null)} title="Retirer de la table" className="text-foreground/30 hover:text-destructive">
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {filteredGuests.length === 0 && (
              <div className="text-xs text-foreground/50 text-center py-8">Aucun invité dans ce filtre.</div>
            )}
          </div>
        </aside>

        {/* ---------- Tables ---------- */}
        <div>
          {tables.length === 0 ? (
            <div className="bg-card border border-dashed border-border p-12 text-center text-foreground/50">
              Aucune table — clique sur « Nouvelle table » pour commencer.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {tables.map(t => {
                const occupants = guestsByTable[t.id] || [];
                const cap = t.capacity ?? 999;
                const full = occupants.length >= cap;
                const ratio = cap < 999 ? Math.min(1, occupants.length / cap) : 0;
                const dragOk = draggedGuest && !occupants.some(g => g.id === draggedGuest) && !full;
                return (
                  <div
                    key={t.id}
                    onDragOver={(e) => { if (dragOk) e.preventDefault(); }}
                    onDrop={() => { if (draggedGuest) assignGuest(draggedGuest, t.id); }}
                    className={`bg-card border-2 p-4 transition-all ${
                      dragOk ? "border-gold-dark bg-gold-dark/5"
                      : full ? "border-destructive/40"
                      : "border-border"
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between mb-3 gap-2">
                      <input
                        value={t.name}
                        onChange={e => updateTable(t.id, { name: e.target.value })}
                        className="display text-lg bg-transparent flex-1 min-w-0 focus:outline-none focus:bg-secondary/40 px-1"
                      />
                      <button onClick={() => deleteTable(t.id)} className="text-foreground/30 hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Capacité */}
                    <div className="flex items-center gap-3 mb-3 text-xs">
                      <label className="flex items-center gap-1 text-foreground/60">
                        Capacité
                        <input
                          type="number" min={1} max={50}
                          value={cap === 999 ? "" : cap}
                          placeholder="∞"
                          onChange={e => {
                            const v = e.target.value;
                            const num = v === "" ? 999 : Math.max(1, parseInt(v) || 1);
                            updateTable(t.id, { capacity: num, chair_count: num });
                          }}
                          className="w-16 bg-secondary/40 border border-border py-1 px-2"
                        />
                      </label>
                      <span className={`ml-auto font-medium ${full ? "text-destructive" : "text-foreground/70"}`}>
                        {occupants.length} / {cap === 999 ? "∞" : cap}
                        {full && <AlertTriangle className="w-3 h-3 inline ml-1" />}
                      </span>
                    </div>

                    {/* Barre d'occupation */}
                    {cap < 999 && (
                      <div className="h-1 bg-secondary/60 mb-3 overflow-hidden">
                        <div className={`h-full transition-all ${full ? "bg-destructive" : "bg-gold-dark"}`} style={{ width: `${ratio * 100}%` }} />
                      </div>
                    )}

                    {/* Liste des invités assignés */}
                    <div className="space-y-1 min-h-[60px]">
                      {occupants.map(g => (
                        <div key={g.id} className="text-xs bg-secondary/40 px-2 py-1.5 flex items-center justify-between group">
                          <span className="truncate">
                            {g.first_name} {g.last_name?.[0] || ""}{g.last_name ? "." : ""}
                            {g.rsvp_status !== "yes" && (
                              <span className="ml-1 text-[9px] text-orange-600 uppercase">
                                {g.rsvp_status === "no" ? "refusé" : "sans rép."}
                              </span>
                            )}
                          </span>
                          <button onClick={() => assignGuest(g.id, null)} className="text-foreground/30 hover:text-destructive opacity-0 group-hover:opacity-100">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      {occupants.length === 0 && (
                        <div className="text-[11px] text-foreground/40 text-center py-3 border border-dashed border-border">
                          Glisse un invité ici
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 bg-card border border-border p-4 text-xs text-foreground/70">
            <strong>Astuce :</strong> glisse-dépose un invité depuis le panneau de gauche vers une table.
            Bascule entre les filtres « Confirmés / Sans réponse / Non assignés » pour traiter ta liste pas à pas.
            Si tu fixes une capacité max, les ajouts au-delà sont bloqués.
          </div>
        </div>
      </div>
        </>
      )}
    </DashboardLayout>
  );
}

function Stat({ label, value, color = "" }: any) {
  return (
    <div className="bg-card border border-border p-4">
      <div className="text-xs uppercase tracking-widest text-foreground/60">{label}</div>
      <div className={`display text-2xl mt-1 ${color}`}>{value}</div>
    </div>
  );
}
