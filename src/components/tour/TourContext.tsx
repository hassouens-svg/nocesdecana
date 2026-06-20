import { createContext, ReactNode, useCallback, useContext, useLayoutEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { X, ArrowRight, ArrowLeft, Sparkles } from "lucide-react";

type TourStep = {
  route?: string;
  selector?: string;
  title: string;
  body: string;
};

const STEPS: TourStep[] = [
  { route: "/dashboard", title: "Bienvenue 👋", body: "Voici votre tableau de bord — le cœur de votre organisation. Vous y retrouvez en un coup d'œil le nombre d'invités confirmés, les tâches restantes et le compte à rebours jusqu'au jour J." },
  { route: "/dashboard/invites", title: "Vos invités", body: "Ajoutez vos invités un par un ou en masse. Suivez les RSVP, marquez plusieurs confirmations à la fois, générez des QR codes individuels et gérez le check-in le jour J." },
  { route: "/dashboard/plan-de-table", title: "Plan de table", body: "Composez votre plan en glissant-déposant vos invités sur les tables. Vue 2D et 3D, gestion de la salle, export PDF prêt à imprimer pour vos prestataires." },
  { route: "/dashboard/taches", title: "Tâches & rétroplanning", body: "Organisez tout ce qu'il reste à faire : catégories, priorités, échéances, progression. Vous pouvez aussi déléguer des tâches à votre équipe via un lien partagé." },
  { route: "/dashboard/derouler", title: "Déroulé du Jour J", body: "Créez plusieurs déroulés (cérémonie, logistique, vin d'honneur…) avec horaires, durée auto-calculée, responsable et lieu. Exportez un PDF élégant et envoyez-le d'un clic à toutes vos équipes." },
  { route: "/dashboard/budget", title: "Budget & dépenses", body: "Centralisez vos dépenses par catégorie, suivez acomptes et soldes, et gardez l'œil sur le total à payer. Chaque ligne peut être liée à un prestataire." },
  { route: "/dashboard/menus", title: "Menu du dîner", body: "Composez votre menu — entrées, plats, desserts — et précisez les options diététiques (végétarien, sans gluten…). Vos invités voient le menu sur leur invitation." },
  { route: "/dashboard/prestataires", title: "Prestataires", body: "Retrouvez ici la sélection de prestataires de confiance recommandés par notre équipe : lieux, traiteurs, photographes, fleuristes, DJ…" },
  { route: "/dashboard/ma-page", title: "Votre page web", body: "Personnalisez la page publique de votre mariage : couleurs, photos, programme, hébergement, FAQ. Elle est partagée à vos invités via un lien élégant." },
  { route: "/dashboard/galerie", title: "Galerie photos", body: "Une galerie collaborative : vos invités y déposent leurs photos via QR code et notre IA les trie automatiquement (avec/sans les mariés)." },
  { route: "/dashboard/enveloppe", title: "Enveloppe digitale", body: "Envoyez une invitation animée, élégante, avec accusé de réception. Plus besoin d'imprimer ni d'attendre la poste." },
  { route: "/dashboard/cadeaux", title: "Cadeaux & cagnotte", body: "Créez votre liste de cadeaux et une cagnotte de voyage de noces. Les invités peuvent réserver un cadeau ou participer librement." },
  { route: "/dashboard/moodboard", title: "Moodboard", body: "Inspirez-vous, validez les ambiances à deux, partagez avec vos prestataires (fleuriste, déco…)." },
  { route: "/dashboard/livre-dor", title: "Livre d'or", body: "Vos invités laissent un mot avant ou après la cérémonie. Vous modérez et épinglez les plus beaux messages." },
  { route: "/dashboard/parametres", title: "Paramètres", body: "Réglages de votre compte, partage de votre page, notifications. Vous pouvez relancer cette visite à tout moment depuis ici." },
];

type TourContextValue = {
  start: () => void;
  close: () => void;
  complete: () => void;
  isOpen: boolean;
  onComplete?: () => void;
  setOnComplete: (cb?: () => void) => void;
};

const TourCtx = createContext<TourContextValue | null>(null);

export function useTour() {
  const ctx = useContext(TourCtx);
  if (!ctx) throw new Error("useTour must be used inside TourProvider");
  return ctx;
}

export function TourProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [onCompleteCb, setOnCompleteCb] = useState<(() => void) | undefined>();
  const nav = useNavigate();
  const loc = useLocation();

  const current = STEPS[step];

  // Locate highlighted element (optional)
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

  const goToStep = useCallback((nextStep: number) => {
    const nextRoute = STEPS[nextStep]?.route;
    setStep(nextStep);
    if (nextRoute && window.location.pathname !== nextRoute) nav(nextRoute);
  }, [nav]);

  const start = useCallback(() => { setOpen(true); goToStep(0); }, [goToStep]);
  const close = useCallback(() => { setOpen(false); }, []);
  const complete = useCallback(() => {
    setOpen(false);
    onCompleteCb?.();
  }, [onCompleteCb]);
  const setOnComplete = useCallback((cb?: () => void) => { setOnCompleteCb(() => cb); }, []);

  const next = () => { if (step < STEPS.length - 1) goToStep(step + 1); else complete(); };
  const prev = () => { if (step > 0) goToStep(step - 1); };

  return (
    <TourCtx.Provider value={{ start, close, complete, isOpen: open, setOnComplete, onComplete: onCompleteCb }}>
      {children}
      {open && (
        <div className="fixed inset-0 z-[70] pointer-events-none">
          <div className="absolute inset-0 bg-black/50 pointer-events-auto" onClick={close} />
          {rect && (
            <div
              className="absolute border-2 border-gold-dark rounded-md pointer-events-none transition-all"
              style={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12, boxShadow: "0 0 0 9999px rgba(0,0,0,0.5)" }}
            />
          )}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 sm:top-auto sm:bottom-10 sm:translate-y-0 pointer-events-auto bg-card text-foreground border border-border rounded-lg shadow-2xl p-5 sm:p-6 max-w-md w-[92vw]">
            <button onClick={close} className="absolute top-3 right-3 p-1 hover:bg-secondary rounded" aria-label="Fermer">
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 mb-2 text-gold-dark text-xs uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" /> Visite guidée — {step + 1}/{STEPS.length}
            </div>
            <h3 className="display text-xl sm:text-2xl mb-2">{current.title}</h3>
            <p className="text-sm text-foreground/75 mb-5">{current.body}</p>
            <div className="flex items-center justify-between gap-2">
              <button onClick={close} className="text-xs uppercase tracking-widest text-foreground/50 hover:text-foreground">Ignorer</button>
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
      )}
    </TourCtx.Provider>
  );
}
