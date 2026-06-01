import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { Star, X, Mail, Phone, Globe, Youtube as YoutubeIcon } from "lucide-react";

export default function Vendors() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);

  useEffect(() => { (async () => {
    const { data } = await supabase.from("vendors").select("*").is("wedding_id", null).order("created_at", { ascending: false });
    setVendors(data || []);
  })(); }, []);

  return (
    <DashboardLayout title="Prestataires recommandés">
      <p className="text-sm text-foreground/60 mb-6">Voici la sélection de prestataires recommandés par Noces de Cana.</p>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {vendors.map(v => {
          const cover = (v.photos && v.photos[0]) || null;
          return (
            <div key={v.id} onClick={() => setSelected(v)} className="bg-card border border-border cursor-pointer hover:shadow-soft overflow-hidden">
              {cover && <img src={cover} alt="" className="w-full h-40 object-cover" />}
              <div className="p-5">
                <div className="display text-lg">{v.company_name || v.name}</div>
                <div className="text-xs uppercase tracking-widest text-foreground/60">{v.service_type}</div>
                {(v.first_name || v.last_name) && <div className="text-xs text-foreground/60 mt-1">{[v.first_name, v.last_name].filter(Boolean).join(" ")}</div>}
                {v.description && <p className="text-sm text-foreground/70 mt-2 line-clamp-2">{v.description}</p>}
                <div className="text-sm text-foreground/70 space-y-1 mt-3">
                  {v.contact_email && <div className="flex items-center gap-2"><Mail className="w-3 h-3" /> {v.contact_email}</div>}
                  {v.contact_phone && <div className="flex items-center gap-2"><Phone className="w-3 h-3" /> {v.contact_phone}</div>}
                </div>
                {v.satisfaction > 0 && <div className="flex mt-3 pt-3 border-t border-border">{[...Array(5)].map((_, i) => <Star key={i} className={`w-3 h-3 ${i < v.satisfaction ? "fill-gold text-gold" : "text-border"}`} />)}</div>}
              </div>
            </div>
          );
        })}
        {vendors.length === 0 && <div className="col-span-full text-center text-foreground/50 py-12">Aucun prestataire pour l'instant.</div>}
      </div>

      {selected && <VendorPreview v={selected} onClose={() => setSelected(null)} />}
    </DashboardLayout>
  );
}

function youtubeEmbed(url: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

function VendorPreview({ v, onClose }: any) {
  const embed = youtubeEmbed(v.youtube_url);
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background w-full max-w-3xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-start p-6 border-b border-border">
          <div>
            <h2 className="display text-2xl">{v.company_name || v.name}</h2>
            <div className="text-xs uppercase tracking-widest text-foreground/60 mt-1">{v.service_type}</div>
            {(v.first_name || v.last_name) && <div className="text-sm text-foreground/70 mt-1">{[v.first_name, v.last_name].filter(Boolean).join(" ")}</div>}
          </div>
          <button onClick={onClose}><X /></button>
        </div>

        <div className="p-6 space-y-5">
          {v.description && <p className="text-foreground/80 leading-relaxed">{v.description}</p>}

          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            {v.contact_email && <a href={`mailto:${v.contact_email}`} className="flex items-center gap-2 hover:text-gold"><Mail className="w-4 h-4" /> {v.contact_email}</a>}
            {v.contact_phone && <a href={`tel:${v.contact_phone}`} className="flex items-center gap-2 hover:text-gold"><Phone className="w-4 h-4" /> {v.contact_phone}</a>}
            {v.website && <a href={v.website} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-gold"><Globe className="w-4 h-4" /> {v.website}</a>}
            {v.youtube_url && <a href={v.youtube_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-gold"><YoutubeIcon className="w-4 h-4" /> Voir sur YouTube</a>}
          </div>

          {v.photos && v.photos.length > 0 && (
            <div>
              <div className="text-[10px] uppercase tracking-widest text-foreground/60 mb-2">Photos</div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {v.photos.map((url: string, i: number) => <img key={i} src={url} alt="" className="w-full aspect-square object-cover rounded" />)}
              </div>
            </div>
          )}

          {embed && (
            <div>
              <div className="text-[10px] uppercase tracking-widest text-foreground/60 mb-2">Vidéo</div>
              <div className="aspect-video"><iframe src={embed} title="YouTube" className="w-full h-full rounded" allowFullScreen /></div>
            </div>
          )}

          {v.videos && v.videos.length > 0 && (
            <div>
              <div className="text-[10px] uppercase tracking-widest text-foreground/60 mb-2">Vidéos</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {v.videos.map((url: string, i: number) => <video key={i} src={url} controls className="w-full rounded bg-black" />)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
