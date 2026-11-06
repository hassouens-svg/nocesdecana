import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { MapPin, Church, Wine } from "lucide-react";
import type { TemplateProps, WeddingData } from "../types";
import { CalendarButton, formatWeddingDate, MusicToggle, Reveal, RsvpForm } from "../sections";
import { msUntil } from "../ics";

/* Royal Élégance — ivory envelope sealed with golden wax.
   Colours: --inv-secondary = ivory paper, --inv-accent = gold, --inv-primary = deep brown ink. */

const NOISE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.23 0 0 0 0 0.18 0 0 0 0 0.16 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

const paper = { backgroundColor: "var(--inv-secondary)", backgroundImage: NOISE };
const gold = "var(--inv-accent)";
const ink = "var(--inv-primary)";
const script = { fontFamily: "var(--inv-heading)" };

const initials = (d: WeddingData) => `${(d.bride_name || "?")[0]}${(d.groom_name || "?")[0]}`.toUpperCase();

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
          style={{ width: b.s, height: b.s, background: gold, boxShadow: `0 0 6px ${"var(--inv-accent)"}`,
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

/* ---------- Wax seal ---------- */
function WaxSeal({ text, size = 84, split = false }: { text: string; size?: number; split?: boolean }) {
  const half = (side: "l" | "r") => (
    <motion.div
      className="absolute inset-0 rounded-full flex items-center justify-center"
      style={{
        background: "radial-gradient(circle at 35% 30%, #F3DFA6 0%, var(--inv-accent) 45%, #8A6A2C 100%)",
        boxShadow: "inset -3px -4px 8px rgba(0,0,0,.35), inset 3px 3px 6px rgba(255,255,255,.35), 0 6px 14px rgba(59,47,42,.35)",
        clipPath: side === "l" ? "polygon(0 0, 54% 0, 46% 50%, 55% 100%, 0 100%)" : "polygon(54% 0, 100% 0, 100% 100%, 55% 100%, 46% 50%)",
      }}
      animate={split ? { x: side === "l" ? -14 : 14, rotate: side === "l" ? -12 : 12, opacity: 0 } : { x: 0, rotate: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: "easeIn" }}
    >
      <span className="select-none" style={{ ...script, fontSize: size * 0.36, color: "#5A4318", textShadow: "1px 1px 0 rgba(255,255,255,.35), -1px -1px 0 rgba(0,0,0,.25)" }}>{text}</span>
    </motion.div>
  );
  return (
    <div className="relative" style={{ width: size, height: size }}>
      {half("l")}{half("r")}
    </div>
  );
}

/* ---------- Opening envelope ---------- */
type Phase = "closed" | "seal" | "flap" | "card" | "leave" | "done";

function Envelope({ data, onDone }: { data: WeddingData; onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>("closed");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const open = () => {
    if (phase !== "closed") return;
    try { navigator.vibrate?.(30); } catch { /* not supported */ }
    const steps: [Phase, number][] = [["seal", 0], ["flap", 400], ["card", 1150], ["leave", 2000], ["done", 2700]];
    steps.forEach(([p, t]) => timers.current.push(window.setTimeout(() => (p === "done" ? onDone() : setPhase(p)), t)));
  };
  const skip = () => { timers.current.forEach(clearTimeout); onDone(); };
  const after = (p: Phase) => ["closed", "seal", "flap", "card", "leave"].indexOf(phase) >= ["closed", "seal", "flap", "card", "leave"].indexOf(p);

  return (
    <motion.div className="fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden" style={paper}
      exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
      <button onClick={skip} className="absolute top-4 right-4 text-xs uppercase tracking-[0.3em] opacity-60 min-h-11 px-3" style={{ color: ink }}>Passer</button>

      <motion.div className="relative" style={{ width: "min(85vw, 420px)", aspectRatio: "4 / 3", perspective: 1000 }}
        animate={after("leave") ? { y: "70vh", opacity: 0 } : { y: 0, opacity: 1 }} transition={{ duration: 0.7, ease: "easeIn" }}>
        {/* back of envelope */}
        <div className="absolute inset-0 rounded-md" style={{ background: "color-mix(in srgb, var(--inv-secondary) 82%, var(--inv-accent))", boxShadow: "0 18px 40px -18px rgba(59,47,42,.45)" }} />

        {/* card sliding up */}
        <motion.div className="absolute left-[6%] right-[6%] top-[6%] bottom-[8%] rounded-sm flex flex-col items-center justify-center text-center px-4"
          style={{ ...paper, border: "1px solid var(--inv-accent)", color: ink, zIndex: after("card") ? 3 : 1 }}
          animate={after("card") ? { y: "-62%" } : { y: 0 }} transition={{ duration: 0.9, ease: "easeOut" }}>
          <div className="text-[9px] uppercase tracking-[0.4em]" style={{ color: gold }}>Invitation</div>
          <div className="text-3xl leading-tight mt-1" style={script}>{data.bride_name} & {data.groom_name}</div>
        </motion.div>

        {/* front pocket */}
        <div className="absolute inset-0 rounded-md" style={{ zIndex: 2, background: "color-mix(in srgb, var(--inv-secondary) 90%, var(--inv-accent))",
          clipPath: "polygon(0 0, 50% 52%, 100% 0, 100% 100%, 0 100%)" }}>
          <div className="absolute bottom-[12%] inset-x-0 text-center" style={{ ...script, color: ink, fontSize: "clamp(20px, 6vw, 28px)" }}>
            {data.guest_name ? `Cher·e ${data.guest_name}` : "Pour vous"}
          </div>
        </div>

        {/* flap */}
        <motion.div className="absolute inset-x-0 top-0 h-[56%] origin-top" style={{ zIndex: after("card") ? 0 : 4, transformStyle: "preserve-3d" }}
          animate={after("flap") ? { rotateX: 180 } : { rotateX: 0 }} transition={{ duration: 0.8, ease: "easeInOut" }}>
          <div className="absolute inset-0" style={{ background: "color-mix(in srgb, var(--inv-secondary) 78%, var(--inv-accent))",
            clipPath: "polygon(0 0, 100% 0, 50% 100%)", filter: "drop-shadow(0 2px 2px rgba(0,0,0,.15))" }} />
        </motion.div>

        {/* seal */}
        {(phase === "closed" || phase === "seal") && <button onClick={open} aria-label="Ouvrir l'invitation" className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2" style={{ zIndex: 5 }}
          disabled={phase !== "closed"}>
          <motion.div className="rounded-full" animate={phase === "closed" ? { scale: [1, 1.05, 1], boxShadow: ["0 0 0 0 rgba(201,164,92,0)", "0 0 28px 8px rgba(201,164,92,.45)", "0 0 0 0 rgba(201,164,92,0)"] } : { scale: 1, boxShadow: "0 0 0 0 rgba(201,164,92,0)" }}
            transition={phase === "closed" ? { duration: 2, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }}>
            <WaxSeal text={initials(data)} split={phase !== "closed"} />
          </motion.div>
        </button>}
      </motion.div>

      <motion.p className="mt-10 text-sm italic opacity-70" style={{ color: ink }} animate={{ opacity: phase === "closed" ? 0.7 : 0 }}>
        Touchez le sceau pour ouvrir
      </motion.p>
    </motion.div>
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
      <h1 className="leading-[1.05]" style={{ ...script, fontSize: "clamp(56px, 17vw, 120px)" }}>
        <TextGenerate text={data.bride_name} />
      </h1>
      <svg viewBox="0 0 220 24" className="w-52 my-2" fill="none" aria-hidden>
        <motion.path d="M2 12 H92 M128 12 H218" stroke="var(--inv-accent)" strokeWidth="1" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, delay: 0.5 }} />
        <motion.path d="M110 3 L118 12 L110 21 L102 12 Z" stroke="var(--inv-accent)" strokeWidth="1" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, delay: 1.2 }} />
      </svg>
      <h1 className="leading-[1.05]" style={{ ...script, fontSize: "clamp(56px, 17vw, 120px)" }}>
        <TextGenerate text={data.groom_name} delay={0.6} />
      </h1>
      <motion.p className="mt-8 text-sm tracking-[0.35em]" style={{ fontVariant: "small-caps" }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4 }}>
        {formatWeddingDate(data).toUpperCase()}
      </motion.p>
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

