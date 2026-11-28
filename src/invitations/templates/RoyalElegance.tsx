import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { MapPin, Church, Wine, Gift, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { TemplateProps, WeddingData } from "../types";
import { CalendarButton, formatWeddingDate, MusicToggle, Reveal, RsvpForm } from "../sections";
import { msUntil } from "../ics";
import { WaxSeal } from "@/components/public/WaxSeal";
import RsvpPage from "@/pages/RsvpPage";
import { giftVisible, giftSectionLabel } from "@/lib/gifts";

/* Royal Élégance — ivory paper, golden ornaments, deep brown ink.
   Colours: --inv-secondary = ivory paper, --inv-accent = gold, --inv-primary = ink.
   The opening envelope is the shared LuxuryEnvelope overlay (see WeddingPage); this template
   only throws golden glitter once that envelope has opened (introReady). */

const NOISE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.23 0 0 0 0 0.18 0 0 0 0 0.16 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

const paper = { backgroundColor: "var(--inv-secondary)", backgroundImage: NOISE };
const gold = "var(--inv-accent)";
const ink = "var(--inv-primary)";
const script = { fontFamily: "var(--inv-heading)" };

/* ---------- Golden glitter ---------- */
function Glitter({ count = 40, burst = false }: { count?: number; burst?: boolean }) {
  const [bits] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      i, x: Math.random() * 100, d: Math.random() * 0.8, s: 3 + Math.random() * 4,
      dx: (Math.random() - 0.5) * 160, dy: -40 - Math.random() * 110,
    })),
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden>
      {bits.map((b) => (
        <motion.span
          key={b.i}
          className="absolute rounded-full"
          style={{ width: b.s, height: b.s, background: gold, boxShadow: "0 0 6px var(--inv-accent)",
            left: burst ? "50%" : `${b.x}%`, top: burst ? "50%" : "-2%" }}
          initial={{ opacity: 0, x: 0, y: 0 }}
          animate={burst
            ? { opacity: [0, 1, 0], x: b.dx, y: [0, b.dy, b.dy + 60] }
            : { opacity: [0, 1, 1, 0], y: ["0vh", "105vh"], x: [0, b.dx / 4] }}
          transition={{ duration: burst ? 1.1 : 2, delay: burst ? 0 : b.d, ease: burst ? "easeOut" : "linear" }}
        />
      ))}
    </div>
  );
}

/* ---------- Ornaments ---------- */
function Corner({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 80 80" className={`absolute w-14 h-14 pointer-events-none ${className}`} fill="none" stroke="var(--inv-accent)" strokeWidth="1" aria-hidden>
      <path d="M4 76 V20 Q4 4 20 4 H76" />
      <path d="M12 60 Q14 30 36 22 Q24 34 30 44 Q18 46 12 60Z" />
      <path d="M22 14 Q34 10 40 18 Q32 22 22 14Z" />
      <circle cx="44" cy="10" r="1.6" fill="var(--inv-accent)" />
    </svg>
  );
}

function Section({ title, kicker, children }: { title: string; kicker?: string; children: ReactNode }) {
  return (
    <section className="relative px-5 py-16">
      <Reveal className="relative max-w-xl mx-auto">
        <Corner className="-top-4 -left-1" />
        <Corner className="-top-4 -right-1 -scale-x-100" />
        <div className="text-center mb-8 pt-6">
          {kicker && <div className="text-[10px] uppercase tracking-[0.45em]" style={{ color: gold }}>{kicker}</div>}
          <h2 className="text-4xl mt-1" style={script}>{title}</h2>
        </div>
        {children}
      </Reveal>
    </section>
  );
}

/* ---------- Hero ---------- */
function TextGenerate({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <span>
      {text.split(" ").map((w, i) => (
        <motion.span key={i} className="inline-block mr-[0.25em]"
          initial={{ opacity: 0, filter: "blur(8px)" }} animate={{ opacity: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.6, delay: delay + i * 0.18 }}>{w}</motion.span>
      ))}
    </span>
  );
}

