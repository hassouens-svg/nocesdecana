import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Heart, Users, Camera, TrendingUp, Loader2 } from "lucide-react";
import { format, parseISO, subDays } from "date-fns";
import { fr } from "date-fns/locale";

import { useAdmin } from "@/hooks/useAdmin";

export default function AdminDashboard() {
  const { isAdmin } = useAdmin();
  const [stats, setStats] = useState<any>(null);
  const [recent, setRecent] = useState<any[]>([]);
  const [signupSeries, setSignupSeries] = useState<{ d: string; n: number }[]>([]);

  useEffect(() => { if (!isAdmin) return; (async () => {
    const today = new Date().toISOString().slice(0,10);
    const sevenAgo = subDays(new Date(), 7).toISOString();
    const thirtyAgo = subDays(new Date(), 30).toISOString();

    const [{ data: weddings, count: totalWed }, { count: futureWed }, { count: pastWed },
           { count: newWeek }, { count: newMonth },
           { data: planAgg },
           { count: totalGuests }, { count: totalPhotos }] = await Promise.all([
      supabase.from("weddings").select("id, partner1_name, partner2_name, slug, plan, created_at, wedding_date, is_suspended", { count: "exact" }).order("created_at", { ascending: false }).limit(20),
      supabase.from("weddings").select("id", { count: "exact", head: true }).gte("wedding_date", today),
      supabase.from("weddings").select("id", { count: "exact", head: true }).lt("wedding_date", today),
      supabase.from("weddings").select("id", { count: "exact", head: true }).gte("created_at", sevenAgo),
      supabase.from("weddings").select("id", { count: "exact", head: true }).gte("created_at", thirtyAgo),
      supabase.from("weddings").select("plan"),
      supabase.from("guests").select("id", { count: "exact", head: true }),
      supabase.from("gallery_photos").select("id", { count: "exact", head: true }),
    ]);

    const planCounts: Record<string, number> = { free: 0, essentiel: 0, premium: 0 };
    (planAgg || []).forEach((r: any) => { planCounts[r.plan] = (planCounts[r.plan] || 0) + 1; });

    setRecent(weddings || []);
    setStats({ totalWed: totalWed || 0, futureWed: futureWed || 0, pastWed: pastWed || 0, newWeek: newWeek || 0, newMonth: newMonth || 0, planCounts, totalGuests: totalGuests || 0, totalPhotos: totalPhotos || 0 });

    // signup series last 30 days
    const { data: signups } = await supabase.from("weddings").select("created_at").gte("created_at", thirtyAgo);
    const buckets: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) {
      const k = format(subDays(new Date(), i), "yyyy-MM-dd");
      buckets[k] = 0;
    }
    (signups || []).forEach((s: any) => {
      const k = s.created_at.slice(0,10);
      if (k in buckets) buckets[k]++;
    });
    setSignupSeries(Object.entries(buckets).map(([d, n]) => ({ d, n })));
  })(); }, [isAdmin]);

  if (!stats) return <AdminLayout title="Vue globale"><Loader2 className="w-5 h-5 animate-spin" /></AdminLayout>;

  const max = Math.max(1, ...signupSeries.map(s => s.n));

  return (
    <AdminLayout title="Vue globale">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Stat icon={<Heart className="w-4 h-4" />} label="Mariages totaux" value={stats.totalWed} />
        <Stat icon={<TrendingUp className="w-4 h-4" />} label="Mariages à venir" value={stats.futureWed} />
        <Stat icon={<Users className="w-4 h-4" />} label="Invités totaux" value={stats.totalGuests} />
        <Stat icon={<Camera className="w-4 h-4" />} label="Photos uploadées" value={stats.totalPhotos} />
        <Stat label="Nouveaux (7 jours)" value={stats.newWeek} />
        <Stat label="Nouveaux (30 jours)" value={stats.newMonth} />
        <Stat label="Mariages passés" value={stats.pastWed} />
        <Stat label="Plan Premium" value={stats.planCounts.premium || 0} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white border border-slate-200 rounded p-6">
          <div className="text-sm font-semibold text-slate-700 mb-4">Répartition par plan</div>
          {(["free","essentiel","premium"] as const).map(p => {
            const v = stats.planCounts[p] || 0;
            const total = stats.totalWed || 1;
            const pct = (v/total)*100;
            return (
              <div key={p} className="mb-3">
                <div className="flex justify-between text-xs text-slate-600 mb-1">
                  <span className="capitalize">{p}</span><span>{v}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded overflow-hidden"><div className="h-full bg-slate-900" style={{ width: `${pct}%` }} /></div>
              </div>
            );
          })}
        </div>
        <div className="bg-white border border-slate-200 rounded p-6">
          <div className="text-sm font-semibold text-slate-700 mb-4">Inscriptions — 30 derniers jours</div>
          <div className="flex items-end gap-1 h-32">
            {signupSeries.map(s => (
              <div key={s.d} className="flex-1 bg-slate-200 hover:bg-slate-900 transition-colors rounded-sm relative group" style={{ height: `${(s.n/max)*100}%`, minHeight: "2px" }}>
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block bg-slate-900 text-white text-[10px] px-1 rounded whitespace-nowrap">{s.d}: {s.n}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded">
        <div className="px-6 py-4 border-b border-slate-200 text-sm font-semibold text-slate-700">Derniers mariages créés</div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="text-left px-6 py-3">Couple</th>
              <th className="text-left px-6 py-3">Date du mariage</th>
              <th className="text-left px-6 py-3">Plan</th>
              <th className="text-left px-6 py-3">Inscription</th>
              <th className="text-left px-6 py-3">Statut</th>
              <th className="text-right px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((w) => (
              <tr key={w.id} className="border-t border-slate-100">
                <td className="px-6 py-3 font-medium">{w.partner1_name} & {w.partner2_name}</td>
                <td className="px-6 py-3 text-slate-600">{w.wedding_date ? format(parseISO(w.wedding_date), "d MMM yyyy", { locale: fr }) : "—"}</td>
                <td className="px-6 py-3"><span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs capitalize">{w.plan}</span></td>
                <td className="px-6 py-3 text-slate-500">{format(parseISO(w.created_at), "d MMM yyyy", { locale: fr })}</td>
                <td className="px-6 py-3">{w.is_suspended ? <span className="text-red-600 text-xs">Suspendu</span> : <span className="text-emerald-600 text-xs">Actif</span>}</td>
                <td className="px-6 py-3 text-right"><Link to={`/admin/mariages/${w.id}`} className="text-slate-900 underline text-xs">Voir</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}

function Stat({ icon, label, value }: { icon?: React.ReactNode; label: string; value: number }) {
  return (
    <div className="bg-white border border-slate-200 rounded p-4">
      <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-500">{icon}{label}</div>
      <div className="text-2xl font-semibold text-slate-900 mt-2">{value}</div>
    </div>
  );
}
