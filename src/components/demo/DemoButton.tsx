import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Sparkles, X, Clock } from "lucide-react";
import { toast } from "sonner";

export function DemoButton({ className = "", label = "Essayer en démo (5 min)" }: { className?: string; label?: string }) {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const nav = useNavigate();

  const start = async () => {
    const fn = firstName.trim();
    const ln = lastName.trim();
    const em = email.trim();
    if (!fn || !ln) {
      toast.error("Merci d'indiquer votre prénom et votre nom.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
      toast.error("Merci d'indiquer une adresse email valide.");
      return;
    }
    setLoading(true);
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/demo-create-session`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ first_name: fn, last_name: ln, email: em }),
      });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error || "Erreur création démo");

      // Notification admin (non bloquante)
      void fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/notify-admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ kind: "new_demo", first_name: fn, last_name: ln, email: em }),
      }).catch(() => {});

      // Sign in with the temporary credentials
      const { error: sErr } = await supabase.auth.signInWithPassword({
        email: json.email,
        password: json.password,
      });
      if (sErr) throw sErr;

      sessionStorage.setItem("demo_expires_at", json.expires_at);
      sessionStorage.setItem("force_tour", "1");
      toast.success(`Bienvenue ${fn} — votre démo est prête !`);
      nav("/dashboard");
    } catch (e: any) {
      toast.error(e.message || "Impossible de démarrer la démo");
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        disabled={loading}
        className={`inline-flex items-center justify-center gap-2 px-6 py-3 bg-gold-dark text-soft-black uppercase tracking-widest text-xs font-medium hover:bg-gold-dark/90 transition-all disabled:opacity-60 ${className}`}
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
        {loading ? "Préparation…" : label}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-soft-black/60 backdrop-blur-sm"
          onClick={() => !loading && setOpen(false)}
        >
          <div
            className="relative w-full max-w-md bg-ivory border border-gold/30 shadow-2xl p-7 sm:p-9"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Démarrer la démo"
          >
            <button
              onClick={() => !loading && setOpen(false)}
              className="absolute top-4 right-4 text-soft-black/50 hover:text-soft-black transition-colors"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-6">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-gold/15 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-gold-dark" />
              </div>
              <h3 className="display text-2xl text-soft-black mb-2">Votre démo personnalisée</h3>
              <p className="text-sm text-foreground/70 leading-relaxed">
                Dites-nous qui vous êtes : la démo s'ouvrira <strong>à votre nom</strong> et vous recevrez
                un email récapitulatif.
              </p>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Prénom"
                  maxLength={80}
                  autoFocus
                  className="w-full px-4 py-3 bg-white border border-border text-sm text-soft-black placeholder:text-foreground/40 focus:outline-none focus:border-gold-dark transition-colors"
                />
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Nom"
                  maxLength={80}
                  className="w-full px-4 py-3 bg-white border border-border text-sm text-soft-black placeholder:text-foreground/40 focus:outline-none focus:border-gold-dark transition-colors"
                />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && start()}
                placeholder="Votre email"
                maxLength={255}
                className="w-full px-4 py-3 bg-white border border-border text-sm text-soft-black placeholder:text-foreground/40 focus:outline-none focus:border-gold-dark transition-colors"
              />
              <button
                onClick={start}
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-gold text-soft-black uppercase tracking-widest text-xs font-semibold hover:shadow-gold transition-all disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {loading ? "Préparation de votre démo…" : "Lancer ma démo"}
              </button>
              <p className="flex items-center justify-center gap-1.5 text-[11px] text-foreground/50">
                <Clock className="w-3 h-3" />
                Session de 5 minutes — aucune carte requise
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
