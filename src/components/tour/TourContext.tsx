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
  { route: "/dashboard", title: "Bienvenue 👋", body: "Voici votre tableau de bord — le cœur de votre organisation. Invités confirmés, tâches restantes, budget et compte à rebours : tous les indicateurs se mettent à jour en temps réel, sans recharger la page." },
  { route: "/dashboard/invites", title: "Vos invités", body: "Ajoutez vos invités, filtrez par statut (confirmés, en attente, refusés), précisez la relation de chaque accompagnant (époux, fiancée, enfant…), générez les QR codes et préparez le check-in du jour J." },
  { route: "/dashboard/plan-de-table", title: "Plan de table", body: "Glissez vos invités sur les tables, regroupez-les par catégories colorées, dessinez la salle en vue 2D avec des formes libres (piste de danse, scène…), importez un plan Excel/PDF/Word — les noms sont vérifiés automatiquement — puis exportez un PDF numéroté avec légende des couleurs." },
  { route: "/dashboard/taches", title: "Tâches & pôles", body: "Un tableau Kanban par pôle : chaque carte affiche le responsable et la mission du pôle. Créez, déplacez, cochez plusieurs tâches d'un coup, ou importez un document — l'IA en extrait les actions." },
  { route: "/dashboard/derouler", title: "Déroulé du Jour J", body: "Cérémonie, logistique, vin d'honneur… Réordonnez les créneaux par glisser-déposer puis cliquez Enregistrer. Importez un planning existant, exportez le PDF et envoyez-le à vos équipes d'un clic." },
  { route: "/dashboard/comptes-rendus", title: "Documents", body: "Comptes rendus et Fiches de mission rangés en dossiers. L'éditeur propose une colonne Besoins et une colonne Résultats avec tableaux, et « Insérer une action » crée une vraie tâche rattachée au pôle du document. Export PDF et envoi par email inclus." },
  { route: "/dashboard/budget", title: "Budget & épargne", body: "Dépenses par catégorie, acomptes et soldes. Créez aussi un plan d'épargne : participants, mensualité, durée — cochez chaque versement et recevez une alerte en cas de retard." },
  { route: "/dashboard/menus", title: "Menu du dîner", body: "Composez le menu avec photos, options diététiques et mode cocktail. Choisissez ce qui s'affiche sur l'invitation et exportez le PDF pour le traiteur." },
  { route: "/dashboard/prestataires", title: "Prestataires", body: "Notre sélection de confiance : lieux, traiteurs, photographes… Partagez le lien d'inscription à vos propres prestataires pour les référencer." },
  { route: "/dashboard/ma-page", title: "Votre page web", body: "Personnalisez la page publique : couleurs (cherchez-les par nom !), photos, programme, FAQ. Le mode Mariage traditionnel ajoute un rideau en pagne et les sections Dot & Familles." },
  { route: "/dashboard/galerie", title: "Galerie & souvenirs", body: "Vos invités déposent via QR code une note audio, 3 photos ou une vidéo de 10 s. L'IA trie les photos, vous validez chaque souvenir avant publication sur votre page publique." },
  { route: "/dashboard/invitation", title: "Invitation", body: "Personnalisez votre invitation digitale : palette affichée en grand, textes, programme. Les boutons Cagnotte et Liste de cadeaux s'ajoutent automatiquement si vous les configurez." },
  { route: "/dashboard/cadeaux", title: "Cadeaux & cagnotte", body: "Créez votre liste et votre cagnotte de voyage de noces : les invités réservent un cadeau ou participent librement, et la progression s'affiche sur votre page." },
  { route: "/dashboard/moodboard", title: "Moodboard", body: "Inspirez-vous à deux, validez les ambiances, partagez-les avec vos prestataires (fleuriste, déco…)." },
  { route: "/dashboard/journal", title: "Journal", body: "Le carnet intime de vos préparatifs : notez les étapes, émotions et décisions au fil des mois." },
  { route: "/dashboard/livre-dor", title: "Livre d'or", body: "Les invités laissent un mot avant ou après le jour J ; vous modérez et épinglez les plus beaux messages." },
  { route: "/dashboard/guides", title: "Guides & assistant IA", body: "Ce nouvel onglet réunit des guides illustrés et de courtes vidéos pour chaque espace. Et en bas à droite, l'assistant IA répond instantanément à toutes vos questions sur l'application !" },
  { route: "/dashboard/parametres", title: "Paramètres", body: "Compte, messages RSVP (enfants, accompagnants), souvenirs, partage… Vous pouvez relancer cette visite à tout moment depuis l'onglet Guides." },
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
