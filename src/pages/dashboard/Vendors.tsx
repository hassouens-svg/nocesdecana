import { useEffect, useRef, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Star, X, Mail, Phone, AlertCircle, Trash2, Upload, Image as ImageIcon, Video, Youtube, Loader2, Globe } from "lucide-react";
import { toast } from "sonner";
import { differenceInDays, parseISO } from "date-fns";

export default function Vendors() {
  const { wedding } = useWedding();
  const [vendors, setVendors] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("vendors").select("*").eq("wedding_id", wedding.id);
    setVendors(data || []);
  };
  useEffect(() => { load(); }, [wedding]);

  if (!wedding) return null;

  return (
    <DashboardLayout title="Prestataires">
      <div className="flex justify-end mb-6">
        <button onClick={() => { setEditing(null); setOpen(true); }} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Nouveau prestataire</button>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {vendors.map(v => {
          const daysLeft = v.payment_due_date ? differenceInDays(parseISO(v.payment_due_date), new Date()) : null;
          const late = daysLeft !== null && daysLeft < 0;
          const soon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;
          const cover = (v.photos && v.photos[0]) || null;
          return (
            <div key={v.id} onClick={() => { setEditing(v); setOpen(true); }} className="bg-card border border-border cursor-pointer hover:shadow-soft overflow-hidden">
              {cover && <img src={cover} alt="" className="w-full h-40 object-cover" />}
              <div className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="display text-lg">{v.company_name || v.name}</div>
                    <div className="text-xs uppercase tracking-widest text-foreground/60">{v.service_type}</div>
                    {(v.first_name || v.last_name) && <div className="text-xs text-foreground/60 mt-1">{[v.first_name, v.last_name].filter(Boolean).join(" ")}</div>}
                  </div>
                  {late && <span className="text-[10px] bg-destructive text-destructive-foreground px-2 py-1 uppercase tracking-widest">En retard</span>}
                  {soon && !late && <AlertCircle className="w-4 h-4 text-orange-500" />}
                </div>
                {v.description && <p className="text-sm text-foreground/70 mt-2 line-clamp-2">{v.description}</p>}
                <div className="text-sm text-foreground/70 space-y-1 mt-3">
                  {v.contact_email && <div className="flex items-center gap-2"><Mail className="w-3 h-3" /> {v.contact_email}</div>}
                  {v.contact_phone && <div className="flex items-center gap-2"><Phone className="w-3 h-3" /> {v.contact_phone}</div>}
                </div>
                <div className="mt-3 pt-3 border-t border-border flex justify-between text-sm">
                  <span>Total : <strong>{Number(v.contract_amount || 0).toLocaleString("fr-FR")} €</strong></span>
                  {v.satisfaction && <div className="flex">{[...Array(5)].map((_, i) => <Star key={i} className={`w-3 h-3 ${i < v.satisfaction ? "fill-gold text-gold" : "text-border"}`} />)}</div>}
                </div>
              </div>
            </div>
          );
        })}
        {vendors.length === 0 && <div className="col-span-full text-center text-foreground/50 py-12">Aucun prestataire</div>}
      </div>
      {open && <VendorModal v={editing} weddingId={wedding.id} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />}
    </DashboardLayout>
  );
}

