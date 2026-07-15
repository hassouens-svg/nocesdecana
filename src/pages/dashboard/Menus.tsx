import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const MOMENTS = ["Déjeuner", "Cocktail", "Dîner", "Brunch lendemain"];
const CUISINE_STYLES = [
  { id: "francais", label: "Français", emoji: "🇫🇷" },
  { id: "africain", label: "Africain", emoji: "🌍" },
  { id: "asiatique", label: "Asiatique", emoji: "🥢" },
  { id: "oriental", label: "Oriental / Méditerranéen", emoji: "🫒" },
  { id: "italien", label: "Italien", emoji: "🍝" },
  { id: "americain", label: "Américain", emoji: "🍔" },
  { id: "antillais", label: "Antillais / Créole", emoji: "🌴" },
  { id: "vegetarien", label: "Végétarien", emoji: "🥗" },
  { id: "fusion", label: "Fusion", emoji: "✨" },
];

export default function Menus() {
  const { wedding } = useWedding();
  const [moment, setMoment] = useState(MOMENTS[2]);
  const [menu, setMenu] = useState<any>(null);
  const [stats, setStats] = useState<any>({ starters: {}, mains: {}, desserts: {}, dietary: {} });

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("menus").select("*").eq("wedding_id", wedding.id).eq("moment", moment).maybeSingle();
    setMenu(data || { wedding_id: wedding.id, moment, starters: [], mains: [], desserts: [], dietary_options: [], display_only: false, cuisine_styles: [], preview_text: "", show_on_public: true });
    const { data: g } = await supabase.from("guests").select("starter_choice, main_choice, dessert_choice, dietary").eq("wedding_id", wedding.id).eq("rsvp_status", "yes");
    const counts: any = { starters: {}, mains: {}, desserts: {}, dietary: {} };
    (g || []).forEach((x: any) => {
      ["starter", "main", "dessert"].forEach(k => { const v = x[`${k}_choice`]; if (v) counts[`${k}s`][v] = (counts[`${k}s`][v] || 0) + 1; });
      (x.dietary || []).forEach((d: string) => counts.dietary[d] = (counts.dietary[d] || 0) + 1);
    });
    setStats(counts);
  };
  useEffect(() => { load(); }, [wedding, moment]);

  const updateList = (key: "starters" | "mains" | "desserts", list: any[]) => setMenu({ ...menu, [key]: list });
  const addOption = (key: "starters" | "mains" | "desserts") => updateList(key, [...(menu[key] || []), { name: "", description: "" }]);
  const removeOption = (key: "starters" | "mains" | "desserts", i: number) => updateList(key, menu[key].filter((_: any, idx: number) => idx !== i));
  const setOption = (key: "starters" | "mains" | "desserts", i: number, field: string, val: string) => {
    const arr = [...menu[key]]; arr[i] = { ...arr[i], [field]: val }; updateList(key, arr);
  };
  const toggleStyle = (id: string) => {
    const cur = menu.cuisine_styles || [];
    const next = cur.includes(id) ? cur.filter((s: string) => s !== id) : [...cur, id];
    setMenu({ ...menu, cuisine_styles: next });
  };

  const save = async () => {
    const payload = {
      wedding_id: menu.wedding_id, moment: menu.moment,
      starters: menu.starters || [], mains: menu.mains || [], desserts: menu.desserts || [],
      dietary_options: menu.dietary_options || [],
      display_only: !!menu.display_only,
      cuisine_styles: menu.cuisine_styles || [],
      preview_text: menu.preview_text || null,
      show_on_public: menu.show_on_public !== false,
    };
    const res = menu.id ? await supabase.from("menus").update(payload).eq("id", menu.id) : await supabase.from("menus").insert(payload);
    if (res.error) toast.error(res.error.message); else { toast.success("Menu enregistré"); load(); }
  };

  if (!wedding || !menu) return null;

  return (
    <DashboardLayout title="Menus">
      <div className="flex gap-2 mb-6 flex-wrap">
        {MOMENTS.map(m => (
          <button key={m} onClick={() => setMoment(m)} className={`px-4 py-2 text-sm ${moment === m ? "bg-soft-black text-ivory" : "border border-border bg-card"}`}>{m}</button>
        ))}
      </div>

      <div className="bg-card border border-border p-5 mb-6 flex items-start gap-3">
        <input
          id="show_on_public"
          type="checkbox"
          checked={menu.show_on_public !== false}
          onChange={e => setMenu({ ...menu, show_on_public: e.target.checked })}
          className="mt-1 w-4 h-4 accent-gold-dark"
        />
        <label htmlFor="show_on_public" className="text-sm cursor-pointer">
          <span className="font-medium">Afficher ce menu sur la page publique d'invitation</span>
          <div className="text-xs text-foreground/60 mt-1">Décochez pour garder ce menu privé (visible uniquement dans votre tableau de bord).</div>
        </label>
      </div>

      <div className="bg-card border border-border p-5 mb-6">
        <h3 className="display text-lg mb-3">Mode d'affichage</h3>
        <div className="grid md:grid-cols-2 gap-3">
          <button onClick={() => setMenu({ ...menu, display_only: false })} className={`p-4 border-2 text-left ${!menu.display_only ? "border-gold-dark bg-gold/5" : "border-border"}`}>
            <div className="text-sm font-medium mb-1">Menu à choisir</div>
            <div className="text-xs text-foreground/60">Les invités sélectionnent leur entrée, plat et dessert via le RSVP.</div>
          </button>
          <button onClick={() => setMenu({ ...menu, display_only: true })} className={`p-4 border-2 text-left ${menu.display_only ? "border-gold-dark bg-gold/5" : "border-border"}`}>
            <div className="text-sm font-medium mb-1">Menu présenté (aperçu)</div>
            <div className="text-xs text-foreground/60">Aucun choix demandé. Affiche un aperçu du menu et le style culinaire.</div>
          </button>
        </div>
      </div>

      {menu.display_only && (
        <div className="bg-card border border-border p-5 mb-6">
          <h3 className="display text-lg mb-3">Style(s) culinaire(s)</h3>
          <p className="text-xs text-foreground/60 mb-3">Sélectionnez les origines / inspirations du menu. Affichées en pastilles sur la page publique.</p>
          <div className="flex flex-wrap gap-2 mb-4">
            {CUISINE_STYLES.map(s => {
              const active = (menu.cuisine_styles || []).includes(s.id);
              return (
                <button key={s.id} onClick={() => toggleStyle(s.id)} className={`px-4 py-2 text-sm border-2 rounded-full transition-all ${active ? "border-gold-dark bg-gold/10" : "border-border hover:border-gold-dark/50"}`}>
                  <span className="mr-1">{s.emoji}</span>{s.label}
                </button>
              );
            })}
          </div>
          <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">Mot d'introduction (optionnel)</label>
          <textarea value={menu.preview_text || ""} onChange={e => setMenu({ ...menu, preview_text: e.target.value })} placeholder="Une cuisine fusion entre la France et l'Afrique de l'Ouest…" rows={2} className="w-full bg-secondary/40 border border-border py-2 px-3" />
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          {(["starters", "mains", "desserts"] as const).map(k => (
            <div key={k} className="bg-card border border-border p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="display text-lg capitalize">{k === "starters" ? "Entrées" : k === "mains" ? "Plats" : "Desserts"}</h3>
                <button onClick={() => addOption(k)} className="text-gold-dark text-sm flex items-center gap-1"><Plus className="w-4 h-4" /> Ajouter</button>
              </div>
              <div className="space-y-2">
                {(menu[k] || []).map((opt: any, i: number) => (
                  <div key={i} className="flex gap-2">
                    <input value={opt.name} onChange={e => setOption(k, i, "name", e.target.value)} placeholder="Nom" className="flex-1 bg-secondary/40 border border-border py-2 px-3" />
                    <input value={opt.description || ""} onChange={e => setOption(k, i, "description", e.target.value)} placeholder="Description" className="flex-1 bg-secondary/40 border border-border py-2 px-3" />
                    <button onClick={() => removeOption(k, i)}><Trash2 className="w-4 h-4 text-destructive" /></button>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <button onClick={save} className="w-full py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer le menu</button>
        </div>

        <div className="bg-card border border-border p-5">
          {menu.display_only ? (
            <>
              <h3 className="display text-lg mb-4">Aperçu sur la page publique</h3>
              {(menu.cuisine_styles || []).length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {(menu.cuisine_styles || []).map((id: string) => {
                    const s = CUISINE_STYLES.find(c => c.id === id);
                    return s ? <span key={id} className="text-xs px-3 py-1 bg-gold/20 text-gold-dark rounded-full">{s.emoji} {s.label}</span> : null;
                  })}
                </div>
              )}
              {menu.preview_text && <p className="text-sm italic text-foreground/70 mb-4">{menu.preview_text}</p>}
              {(["starters", "mains", "desserts"] as const).map(k => (menu[k] || []).length > 0 && (
                <div key={k} className="mb-4">
                  <div className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{k === "starters" ? "Entrées" : k === "mains" ? "Plats" : "Desserts"}</div>
                  <ul className="text-sm space-y-1">
                    {(menu[k] || []).map((o: any, i: number) => <li key={i} className="border-b border-border py-1"><span className="font-medium">{o.name}</span>{o.description && <span className="text-foreground/60"> — {o.description}</span>}</li>)}
                  </ul>
                </div>
              ))}
              <p className="text-[11px] text-foreground/40 mt-4">Mode aperçu : les invités ne choisissent pas, ils découvrent le menu.</p>
            </>
          ) : (
            <>
              <h3 className="display text-lg mb-4">Récapitulatif des choix (RSVP confirmés)</h3>
              {(["starters", "mains", "desserts"] as const).map(k => (
                <div key={k} className="mb-4">
                  <div className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{k === "starters" ? "Entrées" : k === "mains" ? "Plats" : "Desserts"}</div>
                  {Object.entries(stats[k] || {}).length === 0 ? <div className="text-sm text-foreground/50">—</div> : (
                    <ul className="text-sm space-y-1">
                      {Object.entries(stats[k] || {}).map(([n, c]) => <li key={n} className="flex justify-between border-b border-border py-1"><span>{n}</span><span className="font-medium">{c as number}</span></li>)}
                    </ul>
                  )}
                </div>
              ))}
              <div className="mt-6">
                <div className="text-xs uppercase tracking-widest text-foreground/60 mb-2">Régimes</div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(stats.dietary).map(([d, c]) => <span key={d} className="text-xs bg-gold/20 text-gold-dark px-3 py-1">{c as number} {d}</span>)}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
