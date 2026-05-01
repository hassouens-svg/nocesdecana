import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

const STYLES: Record<string, any> = {
  "kraft":        { bg: "#C8A87A", flap: "#B59565", accent: "#5C4732", paper: "#FBF6EC", seal: "#8B2635" },
  "ivory-gold":   { bg: "#F5F1E8", flap: "#E8DFC7", accent: "#C9A96E", paper: "#FFFDF8", seal: "#8B2635" },
  "slate-silver": { bg: "#5C6B6B", flap: "#4A5A5A", accent: "#C0C0C0", paper: "#F5F5F0", seal: "#1A1A1A" },
  "floral":       { bg: "#F5E1D8", flap: "#E8C4C0", accent: "#C97D60", paper: "#FFF9F5", seal: "#8B2635" },
  "noir":         { bg: "#1A1A1A", flap: "#2C2C2C", accent: "#D4AF37", paper: "#FBF6EC", seal: "#8B2635" },
  "emerald":      { bg: "#0F5132", flap: "#0A3D24", accent: "#D4AF37", paper: "#FFFDF8", seal: "#8B2635" },
  "sage":         { bg: "#A8B5A0", flap: "#8E9C85", accent: "#3F4F38", paper: "#FBF8F0", seal: "#8B2635" },
  "forest":       { bg: "#1F3A2E", flap: "#162A21", accent: "#C9B27C", paper: "#FBF6EC", seal: "#8B2635" },
  "ruby":         { bg: "#8B1E2E", flap: "#6E1623", accent: "#E8C77B", paper: "#FFFDF8", seal: "#1A1A1A" },
  "bordeaux":     { bg: "#5C1A2B", flap: "#42121F", accent: "#D4AF37", paper: "#FBF6EC", seal: "#1A1A1A" },
  "blush":        { bg: "#E8C4C8", flap: "#D9A8AE", accent: "#8B3A4E", paper: "#FFF9F5", seal: "#8B2635" },
  "marine":       { bg: "#1B2A4E", flap: "#121F3B", accent: "#D4AF37", paper: "#FBF6EC", seal: "#8B2635" },
};

function resolveStyle(styleStr?: string): any {
  if (!styleStr) return STYLES["ivory-gold"];
  if (styleStr.startsWith("custom:")) {
    const [, payload] = styleStr.split("custom:");
    const [bg, flap, accent] = payload.split("|");
    return { bg, flap, accent, paper: "#FFFDF8", seal: accent };
  }
  const [id] = styleStr.split("@");
  return STYLES[id] || STYLES["ivory-gold"];
}

