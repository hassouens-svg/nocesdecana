import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { FEATURE_FLAGS, isFeatureEnabled } from "@/lib/featureFlags";
import { Loader2, Search, Check, X, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useAdmin } from "@/hooks/useAdmin";

type WeddingRow = {
  id: string;
  partner1_name: string;
  partner2_name: string;
  slug: string;
  plan: string;
  features_enabled: Record<string, boolean> | null;
  traditional_enabled: boolean | null;
};

export default function AdminFeatures() {
  const { isAdmin } = useAdmin();
  const [rows, setRows] = useState<WeddingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [q, setQ] = useState("");

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("weddings")
      .select("id, partner1_name, partner2_name, slug, plan, features_enabled, traditional_enabled")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setRows((data as WeddingRow[]) || []);
    setLoading(false);
  }
  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  const filtered = useMemo(
    () => rows.filter((w) => !q || `${w.partner1_name} ${w.partner2_name} ${w.slug}`.toLowerCase().includes(q.toLowerCase())),
    [rows, q]
  );

  const enabledCount = (key: string) => rows.filter((w) => isFeatureEnabled(w, key)).length;
  const traditionalCount = rows.filter((w) => !!w.traditional_enabled).length;

  // ---- Bulk actions (tous les comptes) ----
  async function setFeatureForAll(key: string, label: string, enabled: boolean) {
    if (!confirm(`${enabled ? "Activer" : "Masquer"} « ${label} » pour TOUS les ${rows.length} mariages ?`)) return;
    setBusy(`bulk-${key}`);
    const results = await Promise.all(
      rows.map((w) =>
        supabase.from("weddings").update({ features_enabled: { ...(w.features_enabled || {}), [key]: enabled } }).eq("id", w.id)
      )
    );
    const failed = results.filter((r) => r.error).length;
    if (failed) toast.error(`${failed} mise(s) à jour en échec`);
    else toast.success(`« ${label} » ${enabled ? "activé" : "masqué"} pour tous les mariages`);
    setBusy(null);
    load();
  }

  async function setTraditionalForAll(enabled: boolean) {
    if (!confirm(`${enabled ? "Activer" : "Masquer"} l'option traditionnelle pour TOUS les ${rows.length} mariages ?`)) return;
    setBusy("bulk-traditional");
    const { error } = await supabase.from("weddings").update({ traditional_enabled: enabled }).neq("id", "00000000-0000-0000-0000-000000000000");
    if (error) toast.error(error.message);
    else toast.success(`Option traditionnelle ${enabled ? "activée" : "masquée"} partout`);
    setBusy(null);
    load();
  }

  // ---- Actions individuelles (matrice) ----
  async function toggleCell(w: WeddingRow, key: string, enabled: boolean) {
    const next = { ...(w.features_enabled || {}), [key]: enabled };
    setRows((rs) => rs.map((r) => (r.id === w.id ? { ...r, features_enabled: next } : r)));
    const { error } = await supabase.from("weddings").update({ features_enabled: next }).eq("id", w.id);
    if (error) { toast.error(error.message); load(); }
  }

  async function toggleTraditionalCell(w: WeddingRow, enabled: boolean) {
    setRows((rs) => rs.map((r) => (r.id === w.id ? { ...r, traditional_enabled: enabled } : r)));
    const { error } = await supabase.from("weddings").update({ traditional_enabled: enabled }).eq("id", w.id);
    if (error) { toast.error(error.message); load(); }
  }

  async function setAllForWedding(w: WeddingRow, enabled: boolean) {
    const next: Record<string, boolean> = {};
    FEATURE_FLAGS.forEach((f) => { next[f.key] = enabled; });
    setRows((rs) => rs.map((r) => (r.id === w.id ? { ...r, features_enabled: next } : r)));
    const { error } = await supabase.from("weddings").update({ features_enabled: next }).eq("id", w.id);
    if (error) { toast.error(error.message); load(); }
    else toast.success(`${w.partner1_name} & ${w.partner2_name} : tout ${enabled ? "activé" : "masqué"}`);
  }

  return (
    <AdminLayout title="Fonctionnalités">
      {/* Actions groupées */}
      <div className="bg-white border border-slate-200 rounded p-5 mb-6">
        <div className="text-sm font-semibold mb-1">Actions groupées — tous les comptes</div>
        <p className="text-xs text-slate-500 mb-4">
          Activez ou masquez un module pour l'ensemble des mariages en un clic. Le nombre indique combien de comptes l'ont actuellement visible.
        </p>
        {loading ? (
          <div className="py-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {FEATURE_FLAGS.map((f) => (
              <div key={f.key} className="flex items-center justify-between gap-2 border border-slate-100 rounded px-3 py-2">
                <div className="min-w-0">
                  <div className="text-sm text-slate-800 truncate">{f.label}</div>
                  <div className="text-[10px] text-slate-400">{enabledCount(f.key)}/{rows.length} actifs</div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    disabled={busy !== null}
                    onClick={() => setFeatureForAll(f.key, f.label, true)}
                    title="Activer pour tous"
                    className="px-2 py-1 text-[11px] rounded bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    {busy === `bulk-${f.key}` ? <Loader2 className="w-3 h-3 animate-spin" /> : "Tous"}
                  </button>
                  <button
                    disabled={busy !== null}
                    onClick={() => setFeatureForAll(f.key, f.label, false)}
                    title="Masquer pour tous"
                    className="px-2 py-1 text-[11px] rounded bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 disabled:opacity-50"
                  >
                    Aucun
                  </button>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between gap-2 border border-amber-200 bg-amber-50/50 rounded px-3 py-2">
              <div className="min-w-0">
                <div className="text-sm text-slate-800 truncate">Traditionnel africain</div>
                <div className="text-[10px] text-slate-400">{traditionalCount}/{rows.length} actifs</div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button
                  disabled={busy !== null}
                  onClick={() => setTraditionalForAll(true)}
                  className="px-2 py-1 text-[11px] rounded bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-50"
                >
                  {busy === "bulk-traditional" ? <Loader2 className="w-3 h-3 animate-spin" /> : "Tous"}
                </button>
                <button
                  disabled={busy !== null}
                  onClick={() => setTraditionalForAll(false)}
                  className="px-2 py-1 text-[11px] rounded bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 disabled:opacity-50"
                >
                  Aucun
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Matrice par mariage */}
      <div className="bg-white border border-slate-200 rounded">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <div className="text-sm font-semibold">Réglages par mariage</div>
          <div className="relative flex-1 min-w-[200px] max-w-xs ml-auto">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher un mariage…"
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded text-sm"
            />
          </div>
        </div>
        {loading ? (
          <div className="p-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50">
                  <th className="sticky left-0 z-10 bg-slate-50 text-left px-4 py-2 text-xs uppercase text-slate-500 min-w-[180px]">Mariage</th>
                  {FEATURE_FLAGS.map((f) => (
                    <th key={f.key} className="px-2 py-2 align-bottom">
                      <div className="[writing-mode:vertical-rl] rotate-180 text-[10px] uppercase tracking-wide text-slate-500 h-24 flex items-center whitespace-nowrap">
                        {f.label}
                      </div>
                    </th>
                  ))}
                  <th className="px-2 py-2 align-bottom border-l border-amber-200 bg-amber-50/60">
                    <div className="[writing-mode:vertical-rl] rotate-180 text-[10px] uppercase tracking-wide text-amber-700 h-24 flex items-center whitespace-nowrap">
                      Traditionnel
                    </div>
                  </th>
                  <th className="px-3 py-2 text-xs uppercase text-slate-500">Tout</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((w) => (
                  <tr key={w.id} className="border-t border-slate-100 hover:bg-slate-50/60">
                    <td className="sticky left-0 z-10 bg-white px-4 py-2">
                      <Link to={`/admin/mariages/${w.id}?tab=parametres`} className="font-medium text-slate-800 hover:underline flex items-center gap-1">
                        {w.partner1_name} & {w.partner2_name}
                        <ExternalLink className="w-3 h-3 text-slate-400" />
                      </Link>
                      <div className="text-[10px] text-slate-400">/{w.slug} · {w.plan}</div>
                    </td>
                    {FEATURE_FLAGS.map((f) => (
                      <td key={f.key} className="px-2 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={isFeatureEnabled(w, f.key)}
                          onChange={(e) => toggleCell(w, f.key, e.target.checked)}
                          className="w-4 h-4 accent-slate-900 cursor-pointer"
                        />
                      </td>
                    ))}
                    <td className="px-2 py-2 text-center border-l border-amber-100 bg-amber-50/30">
                      <input
                        type="checkbox"
                        checked={!!w.traditional_enabled}
                        onChange={(e) => toggleTraditionalCell(w, e.target.checked)}
                        className="w-4 h-4 accent-amber-600 cursor-pointer"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-1 justify-center">
                        <button onClick={() => setAllForWedding(w, true)} title="Tout activer" className="p-1.5 rounded hover:bg-emerald-50 text-emerald-600">
                          <Check className="w-4 h-4" />
                        </button>
                        <button onClick={() => setAllForWedding(w, false)} title="Tout masquer" className="p-1.5 rounded hover:bg-red-50 text-red-600">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={FEATURE_FLAGS.length + 3} className="px-4 py-8 text-center text-slate-400">Aucun résultat</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
