import { WeddingTemplate, FONT_PAIRS } from "@/lib/templates";

interface Props {
  t: WeddingTemplate;
  className?: string;
}

const FONT_HEADING: Record<string, string> = {
  "playfair-inter": "'Playfair Display', serif",
  "cormorant-inter": "'Cormorant Garamond', serif",
  "italiana-inter": "'Italiana', serif",
};

/**
 * Mini-aperçu réaliste d'un template tel qu'il s'affichera sur la page mariage.
 * Chaque variante de `hero` produit une mise en scène différente.
 */
export function TemplatePreviewCard({ t, className = "" }: Props) {
  const { primary, secondary, accent, bg } = t.palette;
  const heading = FONT_HEADING[t.fontPair] || FONT_HEADING["playfair-inter"];
  const date = "14 · 06 · 2026";

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${className}`}
      style={{ backgroundColor: bg }}
    >
      <PreviewVariant hero={t.hero} primary={primary} secondary={secondary} accent={accent} bg={bg} heading={heading} date={date} />
    </div>
  );
}

function PreviewVariant({ hero, primary, secondary, accent, bg, heading, date }: any) {
  // Common decorative elements
  const Names = ({ color = primary, size = "text-xl", italic = false }: any) => (
    <div className="text-center" style={{ fontFamily: heading, color }}>
      <div className={`${size} leading-none`}>Marie</div>
      <div className={`${italic ? "italic" : ""} my-1`} style={{ fontFamily: "'Italiana', serif", color: accent }}>&</div>
      <div className={`${size} leading-none`}>Thomas</div>
    </div>
  );

  switch (hero) {
    /* === Centered : photo grande centrée + nom dessous === */
    case "centered":
    case "ivory-elegance":
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-4" style={{ backgroundColor: secondary }}>
          <div className="absolute inset-0 opacity-40" style={{ background: `radial-gradient(ellipse at 50% 40%, ${accent}33, transparent 60%)` }} />
          <div className="relative">
            <div className="text-[7px] uppercase tracking-[0.4em] mb-2 text-center" style={{ color: accent }}>Save the Date</div>
            <Names size="text-2xl" />
            <div className="w-10 h-px mx-auto my-2" style={{ backgroundColor: accent }} />
            <div className="text-[8px] tracking-widest text-center" style={{ color: primary }}>{date}</div>
          </div>
        </div>
      );

    /* === Split : photo à gauche, texte à droite === */
    case "split":
      return (
        <div className="absolute inset-0 grid grid-cols-2">
          <div className="relative" style={{ background: `linear-gradient(135deg, ${primary}, ${accent})` }}>
            <div className="absolute inset-0 opacity-30" style={{ background: `repeating-linear-gradient(45deg, ${bg} 0 2px, transparent 2px 8px)` }} />
          </div>
          <div className="flex flex-col items-center justify-center" style={{ backgroundColor: secondary }}>
            <div className="text-[6px] uppercase tracking-[0.4em] mb-2" style={{ color: accent }}>Notre mariage</div>
            <Names size="text-base" />
            <div className="w-6 h-px my-2" style={{ backgroundColor: accent }} />
            <div className="text-[7px] tracking-widest" style={{ color: primary }}>{date}</div>
          </div>
        </div>
      );

    /* === FullPhoto : photo plein cadre + texte en bas === */
    case "fullphoto":
      return (
        <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${primary} 0%, #000 100%)` }}>
          <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 30% 20%, ${accent}55, transparent 50%)` }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0.1) 60%, transparent)" }} />
          <div className="absolute bottom-4 left-4 right-4 text-ivory">
            <div className="text-[6px] uppercase tracking-[0.4em] mb-1" style={{ color: accent }}>Save the Date</div>
            <div style={{ fontFamily: heading, color: "#fff" }} className="text-xl leading-tight">
              Marie <span style={{ color: accent, fontFamily: "'Italiana', serif" }}>&</span> Thomas
            </div>
            <div className="text-[7px] tracking-widest mt-1 opacity-80">{date}</div>
          </div>
        </div>
      );

    /* === Magazine : grille 7/5, photo + titre éditorial === */
    case "magazine":
    case "midnight-garden":
      return (
        <div className="absolute inset-0 grid grid-cols-12 gap-1 p-2" style={{ backgroundColor: secondary }}>
          <div className="col-span-7 relative" style={{ background: `linear-gradient(160deg, ${primary}, ${accent})` }}>
            <div className="absolute top-1 left-1 text-[5px] uppercase tracking-[0.3em]" style={{ color: bg }}>N° 01</div>
          </div>
          <div className="col-span-5 flex flex-col justify-between py-1">
            <div className="text-[5px] uppercase tracking-[0.4em]" style={{ color: accent }}>Vol. 01</div>
            <div>
              <div style={{ fontFamily: heading, color: primary }} className="text-sm leading-tight">
                Marie<br /><em style={{ color: accent }}>&</em><br />Thomas
              </div>
            </div>
            <div className="text-[6px] tracking-widest" style={{ color: primary }}>{date}</div>
          </div>
        </div>
      );

    /* === Parallax : photo dramatique + texte centré clair === */
    case "parallax":
      return (
        <div className="absolute inset-0" style={{ background: `radial-gradient(at 50% 30%, ${primary}, #000)` }}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <div className="text-[6px] uppercase tracking-[0.4em] mb-2" style={{ color: accent }}>Élopement</div>
            <Names color="#fff" size="text-lg" />
            <div className="text-[7px] tracking-widest mt-2 text-ivory/80">{date}</div>
          </div>
        </div>
      );

    /* === Monogram (Art Déco) : initiales géantes + cadre or === */
    case "monogram":
      return (
        <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: "#0A0A0A" }}>
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `repeating-linear-gradient(45deg, ${accent} 0 1px, transparent 1px 12px), repeating-linear-gradient(-45deg, ${accent} 0 1px, transparent 1px 12px)` }} />
          <div className="relative">
            <div style={{ fontFamily: "'Italiana', serif", color: accent }} className="text-5xl leading-none">M<span className="opacity-60">&</span>T</div>
            <div className="absolute -inset-3 border" style={{ borderColor: accent }} />
          </div>
        </div>
      );

    /* === Minimal : sobre, beaucoup d'espace === */
    case "minimal":
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white">
          <div className="text-[6px] uppercase tracking-[0.5em] opacity-50 mb-6">{date}</div>
          <div style={{ fontFamily: heading }} className="text-lg text-center font-light leading-tight" >
            Marie<br /><span className="opacity-40 italic" style={{ color: accent }}>and</span><br />Thomas
          </div>
          <div className="w-8 h-px mt-6" style={{ backgroundColor: accent }} />
        </div>
      );

    /* === Card : carte avec double bordure === */
    case "card":
      return (
        <div className="absolute inset-0 p-3" style={{ background: `linear-gradient(135deg, ${secondary}, #fff)` }}>
          <div className="relative w-full h-full bg-white p-3 flex flex-col items-center justify-center text-center shadow border" style={{ borderColor: accent + "55" }}>
            <div className="absolute inset-1 border" style={{ borderColor: accent + "33" }} />
            <div className="relative">
              <div className="text-[6px] uppercase tracking-[0.4em] mb-2" style={{ color: accent }}>Vous êtes invité·e</div>
              <Names size="text-base" />
              <div className="text-[7px] mt-2" style={{ color: primary }}>{date}</div>
            </div>
          </div>
        </div>
      );

    /* === BigType : typo gigantesque sur fond foncé === */
    case "bigtype":
      return (
        <div className="absolute inset-0 flex items-center px-3" style={{ backgroundColor: "#1A1A1A", color: "#fff" }}>
          <div style={{ fontFamily: heading, lineHeight: 0.85, letterSpacing: "-0.04em" }} className="text-3xl font-light">
            Marie<br /><span style={{ color: accent }}>&</span><br />Thomas
          </div>
          <div className="absolute top-2 left-2 right-2 flex justify-between text-[5px] uppercase tracking-[0.4em] opacity-60">
            <span>Noces / 01</span><span>{date}</span>
          </div>
        </div>
      );

    /* === Film : bordures perforées de pellicule === */
    case "film":
      return (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }}>
          <div className="absolute top-0 left-0 right-0 h-2 bg-black flex items-center justify-around">
            {Array.from({ length: 14 }).map((_, i) => <div key={i} className="w-0.5 h-1 bg-white/20" />)}
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-2 bg-black flex items-center justify-around">
            {Array.from({ length: 14 }).map((_, i) => <div key={i} className="w-0.5 h-1 bg-white/20" />)}
          </div>
          <div className="text-center">
            <div className="text-[6px] uppercase tracking-[0.5em] mb-1" style={{ color: accent }}>Love story</div>
            <Names size="text-base" />
          </div>
        </div>
      );

    /* === Botanical : feuillage SVG dans les coins === */
    case "botanical":
      return (
        <div className="absolute inset-0" style={{ backgroundColor: secondary }}>
          <Leaves accent={accent} corner="tl" />
          <Leaves accent={accent} corner="br" />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Names size="text-lg" />
            <div className="text-[7px] tracking-widest mt-2" style={{ color: accent }}>{date}</div>
          </div>
        </div>
      );

    /* === Arch : forme d'arche méditerranéenne === */
    case "arch":
    case "blush-moderne":
      return (
        <div className="absolute inset-0 flex items-end justify-center" style={{ backgroundColor: secondary }}>
          <div className="relative w-2/3 h-3/4 rounded-t-full overflow-hidden" style={{ background: `linear-gradient(180deg, ${primary}, ${accent})` }}>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
              <div className="text-[6px] uppercase tracking-[0.4em] mb-1" style={{ color: bg }}>Notre union</div>
              <Names color={bg} size="text-base" />
              <div className="text-[6px] tracking-widest mt-1" style={{ color: bg, opacity: 0.85 }}>{date}</div>
            </div>
          </div>
        </div>
      );

    /* === Polaroid : photo polaroid penchée + washi tape === */
    case "polaroid":
      return (
        <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: secondary }}>
          <div className="relative bg-white p-2 pb-6 shadow-lg -rotate-3" style={{ width: "65%" }}>
            <div className="absolute -top-1 left-3 right-3 h-2" style={{ backgroundColor: accent, opacity: 0.6 }} />
            <div className="w-full aspect-[4/3]" style={{ background: `linear-gradient(135deg, ${primary}, ${accent})` }} />
            <div className="text-center mt-1" style={{ fontFamily: heading, color: primary, fontSize: 10 }}>Marie & Thomas</div>
          </div>
        </div>
      );

    /* === Waxseal : cachet de cire en relief === */
    case "waxseal":
      return (
        <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: bg }}>
          <div className="absolute top-3 left-0 right-0 text-center text-[6px] uppercase tracking-[0.4em]" style={{ color: accent }}>Save the Date</div>
          <Names size="text-lg" />
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full flex items-center justify-center shadow-md" style={{ background: `radial-gradient(circle at 30% 30%, ${primary}, ${primary}99)`, color: bg, fontFamily: heading, fontSize: 10 }}>
            M&T
          </div>
        </div>
      );

    /* === Boho : pampa, macramé == cercles & franges === */
    case "boho":
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ backgroundColor: secondary }}>
          <div className="w-10 h-10 rounded-full border-2 mb-2" style={{ borderColor: accent }} />
          <Names size="text-base" />
          <div className="flex gap-0.5 mt-2">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="w-px h-3" style={{ backgroundColor: accent }} />)}
          </div>
        </div>
      );

    /* === Stamp : timbre vintage par avion === */
    case "stamp":
      return (
        <div className="absolute inset-0 p-3 flex items-center justify-center" style={{ background: `repeating-linear-gradient(135deg, ${bg} 0 8px, ${accent}22 8px 10px)` }}>
          <div className="relative w-full h-full bg-white border-2 border-dashed flex flex-col items-center justify-center text-center" style={{ borderColor: accent }}>
            <div className="absolute top-1 right-1 w-6 h-6 rounded-full border flex items-center justify-center text-[5px] uppercase" style={{ borderColor: accent, color: accent }}>Par avion</div>
            <Names size="text-sm" />
            <div className="text-[6px] tracking-widest mt-1" style={{ color: primary }}>{date}</div>
          </div>
        </div>
      );

    /* === Mosaic : motifs géométriques marocains === */
    case "mosaic":
      return (
        <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: primary }}>
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: `repeating-linear-gradient(45deg, ${accent} 0 2px, transparent 2px 10px), repeating-linear-gradient(-45deg, ${bg} 0 2px, transparent 2px 10px)` }} />
          <div className="relative text-center" style={{ color: bg }}>
            <div className="text-[6px] uppercase tracking-[0.4em] mb-1" style={{ color: accent }}>Notre union</div>
            <Names color={bg} size="text-base" />
          </div>
        </div>
      );

    /* === Watercolor : lavis aquarellé doux === */
    case "watercolor":
      return (
        <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 30% 20%, ${accent}55, transparent 50%), radial-gradient(circle at 70% 80%, ${primary}55, transparent 50%), ${bg}` }}>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-[6px] uppercase tracking-[0.4em] mb-1 italic" style={{ color: accent }}>Aquarelle</div>
            <Names italic size="text-lg" />
          </div>
        </div>
      );

    /* === Editorial (premium) === */
    case "editorial":
      return (
        <div className="absolute inset-0 grid grid-cols-12 gap-0.5 bg-white">
          <div className="col-span-7" style={{ background: `linear-gradient(160deg, ${primary}, ${accent})` }} />
          <div className="col-span-5 flex flex-col justify-between p-2">
            <div className="text-[5px] uppercase tracking-[0.5em]" style={{ color: accent }}>Save the Date</div>
            <div style={{ fontFamily: heading, color: primary }} className="text-sm leading-tight">
              Marie<br /><span style={{ fontFamily: "'Italiana', serif", color: accent }}>&</span><br />Thomas
            </div>
            <div className="text-[5px] tracking-widest" style={{ color: primary }}>{date}</div>
          </div>
        </div>
      );

    /* === Cinema (premium) === */
    case "cinema":
      return (
        <div className="absolute inset-0 flex items-end justify-center" style={{ background: `radial-gradient(ellipse at center, ${primary}, #0A0805)` }}>
          <div className="absolute inset-2 border" style={{ borderColor: `${accent}66` }} />
          <div className="absolute inset-3 border" style={{ borderColor: `${accent}22` }} />
          <div className="relative text-center pb-4" style={{ color: "#F4EEE2" }}>
            <div className="text-[5px] uppercase tracking-[0.5em] mb-1" style={{ color: accent }}>Une histoire d'amour</div>
            <Names color="#F4EEE2" size="text-lg" />
            <div className="flex items-center justify-center gap-1 mt-1">
              <span className="w-3 h-px" style={{ backgroundColor: accent }} />
              <span className="text-[5px] uppercase" style={{ color: accent }}>2026</span>
              <span className="w-3 h-px" style={{ backgroundColor: accent }} />
            </div>
          </div>
        </div>
      );

    /* === Noir (premium) === */
    case "noir":
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ backgroundColor: "#0A0A0A" }}>
          <div className="absolute inset-0 opacity-40" style={{ background: `radial-gradient(circle at 50% 30%, ${accent}33, transparent 60%)` }} />
          <div className="w-10 h-10 rounded-full mb-2" style={{ background: `linear-gradient(135deg, ${accent}, ${primary})` }} />
          <div className="relative text-center" style={{ color: "#F2EBDD" }}>
            <div className="text-[5px] uppercase tracking-[0.5em] mb-1" style={{ color: accent }}>— Couture —</div>
            <div style={{ fontFamily: heading, color: "#F2EBDD" }} className="text-base leading-none">
              Marie <span style={{ color: accent, fontFamily: "'Italiana', serif" }}>&</span> Thomas
            </div>
          </div>
        </div>
      );

    default:
      return (
        <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: secondary }}>
          <Names size="text-lg" />
        </div>
      );
  }
}

function Leaves({ accent, corner }: { accent: string; corner: "tl" | "br" }) {
  const pos = corner === "tl" ? "top-0 left-0" : "bottom-0 right-0 rotate-180";
  return (
    <svg className={`absolute ${pos} w-12 h-12 pointer-events-none`} viewBox="0 0 100 100" fill="none">
      <path d="M0 60 Q 20 40 40 50 T 80 30" stroke={accent} strokeWidth="1" />
      <ellipse cx="20" cy="50" rx="6" ry="3" fill={accent} opacity="0.6" transform="rotate(-30 20 50)" />
      <ellipse cx="45" cy="45" rx="5" ry="2.5" fill={accent} opacity="0.6" transform="rotate(20 45 45)" />
      <ellipse cx="70" cy="35" rx="4" ry="2" fill={accent} opacity="0.6" transform="rotate(-15 70 35)" />
    </svg>
  );
}
