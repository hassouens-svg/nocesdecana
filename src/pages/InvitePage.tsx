import { useEffect, useState } from "react";
import { LuxuryEnvelope, envelopeInitials, envelopeNames } from "@/components/public/LuxuryEnvelope";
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
      const { data: env, error } = await (supabase as any).rpc("get_envelope_invite_by_token", { _token: token }) as { data: any; error: any };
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

  return (
    <LuxuryEnvelope
      color={s.bg}
      paper={s.paper}
      initials={envelopeInitials(w.partner1_name, w.partner2_name, w.envelope_monogram)}
      names={envelopeNames(w.partner1_name, w.partner2_name, w.envelope_names)}
      cardImage={w.envelope_card_image_url}
      date={w.wedding_date ? format(parseISO(w.wedding_date), "EEEE d MMMM yyyy", { locale: fr }) : undefined}
      message={data.message}
      onOpened={() => setOpen(true)}
      after={
        <Link
          to={`/${w.slug}?intro=0`}
          className="inline-block px-8 md:px-10 py-3 md:py-4 text-xs md:text-sm uppercase tracking-[0.3em] transition-all hover:scale-105 shadow-lg"
          style={{ backgroundColor: "#8a6a2a", color: "#FFFDF8" }}
        >
          Découvrir notre site →
        </Link>
      }
    />
  );
}
