import { Fragment, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ChevronLeft, ChevronRight, ChevronUp, Gift, Heart, X } from "lucide-react";
import type { TemplateProps } from "../types";
import { CalendarButton, CountdownBlock, formatWeddingDate, MusicToggle, RsvpForm } from "../sections";
import hero1 from "@/assets/lovus/hero-1.jpg";
import hero2 from "@/assets/lovus/hero-2.jpg";
import bridePhoto from "@/assets/lovus/bride.jpg";
import groomPhoto from "@/assets/lovus/groom.jpg";
import ceremonyPhoto from "@/assets/lovus/ceremony.jpg";
import receptionPhoto from "@/assets/lovus/reception.jpg";
import { lovusPartScale, photoFitOf, resolveLovusContent, resolveLovusHeroPhotos, type LovusSectionId } from "../lovusContent";
import { FitPhoto } from "@/components/public/FitPhoto";
import RsvpPage from "@/pages/RsvpPage";
import { giftVisible, paymentLabel, giftSectionLabel } from "@/lib/gifts";
import { LovusGuestbook } from "../LovusGuestbook";

/**
 * "Lovus" — one-page wedding website: fixed header with script logo, full-screen
 * crossfading slider, overlapping couple portraits with a heart, parallax quote,
 * alternating ceremony/reception blocks, dark programme carousel, tabbed gallery,
 * grey footer and a full-screen RSVP popup. Example photos are replaced by the couple's.
 */
/** "Itinéraire" button: lets the guest pick Google Maps, Waze or Apple Plans (whatever is on their phone). */
function Directions({ query, url, label }: { query: string; url?: string; label: string }) {
  const [open, setOpen] = useState(false);
  const q = encodeURIComponent(query);
  const apps = [
    { name: "Google Maps", href: url || `https://www.google.com/maps/dir/?api=1&destination=${q}` },
    { name: "Waze", href: `https://waze.com/ul?q=${q}&navigate=yes` },
    { name: "Plans (iPhone)", href: `https://maps.apple.com/?daddr=${q}` },
  ];
  return (
    <div className="mt-6 flex flex-col items-center md:items-[inherit]">
      <button type="button" onClick={() => setOpen((o) => !o)} className="px-7 py-3 text-[length:calc(12px*var(--lv-fs,1))] font-bold uppercase tracking-[0.15em] rounded-[30px]" style={{ background: "var(--inv-accent)", color: "var(--inv-on-accent)" }}>{label}</button>
      {open && (
        <div className="relative z-20 mx-auto mt-2 w-52 rounded-md shadow-xl overflow-hidden text-left" style={{ background: "var(--inv-secondary)", border: "1px solid rgba(0,0,0,.1)" }}>
          {apps.map((a) => (
            <a key={a.name} href={a.href} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className="block px-4 py-3 text-[length:calc(13px*var(--lv-fs,1))] hover:opacity-70" style={{ color: "var(--inv-primary)", borderBottom: "1px solid rgba(0,0,0,.06)" }}>{a.name}</a>
          ))}
        </div>
      )}
    </div>
  );
}

/** Scroll-driven parallax + slow zoom that also works on phones (unlike background-attachment: fixed). */
function ParallaxBg({ src }: { src: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["-18%", "18%"]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], reduce ? [1, 1, 1] : [1.25, 1.12, 1.25]);
  return (
    <div ref={ref} className="absolute inset-0">
      <motion.div className="absolute inset-[-20%_0] bg-cover bg-center will-change-transform" style={{ backgroundImage: `url(${src})`, y, scale }} />
    </div>
  );
}

/** Lovus 1: crossfading slider + portraits. Lovus 2: round couple photo on a parallax background, couple names
 * without photos, quote + countdown together, full-width gallery carousel. Lovus 3: names on a slider, events on a
 * dark parallax background, full-height bride and groom sections. Same content, editor and RSVP for all three. */
export default function Lovus(props: TemplateProps) { return <LovusBase {...props} variant={1} />; }
export function Lovus2(props: TemplateProps) { return <LovusBase {...props} variant={2} />; }
export function Lovus3(props: TemplateProps) { return <LovusBase {...props} variant={3} />; }

