import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { useWedding } from "@/hooks/useWedding";
import { useVendorFavorites } from "@/hooks/useVendorFavorites";
import { VendorDetailModal } from "@/components/vendors/VendorDetailModal";
import { VendorMap } from "@/components/vendors/VendorMap";
import { VENDOR_STAGES } from "@/lib/vendorStages";
import {
  Star, Mail, Phone, MapPin, Heart, ArrowRight, Search, LocateFixed, List, Map as MapIcon,
} from "lucide-react";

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

export default function Vendors() {
  const { wedding } = useWedding();
  const { favorites, isFavorite, toggle } = useVendorFavorites(wedding?.id);
  const [vendors, setVendors] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [category, setCategory] = useState("all");
  const [cityQuery, setCityQuery] = useState("");
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<"idle" | "locating" | "located" | "denied">("idle");
  const [radius, setRadius] = useState(0);
  const [mobileMap, setMobileMap] = useState(false);

  useEffect(() => { (async () => {
    const { data } = await supabase
      .from("vendors")
      .select("*")
      .is("wedding_id", null)
      .order("satisfaction", { ascending: false, nullsFirst: false })
      .order("name");
    setVendors(data || []);
  })(); }, []);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    vendors.forEach((v) => {
      const c = v.category || v.service_type || "Autre";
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

  const sorted = useMemo(() => {
    const q = norm(cityQuery);
    const filtered = vendors.filter((v) => {
      if (category !== "all" && (v.category || v.service_type || "Autre") !== category) return false;
      if (q && !norm(v.city).includes(q)) return false;
      if (userPos && radius > 0) {
        const d = distanceOf(v);
        if (d == null || d > radius) return false;
      }
      return true;
    });
    return filtered.sort((a, b) => {
      const sa = a.satisfaction ?? 0;
      const sb = b.satisfaction ?? 0;
      if ((sb > 0 ? 1 : 0) !== (sa > 0 ? 1 : 0)) return (sb > 0 ? 1 : 0) - (sa > 0 ? 1 : 0);
      if (sb !== sa) return sb - sa;
      if (userPos) {
        const da = distanceOf(a) ?? Number.POSITIVE_INFINITY;
        const db = distanceOf(b) ?? Number.POSITIVE_INFINITY;
        if (da !== db) return da - db;
      }
      return (a.company_name || a.name).localeCompare(b.company_name || b.name, "fr");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendors, category, cityQuery, userPos, radius]);

  const geolocate = () => {
    if (!navigator.geolocation) return setGeoStatus("denied");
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

      {/* FILTRES */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
            <input
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              list="dash-vendor-cities"
              placeholder="Ville, zone… (ex. Dijon)"
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-background border border-border text-sm focus:outline-none focus:border-gold"
            />
            <datalist id="dash-vendor-cities">
              {cities.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>

          {geoStatus !== "located" ? (
            <button
              onClick={geolocate}
              disabled={geoStatus === "locating"}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-background border border-border text-sm hover:border-gold transition-all disabled:opacity-60"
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
                    radius === r ? "bg-gradient-gold text-soft-black border-transparent" : "bg-background border-border hover:border-gold"
                  }`}
                >{r} km</button>
              ))}
              <button
                onClick={() => { setUserPos(null); setGeoStatus("idle"); setRadius(0); }}
                className="px-3.5 py-2 rounded-full text-xs border border-border bg-background hover:border-gold"
              >Tout</button>
            </div>
          )}

          {/* Bascule liste / carte (mobile) */}
          <div className="lg:hidden ml-auto flex rounded-full border border-border overflow-hidden">
            <button
              onClick={() => setMobileMap(false)}
              className={`px-3.5 py-2 text-xs flex items-center gap-1.5 ${!mobileMap ? "bg-gradient-gold text-soft-black" : "bg-background"}`}
            ><List className="w-3.5 h-3.5" /> Liste</button>
            <button
              onClick={() => setMobileMap(true)}
              className={`px-3.5 py-2 text-xs flex items-center gap-1.5 ${mobileMap ? "bg-gradient-gold text-soft-black" : "bg-background"}`}
            ><MapIcon className="w-3.5 h-3.5" /> Carte</button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setCategory("all")}
            className={`px-3.5 py-1.5 rounded-full text-xs border transition-all ${
              category === "all" ? "bg-soft-black text-ivory border-transparent" : "bg-background border-border hover:border-gold"
            }`}
          >Toutes ({vendors.length})</button>
          {categories.map(([c, n]) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3.5 py-1.5 rounded-full text-xs border transition-all ${
                category === c ? "bg-soft-black text-ivory border-transparent" : "bg-background border-border hover:border-gold"
              }`}
            >{c} ({n})</button>
          ))}
        </div>
      </div>

      <p className="text-sm text-foreground/60 mb-4">
        {sorted.length} prestataire{sorted.length > 1 ? "s" : ""} — les mieux notés apparaissent en premier.
      </p>

      {/* Carte mobile */}
      {mobileMap && (
        <div className="lg:hidden h-[70vh] rounded-2xl overflow-hidden border border-border mb-5">
          <VendorMap vendors={sorted} userPos={userPos} onSelect={setSelected} className="h-full" />
        </div>
      )}

      <div className={`grid lg:grid-cols-[minmax(0,1fr)_minmax(380px,44%)] gap-5 ${mobileMap ? "hidden lg:grid" : ""}`}>
        {/* Liste qui défile */}
        <div className="grid sm:grid-cols-2 gap-4 content-start">
          {sorted.map(v => {
            const cover = (v.photos && v.photos[0]) || null;
            const fav = isFavorite(v.id);
            const d = distanceOf(v);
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
                    <img src={cover} alt={v.company_name || v.name} referrerPolicy="no-referrer" className="w-full h-40 object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-40 bg-muted flex items-center justify-center display text-4xl text-gold-dark/40">
                      {(v.company_name || v.name).slice(0, 1)}
                    </div>
                  )}
                  <div className="p-5">
                    <div className="display text-lg">{v.company_name || v.name}</div>
                    <div className="text-xs uppercase tracking-widest text-foreground/60">{v.category || v.service_type}</div>
                    {v.city && (
                      <div className="flex items-center gap-1 text-xs text-foreground/60 mt-1">
                        <MapPin className="w-3 h-3" /> {v.city}{d != null ? ` · ${d < 10 ? d.toFixed(1) : Math.round(d)} km` : ""}
                      </div>
                    )}
                    {(v.first_name || v.last_name) && <div className="text-xs text-foreground/60 mt-1">{[v.first_name, v.last_name].filter(Boolean).join(" ")}</div>}
                    {v.description && <p className="text-sm text-foreground/70 mt-2 line-clamp-2">{v.description}</p>}
                    <div className="text-sm text-foreground/70 space-y-1 mt-3">
                      {v.contact_email && <div className="flex items-center gap-2 break-all"><Mail className="w-3 h-3 shrink-0" /> {v.contact_email}</div>}
                      {v.contact_phone && <div className="flex items-center gap-2"><Phone className="w-3 h-3 shrink-0" /> {v.contact_phone}</div>}
                    </div>
                    {v.satisfaction > 0 && <div className="flex mt-3 pt-3 border-t border-border">{[...Array(5)].map((_, i) => <Star key={i} className={`w-3 h-3 ${i < v.satisfaction ? "fill-gold text-gold" : "text-border"}`} />)}</div>}
                  </div>
                </div>
              </div>
            );
          })}
          {sorted.length === 0 && <div className="col-span-full text-center text-foreground/50 py-12">Aucun prestataire ne correspond à votre recherche.</div>}
        </div>

        {/* Carte fixe (desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 h-[calc(100vh-8rem)] rounded-2xl overflow-hidden border border-border">
            <VendorMap vendors={sorted} userPos={userPos} onSelect={setSelected} className="h-full" />
          </div>
        </aside>
      </div>

      {selected && <VendorDetailModal v={selected} onClose={() => setSelected(null)} />}
    </DashboardLayout>
  );
}
