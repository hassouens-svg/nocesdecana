import { useEffect, useRef, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Camera, Loader2, Upload, CheckCircle2, X, ImagePlus } from "lucide-react";
import { toast } from "sonner";

/**
 * Massive drag&drop uploader.
 * - Up to 3000 photos per session
 * - No client-side compression: original quality preserved
 * - Parallel uploads (8 at a time) for speed
 * - Per-file status (queued, uploading, done, error)
 */

const MAX_FILES = 3000;
const MAX_SIZE = 50 * 1024 * 1024; // 50 MB
const PARALLEL = 8;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

type Item = {
  id: string;
  file: File;
  preview?: string;
  status: "queued" | "uploading" | "done" | "error";
  error?: string;
};

export default function PhotoUpload() {
  const { slug } = useParams();
  const [wedding, setWedding] = useState<any>(null);
  const [name, setName] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [doneCount, setDoneCount] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!slug) return;
    supabase.from("weddings").select("id, partner1_name, partner2_name, primary_color, secondary_color").eq("slug", slug).maybeSingle().then(({ data }) => setWedding(data));
  }, [slug]);

  // Cleanup previews
  useEffect(() => () => { items.forEach(it => it.preview && URL.revokeObjectURL(it.preview)); }, [items]);

  const addFiles = useCallback((files: FileList | File[]) => {
    const incoming = Array.from(files);
    const filtered = incoming.filter(f =>
      (ACCEPTED.includes(f.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)) &&
      f.size <= MAX_SIZE
    );
    if (filtered.length < incoming.length) {
      toast.warning(`${incoming.length - filtered.length} fichier(s) ignoré(s) (format ou taille > 50 Mo).`);
    }
    setItems(prev => {
      const remaining = MAX_FILES - prev.length;
      const toAdd = filtered.slice(0, Math.max(0, remaining)).map(f => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file: f,
        preview: f.type.startsWith("image/") && f.size < 8 * 1024 * 1024 ? URL.createObjectURL(f) : undefined,
        status: "queued" as const,
      }));
      if (filtered.length > toAdd.length) toast.info(`Limite ${MAX_FILES} photos atteinte.`);
      return [...prev, ...toAdd];
    });
  }, []);

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
  };

  const removeItem = (id: string) => setItems(prev => {
    const it = prev.find(i => i.id === id);
    if (it?.preview) URL.revokeObjectURL(it.preview);
    return prev.filter(i => i.id !== id);
  });
  const clearAll = () => { items.forEach(it => it.preview && URL.revokeObjectURL(it.preview)); setItems([]); setDoneCount(0); };

  async function uploadOne(it: Item) {
    setItems(prev => prev.map(p => p.id === it.id ? { ...p, status: "uploading" } : p));
    const ext = (it.file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${wedding.id}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("gallery").upload(path, it.file, {
      contentType: it.file.type || "image/jpeg",
      cacheControl: "3600",
      upsert: false,
    });
    if (upErr) {
      setItems(prev => prev.map(p => p.id === it.id ? { ...p, status: "error", error: upErr.message } : p));
      return false;
    }
    const { error: insErr } = await supabase.from("gallery_photos").insert({
      wedding_id: wedding.id, storage_path: path, uploader_name: name || "Invité",
    });
    if (insErr) {
      setItems(prev => prev.map(p => p.id === it.id ? { ...p, status: "error", error: insErr.message } : p));
      return false;
    }
    setItems(prev => prev.map(p => p.id === it.id ? { ...p, status: "done" } : p));
    setDoneCount(c => c + 1);
    return true;
  }

  async function startUpload() {
    if (!wedding) return;
    if (!name.trim()) { toast.error("Indiquez votre prénom"); return; }
    const queue = items.filter(i => i.status === "queued" || i.status === "error");
    if (!queue.length) { toast.error("Ajoutez des photos à envoyer"); return; }
    setUploading(true);
    // Parallel pool
    let cursor = 0;
    const workers = Array.from({ length: PARALLEL }).map(async () => {
      while (cursor < queue.length) {
        const i = cursor++;
        await uploadOne(queue[i]);
      }
    });
    await Promise.all(workers);
    setUploading(false);
    const okNow = items.filter(i => i.status === "done").length;
    toast.success(`${okNow} photo${okNow > 1 ? "s" : ""} envoyée${okNow > 1 ? "s" : ""} !`);
  }

  if (!wedding) return <div className="min-h-screen flex items-center justify-center bg-ivory"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;

  const total = items.length;
  const done = items.filter(i => i.status === "done").length;
  const errors = items.filter(i => i.status === "error").length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const allDoneAndUploaded = total > 0 && done === total && !uploading;

  if (allDoneAndUploaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory text-soft-black p-6">
        <div className="text-center max-w-md">
          <CheckCircle2 className="w-16 h-16 mx-auto text-gold-dark mb-4" strokeWidth={1} />
          <h1 className="display text-3xl mb-3">Merci {name} !</h1>
          <p className="text-sm text-soft-black/70">{done} photo{done > 1 ? "s" : ""} envoyée{done > 1 ? "s" : ""} à {wedding.partner1_name} et {wedding.partner2_name}. Elles apparaîtront dans la galerie après validation.</p>
          <button onClick={clearAll} className="mt-6 px-6 py-2 border border-soft-black/20 hover:border-gold-dark text-xs uppercase tracking-widest">Envoyer d'autres photos</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory text-soft-black flex items-start justify-center p-4 md:p-8">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-6">
          <Camera className="w-10 h-10 mx-auto text-gold-dark mb-2" strokeWidth={1} />
          <h1 className="display text-3xl">Partagez vos photos !</h1>
          <p className="text-sm text-soft-black/60 mt-1">Aidez {wedding.partner1_name} & {wedding.partner2_name} à constituer leurs souvenirs.</p>
          <p className="text-xs text-soft-black/50 mt-1">Jusqu'à {MAX_FILES} photos · qualité originale préservée · max 50 Mo / fichier</p>
        </div>

        <div className="bg-white border border-soft-black/10 p-4 md:p-6 space-y-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-soft-black/60">Votre prénom</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full border border-soft-black/15 px-3 py-2 text-sm focus:outline-none focus:border-gold-dark" placeholder="Marie, Paul…" />
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`relative border-2 border-dashed transition-all cursor-pointer p-8 text-center ${dragOver ? "border-gold-dark bg-gold-light/10" : "border-soft-black/20 hover:border-gold-dark"}`}
          >
            <ImagePlus className="w-10 h-10 mx-auto text-gold-dark mb-3" strokeWidth={1} />
            <div className="text-sm font-medium">Glissez-déposez vos photos ici</div>
            <div className="text-xs text-soft-black/60 mt-1">ou cliquez pour les sélectionner — tout d'un coup, depuis votre téléphone ou ordinateur</div>
            <input ref={inputRef} type="file" multiple accept="image/*,.heic,.heif" hidden onChange={onPick} />
          </div>

          {total > 0 && (
            <>
              <div className="flex items-center justify-between text-xs">
                <div className="text-soft-black/70">
                  <strong>{total}</strong> photo{total > 1 ? "s" : ""} sélectionnée{total > 1 ? "s" : ""} · <span className="text-gold-dark">{done} envoyée{done > 1 ? "s" : ""}</span>
                  {errors > 0 && <span className="text-destructive"> · {errors} erreur{errors > 1 ? "s" : ""}</span>}
                </div>
                {!uploading && <button onClick={clearAll} className="text-soft-black/50 hover:text-destructive uppercase tracking-widest">Tout retirer</button>}
              </div>

              <div className="h-1 bg-soft-black/10 overflow-hidden">
                <div className="h-full bg-gold-dark transition-all" style={{ width: `${pct}%` }} />
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1 max-h-72 overflow-y-auto p-1 bg-soft-black/5">
                {items.slice(0, 200).map(it => (
                  <div key={it.id} className="relative aspect-square bg-soft-black/10 group">
                    {it.preview ? <img src={it.preview} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-[8px] text-soft-black/40 p-1 break-all">{it.file.name.slice(0, 14)}</div>}
                    <div className={`absolute inset-0 flex items-center justify-center transition-opacity ${
                      it.status === "done" ? "bg-gold-dark/70 opacity-100"
                      : it.status === "uploading" ? "bg-soft-black/50 opacity-100"
                      : it.status === "error" ? "bg-destructive/70 opacity-100"
                      : "opacity-0 group-hover:opacity-100 bg-soft-black/40"
                    }`}>
                      {it.status === "done" && <CheckCircle2 className="w-4 h-4 text-white" />}
                      {it.status === "uploading" && <Loader2 className="w-4 h-4 text-white animate-spin" />}
                      {it.status === "error" && <X className="w-4 h-4 text-white" />}
                      {it.status === "queued" && !uploading && (
                        <button onClick={(e) => { e.stopPropagation(); removeItem(it.id); }} className="text-white"><X className="w-4 h-4" /></button>
                      )}
                    </div>
                  </div>
                ))}
                {items.length > 200 && <div className="col-span-full text-[10px] text-center text-soft-black/50 py-2">+ {items.length - 200} autres photos prêtes à être envoyées…</div>}
              </div>
            </>
          )}

          <button onClick={startUpload} disabled={uploading || !items.length || !name.trim()}
            className="w-full bg-soft-black text-ivory py-3 text-xs uppercase tracking-widest hover:bg-gold-dark disabled:opacity-40 flex items-center justify-center gap-2">
            {uploading ? <><Loader2 className="w-4 h-4 animate-spin" /> Envoi en cours… {pct}%</> : <><Upload className="w-4 h-4" /> Envoyer {total > 0 ? `${total} photo${total > 1 ? "s" : ""}` : "mes photos"}</>}
          </button>
        </div>
      </div>
    </div>
  );
}
