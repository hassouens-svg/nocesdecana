import { useEffect, useMemo, useRef, useState } from "react";
import { LuxuryEnvelope, envelopeInitials, envelopeNames } from "@/components/public/LuxuryEnvelope";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Lock, Volume2, VolumeX } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { PublicTemplate } from "@/components/public/PublicTemplates";
import { PublicEffects } from "@/components/public/PublicEffects";
import { AfricanCurtain } from "@/components/public/AfricanCurtain";
import { getTemplate } from "@/lib/templates";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { getInvitationTemplate } from "@/invitations/registry";
import { InvitationRenderer } from "@/invitations/InvitationRenderer";
import { lovusThemeOverrides, toWeddingData } from "@/invitations/mapWedding";
import logoNDC from "@/assets/logo-noces-de-cana.png";
import { withSiteNames } from "@/lib/envelope";
import { Button } from "@/components/ui/button";
import { publicInvitationRequest } from "@/lib/publicInvitationRequest";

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
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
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
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    setUnlocked(false);
    setShowEnvelope(false);
    (async () => {
      try {
      const w = await publicInvitationRequest<any>((signal) =>
        (supabase as any).rpc("get_public_wedding", { _slug: slug }).abortSignal(signal));
      if (cancelled) return;
      // Apply template override (preview mode) — does not persist
      if (w && templateOverride) {
        const tpl = getTemplate(templateOverride);
        w.template_id = templateOverride;
        w.primary_color = tpl.palette.primary;
        w.secondary_color = tpl.palette.secondary;
        w.font_pair = tpl.fontPair;
      }
      if (w) {
        // page_password is no longer returned to anon SELECT. Ask the server if a password is required.
        // L'enveloppe élégante s'affiche par défaut pour les invités, sauf si explicitement désactivée (?intro=0)
        const wantsEnvelope = introOverride !== "0" && (introOverride === "1" || w.envelope_intro_enabled !== false);
        // Optional envelope settings must not hold up the invitation on slow networks.
        const [requiresPwd, envRows] = await Promise.all([
          publicInvitationRequest<boolean>((signal) =>
            (supabase as any).rpc("wedding_requires_password", { _slug: slug }).abortSignal(signal)),
          wantsEnvelope ? publicInvitationRequest<any>((signal) =>
            supabase.rpc("get_public_envelope", { _wedding_id: w.id }).abortSignal(signal),
            { timeoutMs: 4000, attempts: 1 }).catch(() => null) : Promise.resolve(null),
        ]);
        if (cancelled) return;
        // A failed/invalid password check must never silently unlock a protected invitation.
        if (typeof requiresPwd !== "boolean") throw new Error("Password check unavailable");
        setUnlocked(!requiresPwd);
        if (wantsEnvelope) {
          const e = Array.isArray(envRows) ? envRows[0] : envRows;
          // Show even with a placeholder if not yet configured (so preview always works)
          setEnvelope(e || { style: "ivory-gold", message: "" });
          setShowEnvelope(true);
        }
      }
      setWedding(withSiteNames(w));
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [slug, introOverride, templateOverride, loadAttempt]);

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

  if (loading) return <div className="min-h-screen flex flex-col gap-3 items-center justify-center bg-ivory"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /><p role="status" className="text-sm text-muted-foreground">Ouverture de votre invitation…</p></div>;
  if (loadError) return (
    <div className="min-h-screen flex flex-col gap-4 items-center justify-center bg-ivory text-center px-6">
      <h1 className="display text-2xl">L’invitation n’a pas pu se charger</h1>
      <p role="alert" className="text-sm text-muted-foreground max-w-md">Le service ne répond pas pour le moment. Réessayez ; si cela persiste, ouvrez ce lien dans Safari ou Chrome, ou essayez une autre connexion.</p>
      <Button onClick={() => setLoadAttempt(attempt => attempt + 1)}>Réessayer</Button>
    </div>
  );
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

  // Envelope intro — drawn as an overlay above the site so the site is ready when it fades away
  let envelopeOverlay: JSX.Element | null = null;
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
    const customMessage = wedding.envelope_message ?? envelope.message;
    const coupleFull = envelopeNames(wedding.partner1_name, wedding.partner2_name, wedding.envelope_names);

    envelopeOverlay = (
      <LuxuryEnvelope
        color={s.bg}
        paper={s.paper}
        initials={envelopeInitials(wedding.partner1_name, wedding.partner2_name, wedding.envelope_monogram)}
        names={coupleFull}
        date={wedding.wedding_date ? format(parseISO(wedding.wedding_date), "d MMMM yyyy", { locale: fr }) : undefined}
        message={customMessage}
        cardImage={wedding.envelope_card_image_url}
        reveal={wedding.envelope_reveal}
        fadeOut
        onOpened={() => setShowEnvelope(false)}
      />
    );
  }

  const weddingDate = wedding.wedding_date ? parseISO(wedding.wedding_date) : null;
  const rsvpDeadline = wedding.rsvp_deadline ? parseISO(wedding.rsvp_deadline) : null;
  let countdownLabel = "Plus que… avant le grand jour !";
  let countdownTarget: Date | null = weddingDate;
  // Animated template chosen (Lovus, Royal Élégance…): the public site IS that invitation (single experience)
  const animatedTpl = getInvitationTemplate(wedding.invitation_template) ?? undefined;
  if (animatedTpl && !templateOverride) {
    return <>{envelopeOverlay}<InvitationRenderer template={animatedTpl} data={toWeddingData(wedding, null)} themeOverrides={lovusThemeOverrides(wedding)} introReady={!envelopeOverlay} /></>;
  }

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
      {envelopeOverlay}
      {wedding.curtain_enabled && (
        <AfricanCurtain
          primary={wedding.primary_color || "#B8553A"}
          accent={wedding.accent_color || "#D97706"}
          style={wedding.curtain_style || "wax"}
        />
      )}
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
        title={playing ? "Couper le son" : "Activer le son"}
        aria-label={playing ? "Couper le son" : "Activer le son"}
        className="fixed top-3 right-3 z-[100] w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center shadow-md backdrop-blur-sm hover:scale-110 transition text-sm leading-none">
        <span aria-hidden>{playing ? "🔊" : "🔇"}</span>
      </button>
    </>
  );
}