function Hero({ data }: { data: WeddingData }) {
  return (
    <header className="relative min-h-[92svh] flex flex-col items-center justify-center text-center px-5 py-16">
      {data.guest_name && <motion.p className="italic opacity-80 mb-6" initial={{ opacity: 0 }} animate={{ opacity: 0.8 }}>Cher·e {data.guest_name}, vous êtes invité·e au mariage de</motion.p>}
      <h1 className="leading-[1.05] break-words max-w-full" style={{ ...script, fontSize: "clamp(56px, 17vw, 120px)" }}>
        <TextGenerate text={data.bride_name} />
      </h1>
      <svg viewBox="0 0 220 24" className="w-52 my-2" fill="none" aria-hidden>
        <motion.path d="M2 12 H92 M128 12 H218" stroke="var(--inv-accent)" strokeWidth="1" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, delay: 0.5 }} />
        <motion.path d="M110 3 L118 12 L110 21 L102 12 Z" stroke="var(--inv-accent)" strokeWidth="1" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, delay: 1.2 }} />
      </svg>
      <h1 className="leading-[1.05] break-words max-w-full" style={{ ...script, fontSize: "clamp(56px, 17vw, 120px)" }}>
        <TextGenerate text={data.groom_name} delay={0.6} />
      </h1>
      {data.wedding_date && (
        <motion.p className="mt-8 text-sm tracking-[0.35em]" style={{ fontVariant: "small-caps" }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4 }}>
          {formatWeddingDate(data).toUpperCase()}
        </motion.p>
      )}
      {data.photos.main && (
        <motion.div className="mt-10 p-2" style={{ border: "1px solid var(--inv-accent)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}>
          <img src={data.photos.main} alt={`${data.bride_name} et ${data.groom_name}`} className="w-56 aspect-[3/4] object-cover" />
        </motion.div>
      )}
    </header>
  );
}

/* ---------- Countdown ---------- */
function Digit({ value, label }: { value: number; label: string }) {
  return (
    <div className="text-center py-3" style={{ ...paper, border: "1px solid var(--inv-accent)" }}>
      <div className="relative h-9 overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.div key={value} className="absolute inset-0 text-3xl tabular-nums" initial={{ y: -18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 18, opacity: 0 }} transition={{ duration: 0.35 }}>
            {value}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="text-[9px] uppercase tracking-[0.3em]" style={{ color: gold }}>{label}</div>
    </div>
  );
}

function Countdown({ data }: { data: WeddingData }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const ms = msUntil(data, now);
  if (ms === null) return null;
  if (ms <= 0) return <p className="text-center text-3xl" style={script}>C'est aujourd'hui !</p>;
  const s = Math.floor(ms / 1000);
  return (
    <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto">
      <Digit value={Math.floor(s / 86400)} label="Jours" />
      <Digit value={Math.floor(s / 3600) % 24} label="Heures" />
      <Digit value={Math.floor(s / 60) % 60} label="Minutes" />
      <Digit value={s % 60} label="Secondes" />
    </div>
  );
}

/* ---------- Programme ---------- */
function Timeline({ data }: { data: WeddingData }) {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 50%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 80, damping: 20 });
  return (
    <ol ref={ref} className="relative max-w-sm mx-auto pl-8 space-y-8">
      <span className="absolute left-2 top-1 bottom-1 w-px opacity-25" style={{ background: gold }} />
      <motion.span className="absolute left-2 top-1 bottom-1 w-px origin-top" style={{ background: gold, scaleY: fill }} />
      {data.program.map((p, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[29px] top-1.5 w-3 h-3 rotate-45" style={{ border: "1px solid var(--inv-accent)", ...paper }} />
          <div className="text-xs tracking-[0.3em]" style={{ color: gold }}>{p.time}</div>
          <div className="text-2xl" style={script}>{p.title}</div>
          {p.description && <p className="opacity-75">{p.description}</p>}
        </li>
      ))}
    </ol>
  );
}

