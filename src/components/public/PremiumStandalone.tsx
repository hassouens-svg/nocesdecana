import { useEffect, useRef, useState } from "react";
import type { TplProps } from "./PublicTemplates";
import { LANGS, Lang, tr, formatDateLong, isRtl } from "@/lib/i18n";
import RichText from "@/components/RichText";
import floralArch from "@/assets/premium-floral-arch.jpg";
import mediterraneanScene from "@/assets/premium-mediterranean.jpg";
import candlelightScene from "@/assets/premium-candlelight.jpg";
import floralCorner from "@/assets/premium-floral-corner.png";

/**
 * Premium standalone templates — éditorial luxe.
 * Hero plein écran, parallaxe / Ken Burns, reveal au scroll, sélecteur de langue (FR/EN/ES/AR + RTL).
 * 3 ambiances : Candlelight (chaleureuse), Editorial (claire & magazine), Mediterranean (lumineuse).
 */

/* ───────────────────────── helpers ───────────────────────── */
function useCountdown(targetISO?: string | null) {
  const [c, setC] = useState({ d: 0, h: 0, m: 0, s: 0 });
  useEffect(() => {
    if (!targetISO) return;
    const t = new Date(targetISO).getTime();
    const tick = () => {
      const diff = t - Date.now();
      if (diff <= 0) return setC({ d: 0, h: 0, m: 0, s: 0 });
      setC({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff % 86400000) / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetISO]);
  return c;
}
const pad = (n: number) => String(n).padStart(2, "0");

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll("[data-reveal]");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("is-revealed")),
      { threshold: 0.15 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLang] = useState<Lang>(() => {
    if (typeof window === "undefined") return "fr";
    const saved = localStorage.getItem("ndc_lang") as Lang | null;
    if (saved) return saved;
    const nav = navigator.language.slice(0, 2) as Lang;
    return (["fr", "en", "es", "ar"].includes(nav) ? nav : "fr") as Lang;
  });
  useEffect(() => { localStorage.setItem("ndc_lang", lang); }, [lang]);
  return [lang, setLang];
}

function LangSwitcher({ lang, setLang, color, bg }: { lang: Lang; setLang: (l: Lang) => void; color: string; bg: string }) {
  const [open, setOpen] = useState(false);
  const cur = LANGS.find((l) => l.code === lang)!;
  return (
    <div style={{ position: "fixed", top: 20, right: 20, zIndex: 60, fontFamily: "system-ui, sans-serif" }}>
      <button onClick={() => setOpen(!open)}
        style={{ background: bg, color, border: `1px solid ${color}40`, borderRadius: 999, padding: "0.5rem 1rem",
          fontSize: "0.7rem", letterSpacing: "0.2em", textTransform: "uppercase", cursor: "pointer",
          backdropFilter: "blur(10px)", display: "flex", alignItems: "center", gap: "0.4rem" }}>
        <span>{cur.flag}</span><span>{cur.label}</span>
      </button>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 6px)", right: 0, background: bg, border: `1px solid ${color}30`,
          borderRadius: 8, overflow: "hidden", backdropFilter: "blur(10px)", minWidth: 110 }}>
          {LANGS.map((l) => (
            <button key={l.code} onClick={() => { setLang(l.code); setOpen(false); }}
              style={{ display: "flex", width: "100%", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1rem",
                background: l.code === lang ? `${color}15` : "transparent", color, border: "none", cursor: "pointer",
                fontSize: "0.72rem", letterSpacing: "0.15em", textTransform: "uppercase" }}>
              <span>{l.flag}</span><span>{l.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MusicBtn({ url, color, bg, lang }: { url?: string | null; color: string; bg: string; lang: Lang }) {
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLAudioElement>(null);
  if (!url) return null;
  return (
    <>
      <audio ref={ref} loop preload="none" src={url} />
      <button onClick={() => { if (!ref.current) return; if (playing) { ref.current.pause(); setPlaying(false); } else { ref.current.play(); setPlaying(true); } }}
        style={{ position: "fixed", bottom: 20, right: 20, zIndex: 50, background: bg, border: `1px solid ${color}60`,
          borderRadius: 999, padding: "0.6rem 1.1rem", cursor: "pointer", color, fontSize: "0.65rem",
          letterSpacing: "0.2em", textTransform: "uppercase", fontWeight: 300, backdropFilter: "blur(10px)" }}>
        {playing ? `⏸ ${tr("pause", lang)}` : `♫ ${tr("music", lang)}`}
      </button>
    </>
  );
}

const programItems = (w: any) => (w.program_items || []) as Array<{ time?: string; title?: string; description?: string; location?: string; address?: string; image_url?: string | null }>;
const mapsHref = (it: { address?: string; location?: string }) =>
  (it.address || it.location) ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((it.address || it.location) as string)}` : null;
const galleryUrls = (p: TplProps) => (p.photos || []).slice(0, 9).map((x: any) => p.storageBase(x.url || x.path));
const heroUrl = (w: any, fallback?: string) => w.hero_image_url || w.cover_image_url || w.story_image_url || fallback || null;

/** Floating watercolor corner ornament — top-left & bottom-right */
function FloralOrnaments({ opacity = 0.9 }: { opacity?: number }) {
  return (
    <>
      <img src={floralCorner} alt="" aria-hidden="true" loading="lazy"
        style={{ position: "absolute", top: -20, left: -20, width: "min(280px, 38vw)", opacity, pointerEvents: "none", zIndex: 3, mixBlendMode: "multiply" }} />
      <img src={floralCorner} alt="" aria-hidden="true" loading="lazy"
        style={{ position: "absolute", bottom: -20, right: -20, width: "min(280px, 38vw)", opacity, pointerEvents: "none", zIndex: 3, transform: "rotate(180deg)", mixBlendMode: "multiply" }} />
    </>
  );
}

/* shared CSS injected once */
function PremiumStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=Italiana&family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400&family=Jost:wght@200;300;400;500&family=DM+Serif+Display:ital@0;1&family=Inter:wght@200;300;400&display=swap');
      [data-reveal]{opacity:0;transform:translateY(40px);transition:opacity 1.2s cubic-bezier(.16,1,.3,1),transform 1.2s cubic-bezier(.16,1,.3,1);}
      [data-reveal].is-revealed{opacity:1;transform:none;}
      [data-reveal-delay="1"]{transition-delay:.15s} [data-reveal-delay="2"]{transition-delay:.3s} [data-reveal-delay="3"]{transition-delay:.45s} [data-reveal-delay="4"]{transition-delay:.6s}
      @keyframes premKenburns{0%{transform:scale(1.05) translate(0,0)}100%{transform:scale(1.18) translate(-2%,-2%)}}
      @keyframes premFadeUp{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
      @keyframes premShimmer{0%,100%{opacity:.4}50%{opacity:.9}}
      .prem-hero-bg{animation:premKenburns 22s ease-out forwards;}
      .prem-marquee{display:flex;gap:3rem;animation:premMarquee 40s linear infinite;}
      @keyframes premMarquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
      .prem-img-zoom{transition:transform 1s cubic-bezier(.16,1,.3,1);}
      .prem-img-zoom:hover{transform:scale(1.06);}
      [dir="rtl"] .prem-amp{transform:scaleX(-1);display:inline-block;}
    `}</style>
  );
}

