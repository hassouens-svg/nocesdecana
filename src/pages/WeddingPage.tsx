import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Lock } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { PublicTemplate } from "@/components/public/PublicTemplates";
import { getTemplate } from "@/lib/templates";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import logoNDC from "@/assets/logo-noces-de-cana.png";

const ENVELOPE_STYLES: Record<string, any> = {
  "kraft":        { bg: "#C8A87A", flap: "#B59565", accent: "#5C4732" },
  "ivory-gold":   { bg: "#F5F1E8", flap: "#E8DFC7", accent: "#C9A96E" },
  "slate-silver": { bg: "#5C6B6B", flap: "#4A5A5A", accent: "#C0C0C0" },
  "floral":       { bg: "#F5E1D8", flap: "#E8C4C0", accent: "#C97D60" },
  "noir":         { bg: "#1A1A1A", flap: "#2C2C2C", accent: "#D4AF37" },
};

export default function WeddingPage() {
  const { slug } = useParams();
  const [search] = useSearchParams();
  const introOverride = search.get("intro"); // "1" force, "0" skip
  const [wedding, setWedding] = useState<any>(null);
  const [envelope, setEnvelope] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [pwd, setPwd] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [showEnvelope, setShowEnvelope] = useState(false);
  const [envOpened, setEnvOpened] = useState(false);
  const [photos, setPhotos] = useState<any[]>([]);
  const [guestbook, setGuestbook] = useState<any[]>([]);
  const [gbName, setGbName] = useState("");
  const [gbMsg, setGbMsg] = useState("");

  useEffect(() => {
    if (!slug) return;
    (async () => {
      const { data: w } = await supabase.from("weddings").select("*").eq("slug", slug).maybeSingle();
      setWedding(w);
      if (w) {
        if (!w.page_password) setUnlocked(true);
        // L'enveloppe élégante s'affiche par défaut pour les invités, sauf si explicitement désactivée (?intro=0)
        const wantsEnvelope = introOverride !== "0" && (introOverride === "1" || w.envelope_intro_enabled !== false);
        if (wantsEnvelope) {
          const { data: e } = await supabase.from("envelope_invites").select("*").eq("wedding_id", w.id).maybeSingle();
          // Show even with a placeholder if not yet configured (so preview always works)
          setEnvelope(e || { style: "ivory-gold", message: "" });
          setShowEnvelope(true);
        }
      }
      setLoading(false);
    })();
  }, [slug, introOverride]);

  useEffect(() => {
    if (!wedding || !unlocked) return;
    supabase.from("gallery_photos").select("*").eq("wedding_id", wedding.id).eq("is_approved", true).order("uploaded_at", { ascending: false }).then(({ data }) => setPhotos(data || []));
    supabase.from("guestbook_entries").select("*").eq("wedding_id", wedding.id).eq("is_approved", true).order("created_at", { ascending: false }).then(({ data }) => setGuestbook(data || []));
  }, [wedding, unlocked]);

  // OG / SEO dynamiques : titre du couple + 1ère photo de la galerie comme miniature
  const ogImage = useMemo(() => {
    const candidates = [
      photos[0]?.storage_path,
      wedding?.hero_image_url,
      wedding?.story_image_url,
      wedding?.ceremony_image_url,
      wedding?.reception_image_url,
      wedding?.closing_image_url,
    ].filter(Boolean) as string[];
    const first = candidates[0];
    if (!first) return undefined;
    if (/^https?:\/\//.test(first)) return first;
    return supabase.storage.from("gallery").getPublicUrl(first).data.publicUrl;
  }, [photos, wedding]);

  const ogTitle = wedding ? `${wedding.partner1_name} & ${wedding.partner2_name} — Noces de Cana` : "Noces de Cana";
  const ogDesc = wedding?.wedding_date
    ? `Mariage le ${format(parseISO(wedding.wedding_date), "d MMMM yyyy", { locale: fr })}. Découvrez notre site et confirmez votre présence.`
    : "Découvrez notre site de mariage et confirmez votre présence.";
  useDocumentMeta({ title: ogTitle, description: ogDesc, image: ogImage });

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-ivory"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;
  if (!wedding) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-ivory text-center px-6">
      <div className="display text-3xl mb-3">Page introuvable</div>
      <Link to="/" className="text-gold-dark underline">Retour à l'accueil</Link>
    </div>
  );

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-gradient-ivory flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-background p-10 shadow-soft text-center">
          <Lock className="w-8 h-8 text-gold-dark mx-auto mb-4" />
          <h1 className="display text-3xl mb-2">Page protégée</h1>
          <p className="text-foreground/60 mb-6 text-sm">Un mot de passe est nécessaire.</p>
          <form onSubmit={(e) => { e.preventDefault(); if (pwd === wedding.page_password) setUnlocked(true); else setPwdError("Mot de passe incorrect"); }}>
            <input type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 mb-3 focus:outline-none" placeholder="Mot de passe" />
            {pwdError && <div className="text-xs text-destructive mb-3">{pwdError}</div>}
            <button type="submit" className="w-full py-3 bg-soft-black text-ivory text-sm tracking-widest uppercase">Entrer</button>
          </form>
        </div>
      </div>
    );
  }

  // Envelope intro
  if (showEnvelope && envelope) {
    const s = ENVELOPE_STYLES[envelope.style] || ENVELOPE_STYLES["ivory-gold"];
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: s.bg }}>
        <div className="text-center">
          <div className="text-xs uppercase tracking-widest mb-6" style={{ color: s.accent }}>Une invitation pour vous</div>
          <div className="relative w-[90vw] max-w-md aspect-[3/2] mx-auto cursor-pointer" onClick={() => setEnvOpened(true)}>
            <div className="absolute inset-0 shadow-elegant" style={{ backgroundColor: s.bg, border: `2px solid ${s.accent}` }}>
              <div className={`absolute inset-4 p-6 text-center transition-opacity duration-700 flex flex-col items-center justify-center ${envOpened ? "opacity-100" : "opacity-0"}`} style={{ backgroundColor: "#fff" }}>
                <div
                  className="w-20 h-20 md:w-24 md:h-24 mb-2 bg-no-repeat bg-top"
                  style={{
                    backgroundImage: `url(${logoNDC})`,
                    backgroundSize: "100% auto",
                    // Crop bottom: keep only rings + "Noces de Cana", hide "Organisation de mariage"
                    maskImage: "linear-gradient(to bottom, black 70%, transparent 72%)",
                    WebkitMaskImage: "linear-gradient(to bottom, black 70%, transparent 72%)",
                    height: "110px",
                  }}
                  aria-label="Noces de Cana"
                />
                <div className="display text-2xl md:text-3xl mt-2" style={{ color: s.accent }}>{wedding.partner1_name}</div>
                <div className="italiana text-lg md:text-xl my-1" style={{ color: s.accent }}>&</div>
                <div className="display text-2xl md:text-3xl mb-3" style={{ color: s.accent }}>{wedding.partner2_name}</div>
                <div className="text-[10px] md:text-xs tracking-widest" style={{ color: s.accent }}>{wedding.wedding_date && format(parseISO(wedding.wedding_date), "EEEE d MMMM yyyy", { locale: fr })}</div>
                {envelope.message && <p className="text-xs mt-3 italic leading-relaxed" style={{ color: s.accent }}>{envelope.message}</p>}
              </div>
            </div>
            <div className={`envelope-flap absolute inset-x-0 top-0 h-1/2 ${envOpened ? "open" : ""}`} style={{ backgroundColor: s.flap, clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
          </div>
          {!envOpened && <p className="mt-6 text-sm" style={{ color: s.accent }}>Cliquez pour ouvrir l'enveloppe</p>}
          {envOpened && (
            <button onClick={() => setShowEnvelope(false)} className="inline-block mt-8 px-8 py-3 text-sm uppercase tracking-widest transition-all hover:scale-105" style={{ backgroundColor: s.accent, color: s.bg }}>
              Découvrir notre site →
            </button>
          )}
        </div>
      </div>
    );
  }

  const weddingDate = wedding.wedding_date ? parseISO(wedding.wedding_date) : null;
  const rsvpDeadline = wedding.rsvp_deadline ? parseISO(wedding.rsvp_deadline) : null;
  let countdownLabel = "Plus que… avant le grand jour !";
  let countdownTarget: Date | null = weddingDate;
  if (weddingDate && rsvpDeadline && new Date() < rsvpDeadline) {
    countdownLabel = "Plus que… pour confirmer votre présence";
    countdownTarget = rsvpDeadline;
  }

  const submitGuestbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gbName || !gbMsg) return;
    const { error } = await supabase.from("guestbook_entries").insert({ wedding_id: wedding.id, name: gbName, message: gbMsg });
    if (!error) { setGbName(""); setGbMsg(""); alert("Merci ! Votre message sera publié après validation."); }
  };

  return (
    <PublicTemplate
      wedding={wedding}
      photos={photos}
      guestbook={guestbook}
      countdown={{ label: countdownLabel, target: countdownTarget }}
      onGuestbookSubmit={submitGuestbook}
      gbName={gbName} setGbName={setGbName}
      gbMsg={gbMsg}   setGbMsg={setGbMsg}
      storageBase={(p: string) => supabase.storage.from("gallery").getPublicUrl(p).data.publicUrl}
    />
  );
}
