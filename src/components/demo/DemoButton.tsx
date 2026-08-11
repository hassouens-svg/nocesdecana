import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

export function DemoButton({ className = "", label = "Essayer en démo (5 min)" }: { className?: string; label?: string }) {
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const start = async () => {
    setLoading(true);
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/demo-create-session`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error || "Erreur création démo");

      // Notification admin (non bloquante)
      void fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/notify-admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ kind: "new_demo" }),
      }).catch(() => {});

      // Sign in with the temporary credentials
      const { error: sErr } = await supabase.auth.signInWithPassword({
        email: json.email,
        password: json.password,
      });
      if (sErr) throw sErr;

      sessionStorage.setItem("demo_expires_at", json.expires_at);
      sessionStorage.setItem("force_tour", "1");
      toast.success("Compte démo créé — bienvenue !");
      nav("/dashboard");
    } catch (e: any) {
      toast.error(e.message || "Impossible de démarrer la démo");
      setLoading(false);
    }
  };

  return (
    <button
      onClick={start}
      disabled={loading}
      className={`inline-flex items-center justify-center gap-2 px-6 py-3 bg-gold-dark text-soft-black uppercase tracking-widest text-xs font-medium hover:bg-gold-dark/90 transition-all disabled:opacity-60 ${className}`}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
      {loading ? "Préparation…" : label}
    </button>
  );
}
