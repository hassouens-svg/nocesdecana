import { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Upload, X, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface Props {
  label: string;
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  weddingId: string;
  hint?: string;
  /** Used to namespace storage path */
  slot: string;
  /** Optional per-image shape (overrides global) */
  shape?: string | null;
  onShapeChange?: (shape: string | null) => void;
  /** Optional per-image animation */
  animation?: string | null;
  onAnimationChange?: (anim: string | null) => void;
}

const SHAPES = [
  { id: "default", label: "Défaut", cls: "" },
  { id: "square",  label: "Carré",   cls: "rounded-none" },
  { id: "rounded", label: "Arrondi", cls: "rounded-xl" },
  { id: "circle",  label: "Rond",    cls: "rounded-full" },
  { id: "heart",   label: "Cœur",    cls: "" },
];

const ANIMATIONS = [
  { id: "none",     label: "Aucune" },
  { id: "fade",     label: "Apparition douce" },
  { id: "kenburns", label: "Ken Burns (zoom)" },
  { id: "float",    label: "Flottement" },
  { id: "tilt",     label: "Inclinaison au survol" },
  { id: "silk",     label: "Rideau de soie" },
  { id: "drop",     label: "Chute douce" },
  { id: "letter",   label: "Révélation floutée" },
];

/**
 * Reusable image picker with per-image shape & animation.
 * Uploads to public `gallery` bucket and returns the public URL.
 */
export function ImageUploadField({ label, value, onChange, weddingId, hint, slot, shape, onShapeChange, animation, onAnimationChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [showStyle, setShowStyle] = useState(false);

  const handleFile = async (file: File) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) { toast.error("Image trop lourde (max 15 Mo)"); return; }
    setBusy(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `wedding-${weddingId}/section-${slot}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("gallery").upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("gallery").getPublicUrl(path);
      onChange(data.publicUrl);
      toast.success("Image enregistrée");
      // Auto-open style chooser on first upload
      if (onShapeChange || onAnimationChange) setShowStyle(true);
    } catch (e: any) {
      toast.error(e.message || "Erreur d'upload");
    } finally {
      setBusy(false);
    }
  };

  const supportsStyle = !!(onShapeChange || onAnimationChange);

  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">{label}</label>
      {value ? (
        <div className="relative group">
          <img src={value} alt={label} className="w-full h-44 object-cover border border-border" />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
            <button type="button" onClick={() => inputRef.current?.click()} className="px-3 py-2 bg-white text-soft-black text-xs uppercase tracking-widest">Remplacer</button>
            <button type="button" onClick={() => onChange(null)} className="px-3 py-2 bg-destructive text-white text-xs uppercase tracking-widest"><X className="w-3 h-3 inline" /> Retirer</button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="w-full h-44 border-2 border-dashed border-border hover:border-gold-dark transition-colors flex flex-col items-center justify-center gap-2 text-foreground/50 hover:text-gold-dark"
        >
          {busy ? <Loader2 className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
          <span className="text-xs uppercase tracking-widest">{busy ? "Envoi…" : "Choisir une image"}</span>
        </button>
      )}
      {hint && <p className="text-[11px] text-foreground/50 mt-1.5 italic">{hint}</p>}

      {supportsStyle && value && (
        <div className="mt-2">
          <button type="button" onClick={() => setShowStyle(s => !s)} className="text-[11px] text-gold-dark uppercase tracking-widest flex items-center gap-1 hover:underline">
            <Sparkles className="w-3 h-3" /> Forme & animation {showStyle ? "▲" : "▼"}
          </button>
          {showStyle && (
            <div className="mt-2 p-3 border border-border bg-card space-y-3">
              {onShapeChange && (
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-foreground/60 mb-1.5">Forme</div>
                  <div className="flex flex-wrap gap-1.5">
                    {SHAPES.map(s => (
                      <button key={s.id} type="button"
                        onClick={() => onShapeChange(s.id === "default" ? null : s.id)}
                        className={`px-2 py-1 text-[11px] border ${ (shape || "default") === s.id ? "border-gold-dark text-gold-dark" : "border-border text-foreground/70"}`}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {onAnimationChange && (
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-foreground/60 mb-1.5">Animation</div>
                  <div className="flex flex-wrap gap-1.5">
                    {ANIMATIONS.map(a => (
                      <button key={a.id} type="button"
                        onClick={() => onAnimationChange(a.id === "none" ? null : a.id)}
                        className={`px-2 py-1 text-[11px] border ${ (animation || "none") === a.id ? "border-gold-dark text-gold-dark" : "border-border text-foreground/70"}`}>
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[10px] text-foreground/50">Si "Défaut", la forme globale (réglages → Options) s'applique.</p>
            </div>
          )}
        </div>
      )}

      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
    </div>
  );
}
