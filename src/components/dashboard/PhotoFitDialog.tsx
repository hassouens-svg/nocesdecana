import { useEffect, useState } from "react";
import { Check, Monitor, Smartphone, Wand2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FitPhoto, shouldContain, useImageRatio } from "@/components/public/FitPhoto";
import { DEFAULT_PHOTO_FIT, PHOTO_BLUR, type LovusPhotoFit } from "@/invitations/lovusContent";

/** Desktop screens are roughly 16:9; a portrait photo there loses heads when it fills the screen. */
const DESKTOP_RATIO = 16 / 9;

/** Lets the couple frame a hero photo before saving: auto-fit button + blur slider, with computer/phone previews. */
export function PhotoFitDialog({ src, value, onClose, onApply }: {
  src: string | null; value?: LovusPhotoFit; onClose: () => void; onApply: (v: LovusPhotoFit) => void;
}) {
  const [fit, setFit] = useState<LovusPhotoFit>(value || DEFAULT_PHOTO_FIT);
  const [note, setNote] = useState("");
  const ratio = useImageRatio(src);
  useEffect(() => { setFit(value || DEFAULT_PHOTO_FIT); setNote(""); }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

  const wouldCut = ratio != null && shouldContain(ratio, DESKTOP_RATIO, "fit");
  const autoAdjust = () => {
    setFit((f) => ({ ...f, fit: true }));
    setNote(ratio == null ? "Ajustement appliqué."
      : wouldCut ? "Photo ajustée : elle s'affiche en entier sur ordinateur, sur un fond flouté. Réglez le flou avec le curseur."
      : "Cette photo est déjà au bon format : rien n'est coupé sur ordinateur.");
  };
  const mode = fit.fit ? "fit" : "cover";

  return (
    <Dialog open={!!src} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-3xl max-h-[92svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Ajuster la photo</DialogTitle>
          <DialogDescription>Vérifiez comment vos invités verront la photo avant de l'enregistrer.</DialogDescription>
        </DialogHeader>
        {src && (
          <div className="grid grid-cols-[minmax(0,1fr)_96px] sm:grid-cols-[minmax(0,1fr)_130px] gap-3 items-end">
            <div>
              <div className="flex items-center gap-1 text-[11px] uppercase tracking-widest text-foreground/60 mb-1"><Monitor className="w-3.5 h-3.5" /> Sur ordinateur</div>
              <div className="relative aspect-video bg-foreground overflow-hidden rounded-md border border-border"><FitPhoto src={src} mode={mode} blur={fit.blur} eager /></div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-[11px] uppercase tracking-widest text-foreground/60 mb-1"><Smartphone className="w-3.5 h-3.5" /> Téléphone</div>
              <div className="relative aspect-[9/16] bg-foreground overflow-hidden rounded-md border border-border"><FitPhoto src={src} mode={mode} blur={fit.blur} eager /></div>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={autoAdjust} variant={fit.fit ? "default" : "outline"}>
              {fit.fit ? <Check className="w-4 h-4" /> : <Wand2 className="w-4 h-4" />} Ajuster automatiquement
            </Button>
            {fit.fit && <Button type="button" variant="ghost" onClick={() => { setFit((f) => ({ ...f, fit: false })); setNote(""); }}>Remplir tout l'écran</Button>}
          </div>
          {!fit.fit && wouldCut && <p className="text-xs text-destructive">Sur ordinateur, le haut ou le bas de cette photo est coupé. Cliquez sur « Ajuster automatiquement ».</p>}
          {note && <p className="text-xs text-foreground/70">{note}</p>}

          <div className={fit.fit ? "" : "opacity-50 pointer-events-none"}>
            <div className="flex items-center justify-between text-[11px] uppercase tracking-widest text-foreground/60 mb-1">
              <span>Flou du fond</span><span>{fit.blur} px</span>
            </div>
            <input aria-label="Flou du fond" type="range" min={PHOTO_BLUR.min} max={PHOTO_BLUR.max} step={1} value={fit.blur} disabled={!fit.fit}
              onChange={(e) => setFit((f) => ({ ...f, blur: Number(e.target.value) }))} className="w-full accent-[hsl(var(--primary))]" />
            <div className="flex justify-between text-[11px] text-foreground/50"><span>Moins flou</span><span>Plus flou</span></div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="button" onClick={() => { onApply(fit); onClose(); }}>Valider ce cadrage</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
