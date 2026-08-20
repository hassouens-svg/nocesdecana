import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/auth/AuthShell";
import { DemoButton } from "@/components/demo/DemoButton";
import { toast } from "sonner";
import { Check, X, Loader2, Heart, User, Briefcase } from "lucide-react";

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

const Inscription = () => {
  const nav = useNavigate();
  const [mode, setMode] = useState<"couple" | "solo" | "planner">("couple");
  const [hasDate, setHasDate] = useState(true);
  const [horizon, setHorizon] = useState("");
  const [form, setForm] = useState({
    p1: "", p2: "", email: "", password: "", date: "", slug: "", terms: false,
  });
  const [planner, setPlanner] = useState({ first_name: "", last_name: "", company: "", phone: "" });
  const [slugStatus, setSlugStatus] = useState<"idle" | "checking" | "available" | "taken" | "invalid">("idle");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!form.slug) { setSlugStatus("idle"); return; }
    if (!/^[a-z0-9-]{3,40}$/.test(form.slug)) { setSlugStatus("invalid"); return; }
    setSlugStatus("checking");
    const id = setTimeout(async () => {
      const { data } = await supabase.from("weddings").select("id").eq("slug", form.slug).maybeSingle();
      setSlugStatus(data ? "taken" : "available");
    }, 400);
    return () => clearTimeout(id);
  }, [form.slug]);

  // Auto-suggest slug
  useEffect(() => {
    if (mode === "couple") {
      if (!form.slug && form.p1 && form.p2) {
        setForm((f) => ({ ...f, slug: slugify(`${form.p1}-et-${form.p2}`) }));
      }
    } else if (!form.slug && form.p1) {
      setForm((f) => ({ ...f, slug: slugify(`mariage-${form.p1}`) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.p1, form.p2, mode]);

  const submitPlanner = async () => {
    if (!planner.first_name.trim()) return toast.error("Indiquez votre prénom");
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          emailRedirectTo: `${window.location.origin}/organisateur`,
          data: { first_name: planner.first_name, last_name: planner.last_name, role: "planner" },
        },
      });
      if (error) throw error;
      if (!data.user) throw new Error("Inscription échouée");

      const { error: pErr } = await supabase.from("planner_profiles").insert({
        user_id: data.user.id,
        first_name: planner.first_name.trim(),
        last_name: planner.last_name.trim() || null,
        company: planner.company.trim() || null,
        phone: planner.phone.trim() || null,
        email: form.email,
      });
      if (pErr) throw pErr;

      void fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/notify-admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ kind: "new_signup", email: form.email, partner1: planner.first_name, partner2: planner.company || "Organisateur", slug: "organisateur" }),
      }).catch(() => {});

      toast.success("Bienvenue ! Votre espace organisateur est prêt.");
      nav("/organisateur");
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'inscription");
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.terms) return toast.error("Veuillez accepter les CGU");
    if (mode === "planner") return submitPlanner();
    if (slugStatus !== "available") return toast.error("Choisissez un slug disponible");
    if (mode === "couple" && !form.p2.trim()) return toast.error("Indiquez le prénom de votre moitié ou passez en mode « Je suis seul·e »");
    setLoading(true);
    try {
      const p2 = mode === "solo" ? (form.p2.trim() || "À compléter") : form.p2.trim();
      const weddingDate = hasDate && form.date ? form.date : null;
      const redirectUrl = `${window.location.origin}/onboarding`;
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          emailRedirectTo: redirectUrl,
          data: { partner1_name: form.p1, partner2_name: p2 },
        },
      });
      if (error) throw error;
      if (!data.user) throw new Error("Inscription échouée");

      const { data: wedding, error: wErr } = await supabase.from("weddings").insert({
        user_id: data.user.id,
        slug: form.slug,
        partner1_name: form.p1,
        partner2_name: p2,
        email: form.email,
        wedding_date: weddingDate,
      }).select("id").single();
      if (wErr) throw wErr;

      // Tâches de démarrage adaptées à la situation
      const starter: { wedding_id: string; title: string; description?: string; priority: string; category: string; status: string }[] = [];
      if (!weddingDate) {
        starter.push({
          wedding_id: wedding.id,
          title: "Définir la date du mariage",
          description: horizon
            ? `Période envisagée : ${horizon}. Bloquez une date pour activer le compte à rebours et le rétroplanning.`
            : "Bloquez une date pour activer le compte à rebours et le rétroplanning.",
          priority: "high",
          category: "Organisation",
          status: "todo",
        });
      }
      if (mode === "solo") {
        starter.push({
          wedding_id: wedding.id,
          title: "Compléter le prénom de votre moitié",
          description: "Vous pourrez le renseigner à tout moment dans Paramètres › Notre couple.",
          priority: "medium",
          category: "Organisation",
          status: "todo",
        });
      }
      if (starter.length) await supabase.from("tasks").insert(starter);

      // Notification admin (non bloquante)
      void fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/notify-admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ kind: "new_signup", email: form.email, partner1: form.p1, partner2: p2, slug: form.slug }),
      }).catch(() => {});
      toast.success("Bienvenue ! Création de votre mariage…");
      nav("/onboarding");
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'inscription");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Créons votre mariage"
      subtitle="Le début d'une aventure inoubliable"
      footer={<>Déjà un compte ? <Link to="/connexion" className="text-gold-dark hover:underline font-medium">Se connecter</Link></>}
    >
      <form onSubmit={submit} className="space-y-5">
        {/* Mode d'inscription */}
        <div className="grid grid-cols-3 gap-2 p-1 bg-secondary/40 border border-border">
          <button
            type="button"
            onClick={() => setMode("couple")}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-[10px] uppercase tracking-widest transition-colors ${mode === "couple" ? "bg-soft-black text-ivory" : "text-foreground/60 hover:text-foreground"}`}
          >
            <Heart className="w-3.5 h-3.5" /> À deux
          </button>
          <button
            type="button"
            onClick={() => setMode("solo")}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-[10px] uppercase tracking-widest transition-colors ${mode === "solo" ? "bg-soft-black text-ivory" : "text-foreground/60 hover:text-foreground"}`}
          >
            <User className="w-3.5 h-3.5" /> Seul·e
          </button>
          <button
            type="button"
            onClick={() => setMode("planner")}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-[10px] uppercase tracking-widest transition-colors ${mode === "planner" ? "bg-soft-black text-ivory" : "text-foreground/60 hover:text-foreground"}`}
          >
            <Briefcase className="w-3.5 h-3.5" /> Organisateur
          </button>
        </div>

        {mode === "planner" ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Prénom" value={planner.first_name} onChange={(v: string) => setPlanner({ ...planner, first_name: v })} required />
              <Field label="Nom" value={planner.last_name} onChange={(v: string) => setPlanner({ ...planner, last_name: v })} />
            </div>
            <Field label="Société (optionnel)" value={planner.company} onChange={(v: string) => setPlanner({ ...planner, company: v })} />
            <Field label="Téléphone" value={planner.phone} onChange={(v: string) => setPlanner({ ...planner, phone: v })} />
            <p className="text-xs text-foreground/60 leading-relaxed">
              Vous accédez à un <strong>espace organisateur</strong> : créez et gérez autant de mariages clients
              que nécessaire, chacun avec son tableau de bord complet.
            </p>
          </div>
        ) : mode === "couple" ? (
          <div className="grid grid-cols-2 gap-4">
            <Field label="Prénom Marié·e 1" value={form.p1} onChange={(v) => setForm({ ...form, p1: v })} required />
            <Field label="Prénom Marié·e 2" value={form.p2} onChange={(v) => setForm({ ...form, p2: v })} required />
          </div>
        ) : (
          <div className="space-y-3">
            <Field label="Votre prénom" value={form.p1} onChange={(v) => setForm({ ...form, p1: v })} required />
            <p className="text-xs text-foreground/60 leading-relaxed">
              Pas de souci si vous n'avez pas encore le prénom de votre moitié : vous pourrez l'ajouter plus tard
              dans les paramètres. Nous ajoutons un rappel dans vos tâches.
            </p>
          </div>
        )}

        <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
        <Field label="Mot de passe" type="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} required minLength={8} />

        {/* Date connue ou non */}
        <div className={mode === "planner" ? "hidden" : undefined}>
          <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Avez-vous déjà la date ?</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setHasDate(true)}
              className={`py-2.5 text-[11px] uppercase tracking-widest border transition-colors ${hasDate ? "border-gold-dark bg-gold/10 text-soft-black" : "border-border text-foreground/60"}`}
            >
              Oui, j'ai la date
            </button>
            <button
              type="button"
              onClick={() => setHasDate(false)}
              className={`py-2.5 text-[11px] uppercase tracking-widest border transition-colors ${!hasDate ? "border-gold-dark bg-gold/10 text-soft-black" : "border-border text-foreground/60"}`}
            >
              Pas encore
            </button>
          </div>
          {hasDate ? (
            <div className="mt-3">
              <Field label="Date du mariage" type="date" value={form.date} onChange={(v) => setForm({ ...form, date: v })} />
            </div>
          ) : (
            <div className="mt-3">
              <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Période envisagée (optionnel)</label>
              <select
                value={horizon}
                onChange={(e) => setHorizon(e.target.value)}
                className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 text-sm focus:outline-none transition-colors"
              >
                <option value="">Je ne sais pas encore</option>
                <option value="Dans moins de 6 mois">Dans moins de 6 mois</option>
                <option value="Dans 6 à 12 mois">Dans 6 à 12 mois</option>
                <option value="Dans 1 à 2 ans">Dans 1 à 2 ans</option>
                <option value="Dans plus de 2 ans">Dans plus de 2 ans</option>
              </select>
              <p className="text-xs text-foreground/60 mt-2 leading-relaxed">
                Nous créons votre espace sans date et ajoutons la tâche prioritaire
                <strong> « Définir la date du mariage »</strong> sur votre tableau de bord.
              </p>
            </div>
          )}
        </div>

        <div className={mode === "planner" ? "hidden" : undefined}>
          <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">URL de votre page</label>
          <div className="flex items-center bg-secondary/40 border border-border focus-within:border-gold-dark transition-colors">
            <span className="pl-4 text-sm text-foreground/50">nocesdecana.app/</span>
            <input
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
              className="flex-1 bg-transparent py-3 px-2 text-sm focus:outline-none min-w-0"
              placeholder="marie-et-thomas"
              required={mode !== "planner"}
            />
            <div className="pr-4">
              {slugStatus === "checking" && <Loader2 className="w-4 h-4 animate-spin text-foreground/40" />}
              {slugStatus === "available" && <Check className="w-4 h-4 text-green-600" />}
              {(slugStatus === "taken" || slugStatus === "invalid") && <X className="w-4 h-4 text-destructive" />}
            </div>
          </div>
          {slugStatus === "taken" && <p className="text-xs text-destructive mt-1">Ce nom est déjà pris</p>}
          {slugStatus === "invalid" && <p className="text-xs text-destructive mt-1">3-40 caractères, lettres/chiffres/tirets</p>}
        </div>

        <label className="flex items-start gap-3 cursor-pointer text-sm">
          <input type="checkbox" checked={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.checked })} className="mt-1 accent-gold" required />
          <span className="text-foreground/70">J'accepte les <a href="#" className="text-gold-dark underline">conditions d'utilisation</a></span>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-soft-black text-ivory text-sm tracking-widest uppercase hover:bg-gradient-gold hover:text-soft-black transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {mode === "planner" ? "Créer mon espace organisateur" : "Créer notre mariage"}
        </button>
        <div className="relative my-2">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
          <div className="relative flex justify-center"><span className="bg-card px-3 text-[10px] uppercase tracking-widest text-foreground/50">ou tester sans s'inscrire</span></div>
        </div>
        <DemoButton className="w-full" />
      </form>
    </AuthShell>
  );
};

const Field = ({ label, type = "text", value, onChange, required, minLength }: any) => (
  <div>
    <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      minLength={minLength}
      className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 text-sm focus:outline-none transition-colors"
    />
  </div>
);

export default Inscription;
