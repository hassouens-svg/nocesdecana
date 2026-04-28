import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = ["Ambiance générale", "Fleurs", "Robe & Costume", "Décoration", "Coiffure & Maquillage", "Gâteau", "Photos inspiration"];

export default function Moodboard() {
  const { wedding } = useWedding();
  const [items, setItems] = useState<any[]>([]);
  const [cat, setCat] = useState(CATEGORIES[0]);
  const [url, setUrl] = useState("");
  const [whoIam, setWhoIam] = useState<"p1" | "p2">("p1");

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("moodboard_items").select("*").eq("wedding_id", wedding.id).order("created_at", { ascending: false });
    setItems(data || []);
  };
  useEffect(() => { load(); }, [wedding]);

  if (!wedding) return null;

  const addUrl = async () => {
    if (!url) return;
    await supabase.from("moodboard_items").insert({ wedding_id: wedding.id, image_url: url, category: cat });
    setUrl(""); load();
  };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const path = `${wedding.id}/${Date.now()}-${f.name}`;
    const { error } = await supabase.storage.from("moodboard").upload(path, f);
    if (error) return toast.error(error.message);
    const u = supabase.storage.from("moodboard").getPublicUrl(path).data.publicUrl;
    await supabase.from("moodboard_items").insert({ wedding_id: wedding.id, image_url: u, category: cat });
    load();
  };

  const toggleLike = async (it: any) => {
    const patch = whoIam === "p1" ? { liked_by_p1: !it.liked_by_p1 } : { liked_by_p2: !it.liked_by_p2 };
    await supabase.from("moodboard_items").update(patch).eq("id", it.id);
    load();
  };

  const del = async (id: string) => { if (!confirm("Supprimer ?")) return; await supabase.from("moodboard_items").delete().eq("id", id); load(); };

  return (
    <DashboardLayout title="Moodboard collaboratif">
      <div className="flex gap-3 mb-6 flex-wrap items-center">
        <select value={cat} onChange={e => setCat(e.target.value)} className="bg-card border border-border py-2 px-3">
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
        <input value={url} onChange={e => setUrl(e.target.value)} placeholder="URL d'une image" className="flex-1 min-w-[200px] bg-card border border-border py-2 px-3" />
        <button onClick={addUrl} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-1"><Plus className="w-4 h-4" /> Ajouter</button>
        <label className="px-4 py-2 border border-border bg-card text-sm cursor-pointer">📤 Upload<input type="file" accept="image/*" hidden onChange={upload} /></label>
        <div className="ml-auto flex border border-border">
          {(["p1", "p2"] as const).map(p => (
            <button key={p} onClick={() => setWhoIam(p)} className={`px-3 py-2 text-xs ${whoIam === p ? "bg-gradient-gold text-soft-black" : ""}`}>Je suis {p === "p1" ? wedding.partner1_name : wedding.partner2_name}</button>
          ))}
        </div>
      </div>

      {CATEGORIES.map(c => {
        const cItems = items.filter(i => i.category === c);
        if (cItems.length === 0) return null;
        return (
          <div key={c} className="mb-8">
            <h3 className="display text-xl mb-3">{c}</h3>
            <div className="columns-2 md:columns-3 lg:columns-4 gap-4">
              {cItems.map(it => {
                const validated = it.liked_by_p1 && it.liked_by_p2;
                return (
                  <div key={it.id} className="relative mb-4 break-inside-avoid bg-card border border-border group">
                    <img src={it.image_url} alt="" className="w-full" loading="lazy" />
                    {validated && <span className="absolute top-2 left-2 bg-gradient-gold text-soft-black text-[10px] uppercase px-2 py-1">Validé à deux ✓</span>}
                    <button onClick={() => del(it.id)} className="absolute top-2 right-2 p-1 bg-white/80 opacity-0 group-hover:opacity-100"><Trash2 className="w-3 h-3 text-destructive" /></button>
                    <div className="p-2 flex justify-between items-center text-xs">
                      <button onClick={() => toggleLike(it)} className="flex items-center gap-1">
                        <Heart className={`w-4 h-4 ${(whoIam === "p1" ? it.liked_by_p1 : it.liked_by_p2) ? "fill-destructive text-destructive" : ""}`} />
                        {whoIam === "p1" ? wedding.partner1_name : wedding.partner2_name}
                      </button>
                      <div className="text-foreground/60">{it.liked_by_p1 ? "❤️" : "🤍"} / {it.liked_by_p2 ? "❤️" : "🤍"}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      {items.length === 0 && <div className="text-center text-foreground/50 py-12">Ajoutez vos premières inspirations</div>}
    </DashboardLayout>
  );
}
