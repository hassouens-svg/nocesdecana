import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Upload, Trash2, Check, X } from "lucide-react";
import { toast } from "sonner";

export default function Gallery() {
  const { wedding } = useWedding();
  const [photos, setPhotos] = useState<any[]>([]);
  const [filter, setFilter] = useState<"all" | "approved" | "pending">("all");

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("gallery_photos").select("*").eq("wedding_id", wedding.id).order("uploaded_at", { ascending: false });
    setPhotos(data || []);
  };
  useEffect(() => { load(); }, [wedding]);

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!wedding) return;
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      const path = `${wedding.id}/${Date.now()}-${f.name}`;
      const { error } = await supabase.storage.from("gallery").upload(path, f);
      if (error) { toast.error(error.message); continue; }
      await supabase.from("gallery_photos").insert({ wedding_id: wedding.id, storage_path: path, is_approved: true, uploader_name: "Couple" });
    }
    toast.success(`${files.length} photos ajoutées`); load();
  };

  const toggleApprove = async (p: any) => { await supabase.from("gallery_photos").update({ is_approved: !p.is_approved }).eq("id", p.id); load(); };
  const del = async (p: any) => {
    if (!confirm("Supprimer ?")) return;
    await supabase.storage.from("gallery").remove([p.storage_path]);
    await supabase.from("gallery_photos").delete().eq("id", p.id);
    load();
  };

  if (!wedding) return null;
  const filtered = photos.filter(p => filter === "all" || (filter === "approved" ? p.is_approved : !p.is_approved));

  return (
    <DashboardLayout title="Galerie">
      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="flex bg-card border border-border">
          {[["all", "Toutes"], ["approved", "Approuvées"], ["pending", "En attente"]].map(([v, l]) => (
            <button key={v} onClick={() => setFilter(v as any)} className={`px-4 py-2 text-sm ${filter === v ? "bg-gradient-gold text-soft-black" : ""}`}>{l}</button>
          ))}
        </div>
        <label className="ml-auto px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2 cursor-pointer">
          <Upload className="w-4 h-4" /> Ajouter des photos
          <input type="file" hidden multiple accept="image/*" onChange={upload} />
        </label>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.map(p => {
          const url = supabase.storage.from("gallery").getPublicUrl(p.storage_path).data.publicUrl;
          return (
            <div key={p.id} className="relative group bg-card border border-border">
              <img src={url} alt="" className="w-full aspect-square object-cover" />
              {!p.is_approved && <span className="absolute top-2 left-2 bg-orange-500 text-white text-[10px] uppercase px-2 py-0.5">En attente</span>}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition">
                <button onClick={() => toggleApprove(p)} className="p-2 bg-white text-soft-black">{p.is_approved ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}</button>
                <button onClick={() => del(p)} className="p-2 bg-destructive text-white"><Trash2 className="w-4 h-4" /></button>
              </div>
              {p.uploader_name && <div className="p-2 text-xs text-foreground/60">par {p.uploader_name}</div>}
            </div>
          );
        })}
        {filtered.length === 0 && <div className="col-span-full text-center text-foreground/50 py-12">Aucune photo</div>}
      </div>
    </DashboardLayout>
  );
}
