import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Star, MapPin, ArrowRight } from "lucide-react";

export const LandingVendors = () => {
  const [vendors, setVendors] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("vendors")
        .select("id, name, company_name, category, city, satisfaction, photos")
        .is("wedding_id", null)
        .order("satisfaction", { ascending: false, nullsFirst: false })
        .limit(3);
      setVendors(data || []);
    })();
  }, []);

  if (vendors.length === 0) return null;

  return (
    <section className="py-20 md:py-28 bg-white border-y border-border/60">
      <div className="container-editorial">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
          <div>
            <div className="eyebrow mb-4">✦ Prestataires</div>
            <h2 className="display text-3xl md:text-5xl text-soft-black leading-tight">
              Des professionnels<br />de confiance
            </h2>
            <p className="text-foreground/60 mt-4 max-w-xl leading-relaxed">
              Photographes, traiteurs, lieux d'exception… Explorez notre annuaire de
              prestataires recommandés, avec carte interactive et filtres par ville.
            </p>
          </div>
          <Link
            to="/prestataires"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-gold text-soft-black text-sm font-semibold hover:shadow-gold transition-all shrink-0"
          >
            Explorer l'annuaire <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {vendors.map((v) => {
            const cover = v.photos?.[0] || null;
            return (
              <Link
                key={v.id}
                to="/prestataires"
                className="bg-ivory border border-border rounded-2xl overflow-hidden hover:shadow-elegant hover:border-gold/40 transition-all group"
              >
                <div className="relative h-52 bg-ivory-warm overflow-hidden">
                  {cover ? (
                    <img
                      src={cover}
                      alt={v.company_name || v.name}
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="display text-5xl text-gold-dark/40">
                        {(v.company_name || v.name).slice(0, 1)}
                      </span>
                    </div>
                  )}
                  {(v.satisfaction ?? 0) > 0 && (
                    <div className="absolute top-3 left-3 flex items-center gap-1 bg-white/95 px-2.5 py-1 rounded-full shadow-soft">
                      <Star className="w-3 h-3 fill-gold text-gold" />
                      <span className="text-[11px] font-semibold text-soft-black">{v.satisfaction}/5</span>
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <div className="text-[10px] uppercase tracking-widest text-gold-dark mb-1">
                    {v.category || "Prestataire"}
                  </div>
                  <h3 className="display text-xl text-soft-black">{v.company_name || v.name}</h3>
                  {v.city && (
                    <div className="flex items-center gap-1 text-xs text-foreground/55 mt-1.5">
                      <MapPin className="w-3 h-3" /> {v.city}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};
