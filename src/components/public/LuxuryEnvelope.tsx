import { useEffect, useRef, useState, type ReactNode } from "react";
import { WaxSeal } from "@/components/public/WaxSeal";
import sceneImg from "@/assets/envelope-scene.webp";
import branchImg from "@/assets/gold-branch.webp";
import { FitPhoto } from "@/components/public/FitPhoto";
import { envelopeReveal, splitAmpersand, type EnvelopeReveal } from "@/lib/envelope";
export { envelopeInitials, envelopeNames } from "@/lib/envelope";

/* ------------------------------------------------------------------ */
/*  Luxury wedding envelope — modelled on the client's two references  */
/*  (deep colour + gold foil + crown + ribbon, or ivory + gold corner   */
/*  branches). Opens slowly: seal lifts, flap swings, card rises.      */
/* ------------------------------------------------------------------ */

const GOLD = "linear-gradient(135deg,#7a5a1e 0%,#d9b866 20%,#fff1b8 36%,#c8993f 52%,#8c6420 70%,#e8c874 88%,#b8892f 100%)";

function hexToRgb(hex: string): [number, number, number] {
  let h = (hex || "").replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [15, 81, 50];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Mix a hex colour with black (amt<0) or white (amt>0). */
export function shade(hex: string, amt: number) {
  const [r, g, b] = hexToRgb(hex);
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  const m = (c: number) => Math.round(c + (t - c) * p).toString(16).padStart(2, "0");
  return `#${m(r)}${m(g)}${m(b)}`;
}
export function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
export function isDarkColor(hex: string) {
  return luminance(hex) < 0.6;
}
/** Paper tone actually used for the envelope: deep colours get the rich,
 *  slightly darker "bottle" tone of the reference, light ones turn ivory. */
export function envelopeTone(hex: string) {
  const l = luminance(hex);
  if (l < 0.6) return l > 0.2 ? shade(hex, -0.3) : hex;
  return shade(hex, 0.55);
}

/** Timeline (ms) of the slow opening. */
export const ENVELOPE_TIMELINE = { seal: 1000, flapStart: 700, flap: 3000, cardStart: 3300, card: 2100, done: 5700 };

const NOISE = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;

function GoldText({ children, dark, className = "", style }: { children: ReactNode; dark: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <span className={className}
      style={{
        backgroundImage: GOLD, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
        filter: dark
          ? "drop-shadow(0 1px 0 rgba(0,0,0,.55)) drop-shadow(0 0 6px rgba(255,220,140,.18))"
          : "drop-shadow(0 1px 0 rgba(255,255,255,.8)) drop-shadow(0 1px 1px rgba(90,60,10,.35))",
        ...style,
      }}>{children}</span>
  );
}

function GoldDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#7a5a1e" /><stop offset=".22" stopColor="#d9b866" />
        <stop offset=".38" stopColor="#fff1b8" /><stop offset=".55" stopColor="#c8993f" />
        <stop offset=".75" stopColor="#8c6420" /><stop offset="1" stopColor="#e8c874" />
      </linearGradient>
    </defs>
  );
}

function Crown({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 64 40" className={className} style={style} aria-hidden>
      <GoldDefs id="crownGold" />
      <g fill="url(#crownGold)" stroke="#6d4f17" strokeWidth=".6">
        <path d="M6 14 L18 26 L32 6 L46 26 L58 14 L54 32 L10 32 Z" />
        <rect x="9" y="33" width="46" height="4" rx="1.2" />
        <circle cx="6" cy="12" r="3" /><circle cx="32" cy="5" r="3.4" /><circle cx="58" cy="12" r="3" />
        <circle cx="19" cy="22" r="1.6" /><circle cx="45" cy="22" r="1.6" />
      </g>
    </svg>
  );
}

function HeartFlourish({ className, style, wide }: { className?: string; style?: React.CSSProperties; wide?: boolean }) {
  return (
    <svg viewBox="0 0 300 40" className={className} style={style} aria-hidden>
      <GoldDefs id={wide ? "hfGoldW" : "hfGold"} />
      <g fill="none" stroke={`url(#${wide ? "hfGoldW" : "hfGold"})`} strokeWidth="2.2" strokeLinecap="round">
        {wide ? (
          <>
            <path d="M6 30 C60 30 90 22 128 26" />
            <path d="M172 26 C210 22 240 30 294 30" />
          </>
        ) : (
          <>
            <path d="M4 34 C50 34 92 30 128 24 C134 23 138 26 140 28" />
            <path d="M160 28 C162 26 166 23 172 24 C208 30 250 34 296 34 C285 30 286 24 292 22" />
          </>
        )}
        <path d="M150 34 C138 24 132 16 138 10 C143 5 149 9 150 14 C151 9 157 5 162 10 C168 16 162 24 150 34 Z" />
      </g>
    </svg>
  );
}

