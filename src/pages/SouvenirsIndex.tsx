import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Heart, Loader2, Camera } from "lucide-react";
import { SouvenirExamples } from "@/components/public/SouvenirExamples";

type Item = {
  id: string; slug: string; partner1_name: string; partner2_name: string;
  wedding_date: string | null; cover_path: string | null; tagline: string | null;
  primary_color: string | null; photo_count: number;
};

export default function SouvenirsIndex() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Souvenirs de mariage · Noces de Cana";
    (async () => {
      const { data } = await supabase.rpc("get_public_souvenir_weddings");
      setItems((data as any[]) || []);
      setLoading(false);
    })();
  }, []);

  const coverUrl = (path: string | null) =>
    path ? supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl : null;

  return (
    <div className="min-h-screen bg-ivory text-soft-black">
      <header className="border-b border-soft-black/10 bg-white">
        <div className="px-4 md:px-10 xl:px-14 2xl:px-20 py-6 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-gold-dark" strokeWidth={1} />
            <span className="display text-xl">Noces de Cana</span>
          </Link>
          <Link to="/" className="text-xs uppercase tracking-widest text-soft-black/60 hover:text-gold-dark">Retour</Link>
        </div>
      </header>

      <div className="px-4 md:px-10 xl:px-14 2xl:px-20 py-10">
        <div className="text-center mb-10">
          <h1 className="display text-4xl md:text-5xl mb-3">Souvenirs de mariage</h1>
          <p className="text-sm text-soft-black/60 max-w-xl mx-auto">
            Les émotions d'un grand jour, en photos, vidéos et petits mots.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>
        ) : items.length === 0 ? (
          <div className="text-center py-6 text-soft-black/50 text-sm">
            <Camera className="w-10 h-10 mx-auto mb-3 text-soft-black/30" strokeWidth={1} />
            Les albums des couples apparaîtront ici lorsqu'ils seront rendus publics.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map(w => {
              const cover = coverUrl(w.cover_path);
              return (
                <Link key={w.id} to={`/souvenirs/${w.slug}`}
                  className="group bg-white border border-soft-black/10 hover:border-gold-dark transition-all overflow-hidden">
                  <div className="aspect-[4/3] bg-gradient-to-br from-gold-light/30 to-ivory relative overflow-hidden">
                    {cover ? (
                      <img src={cover} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Heart className="w-12 h-12 text-gold-dark/40" strokeWidth={1} />
                      </div>
                    )}
                    <div className="absolute bottom-2 right-2 bg-white/90 px-2 py-1 text-[10px] uppercase tracking-widest flex items-center gap-1">
                      <Camera className="w-3 h-3" /> {w.photo_count}
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="display text-xl notranslate" translate="no">
                      {w.partner1_name} & {w.partner2_name}
                    </div>
                    {w.wedding_date && (
                      <div className="text-xs uppercase tracking-widest text-soft-black/50 mt-1">
                        {new Date(w.wedding_date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                      </div>
                    )}
                    {w.tagline && <p className="text-sm text-soft-black/70 mt-3 line-clamp-2 italic">« {w.tagline} »</p>}
                    <div className="mt-4 text-xs uppercase tracking-widest text-gold-dark group-hover:underline">Voir les souvenirs →</div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        <SouvenirExamples />
      </div>
    </div>
  );
}
