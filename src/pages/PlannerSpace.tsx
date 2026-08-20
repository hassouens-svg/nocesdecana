import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { setActiveWedding } from "@/hooks/useWedding";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { Loader2, Plus, ExternalLink, LogOut, LayoutDashboard, Save } from "lucide-react";

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export default function PlannerSpace() {
  const nav = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [weddings, setWeddings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [form, setForm] = useState({ p1: "", p2: "", date: "", hasDate: true, label: "" });

  useEffect(() => {
    if (authLoading) return;
    if (!user) { nav("/connexion", { replace: true }); return; }
    (async () => {
      const [{ data: prof }, { data: rows }] = await Promise.all([
        supabase.from("planner_profiles").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("weddings").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      setProfile(prof || null);
      setWeddings(rows || []);
      setLoading(false);
    })();
  }, [user, authLoading, nav]);

  const createWedding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.p1.trim()) return toast.error("Indiquez au moins un prénom");
    setCreating(true);
    try {
      const base = slugify(`${form.p1}-et-${form.p2 || "mariage"}`) || `mariage-${Date.now()}`;
      let slug = base;
      for (let i = 0; i < 5; i++) {
        const { data: taken } = await supabase.from("weddings").select("id").eq("slug", slug).maybeSingle();
        if (!taken) break;
        slug = `${base}-${Math.floor(Math.random() * 900 + 100)}`;
      }
      const { data, error } = await supabase.from("weddings").insert({
        user_id: user.id,
        planner_id: user.id,
        client_label: form.label.trim() || `${form.p1} & ${form.p2 || "…"}`,
        slug,
        partner1_name: form.p1.trim(),
        partner2_name: form.p2.trim() || "À compléter",
        email: profile?.email || user.email || "",
        wedding_date: form.hasDate && form.date ? form.date : null,
      }).select("*").single();
      if (error) throw error;
      setWeddings((w) => [data, ...w]);
      setForm({ p1: "", p2: "", date: "", hasDate: true, label: "" });
      toast.success("Mariage client créé");
    } catch (err: any) {
      toast.error(err.message || "Erreur");
    } finally {
      setCreating(false);
    }
  };

  const open = (id: string) => {
    setActiveWedding(id);
    nav("/dashboard");
  };

  const saveProfile = async () => {
    if (!user || !profile) return;
    setSavingProfile(true);
    const { error } = await supabase.from("planner_profiles").update({
      first_name: profile.first_name, last_name: profile.last_name,
      company: profile.company, phone: profile.phone,
    }).eq("user_id", user.id);
    setSavingProfile(false);
    error ? toast.error(error.message) : toast.success("Profil enregistré");
  };

  if (loading || authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="h-20 border-b border-border bg-card/50 backdrop-blur sticky top-0 z-30 flex items-center justify-between px-4 md:px-10">
        <Link to="/" className="italiana text-2xl tracking-wider">Noces de Cana</Link>
        <div className="flex items-center gap-4">
          <span className="hidden sm:block text-xs uppercase tracking-widest text-foreground/50">Espace organisateur</span>
          <button onClick={async () => { await supabase.auth.signOut(); nav("/"); }} className="flex items-center gap-2 text-sm text-foreground/60 hover:text-destructive">
            <LogOut className="w-4 h-4" /> Déconnexion
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 md:p-10 space-y-10">
        <div>
          <h1 className="display text-3xl md:text-4xl mb-2">
            Bonjour {profile?.first_name || ""}
          </h1>
          <p className="text-sm text-foreground/60">Gérez tous les mariages de vos clients depuis un seul espace.</p>
        </div>

        {/* Mariages clients */}
        <section className="space-y-4">
          <h2 className="text-xs uppercase tracking-widest text-foreground/50">Mes mariages clients ({weddings.length})</h2>
          {weddings.length === 0 ? (
            <p className="text-sm text-foreground/50 border border-dashed border-border p-6">Aucun mariage pour le moment — créez le premier ci-dessous.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {weddings.map((w) => (
                <div key={w.id} className="border border-border bg-card p-5 space-y-3">
                  <div>
                    <div className="display text-xl">{w.client_label || `${w.partner1_name} & ${w.partner2_name}`}</div>
                    <div className="text-xs uppercase tracking-widest text-foreground/50 mt-1">
                      {w.wedding_date ? format(parseISO(w.wedding_date), "d MMMM yyyy", { locale: fr }) : "Date à définir"}
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={() => open(w.id)} className="flex items-center gap-2 px-3 py-2 text-xs uppercase tracking-widest bg-soft-black text-ivory hover:bg-gradient-gold hover:text-soft-black transition-all">
                      <LayoutDashboard className="w-3.5 h-3.5" /> Tableau de bord
                    </button>
                    <a href={`/${w.slug}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-3 py-2 text-xs uppercase tracking-widest border border-border hover:border-gold-dark">
                      <ExternalLink className="w-3.5 h-3.5" /> Page
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Création */}
        <section className="border border-border bg-card p-6">
          <h2 className="text-xs uppercase tracking-widest text-foreground/50 mb-4">Nouveau mariage client</h2>
          <form onSubmit={createWedding} className="grid md:grid-cols-2 gap-4">
            <Field label="Prénom marié·e 1" value={form.p1} onChange={(v: string) => setForm({ ...form, p1: v })} />
            <Field label="Prénom marié·e 2" value={form.p2} onChange={(v: string) => setForm({ ...form, p2: v })} />
            <Field label="Libellé client (optionnel)" value={form.label} onChange={(v: string) => setForm({ ...form, label: v })} />
            <div>
              <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Date</label>
              <div className="flex gap-2">
                <input type="date" disabled={!form.hasDate} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="flex-1 bg-secondary/40 border border-border py-3 px-4 text-sm focus:outline-none focus:border-gold-dark disabled:opacity-40" />
                <button type="button" onClick={() => setForm({ ...form, hasDate: !form.hasDate })}
                  className={`px-3 text-[11px] uppercase tracking-widest border ${form.hasDate ? "border-border text-foreground/60" : "border-gold-dark bg-gold/10"}`}>
                  À définir
                </button>
              </div>
            </div>
            <div className="md:col-span-2">
              <button type="submit" disabled={creating} className="flex items-center gap-2 px-5 py-3 bg-soft-black text-ivory text-xs uppercase tracking-widest hover:bg-gradient-gold hover:text-soft-black transition-all disabled:opacity-50">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Créer le mariage
              </button>
            </div>
          </form>
        </section>

        {/* Profil */}
        {profile && (
          <section className="border border-border bg-card p-6">
            <h2 className="text-xs uppercase tracking-widest text-foreground/50 mb-4">Mon profil organisateur</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Prénom" value={profile.first_name || ""} onChange={(v: string) => setProfile({ ...profile, first_name: v })} />
              <Field label="Nom" value={profile.last_name || ""} onChange={(v: string) => setProfile({ ...profile, last_name: v })} />
              <Field label="Société" value={profile.company || ""} onChange={(v: string) => setProfile({ ...profile, company: v })} />
              <Field label="Téléphone" value={profile.phone || ""} onChange={(v: string) => setProfile({ ...profile, phone: v })} />
            </div>
            <button onClick={saveProfile} disabled={savingProfile} className="mt-4 flex items-center gap-2 px-5 py-3 border border-border text-xs uppercase tracking-widest hover:border-gold-dark disabled:opacity-50">
              {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Enregistrer
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

const Field = ({ label, value, onChange }: any) => (
  <div>
    <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">{label}</label>
    <input value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 text-sm focus:outline-none transition-colors" />
  </div>
);
