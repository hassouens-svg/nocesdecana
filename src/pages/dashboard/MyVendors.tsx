import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { useWedding } from "@/hooks/useWedding";
import { useVendorFavorites } from "@/hooks/useVendorFavorites";
import { VendorDetailModal } from "@/components/vendors/VendorDetailModal";
import { VENDOR_STAGES, stageInfo, nextStage } from "@/lib/vendorStages";
import {
  ChevronDown, Heart, Mail, Phone, MapPin, ArrowRight, Trash2, Globe, ArrowLeft,
} from "lucide-react";

export default function MyVendors() {
  const { wedding } = useWedding();
  const { favorites, update, remove } = useVendorFavorites(wedding?.id);
  const [vendors, setVendors] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [open, setOpen] = useState<string[]>(["favori"]);

  useEffect(() => {
    const ids = favorites.map((f) => f.vendor_id);
    if (!ids.length) { setVendors([]); return; }
    (async () => {
      const { data } = await supabase.from("vendors").select("*").in("id", ids);
      setVendors(data || []);
    })();
  }, [favorites]);

  const byStage = useMemo(() => {
    const map: Record<string, { fav: any; v: any }[]> = {};
    VENDOR_STAGES.forEach((s) => (map[s.key] = []));
    favorites.forEach((f) => {
      const v = vendors.find((x) => x.id === f.vendor_id);
      if (!v) return;
      (map[f.stage] || map.favori).push({ fav: f, v });
    });
    return map;
  }, [favorites, vendors]);

  const toggleOpen = (k: string) =>
    setOpen((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));

  return (
    <DashboardLayout title="Mes prestataires">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <p className="text-sm text-foreground/60 max-w-2xl">
          Suivez l'avancement avec chacun de vos prestataires : de la mise en favori jusqu'à la confirmation.
          Dépliez une étape pour voir les fiches en grand.
        </p>
        <Link
          to="/dashboard/prestataires"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-widest px-4 py-2.5 border border-border rounded-full hover:border-gold hover:text-gold-dark transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Parcourir l'annuaire
        </Link>
      </div>

      {/* Résumé des étapes */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
        {VENDOR_STAGES.map((s, i) => (
          <button
            key={s.key}
            onClick={() => { if (!open.includes(s.key)) toggleOpen(s.key); document.getElementById(`stage-${s.key}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
            className="text-left bg-card border border-border rounded-xl p-4 hover:border-gold/50 transition-colors"
          >
            <div className="text-[10px] uppercase tracking-widest text-gold-dark mb-1">Étape {i + 1}</div>
            <div className="display text-2xl">{byStage[s.key]?.length || 0}</div>
            <div className="text-xs text-foreground/60">{s.label}</div>
          </button>
        ))}
      </div>

      {favorites.length === 0 && (
        <div className="text-center py-16 bg-card border border-border rounded-2xl">
          <Heart className="w-10 h-10 mx-auto text-gold-dark/50 mb-3" strokeWidth={1} />
          <p className="text-foreground/60 text-sm mb-4">Vous n'avez pas encore choisi de prestataire.</p>
          <Link to="/dashboard/prestataires" className="inline-block px-6 py-2.5 rounded-full bg-gradient-gold text-soft-black text-xs uppercase tracking-widest">
            Découvrir l'annuaire
          </Link>
        </div>
      )}

      <div className="space-y-4">
        {VENDOR_STAGES.map((s) => {
          const items = byStage[s.key] || [];
          if (favorites.length === 0) return null;
          const isOpen = open.includes(s.key);
          return (
            <section id={`stage-${s.key}`} key={s.key} className="bg-card border border-border rounded-2xl overflow-hidden">
              <button
                onClick={() => toggleOpen(s.key)}
                className="w-full flex items-center gap-3 p-5 text-left hover:bg-muted/40 transition-colors"
              >
                <ChevronDown className={`w-4 h-4 text-foreground/50 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                <div className="flex-1">
                  <div className="display text-lg">{s.label}</div>
                  <div className="text-xs text-foreground/55">{s.hint}</div>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-gold/15 text-gold-dark">{items.length}</span>
              </button>

              {isOpen && (
                <div className="px-5 pb-5">
                  {items.length === 0 ? (
                    <p className="text-sm text-foreground/45 py-4">Aucun prestataire à cette étape.</p>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {items.map(({ fav, v }) => {
                        const cover = v.photos?.[0] || null;
                        const nx = nextStage(fav.stage);
                        return (
                          <article key={fav.id} className="border border-border rounded-2xl overflow-hidden bg-background">
                            <div
                              onClick={() => setSelected(v)}
                              className="relative h-56 bg-muted cursor-pointer overflow-hidden"
                            >
                              {cover ? (
                                <img src={cover} alt={v.company_name || v.name} className="w-full h-full object-cover" loading="lazy" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center display text-5xl text-gold-dark/40">
                                  {(v.company_name || v.name).slice(0, 1)}
                                </div>
                              )}
                              <div className="absolute top-3 left-3 bg-white/95 text-soft-black text-[11px] uppercase tracking-widest px-3 py-1.5 rounded-full shadow-soft">
                                {v.category || v.service_type || "Prestataire"}
                              </div>
                            </div>
                            <div className="p-5 space-y-3">
                              <div>
                                <div className="display text-xl leading-tight">{v.company_name || v.name}</div>
                                {v.city && (
                                  <div className="flex items-center gap-1 text-xs text-foreground/55 mt-1">
                                    <MapPin className="w-3 h-3" /> {v.city}
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-sm">
                                {v.contact_email && (
                                  <a href={`mailto:${v.contact_email}`} className="flex items-center gap-1.5 text-foreground/70 hover:text-gold-dark">
                                    <Mail className="w-3.5 h-3.5" /> Écrire
                                  </a>
                                )}
                                {v.contact_phone && (
                                  <a href={`tel:${v.contact_phone}`} className="flex items-center gap-1.5 text-foreground/70 hover:text-gold-dark">
                                    <Phone className="w-3.5 h-3.5" /> {v.contact_phone}
                                  </a>
                                )}
                                {v.website && (
                                  <a href={v.website} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-foreground/70 hover:text-gold-dark">
                                    <Globe className="w-3.5 h-3.5" /> Site
                                  </a>
                                )}
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <label className="text-xs text-foreground/60">
                                  Étape
                                  <select
                                    value={fav.stage}
                                    onChange={(e) => update(fav.id, { stage: e.target.value })}
                                    className="mt-1 w-full bg-background border border-border rounded-lg px-2 py-2 text-sm text-foreground"
                                  >
                                    {VENDOR_STAGES.map((st) => (
                                      <option key={st.key} value={st.key}>{st.short}</option>
                                    ))}
                                  </select>
                                </label>
                                <label className="text-xs text-foreground/60">
                                  Montant du devis (€)
                                  <input
                                    type="number"
                                    defaultValue={fav.quote_amount ?? ""}
                                    onBlur={(e) => update(fav.id, { quote_amount: e.target.value ? Number(e.target.value) : null })}
                                    className="mt-1 w-full bg-background border border-border rounded-lg px-2 py-2 text-sm"
                                  />
                                </label>
                              </div>

                              <label className="block text-xs text-foreground/60">
                                Notes
                                <textarea
                                  defaultValue={fav.notes ?? ""}
                                  onBlur={(e) => update(fav.id, { notes: e.target.value || null })}
                                  rows={2}
                                  placeholder="Ex. rendez-vous le 12/09, disponible pour notre date…"
                                  className="mt-1 w-full bg-background border border-border rounded-lg px-2 py-2 text-sm"
                                />
                              </label>

                              <div className="flex items-center gap-2 pt-1">
                                {nx && (
                                  <button
                                    onClick={() => update(fav.id, { stage: nx, contacted_at: fav.contacted_at || new Date().toISOString() })}
                                    className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest px-3.5 py-2 rounded-full bg-gradient-gold text-soft-black"
                                  >
                                    {stageInfo(nx).short} <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  onClick={() => setSelected(v)}
                                  className="text-xs uppercase tracking-widest px-3.5 py-2 rounded-full border border-border hover:border-gold"
                                >
                                  Voir la fiche
                                </button>
                                <button
                                  onClick={() => remove(fav.id)}
                                  aria-label="Retirer"
                                  className="ml-auto text-foreground/40 hover:text-destructive"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {selected && <VendorDetailModal v={selected} onClose={() => setSelected(null)} />}
    </DashboardLayout>
  );
}
