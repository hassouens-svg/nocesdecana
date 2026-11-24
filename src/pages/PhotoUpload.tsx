import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Camera, Loader2, Upload, CheckCircle2, X, ImagePlus, Video, Mic, Square, Heart, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { tablePaymentUrl } from "@/lib/tablePage";
import { withSiteNames } from "@/lib/envelope";

/**
 * Public share page — invités envoient un souvenir :
 *   - jusqu'à 3 photos
 *   - OU 1 vidéo (max 10 sec)
 *   - OU 1 note audio
 * Chaque envoi peut inclure un petit message.
 */

const MAX_PHOTOS = 3;
const MAX_VIDEO_SIZE = 60 * 1024 * 1024; // 60 MB
const MAX_VIDEO_DURATION = 10; // seconds
const MAX_AUDIO_DURATION = 60; // 60s cap on audio note

type Mode = "photo" | "video" | "audio";

export default function PhotoUpload() {
  const { slug } = useParams();
  const [wedding, setWedding] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [caption, setCaption] = useState("");
  const [mode, setMode] = useState<Mode>("photo");
  const [photos, setPhotos] = useState<File[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [audio, setAudio] = useState<Blob | null>(null);
  const [audioDuration, setAudioDuration] = useState(0);
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef<number>(0);
  const recordTimerRef = useRef<any>(null);

  useEffect(() => {
    if (!slug) return;
    (supabase as any).rpc("get_public_wedding", { _slug: slug })
      .then(({ data }: { data: any }) => { setWedding(withSiteNames(data) ?? null); setLoading(false); });
  }, [slug]);

  // Reset selection when switching mode
  useEffect(() => {
    setPhotos([]); setVideo(null); setAudio(null); setAudioDuration(0);
  }, [mode]);

  // Photo handling
  const onPickPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files).slice(0, MAX_PHOTOS - photos.length);
    setPhotos(prev => [...prev, ...files].slice(0, MAX_PHOTOS));
    e.target.value = "";
  };
  const removePhoto = (i: number) => setPhotos(prev => prev.filter((_, k) => k !== i));

  // Video handling — enforce 10s duration
  const onPickVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_VIDEO_SIZE) { toast.error("Vidéo trop lourde (max 60 Mo)"); return; }
    // check duration
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.src = url;
    await new Promise<void>((res) => { v.onloadedmetadata = () => res(); });
    URL.revokeObjectURL(url);
    if (v.duration > MAX_VIDEO_DURATION + 0.5) {
      toast.error(`Vidéo trop longue (${Math.round(v.duration)}s). Max ${MAX_VIDEO_DURATION} secondes.`);
      return;
    }
    setVideo(file);
  };

  // Audio recording
  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        setAudio(blob);
        setAudioDuration(Math.round((Date.now() - recordStartRef.current) / 1000));
        stream.getTracks().forEach(t => t.stop());
      };
      mediaRecorderRef.current = mr;
      recordStartRef.current = Date.now();
      mr.start();
      setRecording(true);
      // Auto-stop after MAX_AUDIO_DURATION
      recordTimerRef.current = setTimeout(() => stopRecording(), MAX_AUDIO_DURATION * 1000);
    } catch (err: any) {
      toast.error("Micro non accessible. Autorisez l'accès dans votre navigateur.");
    }
  }
  function stopRecording() {
    if (recordTimerRef.current) clearTimeout(recordTimerRef.current);
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  const hasSelection = mode === "photo" ? photos.length > 0 : mode === "video" ? !!video : !!audio;

  async function uploadOneFile(blob: Blob | File, ext: string, mediaType: "photo" | "video" | "audio", duration?: number) {
    const contentType = blob.type || (mediaType === "photo" ? "image/jpeg" : mediaType === "video" ? "video/mp4" : "audio/webm");
    const form = new FormData();
    form.append("kind", "gallery");
    form.append("wedding_id", wedding.id);
    form.append("ext", ext);
    form.append("file", blob instanceof File ? blob : new File([blob], `souvenir.${ext}`, { type: contentType }));
    const { data: upData, error: upErr } = await supabase.functions.invoke("public-media-upload", { body: form });
    if (upErr || !upData?.path) throw upErr || new Error(upData?.error || "Échec de l'envoi du fichier");
    const path = upData.path as string;
    const { error: insErr } = await supabase.from("gallery_photos").insert({
      wedding_id: wedding.id,
      storage_path: path,
      uploader_name: name || "Invité",
      media_type: mediaType,
      caption: caption.trim() || null,
      duration_seconds: duration || null,
    });
    if (insErr) throw insErr;
  }

  async function send() {
    if (!wedding) return;
    if (!name.trim()) { toast.error("Indiquez votre prénom"); return; }
    if (!hasSelection) { toast.error("Ajoutez un souvenir avant d'envoyer"); return; }
    setUploading(true);
    try {
      if (mode === "photo") {
        for (const f of photos) {
          const ext = (f.name.split(".").pop() || "jpg").toLowerCase();
          await uploadOneFile(f, ext, "photo");
        }
      } else if (mode === "video" && video) {
        const ext = (video.name.split(".").pop() || "mp4").toLowerCase();
        await uploadOneFile(video, ext, "video");
      } else if (mode === "audio" && audio) {
        const ext = (audio.type.includes("mp4") || audio.type.includes("m4a")) ? "m4a" : "webm";
        await uploadOneFile(audio, ext, "audio", audioDuration);
      }
      setDone(true);
    } catch (err: any) {
      toast.error(err?.message || "Erreur d'envoi");
    } finally {
      setUploading(false);
    }
  }

  function reset() {
    setPhotos([]); setVideo(null); setAudio(null); setAudioDuration(0);
    setCaption(""); setDone(false);
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-ivory"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;
  if (!wedding || wedding.is_suspended) return <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">Page introuvable</div>;
  const paymentUrl = tablePaymentUrl(wedding.table_page_enabled, wedding.table_page_button_url);
  const couplePhoto = wedding.table_page_photo_url || wedding.couple_photo_url || wedding.hero_image_url;

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory text-soft-black p-6">
        <div className="text-center max-w-md">
          <CheckCircle2 className="w-16 h-16 mx-auto text-gold-dark mb-4" strokeWidth={1} />
          <h1 className="display text-3xl mb-3">Merci {name} !</h1>
          <p className="text-sm text-soft-black/70">Votre souvenir a bien été envoyé à {wedding.partner1_name} & {wedding.partner2_name}. Il apparaîtra après validation.</p>
          <button onClick={reset} className="mt-6 px-6 py-2 border border-soft-black/20 hover:border-gold-dark text-xs uppercase tracking-widest">Envoyer un autre souvenir</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="w-full px-4 py-8 md:px-10 md:py-12">
        {wedding.table_page_enabled && (
          <section className="mx-auto w-full max-w-2xl text-center pb-10 mb-10 border-b border-border" aria-label="Dons et paiement">
            {couplePhoto && <img src={couplePhoto} alt={`${wedding.partner1_name} & ${wedding.partner2_name}`} className="w-full h-64 md:h-80 object-cover rounded-md mb-6" />}
            <Heart className="w-6 h-6 mx-auto text-primary mb-3" strokeWidth={1.3} />
            <h1 className="display text-3xl md:text-4xl notranslate" translate="no">{wedding.partner1_name} & {wedding.partner2_name}</h1>
            {wedding.table_page_message && <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{wedding.table_page_message}</p>}
            {paymentUrl && <Button asChild size="lg" className="mt-6 w-full h-auto min-h-12 whitespace-normal py-3"><a href={paymentUrl} target="_blank" rel="noopener noreferrer">{wedding.table_page_button_label || "Participer à notre cagnotte"}<ExternalLink /></a></Button>}
          </section>
        )}
      <section className="w-full max-w-2xl mx-auto" aria-label="Déposer un souvenir">
        <div className="text-center mb-6">
          <Camera className="w-10 h-10 mx-auto text-gold-dark mb-2" strokeWidth={1} />
          <h2 className="display text-3xl notranslate" translate="no">Partagez un souvenir</h2>
          {wedding.table_page_footer_text && <p className="text-sm text-muted-foreground mt-3 whitespace-pre-line">{wedding.table_page_footer_text}</p>}
          <p className="text-sm text-soft-black/60 mt-1">Pour <span className="notranslate" translate="no">{wedding.partner1_name} & {wedding.partner2_name}</span></p>
          <p className="text-xs text-soft-black/50 mt-1">3 photos max · ou 1 vidéo de 10s · ou une note vocale</p>
        </div>

        <div className="border-t border-border pt-6 space-y-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-soft-black/60">Votre prénom</label>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="mt-1 w-full border border-soft-black/15 px-3 py-2 text-sm focus:outline-none focus:border-gold-dark" placeholder="Marie, Paul…" />
          </div>

          {/* Mode switcher */}
          <div className="grid grid-cols-3 gap-2">
            {([
              { k: "photo", icon: ImagePlus, label: "Photos" },
              { k: "video", icon: Video, label: "Vidéo 10s" },
              { k: "audio", icon: Mic, label: "Note audio" },
            ] as const).map(t => (
              <button key={t.k} onClick={() => setMode(t.k)}
                className={`flex flex-col items-center gap-1 py-3 border text-xs uppercase tracking-widest transition-all ${
                  mode === t.k ? "border-gold-dark bg-gold-light/10 text-soft-black" : "border-soft-black/15 text-soft-black/60 hover:border-soft-black/30"
                }`}>
                <t.icon className="w-5 h-5" strokeWidth={1.5} />
                {t.label}
              </button>
            ))}
          </div>

          {/* Photo mode */}
          {mode === "photo" && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {photos.map((f, i) => (
                  <div key={i} className="relative aspect-square bg-soft-black/5 border border-soft-black/10">
                    <img src={URL.createObjectURL(f)} alt="" className="w-full h-full object-cover" />
                    <button onClick={() => removePhoto(i)} className="absolute top-1 right-1 bg-soft-black/70 text-white p-1 rounded-full"><X className="w-3 h-3" /></button>
                  </div>
                ))}
                {photos.length < MAX_PHOTOS && (
                  <button onClick={() => photoInputRef.current?.click()}
                    className="aspect-square border-2 border-dashed border-soft-black/20 hover:border-gold-dark flex flex-col items-center justify-center gap-1 text-soft-black/50 hover:text-gold-dark">
                    <ImagePlus className="w-6 h-6" strokeWidth={1} />
                    <span className="text-[10px] uppercase tracking-widest">Ajouter</span>
                  </button>
                )}
              </div>
              <input ref={photoInputRef} type="file" accept="image/*" capture="environment" multiple hidden onChange={onPickPhotos} />
              <p className="text-xs text-soft-black/50 text-center">{photos.length}/{MAX_PHOTOS} photos · l'appareil photo s'ouvre directement sur mobile</p>
            </div>
          )}

          {/* Video mode */}
          {mode === "video" && (
            <div className="space-y-3">
              {video ? (
                <div className="relative">
                  <video src={URL.createObjectURL(video)} controls className="w-full max-h-80 bg-black" />
                  <button onClick={() => setVideo(null)} className="absolute top-2 right-2 bg-soft-black/70 text-white p-1.5 rounded-full"><X className="w-4 h-4" /></button>
                </div>
              ) : (
                <button onClick={() => videoInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-soft-black/20 hover:border-gold-dark py-12 flex flex-col items-center gap-2 text-soft-black/60 hover:text-gold-dark">
                  <Video className="w-10 h-10" strokeWidth={1} />
                  <span className="text-sm">Enregistrer ou choisir une vidéo</span>
                  <span className="text-xs">10 secondes max</span>
                </button>
              )}
              <input ref={videoInputRef} type="file" accept="video/*" capture="environment" hidden onChange={onPickVideo} />
            </div>
          )}

          {/* Audio mode */}
          {mode === "audio" && (
            <div className="space-y-3">
              {audio ? (
                <div className="border border-soft-black/10 p-4 flex items-center gap-3">
                  <Mic className="w-6 h-6 text-gold-dark" strokeWidth={1} />
                  <div className="flex-1">
                    <div className="text-sm">Note audio · {audioDuration}s</div>
                    <audio src={URL.createObjectURL(audio)} controls className="w-full mt-1" />
                  </div>
                  <button onClick={() => { setAudio(null); setAudioDuration(0); }} className="text-soft-black/50 hover:text-destructive"><X className="w-4 h-4" /></button>
                </div>
              ) : recording ? (
                <button onClick={stopRecording}
                  className="w-full py-8 bg-destructive/10 border-2 border-destructive text-destructive flex flex-col items-center gap-2 animate-pulse">
                  <Square className="w-8 h-8 fill-current" />
                  <span className="text-sm uppercase tracking-widest">Arrêter l'enregistrement</span>
                </button>
              ) : (
                <button onClick={startRecording}
                  className="w-full border-2 border-dashed border-soft-black/20 hover:border-gold-dark py-12 flex flex-col items-center gap-2 text-soft-black/60 hover:text-gold-dark">
                  <Mic className="w-10 h-10" strokeWidth={1} />
                  <span className="text-sm">Enregistrer une note vocale</span>
                  <span className="text-xs">Un mot doux pour les mariés</span>
                </button>
              )}
            </div>
          )}

          {/* Caption */}
          <div>
            <label className="text-xs uppercase tracking-widest text-soft-black/60">Un petit mot (facultatif)</label>
            <textarea value={caption} onChange={e => setCaption(e.target.value)} rows={2} maxLength={280}
              placeholder="Une anecdote, un vœu, une émotion…"
              className="mt-1 w-full border border-soft-black/15 px-3 py-2 text-sm focus:outline-none focus:border-gold-dark resize-none" />
          </div>

          <button onClick={send} disabled={uploading || !hasSelection || !name.trim()}
            className="w-full bg-soft-black text-ivory py-3 text-xs uppercase tracking-widest hover:bg-gold-dark disabled:opacity-40 flex items-center justify-center gap-2">
            {uploading ? <><Loader2 className="w-4 h-4 animate-spin" /> Envoi en cours…</> : <><Upload className="w-4 h-4" /> Envoyer mon souvenir</>}
          </button>
        </div>
      </section>
      </main>
    </div>
  );
}
