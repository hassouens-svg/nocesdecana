import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/auth/AuthShell";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const ResetPassword = () => {
  const nav = useNavigate();
  const [ready, setReady] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [pwd, setPwd] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setReady(true);
    });
    const hash = window.location.hash;
    const params = new URLSearchParams(window.location.search);
    if (hash.includes("error") || params.get("error")) setInvalid(true);

    (async () => {
      // Lien au format "code" (PKCE)
      const code = params.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) setInvalid(true);
      }
      // Lien au format "token_hash"
      const tokenHash = params.get("token_hash");
      if (tokenHash) {
        const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
        if (error) setInvalid(true);
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) setReady(true);
    })();

    const t = setTimeout(() => setInvalid(true), 6000);
    return () => { sub.subscription.unsubscribe(); clearTimeout(t); };
  }, []);

  const humanError = (msg: string) => {
    const m = msg.toLowerCase();
    if (m.includes("different from the old")) return "Le nouveau mot de passe doit être différent de l'ancien.";
    if (m.includes("weak") || m.includes("pwned") || m.includes("known")) return "Ce mot de passe est trop faible ou déjà compromis. Choisissez-en un autre.";
    if (m.includes("session") || m.includes("jwt") || m.includes("expired")) return "Le lien a expiré. Demandez un nouveau lien de réinitialisation.";
    if (m.includes("fetch") || m.includes("network") || m.includes("load failed")) return "Connexion au serveur impossible. Réessayez.";
    return msg;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwd.length < 8) return toast.error("8 caractères minimum.");
    if (pwd !== pwd2) return toast.error("Les deux mots de passe ne correspondent pas.");
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: pwd });
    setLoading(false);
    if (error) return toast.error(humanError(error.message));
    toast.success("Mot de passe mis à jour ! Vous êtes connecté·e.");
    const { data: { user } } = await supabase.auth.getUser();
    const { data: w } = user ? await supabase.from("weddings").select("id").eq("user_id", user.id).maybeSingle() : { data: null };
    nav(w ? "/dashboard" : "/onboarding");
  };

  const input = "w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 text-sm focus:outline-none";

  return (
    <AuthShell
      title="Nouveau mot de passe"
      subtitle="Choisissez un mot de passe sécurisé"
      footer={<Link to="/connexion" className="text-gold-dark hover:underline font-medium">Retour à la connexion</Link>}
    >
      {!ready ? (
        <div className="text-center py-6 text-foreground/70 text-sm">
          {invalid ? (
            <>Ce lien est invalide ou a expiré. <Link to="/mot-de-passe-oublie" className="text-gold-dark underline">Demander un nouveau lien</Link></>
          ) : (
            <Loader2 className="w-5 h-5 animate-spin mx-auto" />
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Nouveau mot de passe</label>
            <input type="password" required minLength={8} value={pwd} onChange={(e) => setPwd(e.target.value)} className={input} />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Confirmer</label>
            <input type="password" required minLength={8} value={pwd2} onChange={(e) => setPwd2(e.target.value)} className={input} />
          </div>
          <button type="submit" disabled={loading} className="w-full py-4 bg-soft-black text-ivory text-sm tracking-widest uppercase hover:bg-gradient-gold hover:text-soft-black transition-all disabled:opacity-50 flex items-center justify-center gap-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Enregistrer
          </button>
        </form>
      )}
    </AuthShell>
  );
};

export default ResetPassword;
