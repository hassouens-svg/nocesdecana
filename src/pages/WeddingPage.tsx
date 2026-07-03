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
      <div className="min-h-screen relative flex items-center justify-center p-4 md:p-6 overflow-hidden"
        style={{ background: `radial-gradient(ellipse at 30% 20%, ${s.accent}33 0%, transparent 55%), radial-gradient(ellipse at 75% 85%, ${s.accent}22 0%, transparent 60%), linear-gradient(160deg, ${s.bg} 0%, ${s.flap} 60%, #1a0a0f 100%)` }}>
        {/* Ambient floral / bokeh background */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <svg className="absolute inset-0 w-full h-full opacity-[0.08]" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="floral" x="0" y="0" width="120" height="120" patternUnits="userSpaceOnUse">
                <g fill="none" stroke={s.paper} strokeWidth="0.6">
                  <circle cx="30" cy="30" r="4" />
                  <circle cx="30" cy="30" r="8" />
                  <path d="M30 22 Q34 26 30 30 Q26 26 30 22 Z" fill={s.paper} opacity="0.5" />
                  <path d="M90 90 Q94 94 90 98 Q86 94 90 90 Z" fill={s.paper} opacity="0.5" />
                  <path d="M20 90 C25 80 40 80 45 90 C40 100 25 100 20 90 Z" />
                  <path d="M80 30 C85 20 100 20 105 30 C100 40 85 40 80 30 Z" />
                </g>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#floral)" />
          </svg>
          {/* Local keyframes for background motion */}
          <style>{`
            @keyframes drift-up { 0%{transform:translate3d(0,20vh,0) rotate(0deg);opacity:0} 10%{opacity:.7} 90%{opacity:.7} 100%{transform:translate3d(var(--dx,10px),-110vh,0) rotate(var(--rot,360deg));opacity:0} }
            @keyframes sway { 0%,100%{transform:translateX(-8px) rotate(-6deg)} 50%{transform:translateX(8px) rotate(6deg)} }
            @keyframes twinkle { 0%,100%{opacity:.15;transform:scale(.8)} 50%{opacity:.9;transform:scale(1.2)} }
            @keyframes ring-pulse { 0%{transform:scale(.6);opacity:.55} 100%{transform:scale(1.6);opacity:0} }
            @keyframes ribbon-wave { 0%,100%{transform:translateY(0) rotate(-4deg)} 50%{transform:translateY(-14px) rotate(4deg)} }
          `}</style>

          {/* Blurred bokeh flowers */}
          {[
            { l: "8%",  t: "12%", s: 140, o: 0.22 },
            { l: "82%", t: "8%",  s: 180, o: 0.18 },
            { l: "72%", t: "78%", s: 220, o: 0.20 },
            { l: "-4%", t: "70%", s: 200, o: 0.20 },
          ].map((b, i) => (
            <div key={i} className="absolute rounded-full blur-3xl"
              style={{ left: b.l, top: b.t, width: b.s, height: b.s,
                background: `radial-gradient(circle, ${s.accent} 0%, transparent 70%)`, opacity: b.o }} />
          ))}

          {/* Silky ribbons swaying */}
          {[
            { l: "-6%", t: "10%", w: 220, h: 40, d: "0s",   rot: -20 },
            { l: "82%", t: "72%", w: 260, h: 46, d: "1.4s", rot: 18 },
            { l: "10%", t: "78%", w: 180, h: 34, d: "2.2s", rot: 12 },
          ].map((r, i) => (
            <div key={`rb-${i}`} className="absolute blur-[2px]"
              style={{ left: r.l, top: r.t, width: r.w, height: r.h,
                background: `linear-gradient(90deg, transparent, ${s.paper}55, ${s.accent}66, ${s.paper}33, transparent)`,
                borderRadius: 999, transform: `rotate(${r.rot}deg)`,
                animation: `ribbon-wave 7s ease-in-out ${r.d} infinite`, opacity: 0.55 }} />
          ))}

          {/* Twinkling sparkles */}
          {Array.from({ length: 26 }).map((_, i) => {
            const l = (i * 37) % 100, t = (i * 53) % 100, dl = (i % 8) * 0.4, sz = 2 + (i % 4);
            return (
              <span key={`sp-${i}`} className="absolute rounded-full"
                style={{ left: `${l}%`, top: `${t}%`, width: sz, height: sz,
                  background: s.paper, boxShadow: `0 0 8px ${s.paper}`,
                  animation: `twinkle 3.5s ease-in-out ${dl}s infinite` }} />
            );
          })}

          {/* Drifting petals & hearts rising */}
          {Array.from({ length: 18 }).map((_, i) => {
            const chars = ["❀","❁","✿","❋","♥","❦","✤"];
            const ch = chars[i % chars.length];
            const l = (i * 53 + 7) % 100;
            const dur = 14 + (i % 7) * 2;
            const dl = (i % 9) * 1.2;
            const sz = 12 + (i % 5) * 3;
            const dx = ((i % 2 === 0 ? 1 : -1) * (30 + (i % 5) * 15)) + "px";
            const rot = ((i % 2 === 0 ? 1 : -1) * (180 + (i % 4) * 90)) + "deg";
            return (
              <span key={`pt-${i}`} className="absolute select-none"
                style={{ left: `${l}%`, top: "100%", color: s.paper, fontSize: sz,
                  opacity: 0.6, filter: `drop-shadow(0 2px 8px ${s.accent}aa)`,
                  ["--dx" as any]: dx, ["--rot" as any]: rot,
                  animation: `drift-up ${dur}s linear ${dl}s infinite` }}>
                {ch}
              </span>
            );
          })}

          {/* Gentle sway florals on sides */}
          {[
            { l: "2%",  t: "40%", sz: 28, d: "0s" },
            { l: "94%", t: "34%", sz: 32, d: "1.2s" },
            { l: "6%",  t: "84%", sz: 24, d: "2.0s" },
            { l: "90%", t: "12%", sz: 26, d: "0.8s" },
          ].map((f, i) => (
            <span key={`sw-${i}`} className="absolute select-none"
              style={{ left: f.l, top: f.t, fontSize: f.sz, color: s.paper, opacity: 0.5,
                filter: `drop-shadow(0 2px 10px ${s.accent}aa)`,
                animation: `sway 5.5s ease-in-out ${f.d} infinite` }}>❀</span>
          ))}

          {/* Expanding rings — soft romantic pulse */}
          {[
            { l: "20%", t: "30%", d: "0s"   },
            { l: "78%", t: "62%", d: "1.6s" },
            { l: "40%", t: "85%", d: "3.2s" },
          ].map((r, i) => (
            <div key={`rg-${i}`} className="absolute rounded-full border"
              style={{ left: r.l, top: r.t, width: 120, height: 120,
                borderColor: `${s.paper}66`,
                animation: `ring-pulse 5s ease-out ${r.d} infinite` }} />
          ))}
        </div>

        <div className="text-center w-full max-w-xl relative z-10">
          <div className="text-[11px] md:text-sm uppercase tracking-[0.5em] mb-6 md:mb-10 font-medium"
            style={{ color: "#fff", textShadow: `0 2px 12px #000000cc, 0 0 20px ${s.accent}aa` }}>
            Une invitation pour vous
          </div>

          <button
            type="button"
            onClick={() => setShowEnvelope(false)}
            aria-label="Ouvrir l'invitation et découvrir le site"
            className="relative w-full aspect-[1.5/1] mx-auto select-none block cursor-pointer animate-[fadeUp_1s_ease-out] hover:scale-[1.02] transition-transform duration-500"
            style={{ perspective: "1600px" }}>
            <div className="absolute inset-0" style={{ transformStyle: "preserve-3d", transform: "rotateX(8deg)" }}>
              {/* Ground shadow */}
              <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-[85%] h-8 rounded-full blur-2xl"
                style={{ background: "#000", opacity: 0.55 }} />
              {/* Envelope body */}
              <div className="absolute inset-0 rounded-[10px]"
                style={{ background: `linear-gradient(160deg, ${s.flap} 0%, ${s.bg} 55%, #000 130%)`,
                  boxShadow: `0 40px 80px -20px #000000aa, 0 20px 40px -15px ${s.accent}55, inset 0 0 100px ${s.accent}22, inset 0 -30px 60px #00000055` }} />
              {/* Paper texture */}
              <div className="absolute inset-0 rounded-[10px] overflow-hidden">
                <div className="absolute inset-0 opacity-[0.12]"
                  style={{ backgroundImage: `repeating-linear-gradient(45deg, ${s.paper} 0 1px, transparent 1px 10px)` }} />
                <div className="absolute inset-0 opacity-40"
                  style={{ background: `radial-gradient(ellipse at 50% 40%, transparent 40%, #00000066 100%)` }} />
              </div>
              {/* Ornamental frame */}
              <div className="absolute inset-3 rounded-[6px] border pointer-events-none"
                style={{ borderColor: `${s.paper}55` }} />
              {/* Corner florals */}
              <div className="absolute top-2 left-3 text-[16px]" style={{ color: s.paper, opacity: 0.6 }}>❦</div>
              <div className="absolute top-2 right-3 text-[16px]" style={{ color: s.paper, opacity: 0.6 }}>❦</div>
              <div className="absolute bottom-2 left-3 text-[16px]" style={{ color: s.paper, opacity: 0.6 }}>❦</div>
              <div className="absolute bottom-2 right-3 text-[16px]" style={{ color: s.paper, opacity: 0.6 }}>❦</div>

              {/* Couple names on the front */}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 pointer-events-none">
                <div className="text-[9px] md:text-[11px] uppercase tracking-[0.4em]" style={{ color: s.paper, opacity: 0.75 }}>Save the Date</div>
                <div className="italiana text-2xl md:text-4xl leading-tight" style={{ color: s.paper, textShadow: `0 2px 14px #000000cc` }}>{coupleFull}</div>
                <div className="w-16 h-px" style={{ background: s.paper, opacity: 0.7 }} />
                {wedding.wedding_date && (
                  <div className="text-[9px] md:text-xs tracking-[0.3em] uppercase capitalize" style={{ color: s.paper, opacity: 0.85 }}>
                    {format(parseISO(wedding.wedding_date), "d MMMM yyyy", { locale: fr })}
                  </div>
                )}
                {customMessage && (
                  <p className="text-[10px] md:text-xs mt-2 italic leading-relaxed max-w-xs opacity-70" style={{ color: s.paper }}>
                    "{customMessage}"
                  </p>
                )}
              </div>

              {/* Flap (top triangle) */}
              <div className="absolute inset-x-0 top-0 pointer-events-none"
                style={{ height: "55%",
                  background: `linear-gradient(180deg, ${s.flap} 0%, ${s.bg} 100%)`,
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  boxShadow: `0 8px 30px ${s.accent}55, inset 0 -20px 40px #00000055` }}>
                <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, transparent 40%, ${s.paper}18 50%, transparent 60%)`, clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
              </div>

              {/* Small wax seal — tucked in the bottom-right corner so it never covers the names */}
              <div className="absolute right-4 bottom-4 pointer-events-none"
                style={{ filter: `drop-shadow(0 4px 10px #000000aa)` }}>
                <div className="relative w-9 h-9 md:w-11 md:h-11 rounded-full flex items-center justify-center"
                  style={{ background: `radial-gradient(circle at 30% 25%, ${s.paper}dd 0%, ${s.accent} 45%, #6a1420 100%)`,
                    boxShadow: `inset -3px -4px 8px rgba(0,0,0,0.55), inset 3px 3px 6px rgba(255,255,255,0.25), 0 4px 12px #000000aa` }}>
                  <div className="text-[11px] md:text-sm" style={{ color: "#F5E6C8", textShadow: "1px 2px 3px rgba(0,0,0,0.6)" }}>♥</div>
                </div>
              </div>
            </div>
          </button>

          <p className="mt-8 md:mt-10 text-xs md:text-sm uppercase tracking-[0.3em] animate-pulse"
            style={{ color: "#fff", textShadow: `0 1px 8px #000000cc` }}>
            Cliquez sur le sceau de l'enveloppe pour découvrir notre site
          </p>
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
