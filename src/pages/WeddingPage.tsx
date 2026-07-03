import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Lock, Volume2, VolumeX } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { PublicTemplate } from "@/components/public/PublicTemplates";
import { PublicEffects } from "@/components/public/PublicEffects";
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
  const templateOverride = search.get("template"); // preview a template without saving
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
      // Apply template override (preview mode) — does not persist
      if (w && templateOverride) {
        const tpl = getTemplate(templateOverride);
        w.template_id = templateOverride;
        w.primary_color = tpl.palette.primary;
        w.secondary_color = tpl.palette.secondary;
        w.font_pair = tpl.fontPair;
      }
      setWedding(w);
      if (w) {
        // page_password is no longer returned to anon SELECT. Ask the server if a password is required.
        const { data: requiresPwd } = await (supabase as any).rpc("wedding_requires_password", { _slug: slug });
        if (!requiresPwd) setUnlocked(true);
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
  }, [slug, introOverride, templateOverride]);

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
          <form onSubmit={async (e) => {
            e.preventDefault();
            const { data: ok } = await (supabase as any).rpc("wedding_check_password", { _slug: slug, _password: pwd });
            if (ok) { setUnlocked(true); setPwdError(""); }
            else setPwdError("Mot de passe incorrect");
          }}>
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
    const baseStyle = ENVELOPE_STYLES[envelope.style] || ENVELOPE_STYLES["ivory-gold"];
    // Custom palette overrides the canned envelope-style colors,
    // and the user can still override per-field via envelope_* properties.
    // The envelope should follow the wedding's primary palette color so it
    // matches the curtains and overall theme (e.g. deep bordeaux when the site
    // primary is red). Secondary color is used as a subtle gradient partner.
    // Palette-first: the wedding's primary color ALWAYS wins so the envelope
    // matches the site theme (bordeaux, emerald, midnight, ...). We keep the
    // per-envelope override only when no palette primary color is defined.
    const paletteBg     = wedding.primary_color   || baseStyle.bg;
    const paletteFlap   = wedding.primary_color   || baseStyle.flap;
    const paletteAccent = wedding.secondary_color || baseStyle.accent;
    const s = {
      bg:    wedding.primary_color   ? paletteBg   : (wedding.envelope_flap_color || paletteBg),
      flap:  wedding.primary_color   ? paletteFlap : (wedding.envelope_flap_color || paletteFlap),
      accent: wedding.secondary_color ? paletteAccent : (wedding.envelope_seal_color || paletteAccent),
      paper: wedding.envelope_paper_color || "#FFFDF8",
    };
    const customMessage = wedding.envelope_message || envelope.message;
    const coupleFull = `${wedding.partner1_name || ""} & ${wedding.partner2_name || ""}`.trim();

    return (
      <div className="min-h-screen flex items-center justify-center p-4 md:p-6"
        style={{ background: `radial-gradient(ellipse at center, ${s.bg} 0%, ${s.flap} 100%)` }}>
        <div className="text-center w-full max-w-xl relative">
          {/* Floating hearts / petals around the envelope */}
          <div className="pointer-events-none absolute inset-0 -m-10 overflow-visible" aria-hidden>
            {[
              { l: "8%",  t: "10%", d: "0s",   sz: 14 },
              { l: "88%", t: "18%", d: "0.6s", sz: 16 },
              { l: "4%",  t: "70%", d: "1.2s", sz: 12 },
              { l: "92%", t: "78%", d: "1.8s", sz: 14 },
              { l: "50%", t: "-4%", d: "2.2s", sz: 12 },
              { l: "50%", t: "104%", d: "2.6s", sz: 12 },
            ].map((h, i) => (
              <span key={i} className="absolute select-none animate-[float_5s_ease-in-out_infinite]"
                style={{ left: h.l, top: h.t, animationDelay: h.d, color: s.accent, fontSize: h.sz, opacity: 0.75, filter: `drop-shadow(0 2px 6px ${s.accent}55)` }}>
                ♥
              </span>
            ))}
          </div>

          <div className="text-[10px] md:text-xs uppercase tracking-[0.5em] mb-6 md:mb-8" style={{ color: s.accent }}>Une invitation pour vous</div>
          <div className="relative w-full aspect-[1.5/1] mx-auto select-none" style={{ perspective: "1500px" }}>
            {/* Envelope body */}
            <div className="absolute inset-0 shadow-elegant overflow-hidden" style={{ backgroundColor: s.bg, border: `1px solid ${s.accent}55`, boxShadow: `0 25px 60px -15px #00000040, inset 0 0 80px ${s.accent}15` }}>
              <div className="absolute inset-0 opacity-15" style={{ backgroundImage: `repeating-linear-gradient(45deg, ${s.accent}22 0 1px, transparent 1px 8px)` }} />
              {/* Couple names written on the envelope front (visible before opening) */}
              {!envOpened && (
                <div className="absolute inset-x-0 bottom-[18%] flex flex-col items-center gap-1 pointer-events-none">
                  <div className="text-[9px] md:text-[10px] uppercase tracking-[0.4em]" style={{ color: `${s.paper}` , opacity: 0.75 }}>De la part de</div>
                  <div className="italiana text-lg md:text-2xl leading-tight" style={{ color: s.paper, textShadow: `0 1px 6px ${s.accent}88` }}>{coupleFull}</div>
                  <div className="w-10 h-px mt-1" style={{ background: s.paper, opacity: 0.6 }} />
                </div>
              )}
              {/* Small floral corners */}
              <div className="absolute top-2 left-2 text-[14px]" style={{ color: s.paper, opacity: 0.55 }}>❦</div>
              <div className="absolute top-2 right-2 text-[14px]" style={{ color: s.paper, opacity: 0.55 }}>❦</div>
              <div className="absolute bottom-2 left-2 text-[14px]" style={{ color: s.paper, opacity: 0.55 }}>❦</div>
              <div className="absolute bottom-2 right-2 text-[14px]" style={{ color: s.paper, opacity: 0.55 }}>❦</div>
              {/* Letter inside */}
              <div className={`absolute inset-3 md:inset-5 transition-all duration-1000 flex flex-col items-center justify-center px-4 py-6 text-center ${envOpened ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`} style={{ backgroundColor: "#fff" }}>
                <div className="absolute inset-2 border" style={{ borderColor: s.accent + "55" }} />
                <div className="relative w-20 h-20 md:w-24 md:h-24 mb-2 bg-no-repeat bg-top"
                  style={{ backgroundImage: `url(${logoNDC})`, backgroundSize: "100% auto",
                    maskImage: "linear-gradient(to bottom, black 70%, transparent 72%)",
                    WebkitMaskImage: "linear-gradient(to bottom, black 70%, transparent 72%)",
                    height: "100px" }} aria-label="Noces de Cana" />
                <div className="relative text-[10px] uppercase tracking-[0.5em] mb-2" style={{ color: s.accent }}>Save the Date</div>
                <div className="relative display text-2xl md:text-4xl leading-tight" style={{ color: s.accent }}>{wedding.partner1_name}</div>
                <div className="relative italiana text-lg md:text-2xl my-1" style={{ color: s.accent, opacity: 0.7 }}>&</div>
                <div className="relative display text-2xl md:text-4xl leading-tight mb-3" style={{ color: s.accent }}>{wedding.partner2_name}</div>
                <div className="relative w-12 h-px my-2" style={{ backgroundColor: s.accent }} />
                <div className="relative text-[10px] md:text-xs tracking-[0.3em] uppercase capitalize" style={{ color: s.accent }}>
                  {wedding.wedding_date && format(parseISO(wedding.wedding_date), "EEEE d MMMM yyyy", { locale: fr })}
                </div>
                {customMessage && <p className="relative text-[10px] md:text-xs mt-3 md:mt-4 italic leading-relaxed max-w-xs opacity-80" style={{ color: s.accent }}>"{customMessage}"</p>}
              </div>
            </div>
            {/* Flap */}
            <div className="absolute inset-x-0 top-0 origin-top transition-transform duration-1000 ease-in-out"
              style={{ height: "55%", backgroundColor: s.flap, clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                transform: envOpened ? "rotateX(-180deg)" : "rotateX(0deg)",
                boxShadow: envOpened ? "none" : `0 4px 20px ${s.accent}30`, zIndex: envOpened ? 0 : 2 }} />
            {/* Wax seal — clickable, no initials, small heart instead */}
            {!envOpened && (
              <button onClick={() => setEnvOpened(true)}
                className="absolute left-1/2 top-[50%] -translate-x-1/2 -translate-y-1/2 z-10 transition-transform duration-500 hover:scale-110 cursor-pointer animate-[fadeUp_1.2s_ease-out]"
                style={{ filter: `drop-shadow(0 4px 8px ${s.accent}aa)` }}
                aria-label="Ouvrir l'enveloppe">
                <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center"
                  style={{ background: `radial-gradient(circle at 35% 35%, ${s.accent}ee, ${s.accent})`,
                    boxShadow: `inset -3px -3px 8px rgba(0,0,0,0.4), inset 3px 3px 8px rgba(255,255,255,0.15)` }}>
                  <div className="absolute inset-0 rounded-full opacity-70" style={{
                    background: `radial-gradient(circle at 70% 70%, transparent 60%, ${s.accent}cc 70%)`,
                    clipPath: "polygon(50% 0%, 65% 5%, 80% 12%, 92% 25%, 100% 42%, 98% 58%, 92% 75%, 80% 88%, 62% 96%, 45% 100%, 28% 96%, 14% 88%, 5% 72%, 0% 55%, 3% 38%, 12% 22%, 25% 10%, 38% 3%)",
                  }} />
                  <div className="relative text-xl md:text-2xl" style={{ color: "#F5E6C8", textShadow: "1px 1px 2px rgba(0,0,0,0.5)" }}>
                    ♥
                  </div>
                </div>
              </button>
            )}
          </div>
          {!envOpened && <p className="mt-6 md:mt-8 text-xs md:text-sm uppercase tracking-[0.3em] animate-pulse" style={{ color: s.accent }}>Cliquez sur le sceau pour ouvrir</p>}

          {envOpened && (
            <button onClick={() => setShowEnvelope(false)} className="inline-block mt-8 md:mt-10 px-8 md:px-10 py-3 md:py-4 text-xs md:text-sm uppercase tracking-[0.3em] transition-all hover:scale-105 shadow-lg" style={{ backgroundColor: s.accent, color: s.bg }}>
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

  const galleryUrl = (p: string) =>
    /^https?:\/\//.test(p) ? p : supabase.storage.from("gallery").getPublicUrl(p).data.publicUrl;

  // Carousel photos: explicit list if user uploaded any, else fall back to approved gallery.
  const stripPhotos: string[] =
    (Array.isArray(wedding.floating_photos) && wedding.floating_photos.length
      ? wedding.floating_photos
      : photos.slice(0, 12).map((p: any) => galleryUrl(p.storage_path))
    ).filter(Boolean);

  return (
    <>
      {wedding.music_enabled && wedding.music_url && (
        <MusicPlayer url={wedding.music_url} autoplay={wedding.music_autoplay ?? true} loop={wedding.music_loop ?? true} title={wedding.music_title} />
      )}
      <PublicEffects
        hearts={!!wedding.effects_hearts}
        petals={!!wedding.effects_petals}
        confetti={!!wedding.effects_confetti}
        photos={stripPhotos}
        photosEnabled={!!wedding.floating_photos_enabled}
        primaryColor={wedding.primary_color}
      />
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
    </>
  );
}

function MusicPlayer({ url, autoplay, loop, title }: { url: string; autoplay: boolean; loop: boolean; title?: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!autoplay || !ref.current) return;
    ref.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [autoplay, url]);
  const toggle = () => {
    if (!ref.current) return;
    if (playing) { ref.current.pause(); setPlaying(false); }
    else { ref.current.play().then(() => setPlaying(true)).catch(() => {}); }
  };
  return (
    <>
      <audio ref={ref} src={url} loop={loop} />
      <button onClick={toggle}
        title={title || "Musique"}
        className="fixed bottom-4 right-4 z-50 w-12 h-12 rounded-full bg-soft-black/80 text-ivory flex items-center justify-center shadow-lg backdrop-blur hover:scale-105 transition">
        {playing ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
      </button>
    </>
  );
}
