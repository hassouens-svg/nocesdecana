import { useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FitPhoto, useImageRatio } from "@/components/public/FitPhoto";
import { photoFitOf, type LovusContent } from "./lovusContent";
import type { WeddingData } from "./types";
import { formatWeddingDate } from "./sections";
import "./LovusCouture.css";

/** A decorative presentation only: data, photo framing and actions remain shared with Lovus. */
export function CoutureHero({ data, content: c, slides, active, onSlide, onContinue, introReady = true }: {
  data: WeddingData; content: LovusContent; slides: string[]; active: number;
  onSlide: (index: number) => void; onContinue: () => void; introReady?: boolean;
}) {
  const reduce = useReducedMotion();
  const [replay, setReplay] = useState(0);
  const d = c.display;
  const ratio = useImageRatio(slides[active]);
  const safeRatio = ratio && Number.isFinite(ratio) && ratio > 0 ? ratio : 4 / 3;
  const photoStyle = {
    "--lv-photo-ratio": safeRatio,
    "--lv-photo-max": `${safeRatio * 70}svh`,
  } as CSSProperties;
  return <section className="lv-couture-hero" aria-label="Accueil de l’invitation" style={photoStyle}>
    <div className="lv-curtain-art" aria-hidden="true" />
    <div className="lv-couture-photo">
      {slides.map((src, i) => {
        const fit = photoFitOf(c.hero, src);
        return <motion.div key={src + i} className="absolute inset-0" animate={{ opacity: active === i ? 1 : 0 }} transition={{ duration: reduce ? 0 : 1.4 }}>
          <FitPhoto src={src} mode="fit" blur={fit.blur} eager={i === 0} imgClassName="lv-whole-photo" />
        </motion.div>;
      })}
      {c.hero.slideshow && slides.length > 1 && <div className="lv-couture-controls">
        <Button variant="ghost" size="icon" aria-label="Photo précédente" onClick={() => onSlide((active - 1 + slides.length) % slides.length)}><ChevronLeft /></Button>
        <Button variant="ghost" size="icon" aria-label="Photo suivante" onClick={() => onSlide((active + 1) % slides.length)}><ChevronRight /></Button>
      </div>}
    </div>
    <div className="relative z-[3]" style={{ transform: `translateY(${d.hero_offset / 5}px)` }}>
      {d.hero_names && <h1 className="lv-couture-names">{c.hero.title || <>{data.bride_name} <span>&amp;</span> {data.groom_name}</>}</h1>}
      {d.hero_eyebrow && <p className="lv-couture-subtitle">{c.hero.subtitle || c.hero.eyebrow}</p>}
      {data.guest_name && <p className="lv-couture-subtitle">Cher·e {data.guest_name}</p>}
      {d.hero_date && <p className="lv-couture-subtitle">{formatWeddingDate(data)}</p>}
      {d.hero_button && <Button className="mt-5 whitespace-normal h-auto min-h-10" style={{ background: "var(--inv-accent)", color: "var(--inv-on-accent)" }} onClick={onContinue}>{c.hero.button}</Button>}
    </div>
    {(["left", "right"] as const).map(side => <motion.div key={side + replay} aria-hidden="true" className={`lv-opening-curtain ${side}`}
      initial={{ x: "0%" }} animate={{ x: introReady || reduce ? (side === "left" ? "-102%" : "102%") : "0%" }}
      transition={{ duration: reduce ? 0 : 4.2, delay: .5, ease: [.22, .65, .3, 1] }} />)}
    <Button variant="ghost" size="icon-sm" className="lv-curtain-replay" title="Revoir l’ouverture des rideaux" aria-label="Revoir l’ouverture des rideaux" onClick={() => setReplay(x => x + 1)}><RotateCcw /></Button>
  </section>;
}

export function CouturePhoto({ src, shape = "arch" }: { src: string; shape?: string }) {
  return <div className={`lv-story-photo ${shape}`}><FitPhoto src={src} mode="fit" blur={24} imgClassName="lv-whole-photo" /></div>;
}