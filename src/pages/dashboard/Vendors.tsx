import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { useWedding } from "@/hooks/useWedding";
import { useVendorFavorites } from "@/hooks/useVendorFavorites";
import { VendorDetailModal } from "@/components/vendors/VendorDetailModal";
import { VENDOR_STAGES } from "@/lib/vendorStages";
import { Star, Mail, Phone, MapPin, Heart, ArrowRight } from "lucide-react";

export default function Vendors() {
  const { wedding } = useWedding();
  const { favorites, isFavorite, toggle } = useVendorFavorites(wedding?.id);
  const [vendors, setVendors] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);

  useEffect(() => { (async () => {
    // Les prestataires notés (étoiles) apparaissent toujours en premier
    const { data } = await supabase
      .from("vendors")
      .select("*")
      .is("wedding_id", null)
      .order("satisfaction", { ascending: false, nullsFirst: false })
      .order("name");
    setVendors(data || []);
  })(); }, []);

  return (
    <DashboardLayout title="Prestataires recommandés">
      {/* Accès à mes prestataires choisis */}
      <div className="bg-card border border-border rounded-2xl p-5 mb-6 flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[220px]">
          <div className="display text-lg flex items-center gap-2">
            <Heart className="w-4 h-4 fill-gold text-gold" /> Mes prestataires choisis
          </div>
          <p className="text-sm text-foreground/60 mt-1">
            {favorites.length > 0
              ? `${favorites.length} prestataire${favorites.length > 1 ? "s" : ""} dans votre suivi — ${VENDOR_STAGES.map(s => s.short).join(" → ")}.`
              : "Ajoutez des favoris depuis la liste ci-dessous pour suivre chaque étape : favori → contacté → devis reçu → devis validé → confirmé."}
          </p>
        </div>
        <Link
          to="/dashboard/mes-prestataires"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-gold text-soft-black text-xs uppercase tracking-widest"
        >
          Voir mes prestataires <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <p className="text-sm text-foreground/60 mb-6">Voici la sélection de prestataires recommandés par Noces de Cana — les mieux notés apparaissent en premier.</p>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {vendors.map(v => {
          const cover = (v.photos && v.photos[0]) || null;
          const fav = isFavorite(v.id);
          return (
            <div key={v.id} className="bg-card border border-border hover:shadow-soft overflow-hidden rounded-xl relative">
              <button
                onClick={(e) => { e.stopPropagation(); toggle(v.id); }}
                aria-label={fav ? "Retirer des favoris" : "Ajouter aux favoris"}
                title={fav ? "Retirer des favoris" : "Ajouter aux favoris"}
                className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 shadow-soft flex items-center justify-center hover:scale-105 transition-transform"
              >
                <Heart className={`w-4 h-4 ${fav ? "fill-gold text-gold" : "text-soft-black/50"}`} />
              </button>
              <div onClick={() => setSelected(v)} className="cursor-pointer">
                {cover ? (
                  <img src={cover} alt={v.company_name || v.name} className="w-full h-40 object-cover" loading="lazy" />
                ) : (
                  <div className="w-full h-40 bg-muted flex items-center justify-center display text-4xl text-gold-dark/40">
                    {(v.company_name || v.name).slice(0, 1)}
                  </div>
                )}
                <div className="p-5">
                  <div className="display text-lg">{v.company_name || v.name}</div>
                  <div className="text-xs uppercase tracking-widest text-foreground/60">{v.category || v.service_type}</div>
                  {v.city && <div className="flex items-center gap-1 text-xs text-foreground/60 mt-1"><MapPin className="w-3 h-3" /> {v.city}</div>}
                  {(v.first_name || v.last_name) && <div className="text-xs text-foreground/60 mt-1">{[v.first_name, v.last_name].filter(Boolean).join(" ")}</div>}
                  {v.description && <p className="text-sm text-foreground/70 mt-2 line-clamp-2">{v.description}</p>}
                  <div className="text-sm text-foreground/70 space-y-1 mt-3">
                    {v.contact_email && <div className="flex items-center gap-2"><Mail className="w-3 h-3" /> {v.contact_email}</div>}
                    {v.contact_phone && <div className="flex items-center gap-2"><Phone className="w-3 h-3" /> {v.contact_phone}</div>}
                  </div>
                  {v.satisfaction > 0 && <div className="flex mt-3 pt-3 border-t border-border">{[...Array(5)].map((_, i) => <Star key={i} className={`w-3 h-3 ${i < v.satisfaction ? "fill-gold text-gold" : "text-border"}`} />)}</div>}
                </div>
              </div>
            </div>
          );
        })}
        {vendors.length === 0 && <div className="col-span-full text-center text-foreground/50 py-12">Aucun prestataire pour l'instant.</div>}
      </div>

      {selected && <VendorDetailModal v={selected} onClose={() => setSelected(null)} />}
    </DashboardLayout>
  );
}
