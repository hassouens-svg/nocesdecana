import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/auth/AuthShell";
import { DemoButton } from "@/components/demo/DemoButton";
import { toast } from "sonner";
import { Check, X, Loader2 } from "lucide-react";

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

const Inscription = () => {
  const nav = useNavigate();
  const [form, setForm] = useState({
    p1: "", p2: "", email: "", password: "", date: "", slug: "", terms: false,
  });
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
    if (!form.slug && form.p1 && form.p2) {
      setForm((f) => ({ ...f, slug: slugify(`${form.p1}-et-${form.p2}`) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.p1, form.p2]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.terms) return toast.error("Veuillez accepter les CGU");
    if (slugStatus !== "available") return toast.error("Choisissez un slug disponible");
    setLoading(true);
    try {
      const redirectUrl = `${window.location.origin}/onboarding`;
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          emailRedirectTo: redirectUrl,
          data: { partner1_name: form.p1, partner2_name: form.p2 },
        },
      });
      if (error) throw error;
      if (!data.user) throw new Error("Inscription échouée");

      const { error: wErr } = await supabase.from("weddings").insert({
        user_id: data.user.id,
        slug: form.slug,
        partner1_name: form.p1,
        partner2_name: form.p2,
        email: form.email,
        wedding_date: form.date || null,
      });
      if (wErr) throw wErr;
      // Notification admin (non bloquante)
      void fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/notify-admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ kind: "new_signup", email: form.email, partner1: form.p1, partner2: form.p2, slug: form.slug }),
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
        <div className="grid grid-cols-2 gap-4">
          <Field label="Prénom Marié·e 1" value={form.p1} onChange={(v) => setForm({ ...form, p1: v })} required />
          <Field label="Prénom Marié·e 2" value={form.p2} onChange={(v) => setForm({ ...form, p2: v })} required />
        </div>
        <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
        <Field label="Mot de passe" type="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} required minLength={8} />
        <Field label="Date du mariage" type="date" value={form.date} onChange={(v) => setForm({ ...form, date: v })} />

        <div>
          <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">URL de votre page</label>
          <div className="flex items-center bg-secondary/40 border border-border focus-within:border-gold-dark transition-colors">
            <span className="pl-4 text-sm text-foreground/50">nocesdecana.app/</span>
            <input
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
              className="flex-1 bg-transparent py-3 px-2 text-sm focus:outline-none"
              placeholder="marie-et-thomas"
              required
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
          Créer notre mariage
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
