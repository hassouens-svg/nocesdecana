import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, UserPlus, Sparkles } from "lucide-react";
import { toast } from "sonner";

export default function AdminAccounts() {
  const [form, setForm] = useState({ partner1_name: "", partner2_name: "", email: "", password: "", wedding_date: "", plan: "free", slug: "" });
  const [planners, setPlanners] = useState<any[]>([]);
  const [plannerId, setPlannerId] = useState("");
  const [clientLabel, setClientLabel] = useState("");

  useEffect(() => {
    supabase.from("planner_profiles").select("user_id,first_name,last_name,company,email")
      .order("created_at", { ascending: false })
      .then(({ data }) => setPlanners(data || []));
  }, []);
  const [loading, setLoading] = useState(false);
  const [seedLoading, setSeedLoading] = useState(false);
  const [seedResult, setSeedResult] = useState<any>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-create-couple`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify(plannerId ? { ...form, planner_user_id: plannerId, client_label: clientLabel } : form),
    });
    const j = await res.json();
    setLoading(false);
    if (!res.ok) toast.error(j.error || "Erreur"); else {
      toast.success(plannerId ? "Mariage créé et attribué à l'organisateur" : "Compte couple créé");
      setClientLabel("");
      setForm({ partner1_name: "", partner2_name: "", email: "", password: "", wedding_date: "", plan: "free", slug: "" });
    }
  }

  async function seedFake() {
    setSeedLoading(true); setSeedResult(null);
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-seed-fake`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
    });
    const j = await res.json();
    setSeedLoading(false);
    if (!res.ok) toast.error(j.error || "Erreur"); else { setSeedResult(j); toast.success("Mariage de test créé"); }
  }

  return (
    <AdminLayout title="Gestion des comptes">
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded p-6">
          <div className="flex items-center gap-2 mb-4"><UserPlus className="w-4 h-4" /><h2 className="text-sm font-semibold">Créer un compte couple</h2></div>
          <form onSubmit={submit} className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Prénom Marié 1" value={form.partner1_name} onChange={(v) => setForm({ ...form, partner1_name: v })} />
              <Field label="Prénom Marié 2" value={form.partner2_name} onChange={(v) => setForm({ ...form, partner2_name: v })} />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-slate-500">Attribuer à un organisateur (optionnel)</label>
              <select value={plannerId} onChange={(e) => setPlannerId(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm">
                <option value="">Aucun — créer un compte couple</option>
                {planners.map((p) => (
                  <option key={p.user_id} value={p.user_id}>
                    {p.first_name} {p.last_name || ""}{p.company ? ` — ${p.company}` : ""} ({p.email})
                  </option>
                ))}
              </select>
            </div>
            {plannerId && (
              <Field label="Libellé client (optionnel)" value={clientLabel} onChange={setClientLabel} required={false} />
            )}
            <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required={!plannerId} />
            {!plannerId && <Field label="Mot de passe initial" value={form.password} onChange={(v) => setForm({ ...form, password: v })} />}
            <Field label="Slug URL (nocesdecana.app/<slug>)" value={form.slug} onChange={(v) => setForm({ ...form, slug: v.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date du mariage" type="date" value={form.wedding_date} onChange={(v) => setForm({ ...form, wedding_date: v })} required={false} />
              <div>
                <label className="text-xs uppercase tracking-widest text-slate-500">Plan</label>
                <select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })} className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm">
                  <option value="free">Free</option><option value="essentiel">Essentiel</option><option value="premium">Premium</option>
                </select>
              </div>
            </div>
            <button disabled={loading} className="w-full bg-slate-900 text-white py-2.5 rounded text-sm uppercase tracking-widest hover:bg-slate-800 disabled:opacity-50 flex items-center justify-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />} Créer le compte
            </button>
          </form>
        </div>

        <div className="bg-white border border-slate-200 rounded p-6">
          <div className="flex items-center gap-2 mb-4"><Sparkles className="w-4 h-4 text-amber-500" /><h2 className="text-sm font-semibold">Créer un mariage de test (démo)</h2></div>
          <p className="text-xs text-slate-500 mb-4">Génère un compte couple fictif (Claire & Julien) avec 40 invités, des tâches, du budget, des prestataires, des menus, un livre d'or, des cadeaux et une cagnotte.</p>
          <button onClick={seedFake} disabled={seedLoading} className="bg-amber-500 text-white px-4 py-2 rounded text-sm hover:bg-amber-600 disabled:opacity-50 flex items-center gap-2">
            {seedLoading && <Loader2 className="w-4 h-4 animate-spin" />} Générer un mariage de test
          </button>
          {seedResult && (
            <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded text-sm">
              <div className="font-semibold text-emerald-900 mb-2">Compte créé ✓</div>
              <div className="space-y-1 text-emerald-800 text-xs">
                <div>Email : <code className="bg-white px-1 rounded select-all">{seedResult.email}</code></div>
                <div>Mot de passe : <code className="bg-white px-1 rounded select-all">{seedResult.password}</code></div>
                <div>URL publique : <a href={`/${seedResult.slug}`} target="_blank" className="underline">/{seedResult.slug}</a></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

function Field({ label, value, onChange, type = "text", required = true }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-slate-500">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required}
        className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-slate-900" />
    </div>
  );
}