function youtubeEmbed(url: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

function VendorModal({ v, weddingId, onClose, onSaved }: any) {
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
    contract_amount: v?.contract_amount || 0,
    deposit_paid: v?.deposit_paid || 0,
    payment_due_date: v?.payment_due_date || "",
    payment_status: v?.payment_status || "none",
    notes: v?.notes || "",
    satisfaction: v?.satisfaction || 0,
    photos: (v?.photos || []) as string[],
    videos: (v?.videos || []) as string[],
    youtube_url: v?.youtube_url || "",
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
        const path = `${weddingId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${file.name}`;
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
    const payload: any = { ...f, name: f.name || displayName, payment_due_date: f.payment_due_date || null, wedding_id: weddingId };
    const res = v?.id ? await supabase.from("vendors").update(payload).eq("id", v.id) : await supabase.from("vendors").insert(payload);
    if (res.error) toast.error(res.error.message); else onSaved();
  };
  const del = async () => { if (!confirm("Supprimer ?")) return; await supabase.from("vendors").delete().eq("id", v.id); onSaved(); };

  const embed = youtubeEmbed(f.youtube_url);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between mb-4"><h2 className="display text-2xl">Prestataire</h2><button onClick={onClose}><X /></button></div>
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-foreground/60">Nom de l'entreprise</label>
              <input value={f.company_name} onChange={e => setF({ ...f, company_name: e.target.value })} placeholder="Ex : BLG Capture" className="w-full bg-card border border-border py-2 px-3 mt-1" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-foreground/60">Type de service</label>
              <input value={f.service_type} onChange={e => setF({ ...f, service_type: e.target.value })} placeholder="Photographe, Traiteur…" className="w-full bg-card border border-border py-2 px-3 mt-1" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-foreground/60">Prénom du contact</label>
              <input value={f.first_name} onChange={e => setF({ ...f, first_name: e.target.value })} placeholder="Prénom" className="w-full bg-card border border-border py-2 px-3 mt-1" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-foreground/60">Nom du contact</label>
              <input value={f.last_name} onChange={e => setF({ ...f, last_name: e.target.value })} placeholder="Nom" className="w-full bg-card border border-border py-2 px-3 mt-1" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-foreground/60">Email</label>
              <input value={f.contact_email} onChange={e => setF({ ...f, contact_email: e.target.value })} placeholder="email@exemple.com" className="w-full bg-card border border-border py-2 px-3 mt-1" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-foreground/60">Téléphone</label>
              <input value={f.contact_phone} onChange={e => setF({ ...f, contact_phone: e.target.value })} placeholder="+33…" className="w-full bg-card border border-border py-2 px-3 mt-1" />
            </div>
            <div className="md:col-span-2">
              <label className="text-[10px] uppercase tracking-widest text-foreground/60 flex items-center gap-1"><Globe className="w-3 h-3" /> Site web</label>
              <input value={f.website} onChange={e => setF({ ...f, website: e.target.value })} placeholder="https://…" className="w-full bg-card border border-border py-2 px-3 mt-1" />
            </div>
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-widest text-foreground/60">Description</label>
            <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="Présentation du prestataire, prestations incluses…" rows={3} className="w-full bg-card border border-border py-2 px-3 mt-1" />
          </div>

          {/* Photos */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] uppercase tracking-widest text-foreground/60 flex items-center gap-1"><ImageIcon className="w-3 h-3" /> Photos</label>
              <button onClick={() => photoRef.current?.click()} type="button" className="text-xs flex items-center gap-1 px-3 py-1.5 border border-border hover:border-gold-dark">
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

          {/* Videos */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] uppercase tracking-widest text-foreground/60 flex items-center gap-1"><Video className="w-3 h-3" /> Vidéos</label>
              <button onClick={() => videoRef.current?.click()} type="button" className="text-xs flex items-center gap-1 px-3 py-1.5 border border-border hover:border-gold-dark">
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

          {/* YouTube */}
          <div className="pt-2">
            <label className="text-[10px] uppercase tracking-widest text-foreground/60 flex items-center gap-1"><Youtube className="w-3 h-3" /> Lien YouTube</label>
            <input value={f.youtube_url} onChange={e => setF({ ...f, youtube_url: e.target.value })} placeholder="https://youtube.com/watch?v=…" className="w-full bg-card border border-border py-2 px-3 mt-1" />
            {embed && (
              <div className="mt-2 aspect-video">
                <iframe src={embed} title="YouTube" className="w-full h-full rounded" allowFullScreen />
              </div>
            )}
          </div>

          {/* Finances */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-foreground/60">Contrat (€)</label>
              <input type="number" value={f.contract_amount} onChange={e => setF({ ...f, contract_amount: +e.target.value })} className="w-full bg-card border border-border py-2 px-3 mt-1" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-foreground/60">Acompte (€)</label>
              <input type="number" value={f.deposit_paid} onChange={e => setF({ ...f, deposit_paid: +e.target.value })} className="w-full bg-card border border-border py-2 px-3 mt-1" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-foreground/60">Échéance</label>
              <input type="date" value={f.payment_due_date || ""} onChange={e => setF({ ...f, payment_due_date: e.target.value })} className="w-full bg-card border border-border py-2 px-3 mt-1" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-foreground/60">Statut paiement</label>
              <select value={f.payment_status} onChange={e => setF({ ...f, payment_status: e.target.value })} className="w-full bg-card border border-border py-2 px-3 mt-1">
                <option value="none">Aucun</option><option value="deposit">Acompte</option><option value="balance_due">Solde dû</option><option value="paid">Payé</option>
              </select>
            </div>
          </div>

          <textarea value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} placeholder="Notes internes" rows={2} className="w-full bg-card border border-border py-2 px-3" />

          <div>
            <div className="text-[10px] uppercase tracking-widest text-foreground/60 mb-2">Satisfaction</div>
            <div className="flex gap-1">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" onClick={() => setF({ ...f, satisfaction: n })}><Star className={`w-6 h-6 ${n <= f.satisfaction ? "fill-gold text-gold" : "text-border"}`} /></button>)}</div>
          </div>

          <div className="flex justify-between gap-3 pt-3">
            {v?.id && <button onClick={del} className="text-destructive text-sm flex items-center gap-1"><Trash2 className="w-4 h-4" /> Supprimer</button>}
            <button onClick={save} disabled={uploading} className="ml-auto px-6 py-2 bg-soft-black text-ivory text-sm uppercase tracking-widest disabled:opacity-50">Enregistrer</button>
          </div>
        </div>
      </div>
    </div>
  );
}
