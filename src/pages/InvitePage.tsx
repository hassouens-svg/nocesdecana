import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

const STYLES: Record<string, any> = {
  "kraft": { bg: "#C8A87A", flap: "#B59565", accent: "#5C4732" },
  "ivory-gold": { bg: "#F5F1E8", flap: "#E8DFC7", accent: "#C9A96E" },
  "slate-silver": { bg: "#5C6B6B", flap: "#4A5A5A", accent: "#C0C0C0" },
  "floral": { bg: "#F5E1D8", flap: "#E8C4C0", accent: "#C97D60" },
  "noir": { bg: "#1A1A1A", flap: "#2C2C2C", accent: "#D4AF37" },
};

export default function InvitePage() {
  const { token } = useParams();
  const [data, setData] = useState<any>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!token) return;
    (async () => {
      const { data: env } = await supabase.from("envelope_invites").select("*, wedding:weddings(*)").eq("token", token).maybeSingle();
      setData(env);
    })();
  }, [token]);

  if (!data) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;
  const w = data.wedding;
  const s = STYLES[data.style] || STYLES["ivory-gold"];

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: s.bg }}>
      <div className="text-center">
        <div className="text-xs uppercase tracking-widest mb-6" style={{ color: s.accent }}>Une invitation pour vous</div>
        <div className="relative w-[90vw] max-w-md aspect-[3/2] mx-auto cursor-pointer" onClick={() => setOpen(true)}>
          <div className="absolute inset-0 shadow-elegant" style={{ backgroundColor: s.bg, border: `2px solid ${s.accent}` }}>
            <div className={`absolute inset-4 p-6 text-center transition-opacity duration-700 ${open ? "opacity-100" : "opacity-0"}`} style={{ backgroundColor: "#fff" }}>
              <div className="text-[10px] uppercase tracking-widest mb-2" style={{ color: s.accent }}>Save the Date</div>
              <div className="display text-3xl" style={{ color: s.accent }}>{w.partner1_name}</div>
              <div className="italiana text-xl my-1" style={{ color: s.accent }}>&</div>
              <div className="display text-3xl mb-3" style={{ color: s.accent }}>{w.partner2_name}</div>
              <div className="text-xs tracking-widest" style={{ color: s.accent }}>{w.wedding_date && format(parseISO(w.wedding_date), "EEEE d MMMM yyyy", { locale: fr })}</div>
              {w.ceremony_location && <div className="text-xs mt-2" style={{ color: s.accent }}>{w.ceremony_location}</div>}
              {data.message && <p className="text-xs mt-4 italic leading-relaxed" style={{ color: s.accent }}>{data.message}</p>}
            </div>
          </div>
          <div className={`envelope-flap absolute inset-x-0 top-0 h-1/2 ${open ? "open" : ""}`} style={{ backgroundColor: s.flap, clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
        </div>
        {!open && <p className="mt-6 text-sm" style={{ color: s.accent }}>Cliquez pour ouvrir l'enveloppe</p>}
        {open && (
          <Link to={`/${w.slug}`} className="inline-block mt-8 px-8 py-3 text-sm uppercase tracking-widest" style={{ backgroundColor: s.accent, color: s.bg }}>
            Voir le site complet
          </Link>
        )}
      </div>
    </div>
  );
}
