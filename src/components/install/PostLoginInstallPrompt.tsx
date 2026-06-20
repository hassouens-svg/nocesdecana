import { useEffect, useState } from "react";
import { X, Download, Bell } from "lucide-react";
import { InstallAppModal } from "./InstallAppModal";
import { useWebPush } from "@/hooks/useWebPush";
import { toast } from "sonner";

const KEY = "ndc_install_prompted_v1";

export function PostLoginInstallPrompt({ userId }: { userId: string | undefined }) {
  const [open, setOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const { supported, subscribed, enable } = useWebPush();

  useEffect(() => {
    if (!userId) return;
    const k = `${KEY}:${userId}`;
    if (localStorage.getItem(k)) return;
    // Skip if running as installed PWA
    const standalone = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as any).standalone;
    if (standalone && subscribed) { localStorage.setItem(k, "1"); return; }
    const t = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(t);
  }, [userId, subscribed]);

  const dismiss = () => {
    if (userId) localStorage.setItem(`${KEY}:${userId}`, "1");
    setOpen(false);
  };

  const activate = async () => {
    try {
      await enable();
      toast.success("Notifications activées ✨");
    } catch (e: any) {
      toast.error(e.message || "Impossible d'activer");
    }
  };

  if (!open) return <InstallAppModal open={installOpen} onClose={() => setInstallOpen(false)} />;

  return (
    <>
      <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
        <div className="bg-card max-w-md w-full p-6 shadow-elegant relative">
          <button onClick={dismiss} className="absolute top-3 right-3 p-2 hover:bg-secondary rounded" aria-label="Fermer"><X className="w-4 h-4" /></button>
          <div className="italiana text-2xl mb-2">Bienvenue ✦</div>
          <p className="text-sm text-foreground/70 mb-5 leading-relaxed">
            Pour profiter au mieux de Noces de Cana, nous vous recommandons d'<strong>installer l'application</strong> et d'<strong>activer les notifications</strong>. Vous serez alerté(e) dès qu'un membre de votre équipe avance sur une tâche, qu'un invité répond, ou pour les échéances importantes.
          </p>
          <div className="space-y-3">
            <button onClick={() => { setInstallOpen(true); dismiss(); }} className="w-full flex items-center justify-center gap-2 py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest hover:bg-gradient-gold hover:text-soft-black transition-all">
              <Download className="w-4 h-4" /> Installer l'application
            </button>
            {supported && !subscribed && (
              <button onClick={activate} className="w-full flex items-center justify-center gap-2 py-3 border border-border text-sm uppercase tracking-widest hover:border-gold-dark hover:text-gold-dark transition-all">
                <Bell className="w-4 h-4" /> Activer les notifications
              </button>
            )}
            <button onClick={dismiss} className="w-full text-xs text-foreground/50 hover:text-foreground py-2">Plus tard</button>
          </div>
        </div>
      </div>
      <InstallAppModal open={installOpen} onClose={() => setInstallOpen(false)} />
    </>
  );
}