/* ───────────────────────── 1. CANDLELIGHT (chaleureuse, doré sur crème) ───────────────────────── */
function Candlelight(props: TplProps) {
  const { wedding } = props;
  const [lang, setLang] = useLang();
  const cd = useCountdown(wedding.wedding_date);
  useReveal();
  const C = {
    bg: "#F5EFE5", cream: "#FAF6EE", ink: "#2A1A0E", gold: wedding.primary_color || "#B8935A",
    muted: "#8C7763", divider: "#E5D9C5", dark: "#1A0F08",
  };
  const hero = heroUrl(wedding, candlelightScene);
  const gallery = galleryUrls(props);
  const program = programItems(wedding);
  const rtl = isRtl(lang);

  return (
    <div dir={rtl ? "rtl" : "ltr"} className="notranslate" translate="no" lang="fr" style={{ fontFamily: "'Jost',sans-serif", background: C.bg, color: C.ink, overflowX: "hidden" }}>
      <PremiumStyles />

      {/* HERO plein écran avec Ken Burns */}
      <section style={{ position: "relative", height: "100svh", minHeight: 640, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <div className="prem-hero-bg" style={{ position: "absolute", inset: 0,
          background: hero ? `url('${hero}') center/cover no-repeat` : `linear-gradient(135deg, ${C.dark}, ${C.gold})` }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(20,12,5,0.35) 0%, rgba(20,12,5,0.15) 40%, rgba(20,12,5,0.7) 100%)" }} />
        <div style={{ position: "relative", zIndex: 2, padding: "2rem", animation: "premFadeUp 1.6s cubic-bezier(.16,1,.3,1) both" }}>
          <p style={{ fontSize: "0.7rem", letterSpacing: "0.5em", textTransform: "uppercase", color: "#E5D4B0", fontWeight: 300, marginBottom: "2.5rem" }}>
            {wedding.welcome_message || tr("introducing", lang)}
          </p>
          <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontWeight: 300, fontSize: "clamp(3.5rem,11vw,9rem)", color: "#FAF6EE", lineHeight: 0.95, letterSpacing: "0.01em", margin: 0 }}>
            {wedding.partner1_name}
            <span className="prem-amp" style={{ display: "block", fontStyle: "italic", color: C.gold, fontSize: "clamp(2.5rem,7vw,5.5rem)", margin: "0.1em 0", fontWeight: 400 }}>&</span>
            {wedding.partner2_name}
          </h1>
          <div style={{ width: 60, height: 1, background: C.gold, margin: "2rem auto", opacity: 0.7 }} />
          <p style={{ fontSize: "0.8rem", letterSpacing: "0.4em", textTransform: "uppercase", color: "rgba(250,246,238,0.85)", fontWeight: 300 }}>
            {formatDateLong(wedding.wedding_date, lang)}
          </p>
          {wedding.ceremony_location && (
            <p style={{ marginTop: "0.6rem", fontSize: "0.72rem", letterSpacing: "0.3em", textTransform: "uppercase", color: "rgba(250,246,238,0.65)", fontWeight: 300 }}>
              {wedding.ceremony_location}
            </p>
          )}
        </div>
        <div style={{ position: "absolute", bottom: 30, left: "50%", transform: "translateX(-50%)", color: "rgba(250,246,238,0.7)", fontSize: "0.6rem", letterSpacing: "0.4em", textTransform: "uppercase", animation: "premShimmer 2.5s ease-in-out infinite" }}>
          ↓ Scroll
        </div>
      </section>

      {/* MARQUEE noms */}
      <section style={{ background: C.dark, color: C.gold, padding: "2rem 0", overflow: "hidden", borderBottom: `1px solid ${C.gold}30` }}>
        <div className="prem-marquee" style={{ whiteSpace: "nowrap" }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} style={{ fontFamily: "'Italiana',serif", fontSize: "clamp(2rem,4vw,3rem)", letterSpacing: "0.1em", paddingRight: "3rem" }}>
              {wedding.partner1_name} <span style={{ fontStyle: "italic" }}>&</span> {wedding.partner2_name} <span style={{ opacity: 0.4 }}>·</span>
            </span>
          ))}
        </div>
      </section>

      {/* COUNTDOWN */}
      {wedding.wedding_date && (
        <section data-reveal style={{ background: C.cream, padding: "5rem 2rem", textAlign: "center" }}>
          <p style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.gold, fontWeight: 400, marginBottom: "3rem" }}>
            {tr("countdown", lang)}
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: "clamp(1.5rem,5vw,5rem)", flexWrap: "wrap" }}>
            {([["d", "days"], ["h", "hours"], ["m", "minutes"], ["s", "seconds"]] as const).map(([k, key]) => (
              <div key={k} style={{ textAlign: "center" }}>
                <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "clamp(3rem,8vw,6rem)", fontWeight: 300, color: C.ink, lineHeight: 1 }}>{pad(cd[k])}</div>
                <div style={{ fontSize: "0.62rem", letterSpacing: "0.35em", textTransform: "uppercase", color: C.muted, marginTop: "0.6rem" }}>{tr(key, lang)}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* HISTOIRE */}
      {(wedding.story_text || wedding.welcome_message) && (
        <section data-reveal style={{ padding: "6rem 2rem", maxWidth: 740, margin: "0 auto", textAlign: "center" }}>
          <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.gold }}>{tr("ourStory", lang)}</span>
          <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontWeight: 300, fontSize: "clamp(2.2rem,5vw,4rem)", fontStyle: "italic", marginTop: "1rem", color: C.ink }}>
            {tr("storyTitle", lang)}
          </h2>
          <div style={{ width: 50, height: 1, background: C.gold, margin: "1.8rem auto", opacity: 0.6 }} />
          <RichText value={wedding.story_text || wedding.welcome_message} style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "clamp(1.1rem,2.2vw,1.35rem)", fontWeight: 400, color: C.muted, lineHeight: 2 }} />
        </section>
      )}

      {/* GALERIE mosaïque */}
      {gallery.length > 0 && (
        <section data-reveal style={{ padding: "0 clamp(1rem,3vw,3rem) 6rem", maxWidth: 1300, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "3rem" }}>
            <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.gold }}>{tr("gallery", lang)}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
            {gallery.map((src, i) => (
              <div key={i} data-reveal data-reveal-delay={String((i % 4) + 1)}
                style={{ aspectRatio: i % 5 === 1 ? "3/5" : "3/4", overflow: "hidden", gridRow: i % 7 === 3 ? "span 2" : undefined }}>
                <img src={src} alt="" loading="lazy" className="prem-img-zoom" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PROGRAMME timeline */}
      {program.length > 0 && (
        <section data-reveal style={{ background: C.dark, color: C.cream, padding: "6rem 2rem", position: "relative" }}>
          <div style={{ textAlign: "center" }}>
            <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.gold }}>{tr("theDay", lang)}</span>
            <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontWeight: 300, fontSize: "clamp(2.2rem,5vw,3.8rem)", fontStyle: "italic", color: C.cream, marginTop: "1rem" }}>
              {tr("schedule", lang)}
            </h2>
            <div style={{ width: 50, height: 1, background: C.gold, margin: "1.5rem auto", opacity: 0.7 }} />
          </div>
          <div style={{ maxWidth: 600, margin: "3.5rem auto 0" }}>
            {program.map((it, i) => {
              const href = mapsHref(it);
              return (
              <div key={i} data-reveal data-reveal-delay={String((i % 3) + 1)}
                style={{ display: "grid", gridTemplateColumns: "90px 1px 1fr", gap: "0 1.5rem", paddingBottom: i < program.length - 1 ? "2.8rem" : 0 }}>
                <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.4rem", fontStyle: "italic", color: C.gold, textAlign: rtl ? "left" : "right", paddingTop: "0.1rem" }}>{it.time}</div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ width: 10, height: 10, borderRadius: 999, background: C.gold, marginTop: "0.5rem", boxShadow: `0 0 0 4px ${C.dark}, 0 0 0 5px ${C.gold}` }} />
                  {i < program.length - 1 && <div style={{ flex: 1, width: 1, background: `${C.gold}40`, marginTop: 6 }} />}
                </div>
                <div>
                  {it.image_url && <img src={it.image_url} alt={it.title || ""} style={{ width: "100%", maxWidth: 360, height: 180, objectFit: "cover", marginBottom: "0.8rem", borderRadius: 2, opacity: 0.95 }} />}
                  <p style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.25rem", marginBottom: "0.3rem", color: C.cream }}>{it.title}</p>
                  {it.location && <p style={{ fontSize: "0.78rem", color: "rgba(250,246,238,0.7)", letterSpacing: "0.06em" }}>{it.location}</p>}
                  {it.address && <p style={{ fontSize: "0.72rem", color: "rgba(250,246,238,0.5)", marginTop: 2 }}>{it.address}</p>}
                  {it.description && <p style={{ fontSize: "0.78rem", color: "rgba(250,246,238,0.55)", letterSpacing: "0.06em", marginTop: 4 }}>{it.description}</p>}
                  {href && (
                    <a href={href} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: "0.8rem", fontSize: "0.65rem", letterSpacing: "0.25em", textTransform: "uppercase", color: C.gold, textDecoration: "none", border: `1px solid ${C.gold}`, padding: "0.55rem 1.2rem" }}>📍 Y aller</a>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        </section>
      )}

      {/* LIEU split */}
      {(wedding.reception_location || wedding.ceremony_location) && (
        <section data-reveal style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", minHeight: 520 }}>
          <div style={{ background: hero ? `url('${hero}') center/cover no-repeat` : C.divider, minHeight: 320 }} />
          <div style={{ background: C.cream, display: "flex", flexDirection: "column", justifyContent: "center", padding: "clamp(2.5rem,6vw,5rem)" }}>
            <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.gold }}>{tr("venue", lang)}</span>
            <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "clamp(2rem,4vw,3rem)", fontWeight: 300, fontStyle: "italic", marginTop: "0.8rem", marginBottom: "1rem", color: C.ink }}>
              {wedding.reception_location || wedding.ceremony_location}
            </h2>
            <p style={{ fontSize: "0.78rem", letterSpacing: "0.18em", textTransform: "uppercase", color: C.muted, lineHeight: 2, marginBottom: "2.2rem" }}>
              {wedding.reception_address || wedding.ceremony_address}
            </p>
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
              {(wedding.reception_address || wedding.ceremony_address) && (
                <a href={`https://maps.google.com/?q=${encodeURIComponent(wedding.reception_address || wedding.ceremony_address)}`} target="_blank" rel="noreferrer"
                  style={{ fontSize: "0.7rem", letterSpacing: "0.25em", textTransform: "uppercase", color: C.gold, textDecoration: "none", border: `1px solid ${C.gold}`, padding: "0.9rem 2rem", transition: "all .3s" }}
                  onMouseEnter={e => { e.currentTarget.style.background = C.gold; e.currentTarget.style.color = C.cream; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = C.gold; }}>
                  📍 {tr("viewMap", lang)}
                </a>
              )}
              <a href={`/${wedding.slug}/rsvp`} style={{ fontSize: "0.7rem", letterSpacing: "0.25em", textTransform: "uppercase", color: C.cream, textDecoration: "none", background: C.ink, padding: "0.9rem 2rem" }}>
                {tr("rsvp", lang)}
              </a>
            </div>
          </div>
        </section>
      )}

      {/* FOOTER */}
      <footer style={{ background: C.dark, color: "rgba(250,246,238,0.45)", textAlign: "center", padding: "4rem 2rem", fontSize: "0.65rem", letterSpacing: "0.25em", textTransform: "uppercase" }}>
        <p style={{ fontFamily: "'Cormorant Garamond',serif", fontStyle: "italic", fontSize: "2.2rem", color: C.gold, letterSpacing: "0.06em", textTransform: "none", marginBottom: "1rem" }}>
          {wedding.partner1_name} <span className="prem-amp">&</span> {wedding.partner2_name}
        </p>
        <p>{formatDateLong(wedding.wedding_date, lang)}</p>
      </footer>

      <LangSwitcher lang={lang} setLang={setLang} color="#FAF6EE" bg="rgba(20,12,5,0.6)" />
      <MusicBtn url={wedding.music_url} color={C.gold} bg="rgba(20,12,5,0.6)" lang={lang} />
    </div>
  );
}

