import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Heart, Loader2, Camera, Video as VideoIcon, Mic, ArrowLeft } from "lucide-react";
import { SouvenirSocial } from "@/components/public/SouvenirSocial";

type Wedding = {
  id: string; slug: string; partner1_name: string; partner2_name: string;
  wedding_date: string | null; cover_path: string | null; tagline: string | null;
  primary_color: string | null;
};
type Post = {
  id: string; media_type: "photo" | "video" | "audio";
  storage_path: string; caption: string | null;
  uploader_name: string | null; uploaded_at: string; duration_seconds: number | null;
  view_count?: number; comment_count?: number;
};

function timeAgo(iso: string) {
  const d = (Date.now() - new Date(iso).getTime()) / 1000;
  if (d < 60) return "à l'instant";
  if (d < 3600) return `il y a ${Math.floor(d / 60)} min`;
  if (d < 86400) return `il y a ${Math.floor(d / 3600)} h`;
  if (d < 604800) return `il y a ${Math.floor(d / 86400)} j`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

export default function SouvenirsFeed() {
  const { slug } = useParams();
  const [wedding, setWedding] = useState<Wedding | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      const { data: wd } = await supabase.rpc("get_public_souvenir_wedding_by_slug", { _slug: slug });
      const w = (wd as any[])?.[0];
      if (!w) { setNotFound(true); setLoading(false); return; }
      setWedding(w);
      document.title = `Souvenirs · ${w.partner1_name} & ${w.partner2_name}`;
      const { data: feed } = await supabase.rpc("get_public_souvenir_feed", { _slug: slug, _limit: 200 });
      setPosts((feed as any[]) || []);
      setLoading(false);
    })();
  }, [slug]);

  const publicUrl = (path: string) => supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl;

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-ivory"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;
  if (notFound || !wedding) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-ivory text-center p-6">
      <Heart className="w-10 h-10 text-gold-dark mb-3" strokeWidth={1} />
      <h1 className="display text-2xl mb-2">Souvenirs privés</h1>
      <p className="text-sm text-soft-black/60 max-w-sm">Ce mariage n'a pas rendu ses souvenirs publics.</p>
      <Link to="/souvenirs" className="mt-6 text-xs uppercase tracking-widest text-gold-dark underline">Voir les autres mariages</Link>
    </div>
  );

  const cover = wedding.cover_path ? publicUrl(wedding.cover_path) : null;

  return (
    <div className="min-h-screen bg-ivory text-soft-black">
      {/* Cover */}
      <div className="relative h-64 md:h-80 bg-gradient-to-br from-gold-light/40 to-ivory overflow-hidden">
        {cover && <img src={cover} alt="" className="w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-soft-black/70 via-soft-black/20 to-transparent" />
        <Link to="/souvenirs" className="absolute top-4 left-4 bg-white/90 px-3 py-1.5 text-xs uppercase tracking-widest flex items-center gap-1 hover:bg-white">
          <ArrowLeft className="w-3 h-3" /> Tous les mariages
        </Link>
        <div className="absolute bottom-6 left-0 right-0 text-center text-white px-4">
          <h1 className="display text-4xl md:text-5xl notranslate" translate="no">
            {wedding.partner1_name} & {wedding.partner2_name}
          </h1>
          {wedding.wedding_date && (
            <div className="text-xs uppercase tracking-widest mt-2 opacity-90">
              {new Date(wedding.wedding_date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
            </div>
          )}
          {wedding.tagline && <p className="text-sm italic mt-2 opacity-90 max-w-xl mx-auto">« {wedding.tagline} »</p>}
        </div>
      </div>

      {/* Feed */}
      <div className="max-w-xl mx-auto px-4 py-8 space-y-6">
        <div className="text-center text-xs uppercase tracking-widest text-soft-black/60">
          {posts.length} souvenir{posts.length > 1 ? "s" : ""}
        </div>

        {posts.length === 0 ? (
          <div className="text-center py-16 text-soft-black/50 text-sm">Pas encore de souvenirs partagés.</div>
        ) : posts.map(p => (
          <article key={p.id} className="bg-white border border-soft-black/10">
            <header className="px-4 py-3 flex items-center gap-3 border-b border-soft-black/5">
              <div className="w-9 h-9 rounded-full bg-gold-light/40 flex items-center justify-center text-sm font-medium text-gold-dark">
                {(p.uploader_name || "?").charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{p.uploader_name || "Invité"}</div>
                <div className="text-[11px] text-soft-black/50">{timeAgo(p.uploaded_at)}</div>
              </div>
              <div className="text-soft-black/40">
                {p.media_type === "photo" && <Camera className="w-4 h-4" />}
                {p.media_type === "video" && <VideoIcon className="w-4 h-4" />}
                {p.media_type === "audio" && <Mic className="w-4 h-4" />}
              </div>
            </header>

            {p.caption && (
              <div className="px-4 py-3 text-sm whitespace-pre-wrap">{p.caption}</div>
            )}

            <div className="bg-soft-black/5">
              {p.media_type === "photo" && (
                <img src={publicUrl(p.storage_path)} alt="" loading="lazy" className="w-full max-h-[600px] object-contain bg-black" />
              )}
              {p.media_type === "video" && (
                <video src={publicUrl(p.storage_path)} controls playsInline className="w-full max-h-[600px] bg-black" />
              )}
              {p.media_type === "audio" && (
                <div className="p-6 flex flex-col items-center gap-3">
                  <div className="w-16 h-16 rounded-full bg-gold-light/40 flex items-center justify-center">
                    <Mic className="w-7 h-7 text-gold-dark" strokeWidth={1} />
                  </div>
                  <audio src={publicUrl(p.storage_path)} controls className="w-full" />
                  {p.duration_seconds && <div className="text-xs text-soft-black/50">{Math.round(p.duration_seconds)} sec</div>}
                </div>
              )}
            </div>
            <SouvenirSocial photoId={p.id} views={p.view_count || 0} commentCount={Number(p.comment_count) || 0} />
          </article>
        ))}
      </div>

      <footer className="border-t border-soft-black/10 py-8 text-center">
        <Link to={`/${wedding.slug}/photos`} className="text-xs uppercase tracking-widest text-gold-dark hover:underline">
          + Partager votre propre souvenir
        </Link>
      </footer>
    </div>
  );
}
