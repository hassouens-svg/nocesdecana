import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Lightbulb, X, ArrowRight } from "lucide-react";
import { PAGE_HINTS } from "@/lib/guidesContent";
import { useTour } from "@/components/tour/TourContext";

const KEY = (route: string) => `ndc_hint_${route}`;

export function resetAllHints() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith("ndc_hint_"))
    .forEach((k) => localStorage.removeItem(k));
}

/**
 * Petit pop-up d'astuce affiché à la première visite de chaque page du tableau de bord.
 * Masqué pendant la visite guidée. « Compris » le masque définitivement (localStorage).
 */
export function PageHint() {
  const { pathname } = useLocation();
  const tour = useTour();
  const hint = PAGE_HINTS[pathname];
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(!hint || localStorage.getItem(KEY(pathname)) === "1");
  }, [pathname, hint]);

  if (!hint || dismissed || tour.isOpen) return null;

  const close = () => {
    localStorage.setItem(KEY(pathname), "1");
    setDismissed(true);
  };

  return (
    <div className="fixed bottom-5 left-5 z-[55] w-[320px] max-w-[calc(100vw-2.5rem)] bg-card border border-border rounded-lg shadow-2xl p-4 animate-in slide-in-from-bottom-4 fade-in duration-300">
      <button
        onClick={close}
        className="absolute top-2.5 right-2.5 p-1 hover:bg-secondary rounded"
        aria-label="Fermer l'astuce"
      >
        <X className="w-3.5 h-3.5" />
      </button>
      <div className="flex items-center gap-2 text-gold-dark text-[10px] uppercase tracking-widest mb-1.5">
        <Lightbulb className="w-3.5 h-3.5" /> Le saviez-vous ?
      </div>
      <div className="display text-lg mb-2">{hint.title}</div>
      <ul className="space-y-1.5 mb-3">
        {hint.points.map((p, i) => (
          <li key={i} className="text-xs text-foreground/75 flex gap-2">
            <span className="text-gold-dark shrink-0">•</span>
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-2">
        <Link
          to={`/dashboard/guides#${hint.guide}`}
          onClick={close}
          className="text-[11px] uppercase tracking-widest text-gold-dark hover:underline flex items-center gap-1"
        >
          Guide complet <ArrowRight className="w-3 h-3" />
        </Link>
        <button
          onClick={close}
          className="px-3 py-1.5 bg-gold-dark text-soft-black text-[11px] uppercase tracking-widest hover:bg-gold-dark/90"
        >
          Compris
        </button>
      </div>
    </div>
  );
}