/* ---------- Template ---------- */
export default function RoyalElegance({ data, preview, demo }: TemplateProps) {
  const reduce = useReducedMotion();
  const [opened, setOpened] = useState(!!preview || !!reduce);
  const [glitter, setGlitter] = useState(false);

  useEffect(() => {
    if (!glitter) return;
    const t = setTimeout(() => setGlitter(false), 2600);
    return () => clearTimeout(t);
  }, [glitter]);

  const finishOpening = () => { setOpened(true); if (!reduce) setGlitter(true); };

  return (
    <div className="min-h-screen relative" style={{ ...paper, color: ink, fontFamily: "var(--inv-body)", fontSize: 17 }}>
      <AnimatePresence>{!opened && <Envelope key="env" data={data} onDone={finishOpening} />}</AnimatePresence>
      {glitter && <div className="fixed inset-0 z-[55] pointer-events-none"><Glitter /></div>}

      {opened && (
        <>
          <Hero data={data} />

          <Section kicker="Le grand jour" title="Plus que…"><Countdown data={data} /></Section>

          <Section kicker="Invitation" title="Avec joie">
            <div className="text-center space-y-5 max-w-md mx-auto">
              <p className="text-lg leading-relaxed whitespace-pre-wrap">{data.invitation_message}</p>
              {data.quote && <blockquote className="italic opacity-80 px-4">« {data.quote} »</blockquote>}
              {data.dress_code && <p className="text-sm tracking-[0.2em] uppercase"><span style={{ color: gold }}>Dress code</span> · {data.dress_code}</p>}
            </div>
          </Section>

          {data.program.length > 0 && <Section kicker="Programme" title="Le déroulé"><Timeline data={data} /></Section>}

          {(data.ceremony || data.reception) && (
            <Section kicker="Lieux" title="Où nous retrouver">
              <div className="grid gap-4 sm:grid-cols-2">
                {([["Cérémonie", data.ceremony, Church], ["Réception", data.reception, Wine]] as const).map(([label, v, Icon]) => v && (
                  <div key={label} className="text-center p-6" style={{ ...paper, border: "1px solid var(--inv-accent)" }}>
                    <Icon className="w-6 h-6 mx-auto" style={{ color: gold }} />
                    <div className="text-[10px] uppercase tracking-[0.35em] mt-2" style={{ color: gold }}>{label}</div>
                    <div className="text-2xl mt-1" style={script}>{v.name}</div>
                    {v.address && <p className="opacity-75">{v.address}</p>}
                    {v.time && <p className="mt-1 tracking-[0.2em]">{v.time}</p>}
                    <a href={v.maps_url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 min-h-11 px-6 rounded-full text-xs uppercase tracking-[0.3em]"
                      style={{ background: gold, color: "var(--inv-on-accent)" }}>
                      <MapPin className="w-4 h-4" /> Itinéraire
                    </a>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {data.photos.gallery.length > 0 && (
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

          <Section kicker="RSVP" title="Serez-vous des nôtres ?">
            <div className="p-5" style={{ ...paper, border: "1px solid var(--inv-accent)" }}>
              <RsvpForm data={data} preview={preview || demo} renderDone={() => (
                <div className="relative flex flex-col items-center py-6">
                  {!reduce && <Glitter burst count={24} />}
                  <motion.div initial={{ scale: 0.3, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 14 }}>
                    <WaxSeal text="Merci !" size={110} />
                  </motion.div>
                  <p className="mt-4 italic">Votre réponse est bien enregistrée.</p>
                </div>
              )} />
            </div>
          </Section>

          <footer className="px-5 py-14 text-center space-y-5" style={{ background: ink, color: "var(--inv-on-primary)" }}>
            <p className="text-4xl" style={script}>{data.bride_name} & {data.groom_name}</p>
            <p className="text-xs tracking-[0.35em]">{formatWeddingDate(data).toUpperCase()}</p>
            <CalendarButton data={data} />
          </footer>
        </>
      )}

      {!preview && <MusicToggle url={data.music_url} />}
    </div>
  );
}
