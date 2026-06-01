import { useEffect, useRef, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, X, Mail, Phone, Globe, Star, Trash2, Upload, Image as ImageIcon, Video, Youtube, Loader2 } from "lucide-react";

export default function AdminVendors() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("vendors").select("*").is("wedding_id", null).order("created_at", { ascending: false });
    setVendors(data || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  return (
    <AdminLayout title="Prestataires plateforme">
      <div className="flex justify-between items-center mb-6">
        <p className="text-sm text-slate-600">Ces prestataires sont visibles par tous les comptes mariés.</p>
        <button onClick={() => { setEditing(null); setOpen(true); }} className="px-4 py-2 bg-slate-900 text-white text-sm rounded flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nouveau prestataire
        </button>
      </div>

      {loading ? <Loader2 className="w-5 h-5 animate-spin text-slate-500" /> : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vendors.map(v => {
            const cover = (v.photos && v.photos[0]) || null;
            return (
              <div key={v.id} onClick={() => { setEditing(v); setOpen(true); }} className="bg-white border border-slate-200 rounded cursor-pointer hover:shadow overflow-hidden">
                {cover && <img src={cover} alt="" className="w-full h-40 object-cover" />}
                <div className="p-4">
                  <div className="font-semibold text-slate-900">{v.company_name || v.name}</div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">{v.service_type}</div>
                  {v.description && <p className="text-sm text-slate-600 mt-2 line-clamp-2">{v.description}</p>}
                  <div className="text-xs text-slate-500 space-y-1 mt-2">
                    {v.contact_email && <div className="flex items-center gap-1"><Mail className="w-3 h-3" /> {v.contact_email}</div>}
                    {v.contact_phone && <div className="flex items-center gap-1"><Phone className="w-3 h-3" /> {v.contact_phone}</div>}
                  </div>
                </div>
              </div>
            );
          })}
          {vendors.length === 0 && <div className="col-span-full text-center text-slate-400 py-12">Aucun prestataire</div>}
        </div>
      )}

      {open && <AdminVendorModal v={editing} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />}
    </AdminLayout>
  );
}

