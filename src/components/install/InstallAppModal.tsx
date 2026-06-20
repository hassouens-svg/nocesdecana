import { useEffect, useState } from "react";
import { X, Smartphone, Share, Plus, Check, Bell } from "lucide-react";

let deferredPrompt: any = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e: any) => {
    e.preventDefault();
    deferredPrompt = e;
  });
}

export function InstallAppModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [platform, setPlatform] = useState<"choose" | "ios" | "android">("choose");
  const [installed, setInstalled] = useState(false);

  useEffect(() => { if (open) setPlatform("choose"); }, [open]);

  const installAndroid = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
      deferredPrompt = null;
    } else {
      setPlatform("android");
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className="bg-card w-full sm:max-w-md sm:rounded shadow-elegant max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card">
          <div className="italiana text-xl">Installer Noces de Cana</div>
          <button onClick={onClose} className="p-2 hover:bg-secondary rounded" aria-label="Fermer"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-5 space-y-5">
          {platform === "choose" && (
            <>
              <div className="bg-secondary/40 border border-border p-4 text-sm leading-relaxed">
                <div className="flex items-center gap-2 mb-2 text-gold-dark font-medium">
                  <Bell className="w-4 h-4" /> Pourquoi installer ?
                </div>
                Recevez des <strong>notifications natives</strong> sur votre téléphone dès qu'un membre de votre équipe avance sur une tâche, qu'un invité répond à son invitation, ou pour vous alerter des échéances importantes.
              </div>
              <p className="text-sm text-foreground/60">Choisissez votre téléphone :</p>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setPlatform("ios")} className="flex flex-col items-center gap-2 p-5 border border-border hover:border-gold-dark transition-colors">
                  <Smartphone className="w-8 h-8 text-gold-dark" />
                  <span className="text-sm font-medium">iPhone</span>
                </button>
                <button onClick={installAndroid} className="flex flex-col items-center gap-2 p-5 border border-border hover:border-gold-dark transition-colors">
                  <Smartphone className="w-8 h-8 text-gold-dark" />
                  <span className="text-sm font-medium">Android</span>
                </button>
              </div>
            </>
          )}

          {platform === "ios" && (
            <div className="space-y-4">
              <div className="text-sm text-foreground/70">Sur votre iPhone, ouvrez ce site dans <strong>Safari</strong>, puis :</div>
              <Step n={1} icon={<Share className="w-4 h-4" />}>
                Touchez l'icône <strong>Partager</strong> (carré avec flèche vers le haut) en bas de l'écran.
              </Step>
              <Step n={2} icon={<Plus className="w-4 h-4" />}>
                Faites défiler et touchez <strong>« Sur l'écran d'accueil »</strong>.
              </Step>
              <Step n={3} icon={<Check className="w-4 h-4" />}>
                Touchez <strong>« Ajouter »</strong> en haut à droite. L'icône Noces de Cana apparaît sur votre écran d'accueil.
              </Step>
              <button onClick={() => setPlatform("choose")} className="text-xs text-foreground/60 hover:text-gold-dark">← Retour</button>
            </div>
          )}

          {platform === "android" && (
            <div className="space-y-4">
              {installed ? (
                <div className="text-center p-4 bg-secondary/40">
                  <Check className="w-8 h-8 text-gold-dark mx-auto mb-2" />
                  <div className="text-sm">Application installée ✨</div>
                </div>
              ) : (
                <>
                  <div className="text-sm text-foreground/70">L'installation automatique n'est pas disponible. Suivez ces étapes dans <strong>Chrome</strong> :</div>
                  <Step n={1}>Touchez le menu <strong>⋮</strong> en haut à droite.</Step>
                  <Step n={2}>Sélectionnez <strong>« Installer l'application »</strong> ou <strong>« Ajouter à l'écran d'accueil »</strong>.</Step>
                  <Step n={3}>Confirmez. L'icône Noces de Cana apparaît sur votre écran d'accueil.</Step>
                </>
              )}
              <button onClick={() => setPlatform("choose")} className="text-xs text-foreground/60 hover:text-gold-dark">← Retour</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Step({ n, icon, children }: { n: number; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className="shrink-0 w-7 h-7 rounded-full bg-gradient-gold text-soft-black text-xs font-semibold flex items-center justify-center">{n}</div>
      <div className="text-sm text-foreground/80 leading-relaxed flex-1">
        {icon && <span className="inline-flex items-center gap-1 mr-1 align-middle">{icon}</span>}
        {children}
      </div>
    </div>
  );
}
