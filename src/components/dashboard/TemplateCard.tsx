import { Eye, Check } from "lucide-react";
import type { WeddingTemplate } from "@/lib/templates";

interface Props {
  template: WeddingTemplate;
  selected: boolean;
  onSelect: () => void;
  /** Optional: opens a full preview of this template in a new tab */
  onPreview?: () => void;
}

const fontFamilyOf = (id: string) =>
  id === "italiana-inter" ? "'Italiana', serif"
  : id === "cormorant-inter" ? "'Cormorant Garamond', serif"
  : "'Playfair Display', serif";

export function TemplateCard({ template: t, selected, onSelect, onPreview }: Props) {
  const headFont = fontFamilyOf(t.fontPair);
  const p = t.palette;

  return (
    <div
      className={`group relative w-full aspect-[3/4] overflow-hidden border-2 transition-all bg-card ${
        selected ? "border-gold-dark shadow-elegant" : "border-border hover:border-foreground/30"
      }`}
    >
      {/* Cover photo */}
      <button onClick={onSelect} className="absolute inset-0 w-full h-full block">
        {t.cover ? (
          <img
            src={t.cover}
            alt={t.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full" style={{ background: `linear-gradient(135deg, ${p.primary}, ${p.accent})` }} />
        )}

        {/* Soft overlay with couple names typography */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4"
             style={{ background: `linear-gradient(180deg, rgba(0,0,0,0) 30%, ${p.primary}cc 100%)` }}>
          <div className="mt-auto pb-14 text-white">
            <div className="text-[9px] uppercase tracking-[0.4em] opacity-90 mb-1">Save the Date</div>
            <div style={{ fontFamily: headFont }} className="text-2xl leading-tight drop-shadow">
              Claire <span className="italic opacity-70">&</span> Julien
            </div>
          </div>
        </div>
      </button>

      {/* Premium badge */}
      {t.tier === 'premium' && (
        <div className="absolute top-2 left-2 bg-gradient-to-r from-amber-600 to-yellow-400 text-white text-[9px] uppercase tracking-widest px-2 py-0.5 font-medium shadow">
          Premium
        </div>
      )}

      {/* Selected check */}
      {selected && (
        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-gold-dark text-white flex items-center justify-center shadow">
          <Check className="w-3.5 h-3.5" />
        </div>
      )}

      {/* Footer: name + swatches + preview */}
      <div className="absolute bottom-0 inset-x-0 px-3 py-2 bg-card/95 backdrop-blur border-t border-border flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div style={{ fontFamily: headFont }} className="text-sm leading-tight truncate text-foreground">{t.name}</div>
          <div className="flex gap-1 mt-1">
            {[p.primary, p.accent, p.secondary].map((c, i) => (
              <span key={i} className="w-2.5 h-2.5 rounded-full ring-1 ring-black/10" style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
        {onPreview && (
          <button
            onClick={(e) => { e.stopPropagation(); onPreview(); }}
            className="shrink-0 inline-flex items-center gap-1 px-2 py-1 text-[10px] uppercase tracking-widest border border-gold-dark text-gold-dark hover:bg-gold-dark hover:text-white transition-colors"
            title="Aperçu plein écran"
          >
            <Eye className="w-3 h-3" /> Aperçu
          </button>
        )}
      </div>
    </div>
  );
}
