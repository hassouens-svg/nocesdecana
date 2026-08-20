import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { VendorMap } from "@/components/vendors/VendorMap";
import { VendorDetailModal } from "@/components/vendors/VendorDetailModal";
import { Star, MapPin, List, Map as MapIcon, LocateFixed, Search, Mail, Phone, Globe } from "lucide-react";

const norm = (s?: string | null) =>
  (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const haversineKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const RADII = [25, 50, 100];

function CoverFallback({ name, category }: { name: string; category?: string | null }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-[linear-gradient(135deg,hsl(38_38%_93%),hsl(35_28%_86%))]">
      <span className="display text-4xl text-gold-dark/50">{name.slice(0, 1).toUpperCase()}</span>
      {category && (
        <span className="text-[9px] uppercase tracking-[0.2em] text-gold-dark/70">{category}</span>
      )}
    </div>
  );
}

function CoverImage({ src, alt, name, category }: { src: string; alt: string; name: string; category?: string | null }) {
  const [err, setErr] = useState(false);
  if (err) return <CoverFallback name={name} category={category} />;
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErr(true)}
      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      loading="lazy"
    />

  );
}

export default function VendorsDirectory() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>("all");
  const [cityQuery, setCityQuery] = useState("");
  const [geoStatus, setGeoStatus] = useState<"idle" | "locating" | "located" | "denied">("idle");
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);
  const [radius, setRadius] = useState(0); // 0 = toutes distances
  const [mobileMap, setMobileMap] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    document.title = "Prestataires de mariage — Noces de Cana";
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        "content",
        "Annuaire des prestataires de mariage recommandés par Noces de Cana : photographes, traiteurs, DJ, lieux de réception… filtrés par catégorie et par ville, avec carte interactive."
      );
  }, []);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("vendors").select("*").is("wedding_id", null);
      setVendors(data || []);
      setLoading(false);
    })();
  }, []);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    vendors.forEach((v) => {
      const c = v.category || "Autre";
      counts.set(c, (counts.get(c) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [vendors]);

  const cities = useMemo(
    () => [...new Set(vendors.map((v) => v.city).filter(Boolean) as string[])].sort(),
    [vendors]
  );

  const distanceOf = (v: any) =>
    userPos && v.latitude != null && v.longitude != null
      ? haversineKm(userPos.lat, userPos.lng, v.latitude, v.longitude)
      : null;

  const filtered = useMemo(() => {
    const q = norm(cityQuery);
    return vendors.filter((v) => {
      if (category !== "all" && (v.category || "Autre") !== category) return false;
      if (q && !norm(v.city).includes(q)) return false;
      if (userPos && radius > 0) {
        const d = distanceOf(v);
        if (d == null || d > radius) return false;
      }
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendors, category, cityQuery, userPos, radius]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      // 1. Les prestataires notés (étoiles) toujours en premier
      const sa = a.satisfaction ?? 0;
      const sb = b.satisfaction ?? 0;
      if ((sb > 0 ? 1 : 0) !== (sa > 0 ? 1 : 0)) return (sb > 0 ? 1 : 0) - (sa > 0 ? 1 : 0);
      if (sb !== sa) return sb - sa;
      // 2. Puis par distance si la localisation est active
      if (userPos) {
        const da = distanceOf(a) ?? Number.POSITIVE_INFINITY;
        const db = distanceOf(b) ?? Number.POSITIVE_INFINITY;
        if (da !== db) return da - db;
      }
      // 3. Puis par nom
      return (a.company_name || a.name).localeCompare(b.company_name || b.name, "fr");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, userPos]);

  const geolocate = () => {
    if (!navigator.geolocation) {
      setGeoStatus("denied");
      return;
    }
    setGeoStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setUserPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        setGeoStatus("located");
        if (radius === 0) setRadius(50);
      },
      () => setGeoStatus("denied"),
      { timeout: 10000 }
    );
  };

  const clearGeo = () => {
    setUserPos(null);
    setGeoStatus("idle");
    setRadius(0);
  };

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      {/* HERO */}
      <section className="pt-28 md:pt-36 pb-8 md:pb-10">
        <div className="container-editorial">
          <div className="eyebrow mb-3">✦ Annuaire</div>
          <h1 className="display text-3xl md:text-5xl text-soft-black leading-tight mb-3">
            Nos prestataires <em className="italiana font-normal text-gold-dark">de confiance</em>
          </h1>
          <p className="text-foreground/60 max-w-2xl leading-relaxed">
            Photographes, traiteurs, DJ, lieux d'exception… Découvrez les professionnels
            recommandés par Noces de Cana. Les prestataires notés d'une étoile apparaissent
            toujours en premier.
          </p>
        </div>
      </section>

      {/* FILTRES */}
      <section className="sticky top-20 z-30 bg-ivory/95 backdrop-blur-md border-y border-border/50 py-3">
        <div className="container-editorial space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Recherche ville */}
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
              <input
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                list="vendor-cities"
                placeholder="Ville, zone… (ex. Dijon)"
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-border text-sm focus:outline-none focus:border-gold"
              />
              <datalist id="vendor-cities">
                {cities.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            {/* Géolocalisation */}
            {geoStatus !== "located" ? (
              <button
                onClick={geolocate}
                disabled={geoStatus === "locating"}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-border text-sm hover:border-gold hover:text-gold-dark transition-all disabled:opacity-60"
              >
                <LocateFixed className={`w-4 h-4 ${geoStatus === "locating" ? "animate-spin" : ""}`} />
                {geoStatus === "locating" ? "Localisation…" : "Autour de moi"}
              </button>
            ) : (
              <div className="flex items-center gap-1.5 flex-wrap">
                {RADII.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRadius(r)}
                    className={`px-3.5 py-2 rounded-full text-xs font-medium border transition-all ${
                      radius === r
                        ? "bg-gradient-gold text-soft-black border-transparent"
                        : "bg-white border-border hover:border-gold"
                    }`}
                  >
                    {r} km
                  </button>
                ))}
                <button
                  onClick={() => setRadius(0)}
                  className={`px-3.5 py-2 rounded-full text-xs font-medium border transition-all ${
                    radius === 0
                      ? "bg-gradient-gold text-soft-black border-transparent"
                      : "bg-white border-border hover:border-gold"
                  }`}
                >
                  Tous
                </button>
                <button
                  onClick={clearGeo}
                  className="px-3.5 py-2 rounded-full text-xs border border-border bg-white hover:border-destructive hover:text-destructive transition-all"
                >
                  ✕
                </button>
              </div>
            )}
            {geoStatus === "denied" && (
              <span className="text-xs text-destructive">
                Localisation refusée — utilisez la recherche par ville.
              </span>
            )}
          </div>

          {/* Catégories */}
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            <button
              onClick={() => setCategory("all")}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-medium border transition-all ${
                category === "all"
                  ? "bg-soft-black text-ivory border-transparent"
                  : "bg-white border-border hover:border-gold"
              }`}
            >
              Toutes ({vendors.length})
            </button>
            {categories.map(([c, n]) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-medium border transition-all ${
                  category === c
                    ? "bg-soft-black text-ivory border-transparent"
                    : "bg-white border-border hover:border-gold"
                }`}
              >
                {c} ({n})
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* LISTE + CARTE */}
      <section className="py-8 md:py-12">
        <div className="container-editorial">
          <p className="text-sm text-foreground/60 mb-5">
            {loading
              ? "Chargement…"
              : `${sorted.length} prestataire${sorted.length > 1 ? "s" : ""}${
                  category !== "all" ? ` · ${category}` : ""
                }${cityQuery ? ` · ${cityQuery}` : ""}${userPos && radius > 0 ? ` · à moins de ${radius} km` : ""}`}
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_minmax(400px,42%)] gap-8 items-start">
            {/* Cartes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {sorted.map((v) => {
                const cover = v.photos?.[0] || null;
                const starred = (v.satisfaction ?? 0) > 0;
                const dist = distanceOf(v);
                return (
                  <article
                    key={v.id}
                    onClick={() => setSelected(v)}
                    className="bg-white border border-border rounded-2xl overflow-hidden cursor-pointer hover:shadow-elegant hover:border-gold/40 transition-all group"
                  >
                    <div className="relative h-44 bg-ivory-warm overflow-hidden">
                      {cover ? (
                        <CoverImage src={cover} alt={v.company_name || v.name} name={v.company_name || v.name} category={v.category} />
                      ) : (
                        <CoverFallback name={v.company_name || v.name} category={v.category} />
                      )}
                      {starred && (
                        <div className="absolute top-3 left-3 flex items-center gap-1 bg-white/95 px-2.5 py-1 rounded-full shadow-soft">
                          <Star className="w-3 h-3 fill-gold text-gold" />
                          <span className="text-[11px] font-semibold text-soft-black">
                            {v.satisfaction}/5
                          </span>
                        </div>
                      )}
                      {dist != null && (
                        <div className="absolute bottom-3 right-3 bg-soft-black/80 text-ivory text-[11px] px-2.5 py-1 rounded-full">
                          à {dist < 1 ? "< 1" : Math.round(dist)} km
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="text-[10px] uppercase tracking-widest text-gold-dark mb-1">
                        {v.category || "Prestataire"}
                      </div>
                      <h3 className="display text-lg text-soft-black leading-snug break-words">
                        {v.company_name || v.name}
                      </h3>
                      {v.city && (
                        <div className="flex items-center gap-1 text-xs text-foreground/55 mt-1">
                          <MapPin className="w-3 h-3" /> {v.city}
                        </div>
                      )}
                      {v.description && (
                        <p className="text-xs text-foreground/60 mt-2 line-clamp-2 leading-relaxed">
                          {v.description}
                        </p>
                      )}
                      {(v.contact_phone || v.contact_email) && (
                        <div className="mt-2.5 space-y-1">
                          {v.contact_phone && (
                            <a
                              href={`tel:${v.contact_phone}`}
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1.5 text-xs text-foreground/70 hover:text-gold-dark break-all"
                            >
                              <Phone className="w-3.5 h-3.5 shrink-0" /> {v.contact_phone}
                            </a>
                          )}
                          {v.contact_email && (
                            <a
                              href={`mailto:${v.contact_email}`}
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1.5 text-xs text-foreground/70 hover:text-gold-dark break-all"
                            >
                              <Mail className="w-3.5 h-3.5 shrink-0" /> {v.contact_email}
                            </a>
                          )}
                        </div>
                      )}
                      <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border/60">
                        {v.website && (
                          <a
                            href={v.website}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            aria-label="Site web"
                            className="text-foreground/50 hover:text-gold-dark"
                          >
                            <Globe className="w-4 h-4" />
                          </a>
                        )}
                        <span className="ml-auto text-[11px] font-medium text-gold-dark">
                          Voir la fiche →
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
              {!loading && sorted.length === 0 && (
                <div className="col-span-full text-center text-foreground/50 py-16 bg-white border border-border rounded-2xl">
                  Aucun prestataire ne correspond à ces critères.
                </div>
              )}
            </div>

            {/* Carte desktop : figée pendant que la liste défile */}
            {isDesktop && (
              <div className="sticky top-40 self-start">
                <div className="rounded-2xl overflow-hidden border border-border shadow-soft h-[calc(100vh-11rem)] min-h-[480px]">
                  <VendorMap vendors={sorted} userPos={userPos} onSelect={setSelected} className="h-full" />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bouton flottant mobile : bascule liste/carte */}
      <button
        onClick={() => setMobileMap(!mobileMap)}
        className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-soft-black text-ivory text-sm font-semibold shadow-elegant"
      >
        {mobileMap ? (
          <>
            <List className="w-4 h-4" /> Liste
          </>
        ) : (
          <>
            <MapIcon className="w-4 h-4" /> Carte
          </>
        )}
      </button>

      {/* Carte mobile plein écran */}
      {mobileMap && !isDesktop && (
        <div className="fixed inset-0 z-40 bg-ivory pt-20">
          <VendorMap vendors={sorted} userPos={userPos} onSelect={(v) => { setSelected(v); }} className="h-full" />
        </div>
      )}

      {selected && <VendorDetailModal v={selected} onClose={() => setSelected(null)} />}

      <Footer />
    </div>
  );
}
