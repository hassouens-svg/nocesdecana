import { useEffect, useLayoutEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { X, ArrowRight, ArrowLeft, Sparkles } from "lucide-react";

export type TourStep = {
  /** CSS selector of the element to highlight. If missing, shows a centered modal. */
  selector?: string;
  /** Route to navigate to before showing the step. */
  route?: string;
  title: string;
  body: string;
};

const STEPS: TourStep[] = [
  { route: "/dashboard", title: "Bienvenue 👋", body: "Voici votre tableau de bord — le cœur de votre organisation. Suivez le guide pour découvrir toutes les fonctionnalités." },
  { route: "/dashboard/invites", title: "Vos invités", body: "Ajoutez vos invités, suivez les RSVP, marquez les confirmations en masse. Vous pouvez aussi générer des QR codes pour le check-in." },
  { route: "/dashboard/plan-de-table", title: "Plan de table", body: "Glissez-déposez vos invités sur les tables. Vue 2D ou 3D, export PDF inclus." },
  { route: "/dashboard/menus", title: "Menu du dîner", body: "Composez votre menu — entrées, plats, desserts — et précisez les options diététiques." },
  { route: "/dashboard/budget", title: "Budget", body: "Centralisez vos dépenses, suivez les acomptes et soldes par catégorie." },
  { route: "/dashboard/prestataires", title: "Prestataires", body: "Retrouvez ici les prestataires sélectionnés par notre équipe pour vous accompagner." },
  { route: "/dashboard/ma-page", title: "Votre page web", body: "Personnalisez la page publique de votre mariage : couleurs, textes, photos, sections." },
  { route: "/dashboard/parametres", title: "Paramètres", body: "Réglages du compte, partage, notifications. Vous pouvez relancer cette visite à tout moment depuis ici." },
];

export function GuidedTour({ open, onClose, onComplete }: { open: boolean; onClose: () => void; onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const nav = useNavigate();
  const loc = useLocation();

  const current = STEPS[step];

  // Navigate to required route
  useEffect(() => {
    if (!open || !current?.route) return;
    if (loc.pathname !== current.route) nav(current.route);
  }, [open, step, current, loc.pathname, nav]);

  // Locate the highlighted element
  useLayoutEffect(() => {
    if (!open) return;
    let id: number;
    const find = () => {
      if (!current?.selector) { setRect(null); return; }
      const el = document.querySelector(current.selector);
      if (el) setRect(el.getBoundingClientRect());
      else id = window.setTimeout(find, 200);
    };
    find();
    return () => clearTimeout(id);
  }, [open, step, current, loc.pathname]);

  if (!open) return null;

  const finish = () => { onComplete(); onClose(); };
  const next = () => { if (step < STEPS.length - 1) setStep(step + 1); else finish(); };
  const prev = () => { if (step > 0) setStep(step - 1); };

  return (
    <div className="fixed inset-0 z-[70] pointer-events-none">
      <div className="absolute inset-0 bg-black/50 pointer-events-auto" onClick={onClose} />
      {rect && (
        <div
          className="absolute border-2 border-gold-dark rounded-md pointer-events-none transition-all"
          style={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12, boxShadow: "0 0 0 9999px rgba(0,0,0,0.5)" }}
        />
      )}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 sm:top-auto sm:bottom-10 sm:translate-y-0 pointer-events-auto bg-card text-foreground border border-border rounded-lg shadow-2xl p-5 sm:p-6 max-w-md w-[92vw]">
        <button onClick={onClose} className="absolute top-3 right-3 p-1 hover:bg-secondary rounded" aria-label="Fermer">
          <X className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2 mb-2 text-gold-dark text-xs uppercase tracking-widest">
          <Sparkles className="w-3.5 h-3.5" /> Visite guidée — {step + 1}/{STEPS.length}
        </div>
        <h3 className="display text-xl sm:text-2xl mb-2">{current.title}</h3>
        <p className="text-sm text-foreground/75 mb-5">{current.body}</p>
        <div className="flex items-center justify-between gap-2">
          <button onClick={onClose} className="text-xs uppercase tracking-widest text-foreground/50 hover:text-foreground">Ignorer</button>
          <div className="flex items-center gap-2">
            <button onClick={prev} disabled={step === 0} className="p-2 border border-border rounded disabled:opacity-30 hover:bg-secondary">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button onClick={next} className="flex items-center gap-2 px-4 py-2 bg-gold-dark text-soft-black uppercase tracking-widest text-xs hover:bg-gold-dark/90">
              {step === STEPS.length - 1 ? "Terminer" : "Suivant"}
              {step < STEPS.length - 1 && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
