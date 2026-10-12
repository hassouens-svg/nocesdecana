import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Camera, Heart, Loader2, ExternalLink } from "lucide-react";

/** Page "à table" : ouverte via le QR code posé sur les tables. */
export default function TablePage() {
  const { slug } = useParams();
  const [w, setW] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    supabase.from("weddings")
      .select("partner1_name, partner2_name, wedding_date, couple_photo_url, hero_image_url, table_page_enabled, table_page_photo_url, table_page_message, table_page_button_label, table_page_button_url, table_page_footer_text, is_suspended")
      .eq("slug", slug).maybeSingle()
      .then(({ data }) => {
        setW(data); setLoading(false);
        if (data) document.title = `${data.partner1_name} & ${data.partner2_name}`;
      });
  }, [slug]);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-ivory"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;
  if (!w || w.is_suspended) return <div className="min-h-screen flex items-center justify-center bg-ivory text-sm text-soft-black/60">Page introuvable</div>;

  const photo = w.table_page_photo_url || w.couple_photo_url || w.hero_image_url;
  const showButton = w.table_page_enabled && w.table_page_button_url;

  return (
    <div className="min-h-screen bg-ivory text-soft-black flex flex-col">
      <div className="relative h-[52vh] min-h-[320px] bg-gradient-to-br from-gold-light/40 to-ivory overflow-hidden">
        {photo && <img src={photo} alt="" className="w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ivory via-ivory/10 to-transparent" />
      </div>

      <main className="flex-1 -mt-16 relative px-6 pb-10 max-w-md w-full mx-auto text-center">
        <Heart className="w-6 h-6 mx-auto text-gold-dark mb-3" strokeWidth={1.2} />
        <h1 className="display text-4xl notranslate" translate="no">{w.partner1_name} & {w.partner2_name}</h1>
        {w.wedding_date && (
          <div className="text-[11px] uppercase tracking-[0.25em] text-soft-black/50 mt-2">
            {new Date(w.wedding_date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
          </div>
        )}
        <div className="w-10 h-px bg-gold-dark/50 mx-auto my-6" />
        {w.table_page_enabled && w.table_page_message && (
          <p className="text-base leading-relaxed text-soft-black/80 whitespace-pre-line">{w.table_page_message}</p>
        )}

        {showButton && (
          <a href={w.table_page_button_url} target="_blank" rel="noopener noreferrer"
            className="mt-8 w-full inline-flex items-center justify-center gap-2 bg-soft-black text-ivory py-4 text-sm uppercase tracking-widest hover:opacity-90">
            {w.table_page_button_label || "Participer"} <ExternalLink className="w-4 h-4" />
          </a>
        )}

        <div className="mt-12 pt-8 border-t border-soft-black/10">
          <p className="text-sm text-soft-black/70 mb-4">
            {w.table_page_footer_text || "Partagez vos plus beaux moments avec nous : photos, courtes vidéos ou petit mot vocal."}
          </p>
          <Link to={`/${slug}/photos`}
            className="w-full inline-flex items-center justify-center gap-2 border border-gold-dark text-gold-dark py-3.5 text-sm uppercase tracking-widest hover:bg-gold-dark/10">
            <Camera className="w-4 h-4" /> Déposer un souvenir
          </Link>
        </div>
      </main>
    </div>
  );
}