function youtubeEmbed(url: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

function AdminVendorModal({ v, onClose, onSaved }: any) {
  const [f, setF] = useState({
    name: v?.name || "",
    company_name: v?.company_name || "",
    first_name: v?.first_name || "",
    last_name: v?.last_name || "",
    service_type: v?.service_type || "",
    description: v?.description || "",
    website: v?.website || "",
    contact_email: v?.contact_email || "",
    contact_phone: v?.contact_phone || "",
    photos: (v?.photos || []) as string[],
    videos: (v?.videos || []) as string[],
    youtube_url: v?.youtube_url || "",
    satisfaction: v?.satisfaction || 0,
  });
  const [uploading, setUploading] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);

  const uploadFiles = async (files: FileList | null, kind: "photos" | "videos") => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const path = `platform/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${file.name}`;
        const { error } = await supabase.storage.from("vendors").upload(path, file, { upsert: false });
        if (error) { toast.error(error.message); continue; }
        const { data } = supabase.storage.from("vendors").getPublicUrl(path);
        urls.push(data.publicUrl);
      }
      setF(prev => ({ ...prev, [kind]: [...prev[kind], ...urls] }));
    } finally { setUploading(false); }
  };

  const removeMedia = (kind: "photos" | "videos", idx: number) => {
    setF(prev => ({ ...prev, [kind]: prev[kind].filter((_, i) => i !== idx) }));
  };

  const save = async () => {
    const displayName = (f.company_name || f.name || `${f.first_name} ${f.last_name}`.trim()).trim();
    if (!displayName) return toast.error("Nom requis");
    const payload: any = { ...f, name: f.name || displayName, wedding_id: null };
    const res = v?.id ? await supabase.from("vendors").update(payload).eq("id", v.id) : await supabase.from("vendors").insert(payload);
    if (res.error) toast.error(res.error.message); else { toast.success("Enregistré"); onSaved(); }
  };
  const del = async () => {
    if (!confirm("Supprimer ce prestataire ?")) return;
    const { error } = await supabase.from("vendors").delete().eq("id", v.id);
    if (error) toast.error(error.message); else onSaved();
  };

  const embed = youtubeEmbed(f.youtube_url);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between mb-4"><h2 className="text-xl font-semibold">Prestataire plateforme</h2><button onClick={onClose}><X /></button></div>
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Nom de l'entreprise"><input value={f.company_name} onChange={e => setF({ ...f, company_name: e.target.value })} className="w-full border border-slate-300 rounded py-2 px-3" /></Field>
            <Field label="Type de service"><input value={f.service_type} onChange={e => setF({ ...f, service_type: e.target.value })} placeholder="Photographe, Traiteur…" className="w-full border border-slate-300 rounded py-2 px-3" /></Field>
            <Field label="Prénom du contact"><input value={f.first_name} onChange={e => setF({ ...f, first_name: e.target.value })} className="w-full border border-slate-300 rounded py-2 px-3" /></Field>
            <Field label="Nom du contact"><input value={f.last_name} onChange={e => setF({ ...f, last_name: e.target.value })} className="w-full border border-slate-300 rounded py-2 px-3" /></Field>
            <Field label="Email"><input value={f.contact_email} onChange={e => setF({ ...f, contact_email: e.target.value })} className="w-full border border-slate-300 rounded py-2 px-3" /></Field>
            <Field label="Téléphone"><input value={f.contact_phone} onChange={e => setF({ ...f, contact_phone: e.target.value })} className="w-full border border-slate-300 rounded py-2 px-3" /></Field>
            <div className="md:col-span-2"><Field label={<span className="flex items-center gap-1"><Globe className="w-3 h-3" /> Site web</span>}><input value={f.website} onChange={e => setF({ ...f, website: e.target.value })} placeholder="https://…" className="w-full border border-slate-300 rounded py-2 px-3" /></Field></div>
          </div>
          <Field label="Description"><textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} rows={3} className="w-full border border-slate-300 rounded py-2 px-3" /></Field>

          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs uppercase tracking-wide text-slate-500 flex items-center gap-1"><ImageIcon className="w-3 h-3" /> Photos</label>
              <button onClick={() => photoRef.current?.click()} type="button" className="text-xs flex items-center gap-1 px-3 py-1.5 border border-slate-300 rounded hover:bg-slate-50">
                {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />} Ajouter
              </button>
              <input ref={photoRef} type="file" accept="image/*" multiple className="hidden" onChange={e => uploadFiles(e.target.files, "photos")} />
            </div>
            {f.photos.length > 0 && (
              <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                {f.photos.map((url, i) => (
                  <div key={i} className="relative group aspect-square">
                    <img src={url} alt="" className="w-full h-full object-cover rounded" />
                    <button type="button" onClick={() => removeMedia("photos", i)} className="absolute top-1 right-1 bg-black/60 text-white p-1 rounded opacity-0 group-hover:opacity-100"><X className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs uppercase tracking-wide text-slate-500 flex items-center gap-1"><Video className="w-3 h-3" /> Vidéos</label>
              <button onClick={() => videoRef.current?.click()} type="button" className="text-xs flex items-center gap-1 px-3 py-1.5 border border-slate-300 rounded hover:bg-slate-50">
                {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />} Charger
              </button>
              <input ref={videoRef} type="file" accept="video/*" multiple className="hidden" onChange={e => uploadFiles(e.target.files, "videos")} />
            </div>
            {f.videos.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {f.videos.map((url, i) => (
                  <div key={i} className="relative group">
                    <video src={url} controls className="w-full rounded bg-black" />
                    <button type="button" onClick={() => removeMedia("videos", i)} className="absolute top-1 right-1 bg-black/60 text-white p-1 rounded"><X className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Field label={<span className="flex items-center gap-1"><Youtube className="w-3 h-3" /> Lien YouTube</span>}>
            <input value={f.youtube_url} onChange={e => setF({ ...f, youtube_url: e.target.value })} placeholder="https://youtube.com/watch?v=…" className="w-full border border-slate-300 rounded py-2 px-3" />
          </Field>
          {embed && <div className="aspect-video"><iframe src={embed} title="YouTube" className="w-full h-full rounded" allowFullScreen /></div>}

          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">Note</div>
            <div className="flex gap-1">{[1,2,3,4,5].map(n => <button key={n} type="button" onClick={() => setF({ ...f, satisfaction: n })}><Star className={`w-6 h-6 ${n <= f.satisfaction ? "fill-yellow-400 text-yellow-400" : "text-slate-300"}`} /></button>)}</div>
          </div>

          <div className="flex justify-between gap-3 pt-3">
            {v?.id && <button onClick={del} className="text-red-600 text-sm flex items-center gap-1"><Trash2 className="w-4 h-4" /> Supprimer</button>}
            <button onClick={save} disabled={uploading} className="ml-auto px-6 py-2 bg-slate-900 text-white text-sm rounded disabled:opacity-50">Enregistrer</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: any; children: any }) {
  return <div><label className="text-xs uppercase tracking-wide text-slate-500 block mb-1">{label}</label>{children}</div>;
}
