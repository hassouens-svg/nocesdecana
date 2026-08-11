import { useEffect, useState } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, ArrowLeft, KeyRound, Trash2, Pause, Play } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import { useAdmin } from "@/hooks/useAdmin";
import { FEATURE_FLAGS, isFeatureEnabled } from "@/lib/featureFlags";

const TABS = ["Résumé","Invités","Budget","Tâches","Photos","Paramètres"] as const;

export default function AdminWeddingDetail() {
  const { isAdmin } = useAdmin();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<typeof TABS[number]>(searchParams.get("tab") === "parametres" ? "Paramètres" : "Résumé");
  useEffect(() => { if (searchParams.get("tab") === "parametres") setTab("Paramètres"); }, [searchParams]);
  const [wedding, setWedding] = useState<any>(null);
  const [data, setData] = useState<any>({ guests: [], tasks: [], budget: [], photos: [] });
  const [newPwd, setNewPwd] = useState<string | null>(null);

  async function load() {
    if (!id) return;
    const [{ data: w }, { data: guests }, { data: tasks }, { data: budget }, { data: photos }] = await Promise.all([
      supabase.from("weddings").select("*").eq("id", id).maybeSingle(),
      supabase.from("guests").select("*").eq("wedding_id", id),
      supabase.from("tasks").select("*").eq("wedding_id", id),
      supabase.from("budget_items").select("*").eq("wedding_id", id),
      supabase.from("gallery_photos").select("*").eq("wedding_id", id),
    ]);
    setWedding(w);
    setData({ guests: guests || [], tasks: tasks || [], budget: budget || [], photos: photos || [] });
  }
  useEffect(() => { if (isAdmin) load(); }, [id, isAdmin]);

  async function resetPassword() {
    if (!wedding) return;
    if (!confirm("Générer un nouveau mot de passe pour ce compte ?")) return;
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-reset-password`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ user_id: wedding.user_id }),
    });
    const j = await res.json();
    if (!res.ok) toast.error(j.error || "Erreur"); else setNewPwd(j.password);
  }

  async function changePlan(plan: string) {
    await supabase.from("weddings").update({ plan }).eq("id", id);
    toast.success("Plan modifié"); load();
  }

  async function toggleSuspend() {
    await supabase.from("weddings").update({ is_suspended: !wedding.is_suspended }).eq("id", id);
    load();
  }

  async function toggleFeature(key: string, enabled: boolean) {
    const next = { ...(wedding.features_enabled || {}), [key]: enabled };
    const { error } = await supabase.from("weddings").update({ features_enabled: next }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    setWedding({ ...wedding, features_enabled: next });
    toast.success(enabled ? "Module activé pour ce mariage" : "Module masqué pour ce mariage");
  }

  async function toggleTraditional(enabled: boolean) {
    const { error } = await supabase.from("weddings").update({ traditional_enabled: enabled }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    setWedding({ ...wedding, traditional_enabled: enabled });
    toast.success(enabled ? "Option traditionnelle activée" : "Option traditionnelle masquée");
  }

  async function deleteAll() {
    if (!confirm("Supprimer définitivement ce mariage et toutes ses données ?")) return;
    const { data: { session } } = await supabase.auth.getSession();
    await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-delete-wedding`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ wedding_id: id }),
    });
    window.location.href = "/admin/mariages";
  }

  if (!wedding) return <AdminLayout title="Détail"><Loader2 className="w-5 h-5 animate-spin" /></AdminLayout>;

  const totalBudget = data.budget.reduce((s: number, b: any) => s + Number(b.actual_amount || b.estimated_amount || 0), 0);

  return (
    <AdminLayout title={`${wedding.partner1_name} & ${wedding.partner2_name}`}>
      <Link to="/admin/mariages" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 mb-4"><ArrowLeft className="w-3 h-3" /> Retour</Link>

      <div className="border-b border-slate-200 mb-6 flex gap-1 overflow-x-auto">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm border-b-2 -mb-px whitespace-nowrap ${tab === t ? "border-slate-900 text-slate-900 font-medium" : "border-transparent text-slate-500 hover:text-slate-700"}`}>{t}</button>
        ))}
      </div>

      {tab === "Résumé" && (
        <div className="grid lg:grid-cols-3 gap-4">
          <Card label="Email">{wedding.email}</Card>
          <Card label="Slug"><a href={`/${wedding.slug}`} target="_blank" className="underline">/{wedding.slug}</a></Card>
          <Card label="Date">{wedding.wedding_date ? format(parseISO(wedding.wedding_date), "d MMMM yyyy", { locale: fr }) : "—"}</Card>
          <Card label="Plan"><span className="capitalize">{wedding.plan}</span></Card>
          <Card label="Invités">{data.guests.length}</Card>
          <Card label="RSVP confirmés">{data.guests.filter((g: any) => g.rsvp_status === "confirmed").length}</Card>
          <Card label="Tâches">{data.tasks.length}</Card>
          <Card label="Budget total">{totalBudget.toLocaleString("fr-FR")} €</Card>
          <Card label="Photos">{data.photos.length}</Card>
        </div>
      )}

      {tab === "Invités" && (
        <DataTable rows={data.guests} columns={[
          { h: "Prénom", k: "first_name" }, { h: "Nom", k: "last_name" }, { h: "Email", k: "email" },
          { h: "Côté", k: "side" }, { h: "RSVP", k: "rsvp_status" }, { h: "Personnes", k: "guest_count" },
        ]} />
      )}
      {tab === "Tâches" && (
        <DataTable rows={data.tasks} columns={[{h:"Titre",k:"title"},{h:"Catégorie",k:"category"},{h:"Statut",k:"status"},{h:"Priorité",k:"priority"}]} />
      )}
      {tab === "Budget" && (
        <DataTable rows={data.budget} columns={[{h:"Catégorie",k:"category"},{h:"Prestataire",k:"vendor_name"},{h:"Estimé",k:"estimated_amount"},{h:"Réel",k:"actual_amount"},{h:"Statut",k:"payment_status"}]} />
      )}
      {tab === "Photos" && (
        <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
          {data.photos.map((p: any) => {
            const url = supabase.storage.from("gallery").getPublicUrl(p.storage_path).data.publicUrl;
            return (
              <div key={p.id} className="bg-white border border-slate-200 rounded overflow-hidden">
                <img src={url} alt="" className="w-full h-32 object-cover" />
                <div className="p-2 text-xs">
                  <div className="text-slate-700">{p.uploader_name || "—"}</div>
                  <div className={`mt-1 text-[10px] ${p.is_approved ? "text-emerald-600" : "text-amber-600"}`}>
                    {p.is_approved ? "Approuvée" : "En attente"}{p.has_couple ? " · 💑" : ""}
                  </div>
                </div>
              </div>
            );
          })}
          {data.photos.length === 0 && <div className="col-span-full text-center text-slate-400 py-8">Aucune photo</div>}
        </div>
      )}
      {tab === "Paramètres" && (
        <div className="space-y-4 max-w-xl">
          <div className="bg-white border border-slate-200 rounded p-5">
            <div className="text-sm font-semibold mb-3">Plan tarifaire</div>
            <select value={wedding.plan} onChange={(e) => changePlan(e.target.value)} className="border border-slate-300 rounded px-3 py-2 text-sm">
              <option value="free">Free</option><option value="essentiel">Essentiel</option><option value="premium">Premium</option>
            </select>
          </div>
          <div className="bg-white border border-slate-200 rounded p-5">
            <div className="text-sm font-semibold mb-1">Fonctionnalités visibles</div>
            <p className="text-xs text-slate-500 mb-4">Cochez les modules visibles dans le tableau de bord du couple. Décoché = masqué du menu et inaccessible par URL.</p>
            <div className="grid sm:grid-cols-2 gap-x-4 gap-y-2">
              {FEATURE_FLAGS.map((f) => (
                <label key={f.key} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isFeatureEnabled(wedding, f.key)}
                    onChange={(e) => toggleFeature(f.key, e.target.checked)}
                    className="w-4 h-4 accent-slate-900"
                  />
                  {f.label}
                </label>
              ))}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded p-5">
            <div className="text-sm font-semibold mb-1">Mariage traditionnel africain</div>
            <p className="text-xs text-slate-500 mb-3">Affiche l'option « Traditionnel africain » (rideau en pagne, Dot, Familles, Programme…) dans la page « Ma Page » du couple.</p>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={!!wedding.traditional_enabled}
                onChange={(e) => toggleTraditional(e.target.checked)}
                className="w-4 h-4 accent-slate-900"
              />
              Option traditionnelle visible pour ce mariage
            </label>
          </div>
          <div className="bg-white border border-slate-200 rounded p-5">
            <div className="text-sm font-semibold mb-2">Réinitialiser le mot de passe</div>
            <p className="text-xs text-slate-500 mb-3">Génère un nouveau mot de passe à transmettre au couple. Affiché une seule fois.</p>
            <button onClick={resetPassword} className="inline-flex items-center gap-2 bg-slate-900 text-white text-sm px-4 py-2 rounded hover:bg-slate-800"><KeyRound className="w-4 h-4" /> Générer</button>
            {newPwd && (
              <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded">
                <div className="text-xs text-amber-800">Nouveau mot de passe (à copier maintenant) :</div>
                <code className="block mt-1 font-mono text-sm bg-white px-2 py-1 rounded select-all">{newPwd}</code>
              </div>
            )}
          </div>
          <div className="bg-white border border-slate-200 rounded p-5">
            <div className="text-sm font-semibold mb-3">Statut du compte</div>
            <button onClick={toggleSuspend} className="inline-flex items-center gap-2 border border-slate-300 text-sm px-4 py-2 rounded hover:bg-slate-50">
              {wedding.is_suspended ? <><Play className="w-4 h-4 text-emerald-600" /> Réactiver</> : <><Pause className="w-4 h-4 text-amber-600" /> Suspendre</>}
            </button>
          </div>
          <div className="bg-red-50 border border-red-200 rounded p-5">
            <div className="text-sm font-semibold text-red-900 mb-2">Zone dangereuse</div>
            <button onClick={deleteAll} className="inline-flex items-center gap-2 bg-red-600 text-white text-sm px-4 py-2 rounded hover:bg-red-700"><Trash2 className="w-4 h-4" /> Supprimer le mariage</button>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

function Card({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-slate-200 rounded p-4">
      <div className="text-xs uppercase tracking-widest text-slate-500">{label}</div>
      <div className="mt-2 text-sm text-slate-900">{children}</div>
    </div>
  );
}

function DataTable({ rows, columns }: { rows: any[]; columns: { h: string; k: string }[] }) {
  if (!rows.length) return <div className="bg-white border border-slate-200 rounded p-8 text-center text-slate-400 text-sm">Aucune donnée</div>;
  return (
    <div className="bg-white border border-slate-200 rounded overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>{columns.map(c => <th key={c.k} className="text-left px-4 py-2">{c.h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-100">
              {columns.map(c => <td key={c.k} className="px-4 py-2 text-slate-700">{String(r[c.k] ?? "—")}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