export default function InvitePage() {
  const { token } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!token) { setLoading(false); setNotFound(true); return; }
    (async () => {
      const { data: env, error } = await supabase
        .from("envelope_invites")
        .select("*, wedding:weddings(*)")
        .eq("token", token)
        .maybeSingle();
      if (error || !env || !env.wedding) {
        setNotFound(true);
      } else {
        setData(env);
      }
      setLoading(false);
    })();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory">
        <Loader2 className="w-6 h-6 animate-spin text-gold-dark" />
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-ivory text-center px-6">
        <div className="display text-3xl mb-3">Invitation introuvable</div>
        <p className="text-sm text-foreground/60 mb-6">Ce lien est invalide ou a été supprimé.</p>
        <Link to="/" className="text-gold-dark underline text-sm">Retour à l'accueil</Link>
      </div>
    );
  }

  const w = data.wedding;
  const s = resolveStyle(data.style);
  const i1 = (w.partner1_name || "?")[0].toUpperCase();
  const i2 = (w.partner2_name || "?")[0].toUpperCase();
  const isDark = (data.style || "").startsWith("noir") || (data.style || "").startsWith("slate-silver") || (data.style || "").startsWith("emerald") || (data.style || "").startsWith("forest") || (data.style || "").startsWith("ruby") || (data.style || "").startsWith("bordeaux") || (data.style || "").startsWith("marine");

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 md:p-6"
      style={{
        background: `radial-gradient(ellipse at center, ${s.bg} 0%, ${s.flap} 100%)`,
      }}
    >
      <div className="text-center w-full max-w-xl">
        <div className="text-[10px] md:text-xs uppercase tracking-[0.5em] mb-6 md:mb-8" style={{ color: s.accent }}>
          Une invitation pour vous
        </div>

        {/* Envelope */}
        <div
          className="relative w-full aspect-[1.5/1] mx-auto cursor-pointer select-none"
          onClick={() => !open && setOpen(true)}
          style={{ perspective: "1500px" }}
        >
          {/* Envelope body */}
          <div
            className="absolute inset-0 shadow-elegant overflow-hidden"
            style={{
              backgroundColor: s.bg,
              border: `1px solid ${s.accent}55`,
              boxShadow: `0 25px 60px -15px ${isDark ? "#000" : "#00000030"}, inset 0 0 80px ${s.accent}15`,
            }}
          >
            {/* Subtle texture */}
            <div className="absolute inset-0 opacity-20" style={{
              backgroundImage: `repeating-linear-gradient(45deg, ${s.accent}10 0 1px, transparent 1px 8px)`,
            }} />

            {/* Letter inside */}
            <div
              className={`absolute inset-3 md:inset-5 transition-all duration-1000 ${open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
              style={{
                backgroundColor: s.paper,
                boxShadow: open ? `0 8px 30px ${s.accent}30` : "none",
              }}
            >
              <div className="absolute inset-2 border" style={{ borderColor: s.accent + "55" }} />
              <div className="relative h-full flex flex-col items-center justify-center px-4 py-6 text-center">
                <div className="text-[9px] md:text-[10px] uppercase tracking-[0.5em] mb-2 md:mb-3" style={{ color: s.accent }}>
                  Save the Date
                </div>
                <div className="display text-2xl md:text-4xl leading-tight" style={{ color: s.accent }}>{w.partner1_name}</div>
                <div className="italiana text-lg md:text-2xl my-1" style={{ color: s.accent, opacity: 0.7 }}>&</div>
                <div className="display text-2xl md:text-4xl leading-tight mb-2 md:mb-3" style={{ color: s.accent }}>{w.partner2_name}</div>
                <div className="w-12 h-px my-2" style={{ backgroundColor: s.accent }} />
                <div className="text-[10px] md:text-xs tracking-[0.3em] uppercase capitalize" style={{ color: s.accent }}>
                  {w.wedding_date && format(parseISO(w.wedding_date), "EEEE d MMMM yyyy", { locale: fr })}
                </div>
                {w.ceremony_location && (
                  <div className="text-[10px] md:text-xs mt-2 opacity-70" style={{ color: s.accent }}>{w.ceremony_location}</div>
                )}
                {data.message && (
                  <p className="text-[10px] md:text-xs mt-3 md:mt-4 italic leading-relaxed max-w-xs opacity-80" style={{ color: s.accent }}>
                    "{data.message}"
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Flap */}
          <div
            className="absolute inset-x-0 top-0 origin-top transition-transform duration-1000 ease-in-out"
            style={{
              height: "55%",
              backgroundColor: s.flap,
              clipPath: "polygon(0 0, 100% 0, 50% 100%)",
              transform: open ? "rotateX(-180deg)" : "rotateX(0deg)",
              boxShadow: open ? "none" : `0 4px 20px ${s.accent}30`,
              zIndex: open ? 0 : 2,
            }}
          />

          {/* Wax seal — only visible when closed */}
          {!open && (
            <div
              className="absolute left-1/2 top-[50%] -translate-x-1/2 -translate-y-1/2 z-10 transition-all duration-500 hover:scale-110"
              style={{ filter: `drop-shadow(0 4px 8px ${s.seal}88)` }}
            >
              <div
                className="relative w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center"
                style={{
                  background: `radial-gradient(circle at 35% 35%, ${s.seal}ee, ${s.seal})`,
                  boxShadow: `inset -3px -3px 8px rgba(0,0,0,0.4), inset 3px 3px 8px rgba(255,255,255,0.15)`,
                }}
              >
                {/* irregular wax edge */}
                <div className="absolute inset-0 rounded-full opacity-70" style={{
                  background: `radial-gradient(circle at 70% 70%, transparent 60%, ${s.seal}cc 70%)`,
                  clipPath: "polygon(50% 0%, 65% 5%, 80% 12%, 92% 25%, 100% 42%, 98% 58%, 92% 75%, 80% 88%, 62% 96%, 45% 100%, 28% 96%, 14% 88%, 5% 72%, 0% 55%, 3% 38%, 12% 22%, 25% 10%, 38% 3%)",
                }} />
                <div
                  className="relative italiana text-xl md:text-2xl tracking-tight"
                  style={{ color: "#F5E6C8", textShadow: "1px 1px 2px rgba(0,0,0,0.5)" }}
                >
                  {i1}<span style={{ opacity: 0.7, margin: "0 1px" }}>&</span>{i2}
                </div>
              </div>
            </div>
          )}
        </div>

        {!open && (
          <p className="mt-6 md:mt-8 text-xs md:text-sm uppercase tracking-[0.3em] animate-pulse" style={{ color: s.accent }}>
            Cliquez sur le sceau pour ouvrir
          </p>
        )}

        {open && (
          <Link
            to={`/${w.slug}`}
            className="inline-block mt-8 md:mt-10 px-8 md:px-10 py-3 md:py-4 text-xs md:text-sm uppercase tracking-[0.3em] transition-all hover:scale-105 shadow-lg"
            style={{ backgroundColor: s.accent, color: s.paper }}
          >
            Découvrir notre site →
          </Link>
        )}
      </div>
    </div>
  );
}
