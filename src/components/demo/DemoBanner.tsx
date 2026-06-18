import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Clock, Sparkles } from "lucide-react";
import { toast } from "sonner";

export function DemoBanner({ expiresAt }: { expiresAt: string }) {
  const [remaining, setRemaining] = useState<number>(() => Math.max(0, new Date(expiresAt).getTime() - Date.now()));
  const nav = useNavigate();

  useEffect(() => {
    const id = setInterval(() => {
      const r = Math.max(0, new Date(expiresAt).getTime() - Date.now());
      setRemaining(r);
      if (r === 0) {
        clearInterval(id);
        (async () => {
          await supabase.auth.signOut();
          toast("Démo terminée — créez un compte pour continuer.");
          nav("/inscription");
        })();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [expiresAt, nav]);

  const mm = String(Math.floor(remaining / 60000)).padStart(2, "0");
  const ss = String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0");

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3 bg-soft-black text-ivory px-4 py-2.5 rounded-full shadow-lg text-xs sm:text-sm max-w-[95vw]">
      <Sparkles className="w-4 h-4 text-gold-dark shrink-0" />
      <span className="uppercase tracking-widest hidden sm:inline">Mode démo</span>
      <span className="flex items-center gap-1 font-mono">
        <Clock className="w-3.5 h-3.5" /> {mm}:{ss}
      </span>
      <button
        onClick={() => { supabase.auth.signOut().then(() => nav("/inscription")); }}
        className="px-3 py-1 bg-gold-dark text-soft-black rounded-full uppercase tracking-widest text-[10px] sm:text-xs hover:bg-gold-dark/90 transition"
      >
        Créer mon compte
      </button>
    </div>
  );
}
