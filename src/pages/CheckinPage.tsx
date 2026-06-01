import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Search, CheckCircle2, Users, X, MapPin, Utensils } from "lucide-react";
import { toast } from "sonner";

export default function CheckinPage() {
  const { token } = useParams();
  const [params] = useSearchParams();
  const focusGuestId = params.get("g");

  const [wedding, setWedding] = useState<any>(null);
  const [guests, setGuests] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "checked">("all");
  const [focused, setFocused] = useState<any>(null);

  const load = async () => {
    if (!token) { setLoading(false); return; }
    const { data: wRows } = await supabase.rpc("get_wedding_for_checkin", { _token: token });
    const w = Array.isArray(wRows) ? wRows[0] : wRows;
    if (!w) { setLoading(false); return; }
    setWedding(w);
    const [{ data: g }, { data: t }] = await Promise.all([
      supabase.rpc("get_guests_for_checkin", { _token: token }),
      supabase.rpc("get_plan_tables_for_checkin", { _token: token }),
    ]);
    const guestsList = (g || []).slice().sort((a: any, b: any) => (a.first_name || "").localeCompare(b.first_name || ""));
    setGuests(guestsList);
    setTables(t || []);
    setLoading(false);

    if (focusGuestId) {
      const found = guestsList.find((x: any) => x.id === focusGuestId);
      if (found) setFocused(found);
    }
  };
  useEffect(() => { load(); }, [token]);

  const checkin = async (guest: any, value: boolean) => {
    const { error } = await supabase.from("guests")
      .update({ checked_in: value, checked_in_at: value ? new Date().toISOString() : null })
      .eq("id", guest.id);
    if (error) { toast.error(error.message); return; }
    toast.success(value ? `${guest.first_name} : bienvenue ✓` : "Annulé");
    setGuests(prev => prev.map(g => g.id === guest.id ? { ...g, checked_in: value, checked_in_at: value ? new Date().toISOString() : null } : g));
    if (focused?.id === guest.id) setFocused({ ...focused, checked_in: value });
  };

  const filtered = useMemo(() => {
    return guests.filter(g => {
      if (filter === "pending" && g.checked_in) return false;
      if (filter === "checked" && !g.checked_in) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!`${g.first_name} ${g.last_name || ""}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [guests, search, filter]);

  const counts = {
    total: guests.length,
    confirmed: guests.filter(g => g.rsvp_status === "yes").length,
    checked: guests.filter(g => g.checked_in).length,
  };

  const tableName = (id?: string) => tables.find(t => t.id === id)?.name;

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin" /></div>;
  if (!wedding) return <div className="min-h-screen flex items-center justify-center text-foreground/60">Lien invalide.</div>;

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="border-b border-border bg-card sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-foreground/50">Check-in invités</div>
              <div className="display text-lg leading-tight">{wedding.partner1_name} & {wedding.partner2_name}</div>
            </div>
            <div className="text-right">
              <div className="text-2xl display">{counts.checked}<span className="text-foreground/40 text-base">/{counts.confirmed}</span></div>
              <div className="text-[10px] uppercase tracking-widest text-foreground/50">arrivés</div>
            </div>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-foreground/40" />
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher un invité…"
              className="w-full pl-9 pr-3 py-3 border border-border bg-background text-base"
            />
          </div>
          <div className="flex gap-1 mt-2">
            {[
              { id: "all", label: `Tous (${counts.total})` },
              { id: "pending", label: `À pointer (${counts.total - counts.checked})` },
              { id: "checked", label: `Arrivés (${counts.checked})` },
            ].map(f => (
              <button key={f.id} onClick={() => setFilter(f.id as any)}
                className={`flex-1 text-xs py-1.5 ${filter === f.id ? "bg-soft-black text-ivory" : "bg-secondary text-foreground/70"}`}>
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-4 space-y-2">
        {filtered.length === 0 && <div className="text-center text-foreground/60 py-12 text-sm">Aucun invité</div>}
        {filtered.map(g => {
          const tbl = tableName(g.table_id);
          return (
            <button key={g.id} onClick={() => setFocused(g)}
              className={`w-full text-left bg-card border p-4 flex items-center justify-between gap-3 transition-colors ${g.checked_in ? "border-emerald-300 bg-emerald-50/40" : "border-border"}`}>
              <div className="min-w-0 flex-1">
                <div className="font-medium">{g.first_name} {g.last_name || ""}</div>
                <div className="flex flex-wrap gap-2 mt-1 text-xs text-foreground/60">
                  {g.guest_count > 1 && <span>👥 {g.guest_count}</span>}
                  {tbl && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{tbl}</span>}
                  {g.rsvp_status === "yes" && <span className="text-emerald-700">RSVP ✓</span>}
                  {g.rsvp_status === "no" && <span className="text-destructive">Refusé</span>}
                  {(!g.rsvp_status || g.rsvp_status === "no_response") && <span className="text-amber-700">Sans réponse</span>}
                </div>
              </div>
              {g.checked_in ? (
                <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
              ) : (
                <span className="text-xs px-3 py-2 bg-soft-black text-ivory shrink-0">Pointer</span>
              )}
            </button>
          );
        })}
      </main>

      {focused && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end md:items-center justify-center p-0 md:p-6" onClick={() => setFocused(null)}>
          <div className="bg-card w-full md:max-w-md md:rounded shadow-elegant" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start p-5 border-b border-border">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-foreground/50">Invité</div>
                <div className="display text-2xl">{focused.first_name} {focused.last_name || ""}</div>
              </div>
              <button onClick={() => setFocused(null)}><X className="w-5 h-5" /></button>
            </div>

            <div className="p-5 space-y-3 text-sm">
              {tableName(focused.table_id) ? (
                <div className="bg-gold-soft/30 border border-gold-dark/30 p-4 text-center">
                  <div className="text-[10px] uppercase tracking-widest text-foreground/60">Votre table</div>
                  <div className="display text-3xl mt-1 text-gold-dark">{tableName(focused.table_id)}</div>
                  {focused.seat_number && <div className="text-xs mt-1 text-foreground/70">Place n°{focused.seat_number}</div>}
                </div>
              ) : (
                <div className="text-center text-foreground/60 text-xs py-2">Pas de table assignée</div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-secondary/40 p-3"><div className="text-foreground/50 uppercase tracking-widest text-[10px]">Personnes</div><div className="text-base mt-0.5">{focused.guest_count || 1}</div></div>
                <div className="bg-secondary/40 p-3"><div className="text-foreground/50 uppercase tracking-widest text-[10px]">RSVP</div><div className="text-base mt-0.5">{focused.rsvp_status === "yes" ? "Confirmé" : focused.rsvp_status === "no" ? "Refusé" : "—"}</div></div>
              </div>

              {(focused.starter_choice || focused.main_choice || focused.dessert_choice) && (
                <div className="bg-secondary/30 p-3">
                  <div className="text-[10px] uppercase tracking-widest text-foreground/50 flex items-center gap-1 mb-1"><Utensils className="w-3 h-3" /> Menu</div>
                  {focused.starter_choice && <div>Entrée : {focused.starter_choice}</div>}
                  {focused.main_choice && <div>Plat : {focused.main_choice}</div>}
                  {focused.dessert_choice && <div>Dessert : {focused.dessert_choice}</div>}
                </div>
              )}

              {focused.dietary?.length > 0 && (
                <div className="text-xs text-foreground/70">⚠️ Régime : {focused.dietary.join(", ")}</div>
              )}
            </div>

            <div className="p-4 border-t border-border">
              {focused.checked_in ? (
                <button onClick={() => checkin(focused, false)} className="w-full py-3 border border-border text-sm">Annuler le pointage</button>
              ) : (
                <button onClick={() => checkin(focused, true)} className="w-full py-4 bg-emerald-600 text-white font-medium flex items-center justify-center gap-2"><CheckCircle2 className="w-5 h-5" /> Marquer comme arrivé</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
