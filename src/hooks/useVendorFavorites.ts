import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type VendorFavorite = {
  id: string;
  wedding_id: string;
  vendor_id: string;
  stage: string;
  notes: string | null;
  quote_amount: number | null;
  contacted_at: string | null;
};

export function useVendorFavorites(weddingId?: string | null) {
  const [favorites, setFavorites] = useState<VendorFavorite[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!weddingId) return;
    const { data } = await supabase
      .from("vendor_favorites")
      .select("*")
      .eq("wedding_id", weddingId);
    setFavorites((data as VendorFavorite[]) || []);
    setLoading(false);
  }, [weddingId]);

  useEffect(() => {
    if (!weddingId) return;
    load();
  }, [weddingId, load]);

  const isFavorite = useCallback(
    (vendorId: string) => favorites.some((f) => f.vendor_id === vendorId),
    [favorites]
  );

  const toggle = useCallback(
    async (vendorId: string) => {
      if (!weddingId) return;
      const existing = favorites.find((f) => f.vendor_id === vendorId);
      if (existing) {
        setFavorites((p) => p.filter((f) => f.vendor_id !== vendorId));
        const { error } = await supabase.from("vendor_favorites").delete().eq("id", existing.id);
        if (error) { toast.error(error.message); load(); return; }
        toast.success("Retiré de vos prestataires");
      } else {
        const { data, error } = await supabase
          .from("vendor_favorites")
          .insert({ wedding_id: weddingId, vendor_id: vendorId, stage: "favori" })
          .select()
          .single();
        if (error) { toast.error(error.message); return; }
        setFavorites((p) => [...p, data as VendorFavorite]);
        toast.success("Ajouté à vos prestataires");
      }
    },
    [favorites, weddingId, load]
  );

  const update = useCallback(async (id: string, patch: Partial<VendorFavorite>) => {
    setFavorites((p) => p.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    const { error } = await supabase.from("vendor_favorites").update(patch as any).eq("id", id);
    if (error) toast.error(error.message);
  }, []);

  const remove = useCallback(async (id: string) => {
    setFavorites((p) => p.filter((f) => f.id !== id));
    await supabase.from("vendor_favorites").delete().eq("id", id);
  }, []);

  return { favorites, loading, isFavorite, toggle, update, remove, reload: load };
}
