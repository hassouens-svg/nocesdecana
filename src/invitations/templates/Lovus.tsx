import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, ChevronUp, Heart, Quote, X } from "lucide-react";
import type { TemplateProps } from "../types";
import { CalendarButton, CountdownBlock, formatWeddingDate, MusicToggle, RsvpForm } from "../sections";
import hero1 from "@/assets/lovus/hero-1.jpg";
import hero2 from "@/assets/lovus/hero-2.jpg";
import bridePhoto from "@/assets/lovus/bride.jpg";
import groomPhoto from "@/assets/lovus/groom.jpg";
import ceremonyPhoto from "@/assets/lovus/ceremony.jpg";
import receptionPhoto from "@/assets/lovus/reception.jpg";

/**
 * "Lovus" — one-page wedding website: fixed header with script logo, full-screen
 * crossfading slider, overlapping couple portraits with a heart, parallax quote,
 * alternating ceremony/reception blocks, dark programme carousel, tabbed gallery,
 * grey footer and a full-screen RSVP popup. Example photos are replaced by the couple's.
 */
export default function Lovus({ data, preview, demo }: TemplateProps) {
  const reduce = useReducedMotion();
  const [loading, setLoading] = useState(!preview);
  const [slide, setSlide] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [testi, setTesti] = useState(0);
  const [tab, setTab] = useState(0);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const g = data.photos.gallery;
  const slides = [data.photos.main, ...g.slice(0, 2)].filter(Boolean) as string[];
  const heroSlides = slides.length >= 2 ? slides : [...slides, hero1, hero2].slice(0, 3);
  const bride = g[0] ?? bridePhoto;
  const groom = g[1] ?? groomPhoto;
  const cerPhoto = g[2] ?? ceremonyPhoto;
  const recPhoto = g[3] ?? receptionPhoto;
  const galleryAll = g.length ? g : [hero1, bridePhoto, ceremonyPhoto, hero2, groomPhoto, receptionPhoto];
  const tabs = galleryAll.length > 3
    ? [{ label: "Notre mariage", items: galleryAll }, { label: "Nos moments", items: [...galleryAll].reverse() }]
    : [{ label: "Notre mariage", items: galleryAll }];
  const date = formatWeddingDate(data);
  const program = data.program.length ? data.program : [{ time: "", title: "Programme à venir", description: "" }];

  useEffect(() => { if (loading) { const t = setTimeout(() => setLoading(false), 900); return () => clearTimeout(t); } }, [loading]);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setSlide((s) => (s + 1) % heroSlides.length), 5000);
    return () => clearInterval(t);
  }, [heroSlides.length, reduce]);
  useEffect(() => {
    if (preview) return;
    const on = () => setScrolled(window.scrollY > 60);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [preview]);

  const gold = "var(--inv-accent)";
  const grey = "var(--inv-primary)";
  const script = { fontFamily: "var(--inv-heading)" } as const;
  const fade = (dir: "up" | "left" | "right" | "zoom" = "up", delay = 0) => reduce || preview ? {} : {
    initial: { opacity: 0, x: dir === "left" ? -60 : dir === "right" ? 60 : 0, y: dir === "up" ? 40 : 0, scale: dir === "zoom" ? 0.3 : 1 },
    whileInView: { opacity: 1, x: 0, y: 0, scale: 1 },
    viewport: { once: true, amount: 0.25 },
    transition: { duration: 0.9, delay, ease: "easeOut" as const },
  };
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });

  const Deco = ({ children, light }: { children: string; light?: boolean }) => (
    <h2 className="text-center text-[15px] font-bold" style={{ color: gold }}>
      <span className="relative inline-block px-0 before:content-[''] before:absolute before:top-1/2 before:right-full before:mr-4 before:w-10 before:border-t after:content-[''] after:absolute after:top-1/2 after:left-full after:ml-4 after:w-10 after:border-t"
        style={{ ["--tw-border-opacity" as string]: 1, borderColor: light ? "rgba(255,255,255,.5)" : "#bbb" }}>
        <span className="before:border-inherit after:border-inherit">{children}</span>
      </span>
    </h2>
  );
  const Btn = ({ children, onClick, href }: { children: string; onClick?: () => void; href?: string }) => {
    const cls = "inline-block mt-7 px-7 py-3 text-[12px] font-bold uppercase tracking-[0.15em] rounded-[30px] transition-opacity hover:opacity-85";
    const style = { background: gold, color: "var(--inv-on-accent)" };
    return href
      ? <a href={href} target="_blank" rel="noreferrer" className={cls} style={style}>{children}</a>
      : <button type="button" onClick={onClick} className={cls} style={style}>{children}</button>;
  };
  const Event = ({ title, venue, photo, flip }: { title: string; venue: NonNullable<typeof data.ceremony>; photo: string; flip?: boolean }) => (
    <div className={`flex flex-col md:items-center gap-8 md:gap-16 ${flip ? "md:flex-row-reverse" : "md:flex-row"}`}>
      <motion.img {...fade(flip ? "right" : "left")} src={photo} alt={venue.name} loading="lazy" width={1200} height={800} className="w-full md:w-1/2 aspect-[3/2] object-cover rounded-md" />
      <motion.div {...fade("up", 0.4)} className={`md:w-5/12 py-4 md:py-10 text-center ${flip ? "md:text-right" : "md:text-left"}`}>
        <h3 className="text-[22px] font-bold mb-3" style={{ color: grey }}>{title}</h3>
        <p className="leading-[1.9] text-[14px]" style={{ color: "#838897" }}>
          {date}<br />{venue.time}<br />{venue.name}{venue.address ? <><br />{venue.address}</> : null}
        </p>
        {venue.maps_url && venue.maps_url !== "#" && <Btn href={venue.maps_url}>Voir sur la carte</Btn>}
        {(!venue.maps_url || venue.maps_url === "#") && <Btn onClick={() => {}}>Voir sur la carte</Btn>}
      </motion.div>
    </div>
  );

  return (
    <div className="relative min-h-screen overflow-x-hidden text-[14px] [&_h1]:[font-family:inherit] [&_h2]:[font-family:inherit] [&_h3]:[font-family:inherit]" style={{ background: "var(--inv-secondary)", color: "#838897", fontFamily: "var(--inv-body)" }}>
      {/* 1. Opening screen: Lovus preloader */}
      <AnimatePresence>
        {loading && (
          <motion.div key="pre" exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="fixed inset-0 z-[80] flex items-center justify-center" style={{ background: "var(--inv-secondary)" }}>
            <motion.div animate={reduce ? {} : { scale: [0.6, 1.1, 0.6], opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.2, repeat: Infinity }}>
              <Heart className="w-10 h-10" style={{ color: gold, fill: gold }} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className={`${preview ? "absolute" : "fixed"} top-0 inset-x-0 z-50 transition-all duration-500 ${scrolled ? "py-3 shadow-sm" : "py-6"}`}
        style={{ background: scrolled ? "var(--inv-secondary)" : "transparent" }}>
        <div className="flex items-center justify-between px-5 md:px-14">
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="text-[34px] leading-none" style={{ ...script, color: scrolled ? "#333" : "#fff" }}>
            {data.bride_name}<span className="mx-1" style={{ color: gold }}>&amp;</span>{data.groom_name}
          </button>
          <button type="button" onClick={() => setRsvpOpen(true)} className="px-5 py-2 text-[11px] font-bold tracking-[0.2em] rounded-[30px]" style={{ background: gold, color: "var(--inv-on-accent)" }}>RSVP</button>
        </div>
      </header>

      {/* 2. Hero slider */}
      <section className="relative h-[100svh] min-h-[560px] overflow-hidden">
        {heroSlides.map((src, i) => (
          <motion.img key={src + i} src={src} alt="" fetchPriority={i === 0 ? "high" : "auto"} loading={i === 0 ? "eager" : "lazy"}
            className="absolute inset-0 w-full h-full object-cover"
            animate={{ opacity: i === slide ? 1 : 0, scale: i === slide && !reduce ? 1.12 : 1 }}
            transition={{ opacity: { duration: 1.4 }, scale: { duration: 6, ease: "linear" } }} />
        ))}
        <div className="absolute inset-0 bg-black/40" />
        <button type="button" aria-label="Précédent" onClick={() => setSlide((s) => (s - 1 + heroSlides.length) % heroSlides.length)} className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 text-white/70 hover:text-white"><ChevronLeft className="w-8 h-8" strokeWidth={1} /></button>
        <button type="button" aria-label="Suivant" onClick={() => setSlide((s) => (s + 1) % heroSlides.length)} className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 text-white/70 hover:text-white"><ChevronRight className="w-8 h-8" strokeWidth={1} /></button>
        <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-6 text-white">
          <motion.div {...(reduce ? {} : { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 }, transition: { delay: 1, duration: 1 } })}>
            <Deco light>Nous vous invitons</Deco>
            <h1 className="mt-4 text-[64px] md:text-[110px] leading-[1.05]" style={script}>
              {data.guest_name ? data.guest_name : <>{data.bride_name} <span style={{ color: gold }}>&amp;</span> {data.groom_name}</>}
            </h1>
            <p className="mt-3 text-[13px] uppercase tracking-[0.25em] text-white/85">{date}</p>
            <Btn onClick={() => scrollTo("lovus-event")}>Ouvrir l'invitation</Btn>
          </motion.div>
        </div>
      </section>

      {/* Couple */}
      <section className="relative z-10 -mt-16 px-5 md:px-20 pb-16">
        <div className="relative grid md:grid-cols-2 gap-6 md:gap-10 max-w-[1000px] mx-auto">
          {[{ name: data.bride_name, photo: bride, d: "left" as const }, { name: data.groom_name, photo: groom, d: "right" as const }].map((p) => (
            <div key={p.d} className="text-center">
              <motion.img {...fade(p.d, 0.2)} src={p.photo} alt={p.name} loading="lazy" width={800} height={1000} className="w-full aspect-[4/5] object-cover rounded-md" />
              <div className="p-8 md:p-10">
                <h2 className="text-[30px] font-bold" style={{ color: grey }}>{p.name}</h2>
              </div>
            </div>
          ))}
          <motion.span {...fade("zoom", 0.8)} className="absolute left-1/2 top-[calc(50%-40px)] md:top-[38%] -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full flex items-center justify-center shadow-lg"
            style={{ background: gold }}>
            <Heart className="w-7 h-7" style={{ color: "var(--inv-on-accent)", fill: "var(--inv-on-accent)" }} />
          </motion.span>
        </div>
        {data.invitation_message && (
          <motion.p {...fade()} className="max-w-[640px] mx-auto text-center leading-[1.9] text-[15px] italic">{data.invitation_message}</motion.p>
        )}
      </section>

      {/* Quote (parallax) */}
      <section className="relative py-28 md:py-36 px-6 text-white bg-fixed bg-cover bg-center" style={{ backgroundImage: `url(${heroSlides[1] ?? heroSlides[0]})` }}>
        <div className="absolute inset-0 bg-black/55" />
        <motion.blockquote {...fade()} className="relative max-w-[760px] mx-auto text-center text-[22px] md:text-[30px] leading-[1.6] font-light">
          « {data.quote || "L'amour ne connaît pas d'obstacles. Il saute les haies, franchit les clôtures et traverse les murs pour arriver plein d'espoir à destination."} »
          {!data.quote && <span className="block mt-5 text-[13px] uppercase tracking-[0.25em]" style={{ color: gold }}>Maya Angelou</span>}
        </motion.blockquote>
      </section>

      {/* Names + 3. countdown */}
      <section className="pt-20 px-5">
        <div className="flex flex-col md:flex-row items-center justify-center gap-2 md:gap-10" style={{ color: grey }}>
          <motion.h2 {...fade("left")} className="text-[60px] md:text-[90px] leading-none" style={script}>{data.bride_name}</motion.h2>
          <span className="text-[70px] md:text-[110px] leading-none" style={{ ...script, color: gold }}>&amp;</span>
          <motion.h2 {...fade("right")} className="text-[60px] md:text-[90px] leading-none" style={script}>{data.groom_name}</motion.h2>
        </div>
        <div className="mt-10 max-w-[560px] mx-auto"><Deco>Jour J dans</Deco><div className="mt-6"><CountdownBlock data={data} /></div></div>
      </section>

      {/* 6. Events */}
      <section id="lovus-event" className="py-20 px-5 md:px-20 space-y-16 md:space-y-20 max-w-[1140px] mx-auto">
        {data.ceremony && <Event title="Cérémonie" venue={data.ceremony} photo={cerPhoto} />}
        {data.reception && <Event title="Réception" venue={data.reception} photo={recPhoto} flip />}
        {data.dress_code && <p className="text-center">Tenue : <strong style={{ color: grey }}>{data.dress_code}</strong></p>}
      </section>

      {/* 5. Programme — Lovus guest-book carousel */}
      <section className="relative py-24 px-6 text-white bg-fixed bg-cover bg-center" style={{ backgroundImage: `url(${heroSlides[0]})` }}>
        <div className="absolute inset-0 bg-black/60" />
        <div className="relative max-w-[900px] mx-auto">
          <h2 className="text-center text-[30px] font-bold mb-10">Le programme</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {[program[testi % program.length], program[(testi + 1) % program.length]].slice(0, Math.min(2, program.length)).map((s, i) => (
              <motion.blockquote key={`${testi}-${i}`} initial={reduce ? false : { opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: i * 0.1 }}
                className={`relative pl-14 pr-4 ${i === 1 ? "hidden md:block" : ""}`}>
                <Quote className="absolute left-2 top-1 w-6 h-6" style={{ color: gold }} />
                <p className="text-[20px] leading-[1.7] font-light text-white/90">{s.title}{s.description ? ` — ${s.description}` : ""}</p>
                {s.time && <div className="mt-2 text-[12px] uppercase tracking-[0.2em]" style={{ color: gold }}>{s.time}</div>}
              </motion.blockquote>
            ))}
          </div>
          {program.length > 1 && (
            <div className="flex justify-center gap-2 mt-10">
              {program.map((_, i) => (
                <button key={i} type="button" aria-label={`Étape ${i + 1}`} onClick={() => setTesti(i)} className="w-2.5 h-2.5 rounded-full transition-colors"
                  style={{ background: i === testi ? gold : "rgba(255,255,255,.4)" }} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7. Gallery */}
      <section className="py-20 px-5 md:px-20 max-w-[1140px] mx-auto">
        <h2 className="text-center text-[30px] font-bold mb-8" style={{ color: grey }}>Notre galerie</h2>
        {tabs.length > 1 && (
          <div className="flex justify-center gap-3 mb-8">
            {tabs.map((t, i) => (
              <button key={t.label} type="button" onClick={() => setTab(i)} className="px-5 py-2 text-[12px] font-bold rounded-[30px] border transition-colors"
                style={i === tab ? { background: gold, borderColor: gold, color: "var(--inv-on-accent)" } : { borderColor: "#ddd", color: grey }}>{t.label}</button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-6">
          {tabs[tab].items.slice(0, 6).map((src, i) => (
            <motion.button key={`${tab}-${i}`} type="button" onClick={() => setLightbox(src)} {...fade("up", i * 0.08)} className="group relative overflow-hidden rounded-md">
              <img src={src} alt="" loading="lazy" className="w-full aspect-[4/3] object-cover transition-transform duration-700 group-hover:scale-110" />
              <span className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                <span className="w-10 h-10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xl" style={{ background: gold }}>+</span>
              </span>
            </motion.button>
          ))}
        </div>
      </section>

      {/* 9. Footer */}
      <footer className="text-center" style={{ background: grey, color: "var(--inv-on-primary)" }}>
        <div className="py-16 px-5">
          <motion.h2 {...fade()} className="text-[56px] leading-none" style={script}>{data.bride_name}<span className="mx-2" style={{ color: gold }}>&amp;</span>{data.groom_name}</motion.h2>
          <p className="mt-4 text-[13px] uppercase tracking-[0.2em] opacity-80">{date}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Btn onClick={() => setRsvpOpen(true)}>Je réponds</Btn>
            <div className="mt-7"><CalendarButton data={data} /></div>
          </div>
        </div>
        <div className="py-5 text-[12px] opacity-70" style={{ background: "rgba(0,0,0,.12)" }}>© {new Date().getFullYear()} {data.bride_name} &amp; {data.groom_name} · Noces de Cana</div>
      </footer>

      {!preview && scrolled && (
        <button type="button" aria-label="Haut de page" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="fixed bottom-20 right-4 z-40 w-10 h-10 rounded-full flex items-center justify-center shadow" style={{ background: gold, color: "var(--inv-on-accent)" }}>
          <ChevronUp className="w-5 h-5" />
        </button>
      )}
      {!preview && <MusicToggle url={data.music_url} />}

      {/* 8. RSVP popup */}
      <AnimatePresence>
        {rsvpOpen && (
          <motion.div key="rsvp" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] overflow-y-auto" style={{ background: "var(--inv-secondary)" }}>
            <button type="button" aria-label="Fermer" onClick={() => setRsvpOpen(false)} className="fixed top-5 right-5 z-10 p-2" style={{ color: grey }}><X className="w-7 h-7" strokeWidth={1.2} /></button>
            <div className="max-w-[760px] mx-auto px-5 py-20">
              <Deco>Nous vous invitons</Deco>
              <h2 className="mt-3 text-center text-[24px] md:text-[30px] font-bold" style={{ color: grey }}>{date}</h2>
              <div className="mt-10 grid md:grid-cols-2 gap-6 text-center">
                {data.ceremony && <div className="md:text-right"><h3 className="text-[18px] font-bold mb-1" style={{ color: grey }}>Cérémonie</h3>{data.ceremony.time}<br />{data.ceremony.name}</div>}
                {data.reception && <div className="md:text-left"><h3 className="text-[18px] font-bold mb-1" style={{ color: grey }}>Réception</h3>{data.reception.time}<br />{data.reception.name}</div>}
              </div>
              
              <div className="mt-10"><RsvpForm data={data} preview={preview || demo} /></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {lightbox && (
          <motion.button key="lb" type="button" onClick={() => setLightbox(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[75] bg-black/90 flex items-center justify-center p-4">
            <img src={lightbox} alt="" className="max-w-full max-h-full object-contain" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
