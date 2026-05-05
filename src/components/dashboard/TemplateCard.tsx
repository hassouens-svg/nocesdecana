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

  // Décoration unique par template, pour bien différencier les vignettes
  const Deco = ({ kind }: { kind: WeddingTemplate['hero'] }) => {
    const c = p.accent;
    switch (kind) {
      case 'botanical':
        return <svg className="absolute top-1 left-1 w-6 h-6 opacity-70" viewBox="0 0 24 24" fill="none"><path d="M12 22V8M12 8c-3-3-6-2-6 2 0 3 3 4 6 4M12 8c3-3 6-2 6 2 0 3-3 4-6 4" stroke={c} strokeWidth="1"/></svg>;
      case 'arch':
        return <svg className="absolute inset-x-0 top-0 mx-auto w-3/4 h-10" viewBox="0 0 80 40" fill="none"><path d="M5 40 V20 a35 35 0 0 1 70 0 V40" stroke={c} strokeWidth="1" /></svg>;
      case 'polaroid':
        return <div className="absolute top-2 right-2 w-8 h-10 bg-white rotate-6 shadow" style={{ border: `1px solid ${c}55` }}><div className="w-full h-6" style={{ background: `${p.primary}55` }} /></div>;
      case 'waxseal':
        return <div className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-[7px]" style={{ background: c, color: p.bg || p.secondary }}>C&J</div>;
      case 'boho':
        return <svg className="absolute bottom-10 left-1 w-8 h-8 opacity-60" viewBox="0 0 32 32"><circle cx="16" cy="16" r="6" fill="none" stroke={c} strokeWidth="0.7"/><g stroke={c} strokeWidth="0.5">{Array.from({length:12}).map((_,i)=>{const a=i*Math.PI/6;return <line key={i} x1={16+Math.cos(a)*8} y1={16+Math.sin(a)*8} x2={16+Math.cos(a)*14} y2={16+Math.sin(a)*14}/>;})}</g></svg>;
      case 'stamp':
        return <div className="absolute top-1 right-1 w-8 h-10 border-2 border-dashed flex items-center justify-center text-[6px] uppercase tracking-widest" style={{ borderColor: c, color: c }}>Air</div>;
      case 'mosaic':
        return <div className="absolute top-1 left-1 grid grid-cols-3 gap-px w-8 h-8">{Array.from({length:9}).map((_,i)=><div key={i} style={{background:i%2?c:p.primary, opacity: 0.6}}/>)}</div>;
      case 'watercolor':
        return <div className="absolute top-1 left-1 w-10 h-10 rounded-full blur-md" style={{ background: `radial-gradient(circle, ${p.primary}88, transparent 70%)` }} />;
      case 'fullphoto':
        return <div className="absolute top-1 right-1 w-8 h-8" style={{ background: `linear-gradient(135deg, ${p.primary}, ${c})` }} />;
      case 'magazine':
        return <div className="absolute top-1 left-1 text-[6px] tracking-[0.3em] uppercase" style={{ color: c }}>Vol·01</div>;
      case 'parallax':
        return <svg className="absolute bottom-12 right-1 w-8 h-8" viewBox="0 0 24 24" fill="none"><path d="M2 18l5-6 4 5 4-7 7 8" stroke={c} strokeWidth="1"/></svg>;
      case 'monogram':
        return <div className="absolute top-1 right-1 italiana text-[10px]" style={{ color: c }}>C&J</div>;
      case 'bigtype':
        return <div className="absolute bottom-12 left-1 font-black text-[14px]" style={{ color: c, opacity: 0.4 }}>AA</div>;
      case 'card':
        return <div className="absolute inset-2 border" style={{ borderColor: c+'88', pointerEvents:'none' }} />;
      case 'film':
        return <div className="absolute inset-x-0 top-0 h-2 flex gap-px">{Array.from({length:8}).map((_,i)=><div key={i} className="flex-1" style={{background:c, opacity:0.5}}/>)}</div>;
      case 'minimal':
        return <div className="absolute top-1/2 left-2 right-2 h-px" style={{ background: c, opacity: 0.4 }} />;
      default:
        return null;
    }
  };

  const slides = [
    // 0 — HERO (with unique decoration per template)
    <div key="hero" className="absolute inset-0 flex flex-col items-center justify-center text-center px-2" style={{ backgroundColor: p.secondary }}>
      <Deco kind={t.hero} />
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
        "Tellement heureux pour vous !"
      </div>
      <div className="text-[5px] uppercase tracking-[0.3em] mt-1" style={{ color: p.accent }}>— Marie</div>
    </div>,
  ];

  return (
    <button
      onClick={onSelect}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className={`group relative w-full block aspect-[3/4] overflow-hidden border-2 transition-all text-left ${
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