function LovusBase({ data, preview, demo, variant }: TemplateProps & { variant: 1 | 2 | 3 }) {
  const reduce = useReducedMotion();
  const [loading, setLoading] = useState(!preview);
  const [slide, setSlide] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const c = resolveLovusContent(data.content);
  const d = c.display;
  const heroPosition = (d.hero_offset + 50) / 100;
  const split = variant === 1 && d.hero_split;
  const SITE_KEY: Partial<Record<LovusSectionId, string>> = { program: "program", gallery: "gallery", gifts: "donation", stay: "accommodations" };
  const show = (id: LovusSectionId) => id === "gifts" ? !!gifts : !c.hidden.includes(id) && (!SITE_KEY[id] || data.sections_enabled?.[SITE_KEY[id] ?? ""] !== false);
  const sp = data.site_palette;
  const palColors = sp?.colors.length ? sp.colors : c.palette.colors;
  const palPhotos = c.palette.photos.length ? c.palette.photos : sp?.image ? [sp.image] : [];
  const palText = sp?.text || c.palette.text;
  const stays = data.accommodations || [];
  const g = data.photos.gallery;
  const heroSlides = resolveLovusHeroPhotos(c.hero, [data.photos.main || "", ...g.slice(0, 2)], [hero1, hero2]);
  const activeSlide = Math.min(slide, heroSlides.length - 1);
  const bride = c.couple.bride_photo || g[0] || bridePhoto;
  const groom = c.couple.groom_photo || g[1] || groomPhoto;
  const cerPhoto = c.events.ceremony_photo || g[2] || ceremonyPhoto;
  const recPhoto = c.events.reception_photo || g[3] || receptionPhoto;
  // "Notre mariage" and "Nos moments" are two distinct photo sets (never the same photos twice).
  const ownWedding = c.gallery.photos.length ? c.gallery.photos : g;
  const usingExamples = !ownWedding.length && !c.gallery.photos2.length;
  const weddingSet = ownWedding.length ? ownWedding : usingExamples ? [hero1, bridePhoto, ceremonyPhoto] : [];
  const momentsSet = c.gallery.photos2.length ? c.gallery.photos2 : usingExamples ? [hero2, groomPhoto, receptionPhoto] : [];
  const tabs = [
    weddingSet.length ? { label: c.gallery.tab1 || "Notre mariage", items: weddingSet } : null,
    momentsSet.length && c.gallery.tab2 ? { label: c.gallery.tab2, items: momentsSet } : null,
  ].filter(Boolean) as { label: string; items: string[] }[];
  if (!tabs.length && momentsSet.length) tabs.push({ label: c.gallery.tab2 || "Nos moments", items: momentsSet });
  const curTab = tabs[Math.min(tab, tabs.length - 1)];
  const message = c.couple.message || data.invitation_message;
  const quoteText = data.content && (data.content as any).quote?.text !== undefined ? c.quote.text : (data.quote || c.quote.text);
  const quoteAuthor = data.quote && !(data.content as any)?.quote ? "" : c.quote.author;
  const date = formatWeddingDate(data);
  const program = data.program.length ? data.program : [{ time: "", title: "Programme à venir", description: "" }];

  const stepFallback = [ceremonyPhoto, receptionPhoto, hero1, hero2];
  const [gifts, setGifts] = useState<{ payUrl: string; payLabel: string; hasList: boolean; label: string } | null>(null);
  useEffect(() => {
    if (!data.wedding_id || demo) return;
    (async () => {
      const [{ data: cgRows }, { data: giRows }] = await Promise.all([
        supabase.rpc("get_public_cagnotte", { _wedding_id: data.wedding_id }),
        supabase.rpc("get_public_gifts", { _wedding_id: data.wedding_id }),
      ]);
      const count = Array.isArray(giRows) ? giRows.length : 0;
      const cg = Array.isArray(cgRows) ? cgRows[0] ?? null : cgRows;
      const pay = (cg as any)?.payment_url && /^https?:\/\//i.test((cg as any).payment_url) ? (cg as any).payment_url : "";
      setGifts(giftVisible(cg, "invitation") && (pay || (cg as any)?.iban || (count || 0) > 0) ? { payUrl: pay, payLabel: paymentLabel(cg), hasList: (count || 0) > 0, label: giftSectionLabel(cg) } : null);
    })();
  }, [data.wedding_id, demo]);
  useEffect(() => { if (loading) { const t = setTimeout(() => setLoading(false), 900); return () => clearTimeout(t); } }, [loading]);
  useEffect(() => {
    if (reduce || !c.hero.slideshow || heroSlides.length < 2) return;
    const t = setInterval(() => setSlide((s) => (s + 1) % heroSlides.length), 5000);
    return () => clearInterval(t);
  }, [heroSlides.length, reduce, c.hero.slideshow]);
  useEffect(() => {
    if (preview) return;
    const on = () => setScrolled(window.scrollY > 60);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [preview]);

  const gold = "var(--inv-accent)";
  const grey = "var(--inv-primary)";
  const script = { fontFamily: "var(--inv-heading)" } as const;
  const fade = (dir: "up" | "left" | "right" | "zoom" = "up", delay = 0) => reduce ? {} : {
    initial: { opacity: 0, x: dir === "left" ? -60 : dir === "right" ? 60 : 0, y: dir === "up" ? 40 : 0, scale: dir === "zoom" ? 0.3 : 1 },
    whileInView: { opacity: 1, x: 0, y: 0, scale: 1 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.9, delay, ease: "easeOut" as const },
  };
  /** Wraps one part of the page so its text size and spacing follow the couple's settings (global × part). */
  const part = (key: string, node: React.ReactNode) => {
    const sc = lovusPartScale(c.layout, key);
    return <div data-lovus-part={key} style={{ ["--lv-fs" as string]: sc.font, ["--lv-sp" as string]: sc.space, fontSize: `calc(14px * ${sc.font})` } as React.CSSProperties}>{node}</div>;
  };
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });

  const Deco = ({ children, light }: { children: string; light?: boolean }) => (
    <h2 className="text-center text-[length:calc(15px*var(--lv-fs,1))] font-bold" style={{ color: gold }}>
      <span className="relative inline-block px-0 before:content-[''] before:absolute before:top-1/2 before:right-full before:mr-4 before:w-10 before:border-t after:content-[''] after:absolute after:top-1/2 after:left-full after:ml-4 after:w-10 after:border-t"
        style={{ ["--tw-border-opacity" as string]: 1, borderColor: light ? "rgba(255,255,255,.5)" : "#bbb" }}>
        <span className="before:border-inherit after:border-inherit">{children}</span>
      </span>
    </h2>
  );
  const Btn = ({ children, onClick, href }: { children: string; onClick?: () => void; href?: string }) => {
    const cls = "inline-block mt-7 px-7 py-3 text-[length:calc(12px*var(--lv-fs,1))] font-bold uppercase tracking-[0.15em] rounded-[30px] transition-opacity hover:opacity-85";
    const style = { background: gold, color: "var(--inv-on-accent)" };
    return href
      ? <a href={href} target={href.startsWith("/") ? undefined : "_blank"} rel="noreferrer" className={cls} style={style}>{children}</a>
      : <button type="button" onClick={onClick} className={cls} style={style}>{children}</button>;
  };
  const Block = ({ id }: { id: string }) => {
    const b = c.blocks.find((x) => x.id === id);
    if (!b) return null;
    return (
      <section className="py-[calc(4rem*var(--lv-sp,1))] px-5 md:px-20 max-w-[1000px] mx-auto text-center">
        {b.image && <motion.img {...fade("zoom")} src={b.image} alt="" loading="lazy" className="w-full max-h-[460px] object-cover rounded-md mb-8" />}
        {b.title && <h2 className="text-[length:calc(26px*var(--lv-fs,1))] md:text-[length:calc(30px*var(--lv-fs,1))] font-bold mb-4" style={{ color: grey }}>{b.title}</h2>}
        {b.text && <motion.p {...fade()} className="max-w-[640px] mx-auto leading-[1.9] text-[length:calc(15px*var(--lv-fs,1))] whitespace-pre-line">{b.text}</motion.p>}
        {b.button && b.url && <Btn href={b.url}>{b.button}</Btn>}
      </section>
    );
  };
  const Event = ({ title, venue, photo, flip, light }: { title: string; venue: NonNullable<typeof data.ceremony>; photo: string; flip?: boolean; light?: boolean }) => (
    <div className={`flex flex-col md:items-center gap-8 md:gap-16 ${flip ? "md:flex-row-reverse" : "md:flex-row"}`}>
      <motion.img {...fade(flip ? "right" : "left")} src={photo} alt={venue.name} loading="lazy" width={1200} height={800} className="w-full md:w-1/2 aspect-[3/2] object-cover rounded-md" />
      <motion.div {...fade("up", 0.4)} className={`md:w-5/12 py-4 md:py-10 text-center ${flip ? "md:text-right" : "md:text-left"}`}>
        <h3 className="text-[length:calc(22px*var(--lv-fs,1))] font-bold mb-3" style={{ color: light ? "#fff" : grey }}>{title}</h3>
        <p className="leading-[1.9] text-[length:calc(14px*var(--lv-fs,1))]" style={{ color: light ? "rgba(255,255,255,.85)" : "#838897" }}>
          {date}<br />{venue.time}<br />{venue.name}{venue.address ? <><br />{venue.address}</> : null}
        </p>
        {(venue.name || venue.address) && <Directions query={`${venue.name} ${venue.address}`.trim()} url={venue.maps_url && venue.maps_url !== "#" ? venue.maps_url : undefined} label={c.events.map_button} />}
      </motion.div>
    </div>
  );

  const coupleV2 = show("couple") ? (
    <section className="py-[calc(5rem*var(--lv-sp,1))] px-5 md:px-20" style={{ background: "rgba(0,0,0,.035)" }}>
      <div className="relative grid md:grid-cols-2 gap-6 md:gap-16 max-w-[1000px] mx-auto text-center">
        {[{ name: data.bride_name, text: c.couple.bride_text, d: "left" as const }, { name: data.groom_name, text: c.couple.groom_text, d: "right" as const }].map((p, idx) => (
          <motion.div key={p.d} {...fade(p.d, 0.2)} className="px-2 md:px-6">
            {idx === 1 && (
              <span className="md:hidden mx-auto mb-6 w-14 h-14 rounded-full flex items-center justify-center shadow-lg" style={{ background: gold }}>
                <Heart className="w-5 h-5" style={{ color: "var(--inv-on-accent)", fill: "var(--inv-on-accent)" }} />
              </span>
            )}
            {d.couple_names && <h2 className="text-[length:calc(44px*var(--lv-fs,1))] md:text-[length:calc(54px*var(--lv-fs,1))] leading-none break-words" style={{ ...script, color: grey }}>{p.name}</h2>}
            {p.text && <p className="mt-5 leading-[1.9] whitespace-pre-line">{p.text}</p>}
          </motion.div>
        ))}
        <motion.span {...fade("zoom", 0.6)} className="hidden md:flex absolute left-1/2 top-12 -translate-x-1/2 w-[70px] h-[70px] rounded-full items-center justify-center shadow-[0_10px_30px_rgba(0,0,0,.2)]" style={{ background: gold }}>
          <Heart className="w-6 h-6" style={{ color: "var(--inv-on-accent)", fill: "var(--inv-on-accent)" }} />
        </motion.span>
      </div>
      {message && <motion.p {...fade()} className="mt-[calc(2.5rem*var(--lv-sp,1))] max-w-[640px] mx-auto text-center leading-[1.9] text-[length:calc(15px*var(--lv-fs,1))] italic whitespace-pre-line">{message}</motion.p>}
    </section>
  ) : null;
  const coupleV3 = show("couple") ? (
    <>
      {[{ name: data.bride_name, photo: bride, text: c.couple.bride_text }, { name: data.groom_name, photo: groom, text: c.couple.groom_text }].map((p, i) => (
        <section key={i} className="relative min-h-[100svh] overflow-hidden flex items-center justify-center px-6 py-24 text-white text-center">
          <ParallaxBg src={p.photo} />
          <div className="absolute inset-0 bg-black/50" />
          <motion.div {...fade("up")} className="relative max-w-[760px]">
            {d.couple_names && <h2 className="text-[length:calc(54px*var(--lv-fs,1))] md:text-[length:calc(80px*var(--lv-fs,1))] leading-none break-words" style={script}>{p.name}</h2>}
            {p.text && <p className="mt-8 leading-[1.9] text-[length:calc(14px*var(--lv-fs,1))] md:text-[length:calc(15px*var(--lv-fs,1))] whitespace-pre-line text-white/90">{p.text}</p>}
          </motion.div>
        </section>
      ))}
      {message && <section className="py-[calc(4rem*var(--lv-sp,1))] px-5"><motion.p {...fade()} className="max-w-[640px] mx-auto text-center leading-[1.9] text-[length:calc(15px*var(--lv-fs,1))] italic whitespace-pre-line">{message}</motion.p></section>}
    </>
  ) : null;
  const invitedHead = (light?: boolean) => (
    <div className="text-center mb-[calc(3rem*var(--lv-sp,1))]">
      <Deco light={light}>{c.hero.eyebrow || "Vous êtes invités"}</Deco>
      <h2 className="mt-3 text-[length:calc(22px*var(--lv-fs,1))] md:text-[length:calc(30px*var(--lv-fs,1))] font-bold" style={{ color: light ? "#fff" : grey }}>{date}</h2>
    </div>
  );

  const sections: Record<string, React.ReactNode> = {
    couple: variant === 2 ? coupleV2 : variant === 3 ? coupleV3 : <>
      {show("couple") && <section className="relative z-10 -mt-16 px-5 md:px-20 pb-[calc(4rem*var(--lv-sp,1))]">
        <div className="relative grid md:grid-cols-2 gap-0 md:gap-10 max-w-[1000px] mx-auto">
          {[{ name: data.bride_name, photo: bride, text: c.couple.bride_text, d: "left" as const }, { name: data.groom_name, photo: groom, text: c.couple.groom_text, d: "right" as const }].map((p, idx) => (
            <div key={p.d} className="text-center">
              {idx === 1 && (
                <motion.span {...fade("zoom", 0.3)} className="md:hidden mx-auto -mt-2 mb-6 w-14 h-14 rounded-full flex items-center justify-center shadow-lg" style={{ background: gold }}>
                  <Heart className="w-5 h-5" style={{ color: "var(--inv-on-accent)", fill: "var(--inv-on-accent)" }} />
                </motion.span>
              )}
              <motion.img {...fade(p.d, 0.2)} src={p.photo} alt={p.name} loading="lazy" width={800} height={1000} className="w-full aspect-[4/5] object-cover rounded-md" />
              <div className="px-4 pt-6 pb-8 md:p-10">
                {d.couple_names && <h2 className="text-[length:calc(26px*var(--lv-fs,1))] md:text-[length:calc(30px*var(--lv-fs,1))] font-bold break-words" style={{ color: grey }}>{p.name}</h2>}
                {p.text && <p className="mt-3 leading-[1.8] whitespace-pre-line">{p.text}</p>}
              </div>
            </div>
          ))}
          <motion.span {...fade("zoom", 0.8)} className="hidden md:flex absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full items-center justify-center shadow-lg"
            style={{ background: gold }}>
            <Heart className="w-7 h-7" style={{ color: "var(--inv-on-accent)", fill: "var(--inv-on-accent)" }} />
          </motion.span>
        </div>
        {message && (
          <motion.p {...fade()} className="max-w-[640px] mx-auto text-center leading-[1.9] text-[length:calc(15px*var(--lv-fs,1))] italic whitespace-pre-line">{message}</motion.p>
        )}
      </section>}
    </>,
    story: show("story") && (c.story.text || c.story.photo) ? (
      <section className="py-[calc(5rem*var(--lv-sp,1))] px-5 md:px-20">
        <div className={`max-w-[1000px] mx-auto flex flex-col items-center gap-8 md:gap-16 ${c.story.side === "right" ? "md:flex-row-reverse" : "md:flex-row"}`}>
          {c.story.photo && (
            <motion.img {...fade(c.story.side === "right" ? "right" : "left")} src={c.story.photo} alt={c.story.title} loading="lazy"
              className={`w-[240px] sm:w-[300px] md:w-[360px] shrink-0 object-cover shadow-xl ${({ circle: "aspect-square rounded-full", arch: "aspect-[3/4] rounded-t-full rounded-b-md", rounded: "aspect-[4/5] rounded-3xl", square: "aspect-square rounded-none" } as Record<string, string>)[c.story.shape] || "aspect-square rounded-full"}`} />
          )}
          <motion.div {...fade("up", 0.3)} className={`flex-1 text-center ${c.story.photo ? (c.story.side === "right" ? "md:text-right" : "md:text-left") : ""}`}>
            {c.story.title && <h2 className="text-[length:calc(40px*var(--lv-fs,1))] md:text-[length:calc(54px*var(--lv-fs,1))] leading-tight" style={{ ...script, color: grey }}>{c.story.title}</h2>}
            {c.story.text && <p className="mt-5 leading-[1.9] text-[length:calc(15px*var(--lv-fs,1))] whitespace-pre-line">{c.story.text}</p>}
          </motion.div>
        </div>
      </section>
    ) : null,
    quote: <>

      {/* Quote (parallax) */}
      {show("quote") && <section className="relative overflow-hidden py-[calc(7rem*var(--lv-sp,1))] md:py-[calc(9rem*var(--lv-sp,1))] px-6 text-white">
        <ParallaxBg src={c.quote.background || heroSlides[1] || heroSlides[0]} />
        <div className="absolute inset-0 bg-black/55" />
        <motion.blockquote {...fade()} className="relative max-w-[760px] mx-auto text-center text-[length:calc(22px*var(--lv-fs,1))] md:text-[length:calc(30px*var(--lv-fs,1))] leading-[1.6] font-light">
          « {quoteText} »
          {quoteAuthor && <span className="block mt-5 text-[length:calc(13px*var(--lv-fs,1))] uppercase tracking-[0.25em]" style={{ color: gold }}>{quoteAuthor}</span>}
        </motion.blockquote>
        {variant === 2 && show("countdown") && (
          <div className="relative mt-[calc(4rem*var(--lv-sp,1))] max-w-[560px] mx-auto">{c.countdown.title && <Deco light>{c.countdown.title}</Deco>}<div className="mt-[calc(1.5rem*var(--lv-sp,1))]"><CountdownBlock data={data} /></div></div>
        )}
      </section>}    </>,
    countdown: variant === 2 ? (show("countdown") ? <section className="pt-[calc(5rem*var(--lv-sp,1))] px-5">{invitedHead()}{!show("quote") && <div className="max-w-[560px] mx-auto -mt-4"><CountdownBlock data={data} /></div>}</section> : null) : <>

      {/* Names + 3. countdown */}
      {show("countdown") && <section className="pt-[calc(5rem*var(--lv-sp,1))] px-5">
        {d.middle_names && <div className="flex flex-col md:flex-row items-center justify-center gap-2 md:gap-10" style={{ color: grey }}>
          <motion.h2 {...fade("left")} className="text-[length:calc(44px*var(--lv-fs,1))] sm:text-[length:calc(60px*var(--lv-fs,1))] md:text-[length:calc(90px*var(--lv-fs,1))] leading-none text-center" style={script}>{data.bride_name}</motion.h2>
          <span className="text-[length:calc(50px*var(--lv-fs,1))] sm:text-[length:calc(70px*var(--lv-fs,1))] md:text-[length:calc(110px*var(--lv-fs,1))] leading-none" style={{ ...script, color: gold }}>&amp;</span>
          <motion.h2 {...fade("right")} className="text-[length:calc(44px*var(--lv-fs,1))] sm:text-[length:calc(60px*var(--lv-fs,1))] md:text-[length:calc(90px*var(--lv-fs,1))] leading-none text-center" style={script}>{data.groom_name}</motion.h2>
        </div>}
        <div className="mt-[calc(2.5rem*var(--lv-sp,1))] max-w-[560px] mx-auto">{c.countdown.title && <Deco>{c.countdown.title}</Deco>}<div className="mt-[calc(1.5rem*var(--lv-sp,1))]"><CountdownBlock data={data} /></div></div>
      </section>}    </>,
    events: <>

      {/* 6. Events */}
      {show("events") && variant === 3 && (
        <section id="lovus-event" className="relative overflow-hidden py-[calc(6rem*var(--lv-sp,1))] px-5 md:px-20 text-white">
          <ParallaxBg src={c.program.background || heroSlides[heroSlides.length - 1]} />
          <div className="absolute inset-0 bg-black/60" />
          <div className="relative max-w-[1140px] mx-auto space-y-[calc(4rem*var(--lv-sp,1))] md:space-y-[calc(5rem*var(--lv-sp,1))]">
            {invitedHead(true)}
            {data.ceremony && <Event title={c.events.ceremony_title} venue={data.ceremony} photo={cerPhoto} light />}
            {data.reception && <Event title={c.events.reception_title} venue={data.reception} photo={recPhoto} flip light />}
            {data.dress_code && <p className="text-center">Tenue : <strong>{data.dress_code}</strong></p>}
          </div>
        </section>
      )}
      {show("events") && variant !== 3 && <section id="lovus-event" className="py-[calc(5rem*var(--lv-sp,1))] px-5 md:px-20 space-y-[calc(4rem*var(--lv-sp,1))] md:space-y-[calc(5rem*var(--lv-sp,1))] max-w-[1140px] mx-auto">
        {data.ceremony && <Event title={c.events.ceremony_title} venue={data.ceremony} photo={cerPhoto} />}
        {data.reception && <Event title={c.events.reception_title} venue={data.reception} photo={recPhoto} flip />}
        {data.dress_code && <p className="text-center">Tenue : <strong style={{ color: grey }}>{data.dress_code}</strong></p>}
      </section>}    </>,
    program: <>
      {show("program") && <section className="py-[calc(5rem*var(--lv-sp,1))] px-5 md:px-20" style={{ background: "rgba(0,0,0,.025)" }}>
        <div className="max-w-[1140px] mx-auto">
          <Deco>{c.program.title}</Deco>
          <div className="mt-[calc(3rem*var(--lv-sp,1))] space-y-[calc(3.5rem*var(--lv-sp,1))] md:space-y-[calc(5rem*var(--lv-sp,1))]">
            {program.map((s, i) => {
              const photo = c.program.step_photos[i] || s.image || stepFallback[i % stepFallback.length];
              const flip = i % 2 === 1;
              return (
                <div key={i} className={`flex flex-col md:items-center gap-6 md:gap-16 ${flip ? "md:flex-row-reverse" : "md:flex-row"}`}>
                  <motion.img {...fade(flip ? "right" : "left")} src={photo} alt={s.title} loading="lazy" className="w-full md:w-1/2 aspect-[3/2] object-cover rounded-md" />
                  <motion.div {...fade("up", 0.3)} className={`md:w-5/12 text-center ${flip ? "md:text-right" : "md:text-left"}`}>
                    {s.time && <div className="text-[length:calc(12px*var(--lv-fs,1))] font-bold uppercase tracking-[0.2em] mb-2" style={{ color: gold }}>{s.time}</div>}
                    <h3 className="text-[length:calc(22px*var(--lv-fs,1))] font-bold mb-3" style={{ color: grey }}>{s.title}</h3>
                    {(s.location || s.address) && <p className="leading-[1.8] text-[length:calc(14px*var(--lv-fs,1))]">{[s.location, s.address].filter(Boolean).join(" · ")}</p>}
                    {s.description && <p className="mt-2 leading-[1.9] text-[length:calc(14px*var(--lv-fs,1))] whitespace-pre-line">{s.description}</p>}
                    {(s.address || s.location) && <Directions query={[s.location, s.address].filter(Boolean).join(", ")} label="Voir l'itinéraire" />}
                  </motion.div>
                </div>
              );
            })}
          </div>
        </div>
      </section>}
    </>,
    gallery: <>
      {/* 7. Gallery */}
      {show("gallery") && curTab && <section className={variant === 2 ? "py-[calc(5rem*var(--lv-sp,1))]" : "py-[calc(5rem*var(--lv-sp,1))] px-5 md:px-20 max-w-[1140px] mx-auto"}>
        <h2 className="text-center text-[length:calc(30px*var(--lv-fs,1))] font-bold mb-8 px-5" style={{ color: grey }}>{c.gallery.title}</h2>
        {tabs.length > 1 && (
          <div className="flex justify-center gap-3 mb-8 px-5">
            {tabs.map((t, i) => (
              <button key={t.label + i} type="button" onClick={() => setTab(i)} className="px-5 py-2 text-[length:calc(12px*var(--lv-fs,1))] font-bold rounded-[30px] border transition-colors"
                style={t === curTab ? { background: gold, borderColor: gold, color: "var(--inv-on-accent)" } : { borderColor: "#ddd", color: grey }}>{t.label}</button>
            ))}
          </div>
        )}
        {tabs.length === 1 && tabs[0].label && <p className="-mt-4 mb-8 text-center text-[length:calc(12px*var(--lv-fs,1))] font-bold uppercase tracking-[0.2em]" style={{ color: gold }}>{tabs[0].label}</p>}
        <div className={variant === 2
          ? "flex gap-1 overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          : "grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-6"}>
          {curTab.items.slice(0, 12).map((src, i) => (
            <motion.button key={`${curTab.label}-${i}`} type="button" onClick={() => setLightbox(src)} {...fade("up", Math.min(i, 5) * 0.08)}
              className={`group relative overflow-hidden ${variant === 2 ? "shrink-0 snap-start w-[78%] sm:w-[45%] lg:w-[25%]" : "rounded-md"}`}>
              <img src={src} alt="" loading="lazy" className={`w-full object-cover transition-transform duration-700 group-hover:scale-110 ${variant === 2 ? "aspect-[3/4]" : "aspect-[4/3]"}`} />
              <span className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                <span className="w-10 h-10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xl" style={{ background: gold }}>+</span>
              </span>
            </motion.button>
          ))}
        </div>
      </section>}    </>,
    palette: <>
      {show("palette") && (palColors.length > 0 || palPhotos.length > 0) && (
        <section className="py-[calc(4rem*var(--lv-sp,1))] px-5 text-center">
          <Deco>{c.palette.title}</Deco>
          {palText && <p className="max-w-[560px] mx-auto mt-5 mb-8 leading-[1.8] whitespace-pre-line">{palText}</p>}
          <div className="flex flex-wrap justify-center gap-4 mt-6">
            {palColors.map((col, i) => (
              <motion.span key={col + i} {...fade("zoom", i * 0.08)} className="w-14 h-14 md:w-20 md:h-20 rounded-full shadow-md border-4" style={{ background: col, borderColor: "var(--inv-secondary)" }} title={col} />
            ))}
          </div>
          {palPhotos.length > 0 && (
            <div className={`mt-[calc(2.5rem*var(--lv-sp,1))] grid gap-4 max-w-[900px] mx-auto ${palPhotos.length > 1 ? "grid-cols-2" : "grid-cols-1 max-w-[520px]"}`}>
              {palPhotos.map((src, i) => (
                <motion.img key={src + i} {...fade("up", i * 0.15)} src={src} alt="" loading="lazy" className="w-full aspect-[3/4] object-cover rounded-md" />
              ))}
            </div>
          )}
        </section>
      )}
    </>,
    stay: <>
      {show("stay") && (stays.length > 0 || preview) && (
        <section className="py-[calc(4rem*var(--lv-sp,1))] px-5 md:px-20 max-w-[1140px] mx-auto text-center">
          <Deco>{c.stay.title}</Deco>
          {c.stay.text && <p className="max-w-[560px] mx-auto mt-5 leading-[1.8]">{c.stay.text}</p>}
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
            {(stays.length ? stays : [{ name: "Ajoutez vos hébergements dans « Hébergements »", description: "" } as any]).map((a, i) => (
              <motion.div key={i} {...fade("up", i * 0.1)} className="border rounded-md p-5" style={{ borderColor: "rgba(0,0,0,.08)", background: "rgba(255,255,255,.6)" }}>
                <div className="font-bold text-[length:calc(16px*var(--lv-fs,1))]" style={{ color: grey }}>{a.name}</div>
                {(a.distance || a.price) && <div className="text-[length:calc(12px*var(--lv-fs,1))] mt-1" style={{ color: gold }}>{[a.distance, a.price].filter(Boolean).join(" · ")}</div>}
                {a.description && <p className="mt-2 text-[length:calc(13px*var(--lv-fs,1))] leading-[1.7]">{a.description}</p>}
                {a.url && /^https?:\/\//i.test(a.url) && <a href={a.url} target="_blank" rel="noreferrer" className="inline-block mt-3 text-[length:calc(12px*var(--lv-fs,1))] font-bold uppercase tracking-[0.15em] underline underline-offset-4" style={{ color: gold }}>{c.stay.button}</a>}
              </motion.div>
            ))}
          </div>
        </section>
      )}
    </>,
    gifts: <>
      {show("gifts") && (gifts || preview) && (
        <section className="py-[calc(3.5rem*var(--lv-sp,1))] px-5 text-center">
          <Gift className="w-8 h-8 mx-auto mb-4" strokeWidth={1.3} style={{ color: gold }} />
          {c.gifts.title && <h3 className="text-[length:calc(22px*var(--lv-fs,1))] font-bold mb-2" style={{ color: grey }}>{c.gifts.title}</h3>}
          {c.gifts.text && <p className="max-w-[520px] mx-auto leading-[1.8] whitespace-pre-line">{c.gifts.text}</p>}
          <div className="flex flex-wrap justify-center gap-x-3">
            <Btn href={`/${data.slug}/cadeaux`}>{gifts?.label || "Cadeaux & dons"}</Btn>
          </div>
        </section>
      )}
    </>,
    rsvp: <>
      {show("rsvp") && (
        <section className="py-[calc(4rem*var(--lv-sp,1))] px-5 text-center">
          <Deco>{c.rsvp.title}</Deco>
          {c.rsvp.intro && <p className="max-w-[560px] mx-auto mt-5 leading-[1.8] whitespace-pre-line">{c.rsvp.intro}</p>}
          <Btn onClick={() => setRsvpOpen(true)}>{c.rsvp.button}</Btn>
        </section>
      )}    </>,
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden text-[length:calc(14px*var(--lv-fs,1))] [&_h1]:[font-family:inherit] [&_h2]:[font-family:inherit] [&_h3]:[font-family:inherit]" style={{ background: "var(--inv-secondary)", color: "#838897", fontFamily: "var(--inv-body)", ["--lv-fs" as string]: c.layout.font / 100, ["--lv-sp" as string]: c.layout.spacing / 100 } as React.CSSProperties}>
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
          {d.header_names ? <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="text-[length:calc(24px*var(--lv-fs,1))] sm:text-[length:calc(34px*var(--lv-fs,1))] leading-none truncate max-w-[65vw] text-left" style={{ ...script, color: scrolled || split ? "#333" : "#fff" }}>
            {data.bride_name}<span className="mx-1" style={{ color: gold }}>&amp;</span>{data.groom_name}
          </button> : <span />}
          <button type="button" onClick={() => setRsvpOpen(true)} className="px-5 py-2 text-[length:calc(11px*var(--lv-fs,1))] font-bold tracking-[0.2em] rounded-[30px]" style={{ background: gold, color: "var(--inv-on-accent)" }}>{c.header.rsvp_label}</button>
        </div>
      </header>

      {part("hero", <>
      {/* 2. Hero — Lovus 2: round couple photo on a parallax background */}
      {variant === 2 && (
        <section className="relative min-h-[100svh] overflow-hidden flex flex-col text-white text-center px-5 pt-24 pb-20">
          <ParallaxBg src={heroSlides[0]} />
          <div className="absolute inset-0 bg-black/45" />
          <div aria-hidden="true" style={{ flexGrow: heroPosition }} />
          <div className="relative shrink-0">
            <motion.img {...(reduce ? {} : { initial: { opacity: 0, scale: 0.6 }, animate: { opacity: 1, scale: 1 }, transition: { delay: preview ? 0 : 1, duration: 1.2, ease: "easeOut" } })}
              src={!c.hero.slideshow ? heroSlides[0] : data.photos.main || heroSlides[1] || hero1} alt="" fetchPriority="high"
              className="mx-auto w-[220px] h-[220px] sm:w-[300px] sm:h-[300px] md:w-[360px] md:h-[360px] rounded-full object-cover shadow-2xl" />
            {data.guest_name && <p className="mt-8 text-[length:calc(13px*var(--lv-fs,1))] uppercase tracking-[0.25em] text-white/85">Cher·e {data.guest_name}</p>}
            <motion.div {...(reduce ? {} : { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 }, transition: { delay: preview ? 0.2 : 1.6, duration: 1 } })}
              className={`mt-6 flex-col md:flex-row items-center justify-center gap-1 md:gap-6 ${d.hero_names ? "flex" : "hidden"}`}>
              <h1 className="text-[length:calc(52px*var(--lv-fs,1))] sm:text-[length:calc(70px*var(--lv-fs,1))] md:text-[length:calc(96px*var(--lv-fs,1))] leading-none break-words" style={script}>{data.bride_name}</h1>
              <span className="text-[length:calc(56px*var(--lv-fs,1))] sm:text-[length:calc(76px*var(--lv-fs,1))] md:text-[length:calc(110px*var(--lv-fs,1))] leading-none" style={{ ...script, color: gold }}>&amp;</span>
              <h1 className="text-[length:calc(52px*var(--lv-fs,1))] sm:text-[length:calc(70px*var(--lv-fs,1))] md:text-[length:calc(96px*var(--lv-fs,1))] leading-none break-words" style={script}>{data.groom_name}</h1>
            </motion.div>
            {d.hero_date && <p className="mt-6 text-[length:calc(13px*var(--lv-fs,1))] uppercase tracking-[0.25em] text-white/85">{date}</p>}
            {d.hero_button && <Btn onClick={() => scrollTo("lovus-event")}>{c.hero.button}</Btn>}
          </div>
          <div aria-hidden="true" style={{ flexGrow: 1 - heroPosition }} />
        </section>
      )}

      {/* 2. Hero — Lovus 1 split: photos framed at the top, texts below on the site background */}
      {split && (
        <section className="relative px-4 sm:px-8 pt-24 md:pt-28 pb-[calc(3.5rem*var(--lv-sp,1))] text-center">
          <div className="relative mx-auto w-full max-w-[560px] md:max-w-[960px] aspect-square sm:aspect-[4/3] md:aspect-[16/9] max-h-[62svh] overflow-hidden rounded-[18px] shadow-xl">
            {heroSlides.map((src, i) => { const pf = photoFitOf(c.hero, src); return (
              <motion.div key={src + i} className="absolute inset-0"
                animate={{ opacity: i === activeSlide ? 1 : 0, scale: reduce ? 1 : [1.02, 1.08, 1.02] }}
                transition={{ opacity: { duration: 1.4 }, scale: { duration: 18, ease: "easeInOut", repeat: reduce ? 0 : Infinity } }}>
                <FitPhoto src={src} mode={pf.fit ? "fit" : "cover"} blur={pf.blur} eager={i === 0} />
              </motion.div>
            ); })}
            {c.hero.slideshow && heroSlides.length > 1 && <>
              <button type="button" aria-label="Précédent" onClick={() => setSlide((s) => (s - 1 + heroSlides.length) % heroSlides.length)} className="absolute left-1 top-1/2 -translate-y-1/2 z-10 p-2 text-white/80 hover:text-white drop-shadow"><ChevronLeft className="w-7 h-7" strokeWidth={1.2} /></button>
              <button type="button" aria-label="Suivant" onClick={() => setSlide((s) => (s + 1) % heroSlides.length)} className="absolute right-1 top-1/2 -translate-y-1/2 z-10 p-2 text-white/80 hover:text-white drop-shadow"><ChevronRight className="w-7 h-7" strokeWidth={1.2} /></button>
              <div className="absolute bottom-3 inset-x-0 z-10 flex justify-center gap-2">
                {heroSlides.map((_, i) => <button key={i} type="button" aria-label={`Photo ${i + 1}`} onClick={() => setSlide(i)} className={`h-2 rounded-full transition-all ${i === activeSlide ? "w-6 bg-white" : "w-2 bg-white/60"}`} />)}
              </div>
            </>}
          </div>
          <motion.div {...(reduce ? {} : { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 }, transition: { delay: preview ? 0.2 : 1, duration: 1 } })} className="mt-[calc(2rem*var(--lv-sp,1))] md:mt-[calc(2.5rem*var(--lv-sp,1))]">
            {d.hero_names && <h1 className="text-[length:calc(44px*var(--lv-fs,1))] sm:text-[length:calc(60px*var(--lv-fs,1))] md:text-[length:calc(84px*var(--lv-fs,1))] leading-[1.1] break-words" style={{ ...script, color: grey }}>
              {c.hero.title ? c.hero.title : <>{data.bride_name} <span style={{ color: gold }}>&amp;</span> {data.groom_name}</>}
            </h1>}
            {d.hero_eyebrow && c.hero.subtitle && <p className="mt-3 text-[length:calc(14px*var(--lv-fs,1))] sm:text-[length:calc(15px*var(--lv-fs,1))] uppercase tracking-[0.3em] font-bold" style={{ color: gold }}>{c.hero.subtitle}</p>}
            {data.guest_name && <p className="mt-4 text-[length:calc(24px*var(--lv-fs,1))] sm:text-[length:calc(30px*var(--lv-fs,1))] leading-tight" style={{ ...script, color: grey }}>{data.guest_name}</p>}
            {d.hero_date && <p className="mt-4 text-[length:calc(13px*var(--lv-fs,1))] uppercase tracking-[0.25em]">{date}</p>}
            {d.hero_button && <Btn onClick={() => scrollTo("lovus-event")}>{c.hero.button}</Btn>}
          </motion.div>
        </section>
      )}

      {/* 2. Hero slider (Lovus 1 and 3) */}
      {variant !== 2 && !split && <section className="relative h-[100svh] min-h-[560px] overflow-hidden">
        {heroSlides.map((src, i) => { const pf = photoFitOf(c.hero, src); return (
          <motion.div key={src + i} className="absolute inset-0"
            animate={{ opacity: i === activeSlide ? 1 : 0, scale: reduce ? 1 : [1.02, 1.08, 1.02], x: reduce ? 0 : [0, 6, 0] }}
            transition={{ opacity: { duration: 1.4 }, scale: { duration: 18, ease: "easeInOut", repeat: reduce ? 0 : Infinity }, x: { duration: 18, ease: "easeInOut", repeat: reduce ? 0 : Infinity } }}>
            <FitPhoto src={src} mode={pf.fit ? "fit" : "cover"} blur={pf.blur} eager={i === 0} />
          </motion.div>
        ); })}
        <div className="absolute inset-0 bg-black/40" />
        {c.hero.slideshow && heroSlides.length > 1 && <>
          <button type="button" aria-label="Précédent" onClick={() => setSlide((s) => (s - 1 + heroSlides.length) % heroSlides.length)} className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 text-white/70 hover:text-white"><ChevronLeft className="w-8 h-8" strokeWidth={1} /></button>
          <button type="button" aria-label="Suivant" onClick={() => setSlide((s) => (s + 1) % heroSlides.length)} className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 text-white/70 hover:text-white"><ChevronRight className="w-8 h-8" strokeWidth={1} /></button>
        </>}
        <div className="relative z-10 h-full flex flex-col items-center text-center px-6 pt-24 pb-20 text-white">
          <div aria-hidden="true" style={{ flexGrow: heroPosition }} />
          <div className="w-full shrink-0"><motion.div {...(reduce ? {} : { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 }, transition: { delay: 1, duration: 1 } })}>
            {variant === 3 ? (data.guest_name && <p className="text-[length:calc(13px*var(--lv-fs,1))] uppercase tracking-[0.25em] text-white/85">Cher·e {data.guest_name}</p>) : d.hero_eyebrow && c.hero.eyebrow && <Deco light>{c.hero.eyebrow}</Deco>}
            {d.hero_names && <h1 className="mt-4 text-[length:calc(44px*var(--lv-fs,1))] sm:text-[length:calc(64px*var(--lv-fs,1))] md:text-[length:calc(110px*var(--lv-fs,1))] leading-[1.1] break-words" style={script}>
              {variant !== 3 && data.guest_name ? data.guest_name : c.hero.title ? c.hero.title : <>{data.bride_name} <span style={{ color: gold }}>&amp;</span> {data.groom_name}</>}
            </h1>}
            {d.hero_date && <p className="mt-3 text-[length:calc(13px*var(--lv-fs,1))] uppercase tracking-[0.25em] text-white/85">{date}</p>}
            {d.hero_button && <Btn onClick={() => scrollTo("lovus-event")}>{c.hero.button}</Btn>}
          </motion.div></div>
          <div aria-hidden="true" style={{ flexGrow: 1 - heroPosition }} />
        </div>
      </section>}
      </>)}

      {c.order.map((k) => <Fragment key={k}>{part(k, k.startsWith("block:") ? <Block id={k.slice(6)} /> : sections[k])}</Fragment>)}
      {data.sections_enabled?.guestbook !== false && (
        <LovusGuestbook weddingId={data.wedding_id} content={data.content} preview={preview} demo={demo} gold={gold} grey={grey} script={script} />
      )}
      {/* 9. Footer */}
      {part("footer", <footer className="text-center" style={{ background: grey, color: "var(--inv-on-primary)" }}>
        <div className="py-[calc(4rem*var(--lv-sp,1))] px-5">
          {d.footer_names && <motion.h2 {...fade()} className="text-[length:calc(38px*var(--lv-fs,1))] sm:text-[length:calc(56px*var(--lv-fs,1))] leading-tight break-words" style={script}>{data.bride_name}<span className="mx-2" style={{ color: gold }}>&amp;</span>{data.groom_name}</motion.h2>}
          <p className="mt-4 text-[length:calc(13px*var(--lv-fs,1))] uppercase tracking-[0.2em] opacity-80">{date}</p>
          {c.footer.text && <p className="mt-4 max-w-[560px] mx-auto whitespace-pre-line opacity-90">{c.footer.text}</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Btn onClick={() => setRsvpOpen(true)}>{c.footer.button}</Btn>
            <div className="mt-7"><CalendarButton data={data} /></div>
          </div>
        </div>
        <div className="py-5 text-[length:calc(12px*var(--lv-fs,1))] opacity-70" style={{ background: "rgba(0,0,0,.12)" }}>© {new Date().getFullYear()} {data.bride_name} &amp; {data.groom_name} · Noces de Cana</div>
      </footer>)}

      {!preview && scrolled && (
        <button type="button" aria-label="Haut de page" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="fixed bottom-20 right-4 z-40 w-10 h-10 rounded-full flex items-center justify-center shadow" style={{ background: gold, color: "var(--inv-on-accent)" }}>
          <ChevronUp className="w-5 h-5" />
        </button>
      )}
      {!preview && <MusicToggle url={data.music_url} autoplay={data.music_autoplay} />}

      {/* 8. RSVP popup */}
      <AnimatePresence>
        {rsvpOpen && (
          <motion.div key="rsvp" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] overflow-y-auto" style={{ background: "var(--inv-secondary)" }}>
            <button type="button" aria-label="Fermer" onClick={() => setRsvpOpen(false)} className="fixed top-5 right-5 z-10 p-2" style={{ color: grey }}><X className="w-7 h-7" strokeWidth={1.2} /></button>
            <div className="max-w-[760px] mx-auto px-5 py-20">
              <Deco>{c.rsvp.title}</Deco>
              <h2 className="mt-3 text-center text-[length:calc(24px*var(--lv-fs,1))] md:text-[length:calc(30px*var(--lv-fs,1))] font-bold" style={{ color: grey }}>{date}</h2>
              <div className="mt-10 grid md:grid-cols-2 gap-6 text-center">
                {data.ceremony && <div className="md:text-right"><h3 className="text-[length:calc(18px*var(--lv-fs,1))] font-bold mb-1" style={{ color: grey }}>Cérémonie</h3>{data.ceremony.time}<br />{data.ceremony.name}</div>}
                {data.reception && <div className="md:text-left"><h3 className="text-[length:calc(18px*var(--lv-fs,1))] font-bold mb-1" style={{ color: grey }}>Réception</h3>{data.reception.time}<br />{data.reception.name}</div>}
              </div>
              
              <div className="mt-10">{preview || demo || !data.wedding_id ? <RsvpForm data={data} preview /> : <RsvpPage embedSlug={data.slug} />}</div>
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
