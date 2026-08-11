import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { VendorDetailModal } from "@/components/vendors/VendorDetailModal";
import { Star, Mail, Phone, MapPin } from "lucide-react";

export default function Vendors() {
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
      <p className="text-sm text-foreground/60 mb-6">Voici la sélection de prestataires recommandés par Noces de Cana — les mieux notés apparaissent en premier.</p>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {vendors.map(v => {
          const cover = (v.photos && v.photos[0]) || null;
          return (
            <div key={v.id} onClick={() => setSelected(v)} className="bg-card border border-border cursor-pointer hover:shadow-soft overflow-hidden rounded-xl">
              {cover && <img src={cover} alt="" className="w-full h-40 object-cover" loading="lazy" />}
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
          );
        })}
        {vendors.length === 0 && <div className="col-span-full text-center text-foreground/50 py-12">Aucun prestataire pour l'instant.</div>}
      </div>

      {selected && <VendorDetailModal v={selected} onClose={() => setSelected(null)} />}
    </DashboardLayout>
  );
}
