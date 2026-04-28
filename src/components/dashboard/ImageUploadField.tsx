import { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Upload, X, ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Props {
  label: string;
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  weddingId: string;
  hint?: string;
  /** Used to namespace storage path */
  slot: string;
}

/**
 * Reusable image picker that uploads to the public `gallery` bucket
 * and returns the public URL. Used for hero, ceremony, reception, etc.
 */
export function ImageUploadField({ label, value, onChange, weddingId, hint, slot }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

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
    } catch (e: any) {
      toast.error(e.message || "Erreur d'upload");
    } finally {
      setBusy(false);
    }
  };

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
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
    </div>
  );
}