const btn = "inline-flex items-center justify-center gap-2 min-h-11 px-7 rounded-full text-xs uppercase tracking-[0.3em]";

/* ---------- Template ---------- */
export default function RoyalElegance({ data, preview, demo, introReady }: TemplateProps) {
  const reduce = useReducedMotion();
  const [glitter, setGlitter] = useState(false);
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [gifts, setGifts] = useState<{ label: string } | null>(null);
  const shown = data.sections_enabled || {};

  // Golden glitter once the shared intro envelope has opened.
  useEffect(() => {
    if (preview || reduce || introReady === false) return;
    setGlitter(true);
    const t = setTimeout(() => setGlitter(false), 2600);
    return () => clearTimeout(t);
  }, [introReady, preview, reduce]);

  // Gifts: same visibility/name source as Lovus (cagnotte via giftVisible/giftSectionLabel).
  useEffect(() => {
    if (!data.wedding_id || preview || demo) return;
    let off = false;
    (async () => {
      const [{ data: cgRows }, { data: giRows }] = await Promise.all([
        supabase.rpc("get_public_cagnotte", { _wedding_id: data.wedding_id }),
        supabase.rpc("get_public_gifts", { _wedding_id: data.wedding_id }),
      ]);
      if (off) return;
      const count = Array.isArray(giRows) ? giRows.length : 0;
      const cg = Array.isArray(cgRows) ? cgRows[0] ?? null : cgRows;
      const pay = (cg as any)?.payment_url && /^https?:\/\//i.test((cg as any).payment_url) ? (cg as any).payment_url : "";
      setGifts(giftVisible(cg, "invitation") && (pay || (cg as any)?.iban || count > 0) ? { label: giftSectionLabel(cg) } : null);
    })().catch(() => {});
    return () => { off = true; };
  }, [data.wedding_id, preview, demo]);

  return (
    <div className="min-h-screen relative overflow-x-hidden" style={{ ...paper, color: ink, fontFamily: "var(--inv-body)", fontSize: 17 }}>
      {glitter && <div className="fixed inset-0 z-[55] pointer-events-none"><Glitter /></div>}

      <Hero data={data} />

      {data.wedding_date && <Section kicker="Le grand jour" title="Plus que…"><Countdown data={data} /></Section>}

      {(data.invitation_message || data.quote || data.dress_code) && (
        <Section kicker="Invitation" title="Avec joie">
          <div className="text-center space-y-5 max-w-md mx-auto">
            {data.invitation_message && <p className="text-lg leading-relaxed whitespace-pre-wrap">{data.invitation_message}</p>}
            {data.quote && <blockquote className="italic opacity-80 px-4">« {data.quote} »</blockquote>}
            {data.dress_code && <p className="text-sm tracking-[0.2em] uppercase"><span style={{ color: gold }}>Dress code</span> · {data.dress_code}</p>}
          </div>
        </Section>
      )}

      {shown.program !== false && data.program.length > 0 && <Section kicker="Programme" title="Le déroulé"><Timeline data={data} /></Section>}

      {(data.ceremony || data.reception) && (
        <Section kicker="Lieux" title="Où nous retrouver">
          <div className="grid gap-4 sm:grid-cols-2">
            {([["Cérémonie", data.ceremony, Church], ["Réception", data.reception, Wine]] as const).map(([label, v, Icon]) => v && (
              <div key={label} className="text-center p-6" style={{ ...paper, border: "1px solid var(--inv-accent)" }}>
                <Icon className="w-6 h-6 mx-auto" style={{ color: gold }} />
                <div className="text-[10px] uppercase tracking-[0.35em] mt-2" style={{ color: gold }}>{label}</div>
                <div className="text-2xl mt-1 break-words" style={script}>{v.name}</div>
                {v.address && <p className="opacity-75">{v.address}</p>}
                {v.time && <p className="mt-1 tracking-[0.2em]">{v.time}</p>}
                {v.maps_url && (
                  <a href={v.maps_url} target="_blank" rel="noreferrer" className={`mt-4 ${btn}`} style={{ background: gold, color: "var(--inv-on-accent)" }}>
                    <MapPin className="w-4 h-4" /> Itinéraire
                  </a>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {shown.gallery !== false && data.photos.gallery.length > 0 && (
        <Section kicker="Galerie" title="Nos instants">
          <div className="grid grid-cols-2 gap-3">
            {data.photos.gallery.map((src, i) => (
              <div key={i} className="p-2 bg-[color-mix(in_srgb,var(--inv-secondary)_70%,white)] shadow-sm overflow-hidden" style={{ border: "1px solid var(--inv-accent)" }}>
                <div className="overflow-hidden">
                  <motion.img src={src} alt="" loading="lazy" decoding="async" className="w-full aspect-[4/5] object-cover" whileHover={{ scale: 1.06 }} whileTap={{ scale: 1.06 }} transition={{ duration: 0.6 }} />
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {shown.donation !== false && (gifts || preview) && (
        <Section kicker="Cadeaux" title={gifts?.label || "Cadeaux & dons"}>
          <div className="text-center">
            <Gift className="w-7 h-7 mx-auto mb-4" strokeWidth={1.3} style={{ color: gold }} />
            <a href={`/${data.slug}/cadeaux`} className={btn} style={{ background: gold, color: "var(--inv-on-accent)" }}>{gifts?.label || "Cadeaux & dons"}</a>
          </div>
        </Section>
      )}

      <Section kicker="RSVP" title="Serez-vous des nôtres ?">
        <div className="text-center space-y-5">
          {data.rsvp_deadline && <p className="opacity-75">Merci de nous répondre avant le {formatWeddingDate({ ...data, wedding_date: data.rsvp_deadline }, "d MMMM yyyy")}</p>}
          <button type="button" onClick={() => setRsvpOpen(true)} className={btn} style={{ background: gold, color: "var(--inv-on-accent)" }}>Répondre à l'invitation</button>
        </div>
      </Section>

      <footer className="px-5 py-14 text-center space-y-5" style={{ background: ink, color: "var(--inv-on-primary)" }}>
        <div className="w-20 mx-auto"><WaxSeal className="w-full h-auto" /></div>
        <p className="text-4xl break-words" style={script}>{data.bride_name} & {data.groom_name}</p>
        {data.wedding_date && <p className="text-xs tracking-[0.35em]">{formatWeddingDate(data).toUpperCase()}</p>}
        <CalendarButton data={data} />
      </footer>

      {!preview && <MusicToggle url={data.music_url} autoplay={data.music_autoplay} />}

      {/* RSVP: same standard form as Lovus (RsvpPage embedded), demo form in previews */}
      <AnimatePresence>
        {rsvpOpen && (
          <motion.div key="rsvp" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] overflow-y-auto" style={paper}>
            <button type="button" aria-label="Fermer" onClick={() => setRsvpOpen(false)} className="fixed top-5 right-5 z-10 p-2" style={{ color: ink }}><X className="w-7 h-7" strokeWidth={1.2} /></button>
            <div className="relative max-w-[760px] mx-auto px-5 py-20">
              <div className="text-center mb-8">
                <div className="text-[10px] uppercase tracking-[0.45em]" style={{ color: gold }}>RSVP</div>
                <h2 className="text-4xl mt-1" style={script}>Serez-vous des nôtres ?</h2>
              </div>
              {preview || demo || !data.wedding_id
                ? <RsvpForm data={data} preview renderDone={() => (
                    <div className="relative flex flex-col items-center py-6">
                      {!reduce && <Glitter burst count={24} />}
                      <div className="w-24"><WaxSeal className="w-full h-auto" /></div>
                      <p className="mt-4 italic">Votre réponse est bien enregistrée.</p>
                    </div>
                  )} />
                : <RsvpPage embedSlug={data.slug} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