/** Writes the text exactly as the couple typed it (spaces kept), with an elegant "&". */
function Monogram({ text, spaced }: { text: string; spaced?: boolean }) {
  const parts = splitAmpersand(text);
  if (!parts) return <span className="whitespace-pre-wrap">{text}</span>;
  const [left, right] = parts;
  const typedSpaces = /\s$/.test(left) || /^\s/.test(right);
  return (
    <span className="whitespace-pre-wrap">
      {left}
      <span style={{ fontFamily: "'Playfair Display', serif", fontStyle: "italic", fontSize: spaced ? "0.7em" : "0.55em", margin: typedSpaces ? "0 .08em" : spaced ? "0 .3em" : "0 .12em", verticalAlign: ".12em" }}>&amp;</span>
      {right}
    </span>
  );
}

/** Card that rises from the envelope: the couple's photo/card filling it, or the "Save the Date" paper.
 *  `k` scales the text when the card is its own size container (morph clone). */
function CardFace({ image, paper, names, date, k = 1 }: { image?: string | null; paper: string; names: string; date?: string; k?: number }) {
  if (image) {
    return (
      <div className="absolute inset-0 overflow-hidden rounded-[inherit]" style={{ background: paper }}>
        <FitPhoto src={image} mode="auto" blur={24} eager />
        <div className="absolute inset-[2.5%] border pointer-events-none" style={{ borderColor: "#f3dfa8aa" }} />
      </div>
    );
  }
  const u = (n: number) => `${n * k}cqw`;
  return (
    <div className="absolute inset-0" style={{ background: paper }}>
      <div className="absolute inset-[3%] border" style={{ borderColor: "#c9a24f88" }} />
      <div className="absolute inset-[4.2%] border" style={{ borderColor: "#c9a24f44" }} />
      <div className="relative h-[60%] flex flex-col items-center justify-center text-center px-[6%] pt-[3%]">
        <div className="uppercase" style={{ fontSize: u(1.25), letterSpacing: ".45em", color: "#9a7a3a" }}>Save the Date</div>
        <div style={{ fontFamily: "'Pinyon Script', cursive", fontSize: u(6.2), lineHeight: 1.15, color: "#8a6a2a" }}><Monogram text={names} spaced /></div>
        <div className="h-px w-[12%]" style={{ background: "#c9a24f", margin: `${u(1.2)} 0` }} />
        {date && <div className="uppercase capitalize" style={{ fontSize: u(1.35), letterSpacing: ".3em", color: "#6b5428" }}>{date}</div>}
      </div>
    </div>
  );
}

export interface LuxuryEnvelopeProps {
  /** Envelope paper colour (follows the wedding palette). */
  color: string;
  /** Inner card colour. */
  paper?: string;
  initials: string;
  names: string;
  date?: string;
  message?: string | null;
  /** Small line shown above the envelope. */
  eyebrow?: string;
  /** Called once the opening animation is finished. */
  onOpened?: () => void;
  /** Fade the whole scene out before calling onOpened (site intro). */
  fadeOut?: boolean;
  /** Content rendered under the envelope once it is open. */
  after?: ReactNode;
  /** Called when the opening starts (e.g. to start music). */
  onOpenStart?: () => void;
  /** Photo or designed card shown on the card that rises (fills the card format automatically). */
  cardImage?: string | null;
  /** How the site appears once the envelope is open (with fadeOut). */
  reveal?: EnvelopeReveal | string | null;
}

/** Readable ink for text written on the envelope: light gold on deep colours, deep gold on light paper. */
export function envelopeVerseColor(hex: string) {
  return isDarkColor(hex) ? "#F1DB9C" : "#7A5A1E";
}

