import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Camera, Loader2, Upload, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function PhotoUpload() {
  const { slug } = useParams();
  const [wedding, setWedding] = useState<any>(null);
  const [name, setName] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!slug) return;
    supabase.from("weddings").select("id, partner1_name, partner2_name, primary_color").eq("slug", slug).maybeSingle().then(({ data }) => setWedding(data));
  }, [slug]);

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const list = Array.from(e.target.files || []).filter(f => f.size <= 10 * 1024 * 1024).slice(0, 20);
    setFiles(list);
  }

  async function upload() {
    if (!wedding || !name.trim() || files.length === 0) { toast.error("Prénom et photos requis"); return; }
    setUploading(true); setProgress(0);
    let ok = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const ext = f.name.split(".").pop() || "jpg";
      const path = `${wedding.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("gallery").upload(path, f, { contentType: f.type });
      if (!upErr) {
        await supabase.from("gallery_photos").insert({ wedding_id: wedding.id, storage_path: path, uploader_name: name });
        ok++;
      }
      setProgress(Math.round(((i + 1) / files.length) * 100));
    }
    setUploading(false);
    if (ok > 0) { setDone(true); toast.success(`${ok} photo${ok > 1 ? "s" : ""} envoyée${ok > 1 ? "s" : ""} !`); }
    else toast.error("Erreur lors de l'envoi");
  }

  if (!wedding) return <div className="min-h-screen flex items-center justify-center bg-ivory"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory text-soft-black p-6">
        <div className="text-center max-w-md">
          <CheckCircle2 className="w-16 h-16 mx-auto text-gold-dark mb-4" strokeWidth={1} />
          <h1 className="display text-3xl mb-3">Merci {name} !</h1>
          <p className="text-sm text-soft-black/70">Vos photos ont bien été envoyées à {wedding.partner1_name} et {wedding.partner2_name}. Elles apparaîtront dans la galerie après validation.</p>
          <button onClick={() => { setDone(false); setFiles([]); setProgress(0); }} className="mt-6 px-6 py-2 border border-soft-black/20 hover:border-gold-dark text-xs uppercase tracking-widest">Envoyer d'autres photos</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory text-soft-black flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <Camera className="w-10 h-10 mx-auto text-gold-dark mb-3" strokeWidth={1} />
          <h1 className="display text-3xl">Partagez vos photos !</h1>
          <p className="text-sm text-soft-black/60 mt-2">Aidez {wedding.partner1_name} & {wedding.partner2_name} à constituer leurs souvenirs.</p>
        </div>
        <div className="bg-white border border-soft-black/10 p-6 space-y-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-soft-black/60">Votre prénom</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full border border-soft-black/15 px-3 py-2 text-sm focus:outline-none focus:border-gold-dark" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-soft-black/60">Vos photos (jusqu'à 20, max 10 Mo chacune)</label>
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic" onChange={onPick}
              className="mt-1 w-full text-sm file:mr-3 file:px-4 file:py-2 file:border-0 file:bg-soft-black file:text-ivory file:text-xs file:uppercase file:tracking-widest hover:file:bg-gold-dark" />
            {files.length > 0 && <div className="mt-2 text-xs text-soft-black/60">{files.length} photo{files.length > 1 ? "s" : ""} sélectionnée{files.length > 1 ? "s" : ""}</div>}
          </div>
          {uploading && (
            <div>
              <div className="h-1 bg-soft-black/10 overflow-hidden"><div className="h-full bg-gold-dark transition-all" style={{ width: `${progress}%` }} /></div>
              <div className="text-xs text-soft-black/60 mt-1 text-center">{progress}%</div>
            </div>
          )}
          <button onClick={upload} disabled={uploading || !files.length || !name.trim()}
            className="w-full bg-soft-black text-ivory py-3 text-xs uppercase tracking-widest hover:bg-gold-dark disabled:opacity-40 flex items-center justify-center gap-2">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Envoyer mes photos
          </button>
        </div>
      </div>
    </div>
  );
}
