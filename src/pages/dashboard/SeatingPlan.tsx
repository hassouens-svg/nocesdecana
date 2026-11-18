import { useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, AlertTriangle, Users, Search, Wand2, X, Printer, QrCode, Copy, List, Box, Loader2, FileDown, LayoutGrid, Upload } from "lucide-react";
import { toast } from "sonner";

const Plan3DMode = lazy(() => import("@/components/seating/Plan3DMode"));
const Plan2DCanvas = lazy(() => import("@/components/seating/Plan2DCanvas"));
const SeatingImportModal = lazy(() => import("@/components/seating/SeatingImportModal"));


const GROUP_COLORS = [
  { v: "#C9A96E", l: "Or" },
  { v: "#7C9A92", l: "Eucalyptus" },
  { v: "#B56576", l: "Bordeaux" },
  { v: "#6D6875", l: "Prune" },
  { v: "#4A7C9E", l: "Bleu" },
  { v: "#D08C60", l: "Terracotta" },
  { v: "#5F8D4E", l: "Vert" },
  { v: "#9A8C98", l: "Lilas" },
];

/**
 * Plan de table — 3 modes : Liste (drag-drop), Plan 2D (disposition libre) et 3D.
 */
export default function SeatingPlan() {
  const { wedding, refresh: refreshWedding } = useWedding();
  const [mode, setMode] = useState<"list" | "plan" | "3d">("list");
  const [tables, setTables] = useState<any[]>([]);
  const [guests, setGuests] = useState<any[]>([]);
  const [roster, setRoster] = useState<any[]>([]);
  const [source, setSource] = useState<"guests" | "roster">("guests");
  const [draggedGuest, setDraggedGuest] = useState<string | null>(null);
  const [draggedRosterId, setDraggedRosterId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "yes" | "no_response" | "unassigned">("yes");
  const [search, setSearch] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [useCategories, setUseCategories] = useState<boolean>(() => {
    try { return localStorage.getItem("seating_use_categories") === "1"; } catch { return false; }
  });
  const toggleCategories = (v: boolean) => {
    setUseCategories(v);
    try { localStorage.setItem("seating_use_categories", v ? "1" : "0"); } catch { /* ignore */ }
  };

  /* ---------- Auto-scroll vertical pendant le glisser-déposer ----------
     Quand on tient un invité près du haut/bas de l'écran, la page défile
     automatiquement pour pouvoir déposer sur une table plus bas ou plus haut. */
  const dragging = !!(draggedGuest || draggedRosterId);
  const tablesScrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!dragging) return;
    const EDGE = 110;      // zone sensible en px
    const MAX_SPEED = 22;  // px par frame
    let speed = 0;
    let inner = false;
    let raf = 0;

    const step = () => {
      if (speed !== 0) {
        const box = tablesScrollRef.current;
        const canInner = inner && box && box.scrollHeight > box.clientHeight + 4;
        if (canInner) box!.scrollTop += speed;
        else {
          const el = (document.scrollingElement || document.documentElement) as HTMLElement;
          el.scrollTop += speed;
        }
      }
      raf = requestAnimationFrame(step);
    };

    const onDragOver = (e: DragEvent) => {
      const y = e.clientY;
      const box = tablesScrollRef.current;
      const r = box?.getBoundingClientRect();
      inner = !!(r && e.clientX >= r.left && e.clientX <= r.right && y >= r.top && y <= r.bottom);
      const top = inner && r ? r.top : 0;
      const bottom = inner && r ? r.bottom : window.innerHeight;
      if (y < top + EDGE) speed = -Math.ceil(MAX_SPEED * ((top + EDGE - y) / EDGE));
      else if (y > bottom - EDGE) speed = Math.ceil(MAX_SPEED * ((y - (bottom - EDGE)) / EDGE));
      else speed = 0;
    };

    const stop = () => { speed = 0; };

    document.addEventListener("dragover", onDragOver);
    document.addEventListener("drop", stop);
    document.addEventListener("dragend", stop);
    raf = requestAnimationFrame(step);
    return () => {
      document.removeEventListener("dragover", onDragOver);
      document.removeEventListener("drop", stop);
      document.removeEventListener("dragend", stop);
      cancelAnimationFrame(raf);
    };
  }, [dragging]);







  const load = async () => {
    if (!wedding) return;
    const [{ data: t }, { data: g }, { data: r }] = await Promise.all([
      supabase.from("plan_tables").select("*").eq("wedding_id", wedding.id).order("name"),
      supabase.from("guests").select("*").eq("wedding_id", wedding.id).order("first_name"),
      (supabase as any).from("guest_roster").select("*").eq("wedding_id", wedding.id).order("first_name"),
    ]);
    setTables(t || []);
    setGuests(g || []);
    setRoster(r || []);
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

  /* ---------- Regroupement des tables par catégorie ---------- */
  const groupedTables = (() => {
    const map = new Map<string, { key: string; name: string | null; color: string; items: any[]; seated: number }>();
    tables.forEach(t => {
      const key = t.group_name || "__none__";
      if (!map.has(key)) {
        map.set(key, { key, name: t.group_name || null, color: t.group_color || "#C9A96E", items: [], seated: 0 });
      }
      const g = map.get(key)!;
      g.items.push(t);
      g.seated += (guestsByTable[t.id] || []).length;
      if (t.group_color) g.color = t.group_color;
    });
    return Array.from(map.values()).sort((a, b) => (a.name ? 0 : 1) - (b.name ? 0 : 1));
  })();
  const groupNames = Array.from(new Set(tables.map(t => t.group_name).filter(Boolean))) as string[];

  // Ordre d'affichage : par catégorie si l'option est cochée, sinon ordre naturel des tables
  const collator = new Intl.Collator("fr", { numeric: true, sensitivity: "base" });
  const sortedTables = useCategories
    ? groupedTables.flatMap(g => [...g.items].sort((a, b) => collator.compare(a.name || "", b.name || "")))
    : [...tables].sort((a, b) => collator.compare(a.name || "", b.name || ""));



  /* ---------- Tables ---------- */
  const addTable = async () => {
    const name = prompt("Nom / numéro de la table :", `Table ${tables.length + 1}`);
    if (!name) return;
    const capStr = prompt("Capacité max (laisser vide pour aucune limite) :", "8");
    const capacity = capStr && capStr.trim() ? Math.max(1, parseInt(capStr) || 8) : 999;
    const groups = Array.from(new Set(tables.map(t => t.group_name).filter(Boolean)));
    const group = useCategories
      ? prompt(
          `Catégorie / groupe (ex. Adultes, Enfants, Famille) — laisser vide si aucune${groups.length ? `\nExistantes : ${groups.join(", ")}` : ""}`,
          groups[0] || ""
        )
      : null;
    const groupName = group && group.trim() ? group.trim() : null;

    const existingColor = tables.find(t => t.group_name === groupName)?.group_color;
    const color = groupName
      ? existingColor || GROUP_COLORS[groups.length % GROUP_COLORS.length].v
      : null;
    const { error } = await supabase.from("plan_tables").insert({
      wedding_id: wedding.id, name, capacity, chair_count: capacity,
      shape: "round", position_x: 60 + (tables.length % 6) * 200, position_y: 60 + Math.floor(tables.length / 6) * 170, rotation: 0,
      group_name: groupName, group_color: color,
    } as any);
    if (error) toast.error(error.message); else load();
  };


  const updateTable = async (id: string, patch: any) => {
    await supabase.from("plan_tables").update(patch).eq("id", id);
    load();
  };

  // Assigne une catégorie à la table (couleur héritée du groupe ou attribuée automatiquement)
  const setTableGroup = async (t: any, name: string) => {
    if (!name) {
      await updateTable(t.id, { group_name: null, group_color: null });
      return;
    }
    const existing = tables.find(x => x.group_name === name && x.group_color)?.group_color;
    const used = new Set(tables.map(x => x.group_color).filter(Boolean));
    const color = existing || (GROUP_COLORS.find(c => !used.has(c.v))?.v ?? GROUP_COLORS[0].v);
    await updateTable(t.id, { group_name: name, group_color: color });
  };

  // Change la couleur de toute la catégorie
  const setGroupColor = async (t: any, color: string) => {
    if (t.group_name) {
      await supabase.from("plan_tables").update({ group_color: color || null } as any).eq("wedding_id", wedding.id).eq("group_name", t.group_name);
      load();
    } else {
      await updateTable(t.id, { group_color: color || null });
    }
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

  // Drop a roster entry onto a table: reuse the matched guest, otherwise create one.
  const norm = (s?: string | null) => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
  const assignRoster = async (rosterId: string, tableId: string) => {
    const r = roster.find(x => x.id === rosterId);
    if (!r) return;
    const table = tables.find(t => t.id === tableId);
    const cap = table?.capacity ?? 999;
    const occupied = (guestsByTable[tableId] || []).length;
    if (occupied >= cap) { toast.error(`${table?.name} est complète`); return; }

    // 1) Explicit link on the roster entry
    let existing = r.matched_guest_id ? guests.find(g => g.id === r.matched_guest_id) : null;
    // 2) Fallback: fuzzy name match on existing guests
    if (!existing) {
      const key = norm(`${r.first_name}${r.last_name || ""}`);
      existing = guests.find(g => norm(`${g.first_name}${g.last_name || ""}`) === key);
    }
    if (existing) {
      await assignGuest(existing.id, tableId);
      return;
    }
    // 3) Create a new guest from the roster row
    const { data: created, error } = await supabase
      .from("guests")
      .insert({
        wedding_id: wedding.id,
        side: r.side || "p1",
        first_name: r.first_name || "Invité",
        last_name: r.last_name || null,
        email: r.email || null,
        phone: r.phone || null,
        table_id: tableId,
      } as any)
      .select("id")
      .maybeSingle();
    if (error) { toast.error(error.message); return; }
    if (created?.id) {
      await (supabase as any).from("guest_roster").update({ matched_guest_id: created.id }).eq("id", rosterId);
      toast.success(`${r.first_name} ${r.last_name || ""} ajouté(e) à ${table?.name}`);
    }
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
      {/* Onglets Mode liste / Mode 3D */}
      <div className="flex border-b border-border mb-6 overflow-x-auto">
        <TabBtn active={mode === "list"} onClick={() => setMode("list")} icon={<List className="w-4 h-4" />} label="Mode liste" />
        <TabBtn active={mode === "plan"} onClick={() => setMode("plan")} icon={<LayoutGrid className="w-4 h-4" />} label="Disposition salle" badge="Nouveau" />
        <TabBtn active={mode === "3d"} onClick={() => setMode("3d")} icon={<Box className="w-4 h-4" />} label="Mode 3D" />

      </div>

      {mode === "3d" ? (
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
        <button onClick={() => setImportOpen(true)} className="px-4 py-2 border border-gold-dark text-gold-dark text-sm flex items-center gap-2 hover:bg-gold-dark/5">
          <Upload className="w-4 h-4" /> Importer un plan (Excel / PDF / Word)
        </button>
        <button onClick={autoAssignConfirmed} className="px-4 py-2 border border-gold-dark text-gold-dark text-sm flex items-center gap-2 hover:bg-gold-dark/5">
          <Wand2 className="w-4 h-4" /> Auto-assigner les confirmés
        </button>
        <button onClick={() => setExportOpen(true)} className="px-4 py-2 bg-gold-dark text-ivory text-sm flex items-center gap-2 ml-auto"><FileDown className="w-4 h-4" /> Exporter le plan</button>
        <button onClick={() => window.print()} className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2"><Printer className="w-4 h-4" /> Imprimer</button>
      </div>

      <label className="flex items-center gap-2 mb-5 text-sm cursor-pointer select-none">
        <input
          type="checkbox"
          checked={useCategories}
          onChange={e => toggleCategories(e.target.checked)}
          className="w-4 h-4 accent-[hsl(var(--gold-dark,40_40%_50%))]"
        />
        <span>Prendre en compte les catégories</span>
        <span className="text-xs text-foreground/50">(regroupe les tables par catégorie, dans le plan et dans l'export PDF)</span>
      </label>


      {importOpen && (
        <Suspense fallback={null}>
          <SeatingImportModal weddingId={wedding.id} onClose={() => setImportOpen(false)} onImported={load} />
        </Suspense>
      )}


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

      {mode === "plan" ? (
        <Suspense fallback={<div className="flex items-center justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>}>
          <Plan2DCanvas
            tables={tables}
            guestsByTable={guestsByTable}
            onChanged={load}
            useCategories={useCategories}
            weddingId={wedding?.id}
            weddingName={wedding ? `${wedding.partner1_name} & ${wedding.partner2_name}` : "Plan de salle"}
            initialDecor={Array.isArray((wedding?.room_canvas as any)?.decor) ? (wedding!.room_canvas as any).decor : []}
          />
        </Suspense>
      ) : (
      <div className="grid lg:grid-cols-[320px_1fr] gap-6">
        {/* ---------- Panneau invités ---------- */}
        <aside className="bg-card border border-border p-4 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-8rem)] flex flex-col">
          <h3 className="display text-lg mb-3 flex items-center gap-2"><Users className="w-4 h-4" /> Invités</h3>

          <div className="grid grid-cols-2 gap-1 mb-3 text-[10px] uppercase tracking-widest">
            <button onClick={() => setSource("guests")}
              className={`py-1.5 px-2 border ${source === "guests" ? "bg-soft-black text-ivory border-soft-black" : "border-border bg-card hover:bg-secondary"}`}
              title="Invités ayant répondu au formulaire RSVP">
              Réponses ({counts.yes})
            </button>
            <button onClick={() => setSource("roster")}
              className={`py-1.5 px-2 border ${source === "roster" ? "bg-soft-black text-ivory border-soft-black" : "border-border bg-card hover:bg-secondary"}`}
              title="Ta liste maître complète — utile avant que tout le monde ait répondu">
              Liste maître ({roster.length})
            </button>
          </div>

          <div className="relative mb-3">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-foreground/40" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher…"
              className="w-full pl-10 pr-3 py-2 bg-secondary/40 border border-border text-sm focus:border-gold-dark focus:outline-none" />
          </div>

          {source === "guests" && (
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
          )}
          {source === "roster" && (
            <p className="text-[10px] text-foreground/60 italic mb-2">
              Glisse une entrée sur une table : si la personne a déjà répondu, on l'y place directement ; sinon on crée sa fiche.
            </p>
          )}

          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {source === "guests" && filteredGuests.map((g, idx) => {
              const table = tables.find(t => t.id === g.table_id);
              const inviter = g.invited_by_id ? guests.find(x => x.id === g.invited_by_id) : null;
              const invitees = guests.filter(x => x.invited_by_id === g.id);
              const partner = g.partner_guest_id && g.partner_guest_id !== g.invited_by_id ? guests.find(x => x.id === g.partner_guest_id) : null;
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
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-foreground/40 text-xs w-6">#{idx + 1}</span>
                        <span className="truncate font-medium">{g.first_name} {g.last_name || ""}</span>
                        {inviter && (
                          <span title={`Invité par ${inviter.first_name} ${inviter.last_name || ""}`}
                                className="text-[9px] px-1.5 py-0.5 bg-gold-soft/50 text-gold-dark border border-gold-dark/30 uppercase tracking-wider">
                            +1
                          </span>
                        )}
                        {!inviter && invitees.length > 0 && (
                          <span title={`A invité ${invitees.length} personne(s)`}
                                className="text-[9px] px-1.5 py-0.5 bg-secondary text-foreground/70 border border-border uppercase tracking-wider">
                            hôte +{invitees.length}
                          </span>
                        )}
                      </div>
                      {table && <div className="text-[10px] text-green-700 ml-8 mt-0.5">→ {table.name}</div>}
                      {partner && !inviter && (
                        <div className="text-[10px] text-foreground/50 ml-8 mt-0.5 italic">♥ en couple avec {partner.first_name} {partner.last_name || ""}</div>
                      )}
                      {inviter && (
                        <div className="text-[10px] text-foreground/50 ml-8 mt-0.5 italic">
                          invité par {inviter.first_name} {inviter.last_name || ""}
                        </div>
                      )}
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
            {source === "guests" && filteredGuests.length === 0 && (
              <div className="text-xs text-foreground/50 text-center py-8">Aucun invité dans ce filtre.</div>
            )}

            {source === "roster" && (() => {
              const q = search.toLowerCase();
              const rosterFiltered = roster.filter(r => !q || `${r.first_name} ${r.last_name || ""}`.toLowerCase().includes(q));
              return (
                <>
                  {rosterFiltered.map((r, idx) => {
                    const key = norm(`${r.first_name}${r.last_name || ""}`);
                    const matched = r.matched_guest_id
                      ? guests.find(g => g.id === r.matched_guest_id)
                      : guests.find(g => norm(`${g.first_name}${g.last_name || ""}`) === key);
                    const table = matched && matched.table_id ? tables.find(t => t.id === matched.table_id) : null;
                    return (
                      <div
                        key={r.id}
                        draggable
                        onDragStart={() => setDraggedRosterId(r.id)}
                        onDragEnd={() => setDraggedRosterId(null)}
                        className={`px-3 py-2 bg-secondary/40 cursor-grab active:cursor-grabbing text-sm border-l-2 hover:bg-secondary transition-colors ${
                          table ? "border-l-green-600" : "border-l-transparent"
                        } ${draggedRosterId === r.id ? "opacity-40" : ""}`}
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-foreground/40 text-xs w-6">#{idx + 1}</span>
                          <span className="truncate font-medium">{r.first_name} {r.last_name || ""}</span>
                          {matched?.rsvp_status === "yes" && <span className="text-[9px] px-1.5 py-0.5 bg-green-100 text-green-800 uppercase tracking-wider">✓</span>}
                          {matched?.rsvp_status === "no" && <span className="text-[9px] px-1.5 py-0.5 bg-red-100 text-red-800 uppercase tracking-wider">refusé</span>}
                          {!matched && <span className="text-[9px] px-1.5 py-0.5 bg-secondary text-foreground/60 uppercase tracking-wider">pas répondu</span>}
                        </div>
                        {table && <div className="text-[10px] text-green-700 ml-8 mt-0.5">→ {table.name}</div>}
                      </div>
                    );
                  })}
                  {rosterFiltered.length === 0 && (
                    <div className="text-xs text-foreground/50 text-center py-8">La liste maître est vide.</div>
                  )}
                </>
              );
            })()}
          </div>
        </aside>

        {/* ---------- Tables ---------- */}
        <div
          ref={tablesScrollRef}
          className="lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:pr-2"
        >
          <datalist id="table-groups">
            {groupNames.map(n => <option key={n} value={n} />)}
          </datalist>

          {tables.length === 0 ? (
            <div className="bg-card border border-dashed border-border p-12 text-center text-foreground/50">
              Aucune table — clique sur « Nouvelle table » pour commencer.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {sortedTables.map(t => {


                const occupants = guestsByTable[t.id] || [];
                const cap = t.capacity ?? 999;
                const full = occupants.length >= cap;
                const ratio = cap < 999 ? Math.min(1, occupants.length / cap) : 0;
                const dragOk = (draggedGuest && !occupants.some(g => g.id === draggedGuest) && !full)
                  || (draggedRosterId && !full);
                return (
                  <div
                    key={t.id}
                    onDragOver={(e) => { if (dragOk) e.preventDefault(); }}
                    onDrop={() => {
                      if (draggedGuest) assignGuest(draggedGuest, t.id);
                      else if (draggedRosterId) assignRoster(draggedRosterId, t.id);
                    }}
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

                    {/* Catégorie + couleur */}
                    {useCategories && (
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-3 h-3 rounded-full shrink-0 border border-border" style={{ background: t.group_color || "transparent" }} />
                      <input
                        list="table-groups"
                        defaultValue={t.group_name || ""}
                        placeholder="Catégorie (ex. Adultes)"
                        onBlur={e => {
                          const v = e.target.value.trim();
                          if (v === (t.group_name || "")) return;
                          setTableGroup(t, v);
                        }}
                        className="flex-1 min-w-0 text-xs bg-secondary/40 border border-border px-2 py-1 focus:outline-none focus:border-gold-dark"
                      />
                      <select
                        value={t.group_color || ""}
                        onChange={e => setGroupColor(t, e.target.value)}
                        className="text-xs bg-secondary/40 border border-border px-1 py-1 w-24"
                      >
                        <option value="">Couleur…</option>
                        {GROUP_COLORS.map(c => <option key={c.v} value={c.v}>{c.l}</option>)}
                      </select>
                    </div>
                    )}


                    {/* Commentaire */}
                    <textarea
                      defaultValue={t.notes || ""}
                      placeholder="Commentaire sur la table (ex. proche de la piste, service en premier…)"
                      rows={2}
                      onBlur={e => {
                        if (e.target.value === (t.notes || "")) return;
                        updateTable(t.id, { notes: e.target.value || null });
                      }}
                      className="w-full text-xs bg-secondary/30 border border-border px-2 py-1.5 mb-3 resize-y focus:outline-none focus:border-gold-dark"
                    />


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
                      {occupants.map(g => {
                        const inviter = g.invited_by_id ? guests.find(x => x.id === g.invited_by_id) : null;
                        return (
                          <div key={g.id} className="text-xs bg-secondary/40 px-2 py-1.5 flex items-center justify-between group">
                            <span className="truncate flex items-center gap-1.5">
                              {g.first_name} {g.last_name?.[0] || ""}{g.last_name ? "." : ""}
                              {inviter && (
                                <span title={`Invité par ${inviter.first_name} ${inviter.last_name || ""}`} className="text-[8px] px-1 py-px bg-gold-soft/60 text-gold-dark border border-gold-dark/30 uppercase tracking-wider">+1</span>
                              )}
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
                        );
                      })}
                      {occupants.length === 0 && (
                        <div className="text-[11px] text-foreground/40 text-center py-3 border border-dashed border-border">
                          Glisse un invité ici
                        </div>
                      )}
                    </div>

                    {/* Suggestions : accompagnants / invitants pas encore à cette table */}
                    {(() => {
                      const occSet = new Set(occupants.map(o => o.id));
                      const suggestions: any[] = [];
                      occupants.forEach(o => {
                        if (o.invited_by_id && !occSet.has(o.invited_by_id)) {
                          const inv = guests.find(x => x.id === o.invited_by_id);
                          if (inv) suggestions.push({ who: inv, reason: `a invité ${o.first_name}` });
                        }
                        guests.filter(x => x.invited_by_id === o.id).forEach(pu => {
                          if (!occSet.has(pu.id)) suggestions.push({ who: pu, reason: `invité(e) par ${o.first_name}` });
                        });
                      });
                      const unique = suggestions.filter((s, i, arr) => arr.findIndex(x => x.who.id === s.who.id) === i).slice(0, 4);
                      if (!unique.length || full) return null;
                      return (
                        <div className="mt-3 pt-3 border-t border-dashed border-gold-dark/30">
                          <div className="text-[9px] uppercase tracking-widest text-gold-dark mb-1.5">Suggestions à placer ici</div>
                          <div className="space-y-1">
                            {unique.map(s => (
                              <button
                                key={s.who.id}
                                onClick={() => assignGuest(s.who.id, t.id)}
                                className="w-full flex items-center justify-between gap-2 text-[11px] bg-gold-soft/25 hover:bg-gold-soft/50 border border-gold-dark/20 px-2 py-1"
                              >
                                <span className="truncate text-left">
                                  <strong>{s.who.first_name} {s.who.last_name || ""}</strong>
                                  <span className="text-foreground/60 italic ml-1">— {s.reason}</span>
                                </span>
                                <Plus className="w-3 h-3 text-gold-dark shrink-0" />
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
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
      )}

        </>
      )}

      {exportOpen && (
        <ExportPlanDialog
          wedding={wedding}
          tables={sortedTables}
          useCategories={useCategories}
          guests={guests}
          onClose={() => setExportOpen(false)}
          onPickMode={(m) => { setExportOpen(false); setMode(m); }}
        />
      )}
    </DashboardLayout>
  );
}

function TabBtn({ active, onClick, icon, label, badge }: any) {
  return (
    <button onClick={onClick}
      className={`px-5 py-3 text-sm flex items-center gap-2 border-b-2 -mb-px transition-colors whitespace-nowrap ${
        active ? "border-gold-dark text-gold-dark" : "border-transparent text-foreground/60 hover:text-foreground"
      }`}>
      {icon} {label}
      {badge && <span className="text-[9px] uppercase bg-gold-dark text-ivory px-1.5 py-0.5 ml-1">{badge}</span>}
    </button>
  );
}

function ExportPlanDialog({ wedding, tables, guests, onClose, onPickMode, useCategories }: any) {
  const [choice, setChoice] = useState<"list" | "3d">("list");
  const [keepOrder, setKeepOrder] = useState<boolean>(() => {
    try { return localStorage.getItem("seating_export_keep_order") === "1"; } catch { return false; }
  });
  const toggleKeepOrder = (v: boolean) => {
    setKeepOrder(v);
    try { localStorage.setItem("seating_export_keep_order", v ? "1" : "0"); } catch { /* ignore */ }
  };

  const exportNow = () => {
    if (choice === "3d") {
      onPickMode("3d");
      toast.info("Dans l'onglet 3D, clique sur le bouton imprimer 🖨️ pour générer le PDF.");
      return;
    }

    // Liste export: élégant PDF avec récap par table
    const guestsByTable: Record<string, any[]> = {};
    const unassigned: any[] = [];
    guests.forEach((g: any) => {
      if (g.table_id) (guestsByTable[g.table_id] = guestsByTable[g.table_id] || []).push(g);
      else unassigned.push(g);
    });

    const totalConfirmed = guests.filter((g: any) => g.rsvp_status === "yes").length;
    const totalSeated = guests.filter((g: any) => g.table_id).length;

    const renderTable = (t: any, idx: number, withColor = false) => {
      const list = (guestsByTable[t.id] || []).map((g, i) =>
        `<li><span class="num">${i + 1}.</span> ${escapeXml(g.first_name)} ${escapeXml(g.last_name || "")} ${g.rsvp_status === "yes" ? "" : `<em>(${g.rsvp_status === "no" ? "refusé" : "sans réponse"})</em>`}</li>`
      ).join("");
      const count = (guestsByTable[t.id] || []).length;
      const cap = t.capacity === 999 ? "∞" : t.capacity;
      const color = t.group_color || "#C9A96E";
      const tag = withColor && t.group_name
        ? `<div class="tag" style="color:${color}">● ${escapeXml(t.group_name)}</div>` : "";
      const style = withColor ? ` style="border-left:4px solid ${color}"` : "";
      return `<div class="table-block"${style}>
        ${tag}
        <div class="table-head"><span class="idx">${String(idx + 1).padStart(2, "0")}</span><h3>${escapeXml(t.name)}</h3><span class="cap">${count} / ${cap}</span></div>
        <ol>${list || '<li class="empty">— Aucun invité assigné —</li>'}</ol>
        ${t.notes ? `<div class="note">${escapeXml(t.notes)}</div>` : ""}
      </div>`;
    };

    // Récap des catégories (nombre de tables / invités par catégorie) pour la page de garde
    const collator = new Intl.Collator("fr", { numeric: true, sensitivity: "base" });
    const catStats: { name: string; color: string; tables: number; guests: number }[] = [];
    if (useCategories) {
      tables.forEach((t: any) => {
        const label = t.group_name || "Sans catégorie";
        let s = catStats.find(x => x.name === label);
        if (!s) { s = { name: label, color: t.group_color || "#C9A96E", tables: 0, guests: 0 }; catStats.push(s); }
        if (t.group_color) s.color = t.group_color;
        s.tables += 1;
        s.guests += (guestsByTable[t.id] || []).length;
      });
    }

    let tablesHtml: string;
    if (useCategories && keepOrder) {
      // Tables triées par numérotation chronologique ; la catégorie est signalée par le code couleur
      const ordered = [...tables].sort((a: any, b: any) => collator.compare(a.name || "", b.name || ""));
      const legend = catStats.length
        ? `<div class="legend"><div class="legend-title">Légende des catégories</div><div class="legend-items">${catStats.map(s => `<span class="legend-item"><span class="chip" style="background:${s.color}"></span>${escapeXml(s.name)} <b>${s.tables} table${s.tables > 1 ? "s" : ""}</b></span>`).join("")}</div></div>`
        : "";
      tablesHtml = `${legend}<div class="tables-grid">${ordered.map((t: any, i: number) => renderTable(t, i, true)).join("")}</div>`;
    } else if (useCategories) {
      const groups: { name: string | null; color: string; items: any[] }[] = [];
      tables.forEach((t: any) => {
        const key = t.group_name || null;
        let g = groups.find(x => x.name === key);
        if (!g) { g = { name: key, color: t.group_color || "#C9A96E", items: [] }; groups.push(g); }
        if (t.group_color) g.color = t.group_color;
        g.items.push(t);
      });
      groups.sort((a, b) => (a.name ? 0 : 1) - (b.name ? 0 : 1));
      let idx = 0;
      tablesHtml = groups.map(g => {
        const sorted = [...g.items].sort((a: any, b: any) => collator.compare(a.name || "", b.name || ""));
        const inner = sorted.map((t: any) => renderTable(t, idx++)).join("");
        const label = g.name || "Sans catégorie";
        return `<div style="margin-bottom:10mm">
          <div style="display:flex;align-items:center;gap:8px;border-bottom:2px solid ${g.color};padding-bottom:4px;margin-bottom:6mm">
            <span style="width:10px;height:10px;border-radius:50%;background:${g.color};display:inline-block"></span>
            <span style="font-size:11pt;letter-spacing:3px;text-transform:uppercase;color:#555">${escapeXml(label)}</span>
          </div>
          <div class="tables-grid">${inner}</div>
        </div>`;
      }).join("");
    } else {
      const ordered = [...tables].sort((a: any, b: any) => collator.compare(a.name || "", b.name || ""));
      tablesHtml = `<div class="tables-grid">${ordered.map((t: any, i: number) => renderTable(t, i)).join("")}</div>`;
    }





    const unassignedHtml = unassigned.length
      ? `<div class="unassigned"><h3>Non assignés (${unassigned.length})</h3><ul>${unassigned.map((g) => `<li>${escapeXml(g.first_name)} ${escapeXml(g.last_name || "")}</li>`).join("")}</ul></div>`
      : "";

    const title = `${wedding.partner1_name || ""} & ${wedding.partner2_name || ""}`;
    const dateStr = wedding.wedding_date ? new Date(wedding.wedding_date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";

    const w = window.open("", "_blank");
    if (!w) { toast.error("Bloqué par le navigateur."); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Plan de table — ${escapeXml(title)}</title>
<style>
@page { size: A4; margin: 14mm; }
* { box-sizing: border-box; }
body { font-family: Georgia, 'Times New Roman', serif; color: #1a1a1a; margin: 0; }
.cover { text-align: center; padding: 40mm 0 20mm; page-break-after: always; }
.cover .mono { font-size: 9pt; letter-spacing: 6px; text-transform: uppercase; color: #C9A96E; margin-bottom: 24px; }
.cover h1 { font-size: 36pt; margin: 0 0 8px; font-weight: 400; letter-spacing: 4px; }
.cover .date { font-size: 11pt; color: #888; letter-spacing: 4px; text-transform: uppercase; margin-top: 16px; }
.cover .ornament { width: 60px; height: 1px; background: #C9A96E; margin: 24px auto; }
.cover .stats { display: flex; justify-content: center; gap: 40px; margin-top: 60px; }
.cover .stat { text-align: center; }
.cover .stat .v { font-size: 28pt; color: #C9A96E; font-weight: 400; }
.cover .stat .l { font-size: 8pt; letter-spacing: 3px; text-transform: uppercase; color: #888; margin-top: 4px; }
h2 { text-align: center; font-weight: 400; letter-spacing: 4px; text-transform: uppercase; font-size: 10pt; color: #888; margin: 0 0 20px; }
h2::before, h2::after { content: "—"; margin: 0 12px; color: #C9A96E; }
.tables-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 28px; }
.group { margin-bottom: 22px; break-inside: avoid; }
.group-head { display: flex; align-items: baseline; gap: 8px; border-bottom: 2px solid #E8DCC2; padding-bottom: 5px; margin-bottom: 10px; }
.group-head .dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.group-head .gname { font-size: 12pt; letter-spacing: 2px; text-transform: uppercase; }
.group-head .gmeta { font-size: 8pt; color: #999; margin-left: auto; }
.table-block .tag { font-size: 7.5pt; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 4px; }
.table-block .note { margin-top: 6px; padding-top: 5px; border-top: 1px dashed #E8DCC2; font-size: 8.5pt; font-style: italic; color: #666; }

.table-block { break-inside: avoid; border: 1px solid #E8DCC2; padding: 10px 12px; background: #FBF8F0; }
.table-head { display: flex; align-items: baseline; gap: 8px; border-bottom: 1px solid #E8DCC2; padding-bottom: 6px; margin-bottom: 6px; }
.table-head .idx { font-size: 8pt; color: #C9A96E; letter-spacing: 2px; }
.table-head h3 { font-size: 12pt; margin: 0; letter-spacing: 1px; flex: 1; }
.table-head .cap { font-size: 8pt; color: #999; }
.table-block ol { margin: 0; padding-left: 20px; font-size: 9.5pt; line-height: 1.7; }
.table-block .num { display: inline-block; width: 18px; color: #C9A96E; font-size: 8pt; }
.table-block li { list-style: none; margin-left: -16px; }
.table-block em { color: #b97a00; font-style: italic; font-size: 8pt; }
.table-block .empty { color: #bbb; text-align: center; font-style: italic; }
.unassigned { margin-top: 24px; padding: 12px; background: #fef6e7; border-left: 3px solid #d4a017; break-inside: avoid; }
.unassigned h3 { margin: 0 0 6px; font-size: 11pt; color: #8a6608; }
.unassigned ul { margin: 0; padding-left: 20px; font-size: 9.5pt; columns: 2; }
footer { position: fixed; bottom: 6mm; left: 0; right: 0; text-align: center; font-size: 7pt; color: #bbb; letter-spacing: 2px; text-transform: uppercase; }
.legend { border: 1px solid #E8DCC2; background: #FBF8F0; padding: 8px 12px; margin-bottom: 8mm; break-inside: avoid; }
.legend-title { font-size: 8pt; letter-spacing: 3px; text-transform: uppercase; color: #999; margin-bottom: 6px; text-align: center; }
.legend-items { display: flex; flex-wrap: wrap; gap: 8px 20px; justify-content: center; }
.legend-item { font-size: 9pt; color: #333; display: inline-flex; align-items: center; }
.legend-item b { font-weight: 400; color: #888; margin-left: 5px; font-size: 8pt; }
.chip { width: 12px; height: 12px; border-radius: 3px; display: inline-block; margin-right: 6px; border: 1px solid rgba(0,0,0,.12); }
.cover .cats { margin: 40px auto 0; max-width: 120mm; }
.cover .cats .ct { font-size: 8pt; letter-spacing: 3px; text-transform: uppercase; color: #999; margin-bottom: 10px; }
.cover .cats .row { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px dotted #E8DCC2; padding: 5px 0; font-size: 10pt; }
.cover .cats .row .n { display: flex; align-items: center; }
.cover .cats .row .m { color: #888; font-size: 9pt; }
</style></head><body>
<div class="cover">
  <div class="mono">Plan de table</div>
  <h1>${escapeXml(title)}</h1>
  <div class="ornament"></div>
  <div class="date">${escapeXml(dateStr)}</div>
  <div class="stats">
    <div class="stat"><div class="v">${tables.length}</div><div class="l">Tables</div></div>
    <div class="stat"><div class="v">${totalSeated}</div><div class="l">Placés</div></div>
    <div class="stat"><div class="v">${totalConfirmed}</div><div class="l">Confirmés</div></div>
  </div>
  ${catStats.length ? `<div class="cats"><div class="ct">Tables par catégorie</div>${catStats.map(s => `<div class="row"><span class="n"><span class="chip" style="background:${s.color}"></span>${escapeXml(s.name)}</span><span class="m">${s.tables} table${s.tables > 1 ? "s" : ""} · ${s.guests} invité${s.guests > 1 ? "s" : ""}</span></div>`).join("")}</div>` : ""}
</div>
<h2>Tables &amp; invités</h2>
${tablesHtml || '<p>Aucune table</p>'}
${unassignedHtml}
<footer>${escapeXml(title)} · ${escapeXml(dateStr)}</footer>
<script>window.onload=()=>setTimeout(()=>window.print(),300);<\/script>
</body></html>`);
    w.document.close();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-card border border-border max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="display text-xl mb-1">Exporter le plan</h3>
        <p className="text-xs text-foreground/60 mb-5">Choisis le format à inclure dans le PDF.</p>
        <div className="space-y-2 mb-6">
          {[
            { v: "list", label: "Mode liste (élégant)", desc: "PDF avec page de garde, tables et invités numérotés." },
            { v: "3d", label: "Vue 3D de la salle", desc: "Bascule sur l'onglet 3D pour capturer la vue actuelle." },
          ].map((o) => (
            <label key={o.v} className={`block border p-3 cursor-pointer ${choice === o.v ? "border-gold-dark bg-gold-dark/5" : "border-border"}`}>
              <div className="flex items-start gap-2">
                <input type="radio" checked={choice === o.v} onChange={() => setChoice(o.v as any)} className="mt-1" />
                <div>
                  <div className="font-medium text-sm">{o.label}</div>
                  <div className="text-xs text-foreground/60 mt-0.5">{o.desc}</div>
                </div>
              </div>
            </label>
          ))}
        </div>
        {useCategories && choice === "list" && (
          <label className="flex items-start gap-2 mb-6 -mt-3 text-sm cursor-pointer">
            <input type="checkbox" checked={keepOrder} onChange={(e) => toggleKeepOrder(e.target.checked)} className="mt-1" />
            <span>
              <span className="font-medium">Garder les tables en ordre</span>
              <span className="block text-xs text-foreground/60 mt-0.5">Les tables sont triées par numéro (Table 1, 2, 3…) ; les catégories sont indiquées par le code couleur avec une légende claire.</span>
            </span>
          </label>
        )}

        <div className="flex gap-2 justify-end">
          <button onClick={onClose} className="px-4 py-2 border border-border text-sm">Annuler</button>
          <button onClick={exportNow} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><FileDown className="w-4 h-4" /> Générer le PDF</button>
        </div>
      </div>
    </div>
  );
}

function escapeXml(s: string) {
  return String(s).replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]!));
}


function Stat({ label, value, color = "" }: any) {
  return (
    <div className="bg-card border border-border p-4">
      <div className="text-xs uppercase tracking-widest text-foreground/60">{label}</div>
      <div className={`display text-2xl mt-1 ${color}`}>{value}</div>
    </div>
  );
}