export function LuxuryEnvelope({ color, paper = "#FFFDF8", initials, names, date, message, eyebrow = "Une invitation pour vous", onOpened, fadeOut, after, onOpenStart, cardImage, reveal: revealProp }: LuxuryEnvelopeProps) {
  const [phase, setPhase] = useState<"idle" | "opening" | "open" | "leaving">("idle");
  const [flapOpen, setFlapOpen] = useState(false);
  const [cardUp, setCardUp] = useState(false);
  const [morph, setMorph] = useState<{ rect: DOMRect; full: boolean; gone: boolean } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const reveal = envelopeReveal(revealProp);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // The site may already be rendered underneath: keep it from scrolling while the envelope is shown.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const dark = isDarkColor(color);
  const T = ENVELOPE_TIMELINE;
  const ink = "#4a3a22";

  const open = () => {
    if (phase !== "idle") return;
    setPhase("opening");
    onOpenStart?.();
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    at(T.flapStart, () => setFlapOpen(true));
    at(T.cardStart, () => setCardUp(true));
    at(T.done, () => {
      if (!fadeOut) { setPhase("open"); onOpened?.(); return; }
      const R = REVEAL_TIMING[reveal];
      if (reveal === "morph" && cardRef.current) {
        // The card grows to fill the screen, then melts into the site.
        setMorph({ rect: cardRef.current.getBoundingClientRect(), full: false, gone: false });
        requestAnimationFrame(() => requestAnimationFrame(() => setMorph((m) => m && { ...m, full: true })));
        at(R.melt, () => setMorph((m) => m && { ...m, gone: true }));
      }
      setPhase("leaving");
      at(R.total, () => onOpened?.());
    });
  };

  const sealGone = phase !== "idle";
  const base = envelopeTone(color);
  const body = base;
  const bodyLight = shade(base, dark ? 0.12 : 0.45);
  const bodyDark = shade(base, dark ? -0.3 : -0.07);
  const lining = shade(base, dark ? -0.45 : -0.12);
  const verseColor = envelopeVerseColor(color);

  const leaving = phase === "leaving";
  const R = REVEAL_TIMING[reveal];
  const sceneStyle: React.CSSProperties = !leaving ? {} : reveal === "fusion"
    ? { opacity: 0, transform: "scale(1.08)", filter: "blur(14px)", transition: "opacity 1400ms ease, transform 1400ms cubic-bezier(.3,.1,.3,1), filter 1400ms ease" }
    : { opacity: 0, transition: `opacity ${reveal === "morph" ? 900 : 900}ms ease` };
  // Soft blur laid over the site, which clears progressively ("fusion" / "morph").
  const blurVeil = fadeOut && reveal !== "fade";

  return (
    <div className="fixed inset-0 z-[60] overflow-hidden notranslate" translate="no"
      style={{ pointerEvents: leaving ? "none" : undefined }}>
      {blurVeil && (
        <div aria-hidden className="absolute inset-0"
          style={{
            backdropFilter: "blur(18px) saturate(1.15)", WebkitBackdropFilter: "blur(18px) saturate(1.15)",
            background: "rgba(255,248,232,.18)",
            opacity: leaving && (reveal === "fusion" || morph?.gone) ? 0 : 1,
            transition: `opacity ${R.veil}ms ease ${reveal === "fusion" ? 500 : 0}ms`,
          }} />
      )}
      <div className="absolute inset-0" style={sceneStyle}>
      {/* Scene */}
      <img src={sceneImg} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(255,248,235,0) 35%, rgba(60,40,15,.28) 100%)" }} />

      <div className="relative h-full w-full overflow-y-auto">
        <div className="min-h-full flex flex-col items-center justify-center px-4 py-8">
          <div className="text-[11px] md:text-xs uppercase tracking-[0.5em] mb-5 md:mb-8 font-medium transition-opacity duration-700 animate-[fadeUp_1s_ease-out]"
            style={{ color: ink, opacity: cardUp ? 0 : 0.85 }}>
            {eyebrow}
          </div>

          {/* Envelope */}
          <div className="relative animate-[fadeUp_1.1s_ease-out]"
            style={{ width: "max(280px, min(92vw, 820px, calc((100svh - 330px) * 1.5)))", transition: `transform ${T.card}ms cubic-bezier(.45,.05,.25,1)`, transform: cardUp ? "translateY(26%)" : "none" }}>
            <button type="button" onClick={open} disabled={phase !== "idle"}
              aria-label="Ouvrir l'enveloppe et découvrir l'invitation"
              className="group relative block w-full aspect-[16/10] select-none cursor-pointer disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-4 rounded-md"
              style={{ containerType: "inline-size" }}>
              {/* Ground shadow */}
              <div className="absolute left-[4%] right-[4%] -bottom-[3%] h-[10%] rounded-[50%] blur-2xl" style={{ background: "rgba(40,25,5,.55)" }} />

              {/* Back / lining (visible inside the V when open) */}
              <div className="absolute inset-0 rounded-[6px]" style={{ background: `linear-gradient(180deg, ${lining}, ${shade(base, dark ? -0.3 : -0.05)})` }} />

              {/* Inner card */}
              <div ref={cardRef} className="absolute left-[6%] right-[6%] top-[4%] h-[90%] rounded-[3px] z-10 overflow-hidden"
                style={{
                  background: paper,
                  boxShadow: "0 10px 30px -8px rgba(0,0,0,.45)",
                  transition: `transform ${T.card}ms cubic-bezier(.45,.05,.25,1)`,
                  transform: cardUp ? "translateY(-62%)" : "translateY(0)",
                }}>
                <CardFace image={cardImage} paper={paper} names={names} date={date} />
              </div>

              {/* Front pocket (side + bottom flaps) */}
              <svg className="absolute inset-0 w-full h-full z-20 pointer-events-none" viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden>
                <GoldDefs id="pocketGold" />
                <defs>
                  <linearGradient id="pocketFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={bodyLight} /><stop offset=".55" stopColor={body} /><stop offset="1" stopColor={bodyDark} />
                  </linearGradient>
                  <linearGradient id="sideShade" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#000" stopOpacity={dark ? 0.22 : 0.06} />
                    <stop offset=".45" stopColor="#000" stopOpacity="0" />
                    <stop offset=".55" stopColor="#000" stopOpacity="0" />
                    <stop offset="1" stopColor="#000" stopOpacity={dark ? 0.22 : 0.06} />
                  </linearGradient>
                </defs>
                <path d="M0 1.5 L80 58 L160 1.5 L160 98.5 Q160 100 158.5 100 L1.5 100 Q0 100 0 98.5 Z" fill="url(#pocketFill)" />
                <path d="M0 1.5 L80 58 L160 1.5 L160 98.5 Q160 100 158.5 100 L1.5 100 Q0 100 0 98.5 Z" fill="url(#sideShade)" />
                {/* bottom flap seams */}
                <path d="M1 99 L66 55" stroke="url(#pocketGold)" strokeWidth=".45" fill="none" />
                <path d="M159 99 L94 55" stroke="url(#pocketGold)" strokeWidth=".45" fill="none" />
                {/* subtle bottom flap shading */}
                <path d="M1 99 L66 55 L94 55 L159 99 Z" fill="#fff" opacity={dark ? 0.035 : 0.12} />
                {!dark && <path d="M0.6 4 L0.6 98.6 Q0.6 99.4 1.4 99.4 L4 99.4" stroke="url(#pocketGold)" strokeWidth=".9" fill="none" />}
              </svg>
              <div className="absolute inset-0 z-20 pointer-events-none rounded-[6px] mix-blend-multiply opacity-[.18]" style={{ backgroundImage: NOISE }} />

              {/* Verse / message written on the lower part of the envelope */}
              {message && (
                <div className="absolute z-[25] pointer-events-none left-1/2 -translate-x-1/2 bottom-[6%] text-center"
                  style={{ width: dark ? "62%" : "52%", transition: `opacity ${T.seal}ms ease`, opacity: flapOpen ? 0 : 1 }}>
                  <p className="italic whitespace-pre-line break-words"
                    style={{
                      fontFamily: "'Cormorant Garamond', serif",
                      fontWeight: 600,
                      fontSize: "2.5cqw",
                      lineHeight: 1.3,
                      letterSpacing: ".01em",
                      color: verseColor,
                      textShadow: dark ? "0 1px 2px rgba(0,0,0,.55)" : "0 1px 0 rgba(255,255,255,.7)",
                      display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden",
                    }}>
                    {message}
                  </p>
                </div>
              )}

              {/* Ivory reference: gold branch in the bottom-right corner */}
              {!dark && (
                <img src={branchImg} alt="" aria-hidden className="absolute z-20 pointer-events-none right-[2.5%] bottom-[3%] w-[22%]"
                  style={{ transform: "scaleX(-1) rotate(-8deg)", filter: "drop-shadow(0 1px 0 rgba(255,255,255,.7)) drop-shadow(0 1px 1px rgba(80,50,0,.35))" }} />
              )}

              {/* Top flap — swings open slowly around its top edge */}
              <div className="absolute inset-x-0 top-0 h-[59%] origin-top"
                style={{
                  zIndex: flapOpen ? 5 : 30,
                  transformStyle: "preserve-3d",
                  transform: `perspective(1400px) rotateX(${flapOpen ? 178 : 0}deg)`,
                  transition: `transform ${T.flap}ms cubic-bezier(.65,0,.35,1), z-index 0s linear ${flapOpen ? T.flap * 0.45 : 0}ms`,
                }}>
                {/* front face */}
                <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
                  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 160 59" preserveAspectRatio="none" aria-hidden
                    style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }}>
                    <GoldDefs id="flapGold" />
                    <defs>
                      <linearGradient id="flapFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor={bodyLight} /><stop offset="1" stopColor={body} />
                      </linearGradient>
                      <linearGradient id="flapSheen" x1="0" y1="0" x2="1" y2="1">
                        <stop offset=".35" stopColor="#fff" stopOpacity="0" />
                        <stop offset=".5" stopColor="#fff" stopOpacity={dark ? 0.07 : 0.25} />
                        <stop offset=".65" stopColor="#fff" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d="M2 0 L158 0 Q160 0 159.4 1.6 L84.5 55.4 Q80 58.6 75.5 55.4 L0.6 1.6 Q0 0 2 0 Z" fill="url(#flapFill)" />
                    <path d="M2 0 L158 0 Q160 0 159.4 1.6 L84.5 55.4 Q80 58.6 75.5 55.4 L0.6 1.6 Q0 0 2 0 Z" fill="url(#flapSheen)" />
                    <path d="M0.9 1.8 L75.5 55 Q80 58.2 84.5 55 L159.1 1.8" stroke="url(#flapGold)" strokeWidth={dark ? 1.1 : 1.3} fill="none" strokeLinejoin="round" />
                  </svg>
                  <div className="absolute inset-0 mix-blend-multiply opacity-[.18]" style={{ backgroundImage: NOISE, clipPath: "polygon(0 0,100% 0,50% 98%)" }} />

                  {/* Foil decoration */}
                  {dark ? (
                    <>
                      <Crown className="absolute left-1/2 -translate-x-1/2 top-[6%] w-[6.2%] h-auto" style={{ filter: "drop-shadow(0 1px 0 rgba(0,0,0,.5))" }} />
                      <img src={branchImg} alt="" aria-hidden className="absolute left-[20%] top-[12%] w-[17%]"
                        style={{ transform: "scaleX(-1) rotate(38deg)", filter: "drop-shadow(0 1px 0 rgba(0,0,0,.5))" }} />
                      <img src={branchImg} alt="" aria-hidden className="absolute right-[20%] top-[12%] w-[17%]"
                        style={{ transform: "rotate(38deg)", filter: "drop-shadow(0 1px 0 rgba(0,0,0,.5))" }} />
                      <div className="absolute inset-x-0 top-[17%] text-center leading-none">
                        <GoldText dark style={{ fontFamily: "'Pinyon Script', cursive", fontSize: "9.2cqw" }}><Monogram text={initials} /></GoldText>
                      </div>
                      <HeartFlourish className="absolute left-1/2 -translate-x-1/2 top-[45%] w-[42%] h-auto" />
                      <div className="absolute inset-x-0 top-[57%] text-center leading-none">
                        <GoldText dark style={{ fontFamily: "'Pinyon Script', cursive", fontSize: "3.6cqw" }}>Notre Mariage</GoldText>
                      </div>
                    </>
                  ) : (
                    <>
                      <img src={branchImg} alt="" aria-hidden className="absolute left-[2.5%] top-[2%] w-[21%]"
                        style={{ transform: "scaleY(-1) rotate(8deg)", filter: "drop-shadow(0 1px 0 rgba(255,255,255,.7)) drop-shadow(0 1px 1px rgba(80,50,0,.35))" }} />
                      <div className="absolute inset-x-0 top-[17%] text-center leading-none">
                        <GoldText dark={false} style={{ fontFamily: "'Pinyon Script', cursive", fontSize: "9.6cqw" }}><Monogram text={initials} /></GoldText>
                      </div>
                      <HeartFlourish wide className="absolute left-1/2 -translate-x-1/2 top-[55%] w-[22%] h-auto" />
                    </>
                  )}
                </div>
                {/* back face (lining, seen once open) */}
                <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: "rotateX(180deg)" }}>
                  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 160 59" preserveAspectRatio="none" aria-hidden>
                    <path d="M2 59 L158 59 Q160 59 159.4 57.4 L84.5 3.6 Q80 0.4 75.5 3.6 L0.6 57.4 Q0 59 2 59 Z" fill={lining} />
                    <path d="M0.9 57.2 L75.5 4 Q80 0.8 84.5 4 L159.1 57.2" stroke="#c9a24f" strokeOpacity=".6" strokeWidth=".6" fill="none" />
                  </svg>
                </div>
              </div>

              {/* Gold satin ribbon (deep-colour reference) */}
              {dark && (
                <div className="absolute z-[35] left-1/2 -translate-x-1/2 top-[60%] w-[5.6%] pointer-events-none"
                  style={{
                    bottom: message ? "20%" : "12%",
                    background: "linear-gradient(90deg,#8d6624 0%,#e9cf86 22%,#fff0bf 34%,#c99a45 55%,#9a722c 78%,#dcbc70 100%)",
                    boxShadow: "0 4px 8px rgba(0,0,0,.35), inset 0 -6px 10px rgba(0,0,0,.18)",
                    clipPath: "polygon(0 0,100% 0,100% 100%,50% 94%,0 100%)",
                    transition: `opacity ${T.seal}ms ease, transform ${T.seal}ms ease`,
                    opacity: sealGone ? 0 : 1,
                    transform: sealGone ? "translate(-50%, 8%)" : "translate(-50%, 0)",
                  }} />
              )}

              {/* Wax seal on the flap tip */}
              <div className="absolute z-40 left-1/2 top-[56%] w-[21%] pointer-events-none"
                style={{
                  transition: `transform ${T.seal}ms cubic-bezier(.3,.1,.3,1), opacity ${T.seal}ms ease`,
                  transform: sealGone ? "translate(-50%,-75%) scale(1.12) rotate(-6deg)" : "translate(-50%,-50%)",
                  opacity: sealGone ? 0 : 1,
                }}>
                <div className="transition-transform duration-500 group-hover:scale-[1.04]">
                  <WaxSeal className="w-full h-auto" />
                </div>
              </div>
            </button>
          </div>

          {/* Names / message under the envelope */}
          <div className="mt-8 md:mt-10 text-center max-w-xl transition-opacity duration-700" style={{ opacity: cardUp ? 0 : 1 }}>
            <div style={{ fontFamily: "'Pinyon Script', cursive", color: "#7a5c22" }} className="text-3xl md:text-5xl leading-tight"><Monogram text={names} spaced /></div>
            {date && <div className="mt-2 text-[10px] md:text-xs uppercase tracking-[0.35em] capitalize" style={{ color: ink }}>{date}</div>}
            <p className="mt-5 text-[10px] md:text-xs uppercase tracking-[0.3em] animate-pulse" style={{ color: ink, opacity: 0.8 }}>
              Touchez le sceau pour ouvrir l'enveloppe
            </p>
          </div>
          {after && phase === "open" && <div className="mt-6 animate-[fadeUp_.8s_ease-out]">{after}</div>}
        </div>
      </div>
      </div>

      {/* Morph: the card leaves the envelope, fills the screen and melts into the site */}
      {morph && (
        <div aria-hidden className="fixed overflow-hidden"
          style={{
            containerType: "inline-size",
            left: morph.full ? 0 : morph.rect.left, top: morph.full ? 0 : morph.rect.top,
            width: morph.full ? "100vw" : morph.rect.width, height: morph.full ? "100dvh" : morph.rect.height,
            borderRadius: morph.full ? 0 : 3,
            boxShadow: "0 20px 60px -10px rgba(0,0,0,.45)",
            opacity: morph.gone ? 0 : 1,
            filter: morph.gone ? "blur(12px)" : "none",
            transform: morph.gone ? "scale(1.04)" : "none",
            transition: `left ${R.grow}ms cubic-bezier(.65,0,.35,1), top ${R.grow}ms cubic-bezier(.65,0,.35,1), width ${R.grow}ms cubic-bezier(.65,0,.35,1), height ${R.grow}ms cubic-bezier(.65,0,.35,1), border-radius ${R.grow}ms ease, opacity ${R.veil}ms ease, filter ${R.veil}ms ease, transform ${R.veil}ms ease`,
          }}>
          <CardFace image={cardImage} paper={paper} names={names} date={date} k={1 / 0.88} />
        </div>
      )}
    </div>
  );
}

/** Duration (ms) of each way of revealing the site. */
export const REVEAL_TIMING: Record<EnvelopeReveal, { grow: number; melt: number; veil: number; total: number }> = {
  fade: { grow: 0, melt: 0, veil: 900, total: 900 },
  fusion: { grow: 0, melt: 0, veil: 1500, total: 2100 },
  morph: { grow: 1200, melt: 1300, veil: 1100, total: 2500 },
};
