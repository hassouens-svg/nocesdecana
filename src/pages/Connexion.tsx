import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { safeRedirect } from "@/lib/collaborators";
import { setActiveWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/auth/AuthShell";
import { DemoButton } from "@/components/demo/DemoButton";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const Connexion = () => {
  const nav = useNavigate();
  const [params] = useSearchParams();
  // Link from an access email (e.g. straight to the person's pole), same-site paths only.
  const redirect = safeRedirect(params.get("redirect"));
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [loading, setLoading] = useState(false);

  const humanError = (err: unknown): string => {
    const raw =
      (err && typeof err === "object" && "message" in err && typeof (err as { message?: unknown }).message === "string"
        ? (err as { message: string }).message
        : "") || String(err ?? "");
    const m = raw.toLowerCase();
    if (!raw || raw === "{}" || m.includes("load failed") || m.includes("failed to fetch") || m.includes("network"))
      return "Connexion au serveur impossible. Vérifiez votre réseau puis réessayez.";
    if (m.includes("invalid login credentials")) return "Email ou mot de passe incorrect.";
    if (m.includes("email not confirmed")) return "Votre email n'est pas encore confirmé. Vérifiez votre boîte mail.";
    if (m.includes("too many") || m.includes("rate limit"))
      return "Trop de tentatives. Patientez une minute avant de réessayer.";
    return raw;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      let res = await supabase.auth.signInWithPassword({ email: email.trim(), password: pwd });
      // Retry once on a transient network failure (mobile / réseau instable)
      if (res.error && /load failed|failed to fetch|network/i.test(res.error.message || "")) {
        await new Promise((r) => setTimeout(r, 900));
        res = await supabase.auth.signInWithPassword({ email: email.trim(), password: pwd });
      }
      if (res.error || !res.data?.user) {
        toast.error(humanError(res.error));
        return;
      }
      // Check if wedding exists → go to dashboard, sinon onboarding
      // The dashboard finds the couple's own wedding or the ones shared through an organisation access,
      // and sends everyone else to the onboarding / organiser space.
      if (redirect) {
        const weddingId = new URLSearchParams(redirect.split("?")[1] || "").get("wedding");
        if (weddingId) setActiveWedding(weddingId);
      }
      nav(redirect || "/dashboard");
    } catch (err) {
      toast.error(humanError(err));
    } finally {
      setLoading(false);
    }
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
