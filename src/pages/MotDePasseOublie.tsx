import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/auth/AuthShell";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const MotDePasseOublie = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    setSent(true);
    toast.success("Email envoyé !");
  };

  return (
    <AuthShell
      title="Mot de passe oublié"
      subtitle="Nous vous enverrons un lien de réinitialisation"
      footer={<Link to="/connexion" className="text-gold-dark hover:underline font-medium">Retour à la connexion</Link>}
    >
      {sent ? (
        <div className="text-center py-6">
          <div className="text-5xl mb-4">✦</div>
          <p className="text-foreground/70">Vérifiez votre boîte mail. Un lien sécurisé vous attend.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 text-sm focus:outline-none" />
          </div>
          <button type="submit" disabled={loading} className="w-full py-4 bg-soft-black text-ivory text-sm tracking-widest uppercase hover:bg-gradient-gold hover:text-soft-black transition-all disabled:opacity-50 flex items-center justify-center gap-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Recevoir le lien
          </button>
        </form>
      )}
    </AuthShell>
  );
};

export default MotDePasseOublie;