/* ───────────────────────── 2. EDITORIAL (magazine clair, typo majestueuse) ───────────────────────── */
function Editorial(props: TplProps) {
  const { wedding } = props;
  const [lang, setLang] = useLang();
  const cd = useCountdown(wedding.wedding_date);
  useReveal();
  const C = {
    bg: "#FFFFFF", cream: "#F8F5F0", ink: "#1A1A1A", accent: wedding.primary_color || "#A89272",
    muted: "#8A8275", divider: "#E8E2D6",
  };
  const hero = heroUrl(wedding, floralArch);
  const gallery = galleryUrls(props);
  const program = programItems(wedding);
  const rtl = isRtl(lang);

  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ fontFamily: "'Inter',sans-serif", background: C.bg, color: C.ink, overflowX: "hidden" }}>
      <PremiumStyles />

      {/* HERO magazine — texte gauche, image droite plein hauteur */}
      <section style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", minHeight: "100svh" }}>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "clamp(3rem,6vw,6rem)", background: C.bg, animation: "premFadeUp 1.4s cubic-bezier(.16,1,.3,1) both", overflow: "hidden" }}>
          <img src={floralCorner} alt="" aria-hidden loading="lazy"
            style={{ position: "absolute", top: -30, left: -30, width: "min(260px, 40vw)", opacity: 0.85, pointerEvents: "none", mixBlendMode: "multiply" }} />
          <img src={floralCorner} alt="" aria-hidden loading="lazy"
            style={{ position: "absolute", bottom: -30, right: -30, width: "min(220px, 35vw)", opacity: 0.7, pointerEvents: "none", transform: "rotate(180deg)", mixBlendMode: "multiply" }} />
          <p style={{ fontSize: "0.65rem", letterSpacing: "0.5em", textTransform: "uppercase", color: C.accent, fontWeight: 400, marginBottom: "2.5rem" }}>
            {tr("saveTheDate", lang)} · {formatDateLong(wedding.wedding_date, lang)}
          </p>
          <h1 style={{ fontFamily: "'Italiana',serif", fontSize: "clamp(3.5rem,8vw,7.5rem)", fontWeight: 400, lineHeight: 0.95, color: C.ink, letterSpacing: "0.01em", margin: 0 }}>
            {wedding.partner1_name}<br />
            <span style={{ fontFamily: "'Cormorant Garamond',serif", fontStyle: "italic", color: C.accent, fontSize: "clamp(2rem,5vw,4.5rem)", fontWeight: 400 }} className="prem-amp">&</span><br />
            {wedding.partner2_name}
          </h1>
          <div style={{ width: 80, height: 1, background: C.accent, margin: "2.5rem 0", opacity: 0.7 }} />
          {wedding.ceremony_location && (
            <p style={{ fontSize: "0.78rem", letterSpacing: "0.3em", textTransform: "uppercase", color: C.muted, fontWeight: 400, marginBottom: "2rem" }}>
              {wedding.ceremony_location}
            </p>
          )}
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <a href={`/${wedding.slug}/rsvp`} style={{ fontSize: "0.7rem", letterSpacing: "0.3em", textTransform: "uppercase", color: C.bg, textDecoration: "none", background: C.ink, padding: "1rem 2.2rem", fontWeight: 400 }}>
              {tr("rsvp", lang)}
            </a>
          </div>
        </div>
        <div style={{ position: "relative", overflow: "hidden", minHeight: 400 }}>
          <div className="prem-hero-bg" style={{ position: "absolute", inset: 0, background: hero ? `url('${hero}') center/cover no-repeat` : `linear-gradient(135deg, ${C.cream}, ${C.accent})` }} />
        </div>
      </section>

      {/* COUNTDOWN ligne fine */}
      {wedding.wedding_date && (
        <section data-reveal style={{ background: C.cream, padding: "4rem 2rem", display: "flex", justifyContent: "center", flexWrap: "wrap", borderTop: `1px solid ${C.divider}`, borderBottom: `1px solid ${C.divider}` }}>
          {([["d", "days"], ["h", "hours"], ["m", "minutes"], ["s", "seconds"]] as const).map(([k, key], i) => (
            <div key={k} style={{ minWidth: 130, textAlign: "center", padding: "1.5rem 1.5rem", borderRight: i < 3 ? `1px solid ${C.divider}` : "none" }}>
              <div style={{ fontFamily: "'Italiana',serif", fontSize: "clamp(2.8rem,6vw,4.5rem)", color: C.ink, lineHeight: 1 }}>{pad(cd[k])}</div>
              <div style={{ fontSize: "0.6rem", letterSpacing: "0.35em", textTransform: "uppercase", color: C.muted, marginTop: "0.6rem" }}>{tr(key, lang)}</div>
            </div>
          ))}
        </section>
      )}

      {/* HISTOIRE éditoriale — pull-quote */}
      {(wedding.story_text || wedding.welcome_message) && (
        <section data-reveal style={{ padding: "7rem 2rem", maxWidth: 880, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "clamp(1rem,3vw,3rem)" }}>
            <div style={{ fontFamily: "'Italiana',serif", fontSize: "8rem", lineHeight: 0.7, color: C.accent, fontStyle: "italic" }}>“</div>
            <div>
              <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.accent }}>{tr("ourStory", lang)}</span>
              <h2 style={{ fontFamily: "'Italiana',serif", fontSize: "clamp(2rem,4.5vw,3.5rem)", fontWeight: 400, marginTop: "1rem", marginBottom: "1.5rem", color: C.ink, lineHeight: 1.15 }}>
                {tr("unforgettable", lang)}
              </h2>
              <RichText value={wedding.story_text || wedding.welcome_message} style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "clamp(1.1rem,2.2vw,1.4rem)", color: C.muted, lineHeight: 1.85, fontWeight: 400 }} />
            </div>
          </div>
        </section>
      )}

      {/* GALERIE éditoriale */}
      {gallery.length > 0 && (
        <section data-reveal style={{ padding: "0 clamp(1rem,4vw,4rem) 6rem", maxWidth: 1400, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "3rem" }}>
            <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.accent }}>{tr("gallery", lang)}</span>
            <h3 style={{ fontFamily: "'Italiana',serif", fontSize: "clamp(1.8rem,4vw,2.8rem)", marginTop: "0.8rem", color: C.ink }}>Moments</h3>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 12, gridAutoRows: "minmax(140px, auto)" }}>
            {gallery.map((src, i) => {
              const layouts = [
                { gc: "span 7", gr: "span 2" }, { gc: "span 5", gr: "span 1" },
                { gc: "span 5", gr: "span 1" }, { gc: "span 4", gr: "span 2" },
                { gc: "span 4", gr: "span 1" }, { gc: "span 4", gr: "span 1" },
                { gc: "span 6", gr: "span 2" }, { gc: "span 6", gr: "span 2" },
                { gc: "span 12", gr: "span 1" },
              ];
              const l = layouts[i % layouts.length];
              return (
                <div key={i} data-reveal data-reveal-delay={String((i % 4) + 1)}
                  style={{ gridColumn: l.gc, gridRow: l.gr, overflow: "hidden" }}>
                  <img src={src} alt="" loading="lazy" className="prem-img-zoom" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* PROGRAMME — colonnes numérotées */}
      {program.length > 0 && (
        <section data-reveal style={{ background: C.cream, padding: "6rem 2rem" }}>
          <div style={{ textAlign: "center", marginBottom: "4rem" }}>
            <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.accent }}>{tr("flow", lang)}</span>
            <h2 style={{ fontFamily: "'Italiana',serif", fontSize: "clamp(2.2rem,5vw,3.8rem)", marginTop: "1rem", color: C.ink }}>{tr("schedule2", lang)}</h2>
          </div>
          <div style={{ maxWidth: 1100, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1px", background: C.divider, border: `1px solid ${C.divider}` }}>
            {program.map((it, i) => {
              const href = mapsHref(it);
              return (
              <div key={i} data-reveal data-reveal-delay={String((i % 4) + 1)}
                style={{ background: C.bg, padding: it.image_url ? "0 0 2rem" : "2.5rem 1.5rem", textAlign: "center", overflow: "hidden" }}>
                {it.image_url && <img src={it.image_url} alt={it.title || ""} style={{ width: "100%", height: 180, objectFit: "cover", marginBottom: "1.5rem" }} />}
                <div style={{ fontSize: "0.6rem", letterSpacing: "0.4em", color: C.muted, marginBottom: "1rem", paddingInline: "1rem" }}>0{i + 1}</div>
                <div style={{ fontFamily: "'Italiana',serif", fontSize: "2.2rem", color: C.accent, marginBottom: "0.8rem", paddingInline: "1rem" }}>{it.time}</div>
                <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.15rem", color: C.ink, marginBottom: "0.4rem", paddingInline: "1rem" }}>{it.title}</div>
                {it.location && <div style={{ fontSize: "0.72rem", color: C.muted, letterSpacing: "0.05em", paddingInline: "1rem" }}>{it.location}</div>}
                {it.address && <div style={{ fontSize: "0.68rem", color: C.muted, marginTop: 4, paddingInline: "1rem", opacity: 0.7 }}>{it.address}</div>}
                {it.description && <div style={{ fontSize: "0.72rem", color: C.muted, letterSpacing: "0.05em", marginTop: 6, paddingInline: "1rem" }}>{it.description}</div>}
                {href && (
                  <a href={href} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: "1rem", fontSize: "0.62rem", letterSpacing: "0.25em", textTransform: "uppercase", color: C.accent, textDecoration: "none", border: `1px solid ${C.accent}`, padding: "0.5rem 1.1rem" }}>📍 Y aller</a>
                )}
              </div>
              );
            })}
          </div>
        </section>
      )}

      {/* LIEU plein écran */}
      {(wedding.reception_location || wedding.ceremony_location) && (
        <section data-reveal style={{ position: "relative", minHeight: 520, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, background: hero ? `url('${hero}') center/cover no-repeat` : C.cream }} />
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.55)" }} />
          <div style={{ position: "relative", zIndex: 2, textAlign: "center", padding: "3rem 2rem", color: "#fff", maxWidth: 720 }}>
            <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.accent }}>{tr("venue", lang)}</span>
            <h2 style={{ fontFamily: "'Italiana',serif", fontSize: "clamp(2.5rem,6vw,5rem)", fontWeight: 400, marginTop: "1rem", marginBottom: "1.5rem", lineHeight: 1.1 }}>
              {wedding.reception_location || wedding.ceremony_location}
            </h2>
            <p style={{ fontSize: "0.8rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(255,255,255,0.8)", marginBottom: "2.5rem" }}>
              {wedding.reception_address || wedding.ceremony_address}
            </p>
            {(wedding.reception_address || wedding.ceremony_address) && (
              <a href={`https://maps.google.com/?q=${encodeURIComponent(wedding.reception_address || wedding.ceremony_address)}`} target="_blank" rel="noreferrer"
                style={{ fontSize: "0.72rem", letterSpacing: "0.3em", textTransform: "uppercase", color: "#fff", textDecoration: "none", border: `1px solid #fff`, padding: "1rem 2.5rem" }}>
                📍 {tr("viewMap", lang)}
              </a>
            )}
          </div>
        </section>
      )}

      {/* FOOTER */}
      <footer style={{ background: C.ink, color: "rgba(255,255,255,0.5)", textAlign: "center", padding: "4rem 2rem", fontSize: "0.65rem", letterSpacing: "0.25em", textTransform: "uppercase" }}>
        <p style={{ fontFamily: "'Italiana',serif", fontSize: "2.5rem", color: C.accent, letterSpacing: "0.04em", textTransform: "none", marginBottom: "1rem" }}>
          {wedding.partner1_name} <span className="prem-amp">&</span> {wedding.partner2_name}
        </p>
        <p>{formatDateLong(wedding.wedding_date, lang)}</p>
      </footer>

      <LangSwitcher lang={lang} setLang={setLang} color={C.ink} bg="rgba(255,255,255,0.85)" />
      <MusicBtn url={wedding.music_url} color={C.accent} bg="rgba(255,255,255,0.85)" lang={lang} />
    </div>
  );
}

