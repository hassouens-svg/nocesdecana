import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/auth/AuthShell";
import { DemoButton } from "@/components/demo/DemoButton";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const Connexion = () => {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error, data } = await supabase.auth.signInWithPassword({ email, password: pwd });
    setLoading(false);
    if (error) return toast.error(error.message);
    // Check if wedding exists → go to dashboard, sinon onboarding
    const { data: wedding } = await supabase.from("weddings").select("id").eq("user_id", data.user.id).maybeSingle();
    if (wedding) nav("/dashboard");
    else nav("/onboarding");
  };

  return (
    <AuthShell
      title="Bon retour"
      subtitle="Reprenons là où vous vous étiez arrêtés"
      footer={<>Pas encore de compte ? <Link to="/inscription" className="text-gold-dark hover:underline font-medium">Créer mon mariage</Link></>}
    >
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 text-sm focus:outline-none transition-colors" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Mot de passe</label>
          <input type="password" required value={pwd} onChange={(e) => setPwd(e.target.value)} className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 text-sm focus:outline-none transition-colors" />
        </div>
        <div className="text-right">
          <Link to="/mot-de-passe-oublie" className="text-xs text-foreground/60 hover:text-gold-dark">Mot de passe oublié ?</Link>
        </div>
        <button type="submit" disabled={loading} className="w-full py-4 bg-soft-black text-ivory text-sm tracking-widest uppercase hover:bg-gradient-gold hover:text-soft-black transition-all disabled:opacity-50 flex items-center justify-center gap-2">
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          Se connecter
        </button>
        <div className="relative my-2">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
          <div className="relative flex justify-center"><span className="bg-card px-3 text-[10px] uppercase tracking-widest text-foreground/50">ou</span></div>
        </div>
        <DemoButton className="w-full" />
      </form>
    </AuthShell>
  );
};

export default Connexion;
