import { useEffect, useRef, useState } from "react";
import type { WeddingTemplate } from "@/lib/templates";

/**
 * Carte template avec mini-carrousel d'aperçu au survol.
 * 4 vues miniatures défilent : Hero · Programme · Galerie · Contenu.
 * Aucune image externe — tout est dessiné en SVG/CSS d'après la palette.
 */

interface Props {
  template: WeddingTemplate;
  selected: boolean;
  onSelect: () => void;
}

const fontFamilyOf = (id: string) =>
  id === "italiana-inter"
    ? "'Italiana', serif"
    : id === "cormorant-inter"
    ? "'Cormorant Garamond', serif"
    : "'Playfair Display', serif";

export function TemplateCard({ template: t, selected, onSelect }: Props) {
  const [hover, setHover] = useState(false);
  const [slide, setSlide] = useState(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!hover) {
      setSlide(0);
      if (timer.current) window.clearInterval(timer.current);
      return;
    }
    timer.current = window.setInterval(() => setSlide((s) => (s + 1) % 4), 1100);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [hover]);

  const headFont = fontFamilyOf(t.fontPair);
  const p = t.palette;

  const slides = [
    // 0 — HERO
    <div key="hero" className="absolute inset-0 flex flex-col items-center justify-center text-center px-2" style={{ backgroundColor: p.secondary }}>
      <div className="text-[5px] uppercase tracking-[0.4em] mb-1" style={{ color: p.accent }}>Save the Date</div>
      <div style={{ fontFamily: headFont, color: p.primary, fontSize: 14, lineHeight: 1 }}>Claire</div>
      <div style={{ fontFamily: "'Italiana', serif", color: p.accent, fontSize: 10 }}>&</div>
      <div style={{ fontFamily: headFont, color: p.primary, fontSize: 14, lineHeight: 1 }}>Julien</div>
      <div className="w-4 h-px my-1" style={{ backgroundColor: p.accent }} />
      <div className="text-[5px] tracking-[0.3em] uppercase" style={{ color: p.primary, opacity: 0.7 }}>28 · 10 · 2026</div>
    </div>,

    // 1 — PROGRAMME
    <div key="prog" className="absolute inset-0 p-2 flex flex-col" style={{ backgroundColor: p.bg || p.secondary }}>
      <div className="text-[5px] uppercase tracking-[0.3em] text-center mb-1" style={{ color: p.accent }}>Programme</div>
      {[
        { t: "15h", l: "Cérémonie" },
        { t: "17h", l: "Vin d'honneur" },
        { t: "20h", l: "Dîner & Soirée" },
      ].map((it, i) => (
        <div key={i} className="flex gap-1 items-baseline mb-0.5">
          <div className="w-4 text-right" style={{ color: p.accent, fontFamily: headFont, fontSize: 7 }}>{it.t}</div>
          <div className="flex-1 border-l pl-1" style={{ borderColor: p.accent, color: p.primary, fontFamily: headFont, fontSize: 6 }}>{it.l}</div>
        </div>
      ))}
    </div>,

    // 2 — GALERIE (grid)
    <div key="gal" className="absolute inset-0 p-1" style={{ backgroundColor: p.secondary }}>
      <div className="text-[5px] uppercase tracking-[0.3em] text-center my-1" style={{ color: p.accent }}>Galerie</div>
      <div className="grid grid-cols-3 gap-0.5 px-0.5">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="aspect-square" style={{ background: `linear-gradient(${i * 40}deg, ${p.primary}, ${p.accent})`, opacity: 0.6 + (i % 3) * 0.15 }} />
        ))}
      </div>
    </div>,

    // 3 — LIVRE D'OR
    <div key="gb" className="absolute inset-0 p-2 flex flex-col items-center justify-center" style={{ backgroundColor: p.bg || p.secondary }}>
      <div className="text-[5px] uppercase tracking-[0.3em] mb-1" style={{ color: p.accent }}>Livre d'or</div>
      <div className="italic text-center px-2 leading-tight" style={{ color: p.primary, fontFamily: headFont, fontSize: 7 }}>
        “Tellement heureux pour vous !”
      </div>
      <div className="text-[5px] uppercase tracking-[0.3em] mt-1" style={{ color: p.accent }}>— Marie</div>
    </div>,
  ];

  return (
    <button
      onClick={onSelect}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className={`group relative aspect-[3/4] overflow-hidden border-2 transition-all text-left ${
        selected ? "border-gold-dark scale-[1.02] shadow-elegant" : "border-transparent hover:border-foreground/20"
      }`}
      style={{ backgroundColor: p.secondary }}
    >
      {/* Slides */}
      <div className="absolute inset-x-0 top-0 bottom-10">
        {slides.map((s, i) => (
          <div
            key={i}
            className="absolute inset-0 transition-opacity duration-500"
            style={{ opacity: slide === i ? 1 : 0, pointerEvents: "none" }}
          >
            {s}
          </div>
        ))}
        {/* Dots */}
        <div className="absolute bottom-1 inset-x-0 flex justify-center gap-1">
          {slides.map((_, i) => (
            <span key={i} className="w-1 h-1 rounded-full transition-all" style={{ backgroundColor: slide === i ? p.accent : `${p.accent}55` }} />
          ))}
        </div>
      </div>

      {/* Footer label */}
      <div className="absolute bottom-0 inset-x-0 px-2 py-1.5 backdrop-blur-sm" style={{ backgroundColor: `${p.bg || p.primary}cc`, color: p.bg ? p.primary : "#fff" }}>
        <div className="text-[8px] uppercase tracking-[0.25em] opacity-70">{t.hero}</div>
        <div className="flex items-center justify-between">
          <div style={{ fontFamily: headFont }} className="text-xs leading-tight truncate">{t.name}</div>
          <div className="flex gap-0.5">
            {[p.primary, p.accent, p.bg || p.secondary].map((c) => (
              <span key={c} className="w-1.5 h-1.5" style={{ backgroundColor: c, border: "1px solid rgba(0,0,0,0.1)" }} />
            ))}
          </div>
        </div>
      </div>

      {selected && (
        <div className="absolute top-1 right-1 bg-gold-dark text-ivory text-[8px] px-1.5 py-0.5 uppercase tracking-widest">Actif</div>
      )}
    </button>
  );
}