/* ───────────────────────── 3. MEDITERRANEAN (lumineuse, blush moderne) ───────────────────────── */
function Mediterranean(props: TplProps) {
  const { wedding } = props;
  const [lang, setLang] = useLang();
  const cd = useCountdown(wedding.wedding_date);
  useReveal();
  const C = {
    bg: "#FAF7F4", blush: "#F0DDD5", ink: "#1E1E1E", primary: wedding.primary_color || "#C4866A",
    muted: "#9A8F88", card: "#FFFFFF", divider: "#EAE3DD", accent: "#8B5E52",
  };
  const hero = heroUrl(wedding, mediterraneanScene);
  const gallery = galleryUrls(props);
  const program = programItems(wedding);
  const rtl = isRtl(lang);

  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ fontFamily: "'Jost',sans-serif", background: C.bg, color: C.ink, overflowX: "hidden" }}>
      <PremiumStyles />

      {/* HERO split avec arc décoratif */}
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", minHeight: "100svh" }}>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "clamp(3rem,6vw,5rem)", background: C.blush, overflow: "hidden", animation: "premFadeUp 1.4s cubic-bezier(.16,1,.3,1) both" }}>
          <svg style={{ position: "absolute", top: -40, right: -40, opacity: 0.18 }} width="320" height="320" viewBox="0 0 200 200">
            <circle cx="200" cy="0" r="180" fill="none" stroke={C.primary} strokeWidth="0.8" />
            <circle cx="200" cy="0" r="130" fill="none" stroke={C.primary} strokeWidth="0.5" />
            <circle cx="200" cy="0" r="80" fill="none" stroke={C.primary} strokeWidth="0.5" />
            <circle cx="200" cy="0" r="40" fill="none" stroke={C.primary} strokeWidth="0.5" />
          </svg>
          <p style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.primary, fontWeight: 400, marginBottom: "2rem", position: "relative" }}>
            {tr("weAreGetting", lang)}
          </p>
          <h1 style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(3rem,7vw,6.5rem)", fontWeight: 400, lineHeight: 1.02, color: C.ink, position: "relative", margin: 0 }}>
            {wedding.partner1_name}<br />
            <span style={{ fontStyle: "italic", color: C.primary }} className="prem-amp">&</span> {wedding.partner2_name}
          </h1>
          <div style={{ width: 60, height: 2, background: C.primary, marginTop: "2rem", marginBottom: "1.5rem" }} />
          <p style={{ fontSize: "0.78rem", letterSpacing: "0.3em", textTransform: "uppercase", color: C.muted, fontWeight: 400 }}>
            {formatDateLong(wedding.wedding_date, lang)}
          </p>
          {wedding.ceremony_location && (
            <p style={{ fontSize: "0.7rem", letterSpacing: "0.25em", textTransform: "uppercase", color: C.muted, marginTop: "0.4rem" }}>
              {wedding.ceremony_location}
            </p>
          )}
          <div style={{ marginTop: "2.5rem" }}>
            <a href={`/${wedding.slug}/rsvp`} style={{ fontSize: "0.7rem", letterSpacing: "0.3em", textTransform: "uppercase", color: "#fff", textDecoration: "none", background: C.primary, padding: "1rem 2.4rem", display: "inline-block" }}>
              {tr("rsvp", lang)}
            </a>
          </div>
        </div>
        <div style={{ position: "relative", overflow: "hidden", minHeight: 400 }}>
          <div className="prem-hero-bg" style={{ position: "absolute", inset: 0, background: hero ? `url('${hero}') center/cover no-repeat` : `linear-gradient(135deg, ${C.primary}, ${C.accent})` }} />
        </div>
      </section>

      {/* COUNTDOWN cards */}
      {wedding.wedding_date && (
        <section data-reveal style={{ background: C.card, padding: "4rem 2rem", display: "flex", justifyContent: "center", gap: "1rem", flexWrap: "wrap", borderBottom: `1px solid ${C.divider}` }}>
          {([["d", "days"], ["h", "hours"], ["m", "minutes"], ["s", "seconds"]] as const).map(([k, key]) => (
            <div key={k} style={{ minWidth: 130, padding: "2rem 1.5rem", textAlign: "center", border: `1px solid ${C.divider}`, background: C.bg }}>
              <div style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(2.5rem,6vw,4rem)", color: C.ink, lineHeight: 1 }}>{pad(cd[k])}</div>
              <div style={{ fontSize: "0.6rem", letterSpacing: "0.3em", textTransform: "uppercase", color: C.muted, marginTop: "0.6rem" }}>{tr(key, lang)}</div>
            </div>
          ))}
        </section>
      )}

      {/* HISTOIRE split */}
      {(wedding.story_text || wedding.welcome_message) && (
        <section data-reveal style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", minHeight: 520 }}>
          <div style={{ overflow: "hidden", background: hero ? `url('${hero}') center/cover no-repeat` : C.blush, minHeight: 320 }} />
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "clamp(2.5rem,6vw,5rem)", background: C.bg }}>
            <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.primary }}>{tr("ourStory", lang)}</span>
            <h2 style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(2rem,4.5vw,3.2rem)", fontWeight: 400, color: C.ink, lineHeight: 1.2, marginTop: "1rem", marginBottom: "1.5rem" }}>
              {tr("twoSouls", lang)}
            </h2>
            <div style={{ width: 50, height: 2, background: C.primary, marginBottom: "1.5rem" }} />
            <RichText value={wedding.story_text || wedding.welcome_message} style={{ fontSize: "1rem", color: C.muted, lineHeight: 1.95, fontWeight: 300 }} />
            {wedding.dress_code && (
              <p style={{ marginTop: "1.5rem", fontSize: "0.72rem", letterSpacing: "0.18em", textTransform: "uppercase", color: C.accent }}>👗 {tr("dressCode", lang)} : {wedding.dress_code}</p>
            )}
          </div>
        </section>
      )}

      {/* GALERIE */}
      {gallery.length > 0 && (
        <section data-reveal style={{ padding: "5rem clamp(1rem,3vw,3rem)" }}>
          <div style={{ textAlign: "center", marginBottom: "3rem" }}>
            <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.primary }}>{tr("gallery", lang)}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, maxWidth: 1200, margin: "0 auto" }}>
            {gallery.map((src, i) => (
              <div key={i} data-reveal data-reveal-delay={String((i % 4) + 1)}
                style={{ aspectRatio: "4/5", overflow: "hidden" }}>
                <img src={src} alt="" loading="lazy" className="prem-img-zoom" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PROGRAMME cards */}
      {program.length > 0 && (
        <section data-reveal style={{ padding: "6rem 2rem", background: C.card, borderTop: `1px solid ${C.divider}` }}>
          <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
            <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.primary }}>{tr("flow", lang)}</span>
            <h2 style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(2rem,4.5vw,3rem)", marginTop: "1rem", color: C.ink }}>{tr("schedule2", lang)}</h2>
          </div>
          <div style={{ maxWidth: 900, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14 }}>
            {program.map((it, i) => {
              const href = mapsHref(it);
              return (
              <div key={i} data-reveal data-reveal-delay={String((i % 4) + 1)}
                style={{ background: C.bg, border: `1px solid ${C.divider}`, padding: it.image_url ? "0 0 1.6rem" : "2rem 1.2rem", textAlign: "center", transition: "all .4s cubic-bezier(.16,1,.3,1)", overflow: "hidden" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = C.primary; e.currentTarget.style.transform = "translateY(-6px)"; e.currentTarget.style.boxShadow = `0 20px 40px -20px ${C.primary}40`; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = C.divider; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}>
                {it.image_url && <img src={it.image_url} alt={it.title || ""} style={{ width: "100%", height: 150, objectFit: "cover", marginBottom: "1.2rem" }} />}
                <p style={{ fontFamily: "'DM Serif Display',serif", fontSize: "1.6rem", color: C.primary, marginBottom: "0.5rem", paddingInline: "1rem" }}>{it.time}</p>
                <p style={{ fontSize: "0.9rem", color: C.ink, marginBottom: "0.3rem", paddingInline: "1rem" }}>{it.title}</p>
                {it.location && <p style={{ fontSize: "0.72rem", color: C.muted, letterSpacing: "0.05em", paddingInline: "1rem" }}>{it.location}</p>}
                {it.address && <p style={{ fontSize: "0.68rem", color: C.muted, marginTop: 4, paddingInline: "1rem", opacity: 0.7 }}>{it.address}</p>}
                {it.description && <p style={{ fontSize: "0.72rem", color: C.muted, letterSpacing: "0.05em", marginTop: 6, paddingInline: "1rem" }}>{it.description}</p>}
                {href && (
                  <a href={href} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: "0.9rem", fontSize: "0.62rem", letterSpacing: "0.25em", textTransform: "uppercase", color: C.primary, textDecoration: "none", border: `1px solid ${C.primary}`, padding: "0.5rem 1.1rem" }}>📍 Y aller</a>
                )}
              </div>
              );
            })}
          </div>
        </section>
      )}

      {/* LIEU split sombre */}
      {(wedding.reception_location || wedding.ceremony_location) && (
        <section data-reveal style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", minHeight: 480 }}>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "clamp(2.5rem,6vw,5rem)", background: "#1E1E1E", color: C.bg }}>
            <span style={{ fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: C.primary }}>{tr("venue", lang)}</span>
            <h2 style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(1.8rem,4vw,2.8rem)", fontWeight: 400, marginTop: "1rem", marginBottom: "1.2rem", lineHeight: 1.2 }}>
              {wedding.reception_location || wedding.ceremony_location}
            </h2>
            <p style={{ fontSize: "0.78rem", letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(250,247,244,0.55)", lineHeight: 2, marginBottom: "2rem" }}>
              {wedding.reception_address || wedding.ceremony_address}
            </p>
            {(wedding.reception_address || wedding.ceremony_address) && (
              <a href={`https://maps.google.com/?q=${encodeURIComponent(wedding.reception_address || wedding.ceremony_address)}`} target="_blank" rel="noreferrer"
                style={{ fontSize: "0.7rem", letterSpacing: "0.25em", textTransform: "uppercase", color: C.primary, textDecoration: "none", border: `1px solid ${C.primary}`, padding: "0.9rem 2rem", width: "fit-content" }}>
                📍 {tr("viewMap", lang)}
              </a>
            )}
          </div>
          <div style={{ overflow: "hidden", background: hero ? `url('${hero}') center/cover no-repeat` : C.blush, minHeight: 320 }} />
        </section>
      )}

      {/* FOOTER */}
      <footer style={{ background: "#1E1E1E", color: "rgba(250,247,244,0.45)", textAlign: "center", padding: "4rem 2rem", fontSize: "0.65rem", letterSpacing: "0.25em", textTransform: "uppercase" }}>
        <p style={{ fontFamily: "'DM Serif Display',serif", fontStyle: "italic", fontSize: "2rem", color: C.primary, letterSpacing: "0.04em", textTransform: "none", marginBottom: "1rem" }}>
          {wedding.partner1_name} <span className="prem-amp">&</span> {wedding.partner2_name}
        </p>
        <p>{formatDateLong(wedding.wedding_date, lang)}</p>
      </footer>

      <LangSwitcher lang={lang} setLang={setLang} color={C.ink} bg="rgba(255,255,255,0.85)" />
      <MusicBtn url={wedding.music_url} color={C.primary} bg="rgba(255,255,255,0.9)" lang={lang} />
    </div>
  );
}

export function PremiumStandalone(props: TplProps) {
  const id = props.wedding.template_id;
  const slug = props.wedding.slug;
  const primary = props.wedding.primary_color || "#1a1a1a";
  const inner =
    id === "midnight-garden" ? <Editorial {...props} /> :
    id === "blush-moderne"   ? <Mediterranean {...props} /> :
    <Candlelight {...props} />;
  return (
    <>
      {inner}
      <a
        href={`/${slug}/rsvp`}
        style={{
          position: "fixed", bottom: "max(1.25rem, env(safe-area-inset-bottom))", right: 16, zIndex: 50,
          padding: "0.65rem 1.15rem", borderRadius: 9999, background: primary, color: "#fff",
          fontSize: "0.7rem", letterSpacing: "0.25em", textTransform: "uppercase",
          textDecoration: "none", boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
        }}
      >
        ✉ S'inscrire
      </a>
    </>
  );
}
