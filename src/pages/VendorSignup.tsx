import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Briefcase, Loader2, Upload, X, CheckCircle2, Image as ImageIcon, Video } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

const schema = z.object({
  name: z.string().trim().min(1, "Nom requis").max(120),
  company_name: z.string().trim().max(160).optional(),
  service_type: z.string().trim().min(1, "Catégorie requise").max(80),
  contact_email: z.string().trim().email("Email invalide").max(255),
  contact_phone: z.string().trim().max(50).optional(),
  website: z.string().trim().max(255).optional(),
  city: z.string().trim().max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  youtube_url: z.string().trim().max(255).optional(),
});

const CATEGORIES = [
  "Photographe", "Vidéaste", "Traiteur", "Fleuriste", "DJ / Musique",
  "Décorateur·rice", "Wedding planner", "Robe & costume", "Lieu de réception",
  "Pâtisserie / Wedding cake", "Coiffure & maquillage", "Voiture / Transport",
  "Officiant·e", "Animation", "Autre",
];

export default function VendorSignup() {
  const [f, setF] = useState({
    name: "", company_name: "", service_type: "", contact_email: "",
    contact_phone: "", website: "", city: "", description: "", youtube_url: "",
  });
  const [photos, setPhotos] = useState<string[]>([]);
  const [videos, setVideos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);

  async function uploadFiles(files: FileList | null, kind: "photos" | "videos") {
    if (!files || !files.length) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        if (file.size > 50 * 1024 * 1024) { toast.error(`${file.name} trop volumineux (max 50 Mo)`); continue; }
        const form = new FormData();
        form.append("kind", "vendor_submission");
        form.append("file", file);
        const { data, error } = await supabase.functions.invoke("public-media-upload", { body: form });
        if (error || !data?.publicUrl) { toast.error(error?.message || data?.error || "Échec de l'envoi"); continue; }
        urls.push(data.publicUrl);
      }
      if (kind === "photos") setPhotos(prev => [...prev, ...urls]);
      else setVideos(prev => [...prev, ...urls]);
    } finally { setUploading(false); }
  }

  async function submit() {
    const parsed = schema.safeParse(f);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0]?.message || "Formulaire incomplet");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("vendor_submissions").insert({
      ...parsed.data,
      photos, videos,
      status: "pending",
    } as any);
    setSubmitting(false);
    if (error) { toast.error(error.message); return; }
    setDone(true);
  }

  if (done) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
        <div className="max-w-md text-center">
          <CheckCircle2 className="w-16 h-16 mx-auto text-gold-dark mb-4" strokeWidth={1} />
          <h1 className="display text-3xl mb-3">Merci !</h1>
          <p className="text-sm text-soft-black/70">Votre candidature a bien été envoyée. Notre équipe vous répondra sous quelques jours après validation.</p>
          <Link to="/" className="inline-block mt-6 px-6 py-2 border border-soft-black/20 hover:border-gold-dark text-xs uppercase tracking-widest">Retour au site</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory text-soft-black">
      <header className="border-b border-soft-black/10 bg-white">
        <div className="max-w-3xl mx-auto px-4 py-5 flex items-center justify-between">
          <Link to="/" className="display text-xl">Noces de Cana</Link>
          <Link to="/" className="text-xs uppercase tracking-widest text-soft-black/60 hover:text-gold-dark">Retour</Link>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <Briefcase className="w-10 h-10 mx-auto text-gold-dark mb-3" strokeWidth={1} />
          <h1 className="display text-4xl mb-2">Rejoignez nos prestataires</h1>
          <p className="text-sm text-soft-black/60 max-w-xl mx-auto">
            Photographe, traiteur, fleuriste, DJ… Remplissez ce formulaire pour être référencé auprès des couples utilisant Noces de Cana. Notre équipe valide chaque candidature.
          </p>
        </div>

        <div className="bg-white border border-soft-black/10 p-6 md:p-8 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Nom de l'entreprise / Enseigne *">
              <input value={f.company_name} onChange={e => setF({ ...f, company_name: e.target.value })} className="input" />
            </Field>
            <Field label="Catégorie *">
              <select value={f.service_type} onChange={e => setF({ ...f, service_type: e.target.value })} className="input">
                <option value="">— Choisissez —</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Nom du contact *">
              <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} className="input" placeholder="Prénom Nom" />
            </Field>
            <Field label="Ville / Zone d'intervention">
              <input value={f.city} onChange={e => setF({ ...f, city: e.target.value })} className="input" />
            </Field>
            <Field label="Email *">
              <input type="email" value={f.contact_email} onChange={e => setF({ ...f, contact_email: e.target.value })} className="input" />
            </Field>
            <Field label="Téléphone">
              <input value={f.contact_phone} onChange={e => setF({ ...f, contact_phone: e.target.value })} className="input" />
            </Field>
            <div className="md:col-span-2">
              <Field label="Site web / Instagram">
                <input value={f.website} onChange={e => setF({ ...f, website: e.target.value })} className="input" placeholder="https://…" />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Présentation / Description">
                <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} rows={5} maxLength={2000} className="input" placeholder="Parlez de votre activité, votre style, vos prestations…" />
              </Field>
            </div>
          </div>

          {/* Photos */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs uppercase tracking-widest text-soft-black/60 flex items-center gap-1"><ImageIcon className="w-3 h-3" /> Photos (portfolio)</label>
              <button type="button" onClick={() => photoRef.current?.click()} className="text-xs uppercase tracking-widest px-3 py-1.5 border border-soft-black/20 hover:border-gold-dark flex items-center gap-1">
                {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />} Ajouter
              </button>
              <input ref={photoRef} type="file" accept="image/*" multiple hidden onChange={e => uploadFiles(e.target.files, "photos")} />
            </div>
            {photos.length > 0 && (
              <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                {photos.map((url, i) => (
                  <div key={i} className="relative aspect-square group">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => setPhotos(p => p.filter((_, k) => k !== i))} className="absolute top-1 right-1 bg-soft-black/70 text-white p-1 rounded-full opacity-0 group-hover:opacity-100"><X className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Videos */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs uppercase tracking-widest text-soft-black/60 flex items-center gap-1"><Video className="w-3 h-3" /> Vidéos</label>
              <button type="button" onClick={() => videoRef.current?.click()} className="text-xs uppercase tracking-widest px-3 py-1.5 border border-soft-black/20 hover:border-gold-dark flex items-center gap-1">
                {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />} Ajouter
              </button>
              <input ref={videoRef} type="file" accept="video/*" multiple hidden onChange={e => uploadFiles(e.target.files, "videos")} />
            </div>
            {videos.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {videos.map((url, i) => (
                  <div key={i} className="relative">
                    <video src={url} controls className="w-full bg-black" />
                    <button type="button" onClick={() => setVideos(v => v.filter((_, k) => k !== i))} className="absolute top-1 right-1 bg-soft-black/70 text-white p-1 rounded-full"><X className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Field label="Lien YouTube (facultatif)">
            <input value={f.youtube_url} onChange={e => setF({ ...f, youtube_url: e.target.value })} className="input" placeholder="https://youtube.com/watch?v=…" />
          </Field>

          <button onClick={submit} disabled={submitting || uploading}
            className="w-full bg-soft-black text-ivory py-3 text-xs uppercase tracking-widest hover:bg-gold-dark disabled:opacity-40 flex items-center justify-center gap-2">
            {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Envoi…</> : "Envoyer ma candidature"}
          </button>
          <p className="text-[11px] text-soft-black/50 text-center">Après validation par notre équipe, votre fiche sera visible auprès des couples inscrits sur la plateforme.</p>
        </div>
      </div>

      <style>{`.input { width: 100%; background: white; border: 1px solid rgba(0,0,0,0.15); padding: 0.5rem 0.75rem; font-size: 0.875rem; }
        .input:focus { outline: none; border-color: hsl(var(--gold-dark, 40 30% 50%)); }`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: any }) {
  return <div><label className="text-xs uppercase tracking-widest text-soft-black/60 block mb-1">{label}</label>{children}</div>;
}
