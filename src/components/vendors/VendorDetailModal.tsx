import { useState } from "react";
import { X, Mail, Phone, Globe, Youtube as YoutubeIcon, MapPin, Star, ImageOff } from "lucide-react";

function youtubeEmbed(url: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

function PortfolioImage({ src }: { src: string }) {
  const [err, setErr] = useState(false);
  if (err)
    return (
      <div className="w-full aspect-square rounded flex items-center justify-center bg-[linear-gradient(135deg,hsl(38_38%_93%),hsl(35_28%_86%))]">
        <ImageOff className="w-5 h-5 text-gold-dark/40" />
      </div>
    );
  return (
    <img
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setErr(true)}
      className="w-full aspect-square object-cover rounded"
      loading="lazy"
    />
  );
}


export function VendorDetailModal({ v, onClose }: { v: any; onClose: () => void }) {
  const embed = youtubeEmbed(v.youtube_url || "");
  return (
    <div className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-background w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-start p-6 border-b border-border">
          <div>
            <h2 className="display text-2xl">{v.company_name || v.name}</h2>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              {v.category && (
                <span className="text-[10px] uppercase tracking-widest bg-gold/15 text-gold-dark px-2.5 py-1 rounded-full">
                  {v.category}
                </span>
              )}
              {v.city && (
                <span className="flex items-center gap-1 text-xs text-foreground/60">
                  <MapPin className="w-3 h-3" /> {v.city}
                </span>
              )}
            </div>
            {v.satisfaction > 0 && (
              <div className="flex mt-2">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${i < v.satisfaction ? "fill-gold text-gold" : "text-border"}`}
                  />
                ))}
              </div>
            )}
            {(v.first_name || v.last_name) && (
              <div className="text-sm text-foreground/70 mt-1">
                {[v.first_name, v.last_name].filter(Boolean).join(" ")}
              </div>
            )}
          </div>
          <button onClick={onClose} aria-label="Fermer">
            <X />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {v.description && (
            <p className="text-foreground/80 leading-relaxed whitespace-pre-line">{v.description}</p>
          )}

          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            {v.contact_email && (
              <a href={`mailto:${v.contact_email}`} className="flex items-center gap-2 hover:text-gold break-all">
                <Mail className="w-4 h-4 shrink-0" /> {v.contact_email}
              </a>
            )}
            {v.contact_phone && (
              <a href={`tel:${v.contact_phone}`} className="flex items-center gap-2 hover:text-gold">
                <Phone className="w-4 h-4 shrink-0" /> {v.contact_phone}
              </a>
            )}
            {v.website && (
              <a href={v.website} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-gold break-all">
                <Globe className="w-4 h-4 shrink-0" /> {v.website.replace(/^https?:\/\/(www\.)?/, "")}
              </a>
            )}
            {v.youtube_url && (
              <a href={v.youtube_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-gold">
                <YoutubeIcon className="w-4 h-4" /> Voir sur YouTube
              </a>
            )}
          </div>

          {!v.contact_email && !v.contact_phone && v.website && (
            <p className="text-xs text-foreground/50">
              Contact direct disponible sur le site du prestataire.
            </p>
          )}

          {v.photos && v.photos.length > 0 && (
            <div>
              <div className="text-[10px] uppercase tracking-widest text-foreground/60 mb-2">
                Portfolio ({v.photos.length})
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {v.photos.map((url: string, i: number) => (
                  <PortfolioImage key={i} src={url} />
                ))}
              </div>
            </div>
          )}


          {embed && (
            <div>
              <div className="text-[10px] uppercase tracking-widest text-foreground/60 mb-2">Vidéo</div>
              <div className="aspect-video">
                <iframe src={embed} title="YouTube" className="w-full h-full rounded" allowFullScreen />
              </div>
            </div>
          )}

          {v.videos && v.videos.length > 0 && (
            <div>
              <div className="text-[10px] uppercase tracking-widest text-foreground/60 mb-2">Vidéos</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {v.videos.map((url: string, i: number) => (
                  <video key={i} src={url} controls className="w-full rounded bg-black" />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
