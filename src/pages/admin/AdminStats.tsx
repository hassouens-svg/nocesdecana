import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAdmin } from "@/hooks/useAdmin";
import { Eye, Clock, Users, TrendingUp, Loader2, CalendarDays, BarChart3 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

type Stats = {
  total: number;
  today: number;
  week: number;
  month: number;
  unique_sessions: number;
  avg_duration: number;
  daily: { d: string; n: number }[];
  monthly: { m: string; n: number }[];
  top_pages: { path: string; n: number; avg_dur: number }[];
};

function fmtDur(s: number): string {
  if (!s || s <= 0) return "—";
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  if (m <= 0) return `${sec} s`;
  return `${m} min ${sec.toString().padStart(2, "0")} s`;
}

export default function AdminStats() {
  const { isAdmin } = useAdmin();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const { data, error } = await supabase.rpc("admin_site_stats");
      if (error) setError(error.message);
      else setStats(data as unknown as Stats);
    })();
  }, [isAdmin]);

  if (error)
    return (
      <AdminLayout title="Statistiques de visite">
        <div className="text-sm text-red-600">Erreur : {error}</div>
      </AdminLayout>
    );

  if (!stats)
    return (
      <AdminLayout title="Statistiques de visite">
        <Loader2 className="w-5 h-5 animate-spin" />
      </AdminLayout>
    );

  const maxDaily = Math.max(1, ...stats.daily.map((s) => s.n));
  const maxMonthly = Math.max(1, ...stats.monthly.map((s) => s.n));
  const maxPage = Math.max(1, ...stats.top_pages.map((p) => p.n));

  return (
    <AdminLayout title="Statistiques de visite">
      <p className="text-sm text-slate-500 mb-6">
        Audience du site public (pages d'accueil, pages d'invitation, RSVP, souvenirs…). L'espace admin et les tableaux de bord des couples ne sont pas comptabilisés.
      </p>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        <Stat icon={<Eye className="w-4 h-4" />} label="Visites totales" value={String(stats.total)} sub="depuis le lancement du suivi" />
        <Stat icon={<CalendarDays className="w-4 h-4" />} label="Aujourd'hui" value={String(stats.today)} />
        <Stat icon={<TrendingUp className="w-4 h-4" />} label="7 derniers jours" value={String(stats.week)} />
        <Stat icon={<TrendingUp className="w-4 h-4" />} label="30 derniers jours" value={String(stats.month)} />
        <Stat icon={<Users className="w-4 h-4" />} label="Visiteurs uniques" value={String(stats.unique_sessions)} sub="sessions distinctes" />
        <Stat icon={<Clock className="w-4 h-4" />} label="Temps moyen" value={fmtDur(stats.avg_duration)} sub="par page vue" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white border border-slate-200 rounded p-6">
          <div className="text-sm font-semibold text-slate-700 mb-4">Visites par jour — 30 derniers jours</div>
          <div className="flex items-end gap-1 h-40">
            {stats.daily.map((s) => (
              <div
                key={s.d}
                className="flex-1 bg-slate-200 hover:bg-slate-900 transition-colors rounded-sm relative group"
                style={{ height: `${(s.n / maxDaily) * 100}%`, minHeight: "2px" }}
              >
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block bg-slate-900 text-white text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap z-10">
                  {format(parseISO(s.d), "d MMM", { locale: fr })} : {s.n}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-slate-400 mt-2">
            <span>{stats.daily[0] ? format(parseISO(stats.daily[0].d), "d MMM", { locale: fr }) : ""}</span>
            <span>{stats.daily[stats.daily.length - 1] ? format(parseISO(stats.daily[stats.daily.length - 1].d), "d MMM", { locale: fr }) : ""}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded p-6">
          <div className="text-sm font-semibold text-slate-700 mb-4">Visites par mois — 12 derniers mois</div>
          <div className="space-y-2">
            {stats.monthly.map((s) => (
              <div key={s.m} className="flex items-center gap-3">
                <div className="w-20 shrink-0 text-xs text-slate-500 capitalize">
                  {format(parseISO(s.m + "-01"), "MMM yyyy", { locale: fr })}
                </div>
                <div className="flex-1 h-5 bg-slate-100 rounded overflow-hidden">
                  <div className="h-full bg-slate-900" style={{ width: `${(s.n / maxMonthly) * 100}%`, minWidth: s.n > 0 ? "4px" : 0 }} />
                </div>
                <div className="w-10 text-right text-xs font-medium text-slate-700">{s.n}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded">
        <div className="px-6 py-4 border-b border-slate-200 text-sm font-semibold text-slate-700 flex items-center gap-2">
          <BarChart3 className="w-4 h-4" /> Pages les plus visitées
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="text-left px-6 py-3">Page</th>
              <th className="text-left px-6 py-3">Visites</th>
              <th className="text-left px-6 py-3">Temps moyen</th>
              <th className="text-left px-6 py-3 w-1/3">Part</th>
            </tr>
          </thead>
          <tbody>
            {stats.top_pages.map((p) => (
              <tr key={p.path} className="border-t border-slate-100">
                <td className="px-6 py-3 font-medium text-slate-800 max-w-[280px] truncate" title={p.path}>
                  {p.path === "/" ? "/ (accueil)" : p.path}
                </td>
                <td className="px-6 py-3 text-slate-600">{p.n}</td>
                <td className="px-6 py-3 text-slate-600">{fmtDur(p.avg_dur)}</td>
                <td className="px-6 py-3">
                  <div className="h-2 bg-slate-100 rounded overflow-hidden">
                    <div className="h-full bg-slate-900" style={{ width: `${(p.n / maxPage) * 100}%` }} />
                  </div>
                </td>
              </tr>
            ))}
            {stats.top_pages.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-slate-400">
                  Aucune visite enregistrée pour l'instant.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}

function Stat({ icon, label, value, sub }: { icon?: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded p-4">
      <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-500">
        {icon}
        {label}
      </div>
      <div className="text-2xl font-semibold text-slate-900 mt-2">{value}</div>
      {sub && <div className="text-[11px] text-slate-400 mt-1">{sub}</div>}
    </div>
  );
}
