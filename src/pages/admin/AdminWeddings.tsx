import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Search, Loader2, Trash2, Pause, Play, Settings2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import { useAdmin } from "@/hooks/useAdmin";

export default function AdminWeddings() {
  const { isAdmin } = useAdmin();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  async function load() {
    setLoading(true);
    const { data: weddings } = await supabase.from("weddings").select("*").order("created_at", { ascending: false });
    const ids = (weddings || []).map(w => w.id);
    let guestStats: Record<string, { total: number; confirmed: number }> = {};
    let budgetStats: Record<string, number> = {};
    if (ids.length) {
      const { data: gs } = await supabase.from("guests").select("wedding_id, rsvp_status").in("wedding_id", ids);
      (gs || []).forEach((g: any) => {
        const s = guestStats[g.wedding_id] || { total: 0, confirmed: 0 };
        s.total++; if (g.rsvp_status === "confirmed") s.confirmed++;
        guestStats[g.wedding_id] = s;
      });
      const { data: bs } = await supabase.from("budget_items").select("wedding_id, actual_amount, estimated_amount").in("wedding_id", ids);
      (bs || []).forEach((b: any) => { budgetStats[b.wedding_id] = (budgetStats[b.wedding_id] || 0) + Number(b.actual_amount || b.estimated_amount || 0); });
    }
    setRows((weddings || []).map(w => ({ ...w, _guests: guestStats[w.id] || { total: 0, confirmed: 0 }, _budget: budgetStats[w.id] || 0 })));
    setLoading(false);
  }
  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  const filtered = useMemo(() => rows.filter(r => {
    if (q && !`${r.partner1_name} ${r.partner2_name} ${r.email}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (planFilter !== "all" && r.plan !== planFilter) return false;
    const today = new Date().toISOString().slice(0,10);
    if (statusFilter === "actif" && (r.is_suspended || (r.wedding_date && r.wedding_date < today))) return false;
    if (statusFilter === "suspendu" && !r.is_suspended) return false;
    if (statusFilter === "passe" && (!r.wedding_date || r.wedding_date >= today)) return false;
    return true;
  }), [rows, q, planFilter, statusFilter]);

  async function toggleSuspend(w: any) {
    const { error } = await supabase.from("weddings").update({ is_suspended: !w.is_suspended }).eq("id", w.id);
    if (error) toast.error(error.message); else { toast.success(w.is_suspended ? "Réactivé" : "Suspendu"); load(); }
  }

  async function changePlan(w: any, plan: string) {
    const { error } = await supabase.from("weddings").update({ plan }).eq("id", w.id);
    if (error) toast.error(error.message); else { toast.success("Plan mis à jour"); load(); }
  }

  async function removeWedding(w: any) {
    if (!confirm(`Supprimer définitivement le mariage de ${w.partner1_name} & ${w.partner2_name} et toutes ses données ?`)) return;
    const { data: { session } } = await supabase.auth.getSession();
    const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-delete-wedding`;
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ wedding_id: w.id }) });
    const j = await res.json();
    if (!res.ok) toast.error(j.error || "Erreur"); else { toast.success("Mariage supprimé"); load(); }
  }

  return (
    <AdminLayout title="Tous les mariages">
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher par nom ou email"
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded text-sm" />
        </div>
        <select value={planFilter} onChange={(e) => setPlanFilter(e.target.value)} className="bg-white border border-slate-200 rounded px-3 py-2 text-sm">
          <option value="all">Tous les plans</option><option value="free">Free</option><option value="essentiel">Essentiel</option><option value="premium">Premium</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-white border border-slate-200 rounded px-3 py-2 text-sm">
          <option value="all">Tous statuts</option><option value="actif">Actifs</option><option value="suspendu">Suspendus</option><option value="passe">Passés</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded overflow-x-auto">
        {loading ? <div className="p-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div> : (
          <table className="w-full text-sm min-w-[1100px]">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="text-left px-4 py-3">Couple</th>
                <th className="text-left px-4 py-3">Email</th>
                <th className="text-left px-4 py-3">Slug</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Plan</th>
                <th className="text-right px-4 py-3">Invités</th>
                <th className="text-right px-4 py-3">RSVP</th>
                <th className="text-right px-4 py-3">Budget</th>
                <th className="text-left px-4 py-3">Statut</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(w => (
                <tr key={w.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium"><Link to={`/admin/mariages/${w.id}`} className="hover:underline">{w.partner1_name} & {w.partner2_name}</Link></td>
                  <td className="px-4 py-3 text-slate-600 text-xs">{w.email}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">/{w.slug}</td>
                  <td className="px-4 py-3 text-slate-600">{w.wedding_date ? format(parseISO(w.wedding_date), "d MMM yyyy", { locale: fr }) : "—"}</td>
                  <td className="px-4 py-3">
                    <select value={w.plan} onChange={(e) => changePlan(w, e.target.value)} className="text-xs border border-slate-200 rounded px-2 py-1">
                      <option value="free">Free</option><option value="essentiel">Essentiel</option><option value="premium">Premium</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">{w._guests.total}</td>
                  <td className="px-4 py-3 text-right">{w._guests.confirmed}</td>
                  <td className="px-4 py-3 text-right">{w._budget.toLocaleString("fr-FR")} €</td>
                  <td className="px-4 py-3">{w.is_suspended ? <span className="text-red-600 text-xs">Suspendu</span> : <span className="text-emerald-600 text-xs">Actif</span>}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Link to={`/admin/mariages/${w.id}?tab=parametres`} className="p-1.5 hover:bg-slate-100 rounded" title="Fonctionnalités & paramètres">
                        <Settings2 className="w-3.5 h-3.5 text-slate-600" />
                      </Link>
                      <button onClick={() => toggleSuspend(w)} className="p-1.5 hover:bg-slate-100 rounded" title={w.is_suspended ? "Réactiver" : "Suspendre"}>
                        {w.is_suspended ? <Play className="w-3.5 h-3.5 text-emerald-600" /> : <Pause className="w-3.5 h-3.5 text-amber-600" />}
                      </button>
                      <button onClick={() => removeWedding(w)} className="p-1.5 hover:bg-red-50 rounded text-red-600" title="Supprimer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={10} className="px-4 py-8 text-center text-slate-400">Aucun résultat</td></tr>}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
}
