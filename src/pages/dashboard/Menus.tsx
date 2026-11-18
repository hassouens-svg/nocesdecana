import { useEffect, useRef, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, Upload, Loader2, FileDown, X } from "lucide-react";
import { toast } from "sonner";
import { exportMenuPdf } from "@/lib/menuPdf";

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

type DishItem = { name: string; description?: string; image_url?: string | null };

function DishPhoto({ url, onChange, weddingId, slot }: { url?: string | null; onChange: (u: string | null) => void; weddingId: string; slot: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const handleFile = async (file: File) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error("Image trop lourde (max 10 Mo)"); return; }
    setBusy(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `wedding-${weddingId}/menu-${slot}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("gallery").upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("gallery").getPublicUrl(path);
      onChange(data.publicUrl);
    } catch (e: any) { toast.error(e.message || "Erreur d'upload"); } finally { setBusy(false); }
  };
  return (
    <div className="shrink-0">
      {url ? (
        <div className="relative w-14 h-14 group">
          <img src={url} alt="" className="w-14 h-14 object-cover border border-border" />
          <button type="button" onClick={() => onChange(null)} className="absolute -top-1 -right-1 bg-destructive text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"><X className="w-3 h-3" /></button>
        </div>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="w-14 h-14 border border-dashed border-border flex items-center justify-center text-foreground/40 hover:border-gold-dark hover:text-gold-dark">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
    </div>
  );
}

export default function Menus() {
  const { wedding, refresh } = useWedding();
  const [dietaryOn, setDietaryOn] = useState(true);
  useEffect(() => { if (wedding) setDietaryOn(wedding.rsvp_dietary_enabled !== false); }, [wedding]);
  const [moment, setMoment] = useState(MOMENTS[2]);
  const [menu, setMenu] = useState<any>(null);
  const [stats, setStats] = useState<any>({ starters: {}, mains: {}, desserts: {}, dietary: {} });
  const [exporting, setExporting] = useState(false);

  const isCocktail = /cocktail/i.test(moment);

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("menus").select("*").eq("wedding_id", wedding.id).eq("moment", moment).maybeSingle();
    setMenu(data || {
      wedding_id: wedding.id, moment,
      starters: [], mains: [], desserts: [], dietary_options: [],
      display_only: false, cuisine_styles: [], preview_text: "", show_on_public: true,
      moment_time: "", moment_location: "", moment_description: "",
      cocktail_items: [],
    });
    const { data: g } = await supabase.from("guests").select("starter_choice, main_choice, dessert_choice, dietary").eq("wedding_id", wedding.id).eq("rsvp_status", "yes");
    const counts: any = { starters: {}, mains: {}, desserts: {}, dietary: {} };
    (g || []).forEach((x: any) => {
      ["starter", "main", "dessert"].forEach(k => { const v = x[`${k}_choice`]; if (v) counts[`${k}s`][v] = (counts[`${k}s`][v] || 0) + 1; });
      (x.dietary || []).forEach((d: string) => counts.dietary[d] = (counts.dietary[d] || 0) + 1);
    });
    setStats(counts);
  };
  useEffect(() => { load(); }, [wedding, moment]);

  const updateList = (key: string, list: any[]) => setMenu({ ...menu, [key]: list });
  const addOption = (key: string) => updateList(key, [...(menu[key] || []), { name: "", description: "", image_url: null }]);
  const removeOption = (key: string, i: number) => updateList(key, (menu[key] || []).filter((_: any, idx: number) => idx !== i));
  const setOption = (key: string, i: number, field: string, val: any) => {
    const arr = [...(menu[key] || [])]; arr[i] = { ...arr[i], [field]: val }; updateList(key, arr);
  };
  const toggleStyle = (id: string) => {
    const cur = menu.cuisine_styles || [];
    const next = cur.includes(id) ? cur.filter((s: string) => s !== id) : [...cur, id];
    setMenu({ ...menu, cuisine_styles: next });
  };

  const save = async () => {
    const payload: any = {
      wedding_id: menu.wedding_id, moment: menu.moment,
      starters: menu.starters || [], mains: menu.mains || [], desserts: menu.desserts || [],
      dietary_options: menu.dietary_options || [],
      display_only: !!menu.display_only,
      cuisine_styles: menu.cuisine_styles || [],
      preview_text: menu.preview_text || null,
      show_on_public: menu.show_on_public !== false,
      moment_time: menu.moment_time || null,
      moment_location: menu.moment_location || null,
      moment_description: menu.moment_description || null,
      cocktail_items: menu.cocktail_items || [],
    };
    const res = menu.id ? await supabase.from("menus").update(payload).eq("id", menu.id) : await supabase.from("menus").insert(payload);
    if (res.error) toast.error(res.error.message); else { toast.success("Menu enregistré"); load(); }
  };

  const doExport = async () => {
    if (!wedding || !menu) return;
    setExporting(true);
    try {
      const labels = (menu.cuisine_styles || []).map((id: string) => CUISINE_STYLES.find(c => c.id === id)?.label).filter(Boolean) as string[];
      await exportMenuPdf({
        partner1: wedding.partner1_name || "",
        partner2: wedding.partner2_name || "",
        weddingDate: wedding.wedding_date,
        moment: menu.moment,
        momentTime: menu.moment_time,
        momentLocation: menu.moment_location,
        momentDescription: menu.moment_description,
        cuisineStyles: labels,
        previewText: menu.preview_text,
        starters: menu.starters,
        mains: menu.mains,
        desserts: menu.desserts,
        cocktailItems: menu.cocktail_items,
        dietaryOptions: menu.dietary_options,
      });
      toast.success("PDF exporté");
    } catch (e: any) { toast.error(e.message || "Erreur export"); } finally { setExporting(false); }
  };

  if (!wedding || !menu) return null;

  const sections: Array<{ key: "starters" | "mains" | "desserts"; label: string }> = [
    { key: "starters", label: "Entrées" },
    { key: "mains", label: "Plats" },
    { key: "desserts", label: "Desserts" },
  ];

  return (
    <DashboardLayout title="Menus">
      <div className="flex gap-2 mb-6 flex-wrap items-center">
        {MOMENTS.map(m => (
          <button key={m} onClick={() => setMoment(m)} className={`px-4 py-2 text-sm ${moment === m ? "bg-soft-black text-ivory" : "border border-border bg-card"}`}>{m}</button>
        ))}
        <div className="ml-auto">
          <button onClick={doExport} disabled={exporting} className="px-4 py-2 text-sm border border-gold-dark text-gold-dark flex items-center gap-2 hover:bg-gold/10 disabled:opacity-50">
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
            Exporter en PDF
          </button>
        </div>
      </div>

      {/* Moment description */}
      <div className="bg-card border border-border p-5 mb-6">
        <h3 className="display text-lg mb-3">Le moment — {moment}</h3>
        <p className="text-xs text-foreground/60 mb-3">Ajoutez l'heure, le lieu et une petite description de ce moment.</p>
        <div className="grid md:grid-cols-2 gap-3 mb-3">
          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">Heure</label>
            <input value={menu.moment_time || ""} onChange={e => setMenu({ ...menu, moment_time: e.target.value })} placeholder="Ex. 19h30" className="w-full bg-secondary/40 border border-border py-2 px-3" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">Lieu</label>
            <input value={menu.moment_location || ""} onChange={e => setMenu({ ...menu, moment_location: e.target.value })} placeholder="Ex. Salle des Glycines" className="w-full bg-secondary/40 border border-border py-2 px-3" />
          </div>
        </div>
        <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">Description</label>
        <textarea value={menu.moment_description || ""} onChange={e => setMenu({ ...menu, moment_description: e.target.value })} placeholder="Un mot sur l'ambiance, la scénographie, les moments forts…" rows={2} className="w-full bg-secondary/40 border border-border py-2 px-3" />
      </div>

      <div className="bg-card border border-border p-5 mb-6 flex items-start gap-3">
        <input
          id="show_on_public"
          type="checkbox"
          checked={menu.show_on_public !== false}
          onChange={async (e) => {
            const show = e.target.checked;
            setMenu({ ...menu, show_on_public: show });
            // Saved right away so guests stop (or start) seeing this menu without another click.
            if (menu.id) {
              const { error } = await supabase.from("menus").update({ show_on_public: show }).eq("id", menu.id);
              if (error) toast.error("Réglage non enregistré"); else toast.success(show ? "Menu visible sur la page publique" : "Menu retiré de la page publique");
            }
          }}
          className="mt-1 w-4 h-4 accent-gold-dark"
        />
        <label htmlFor="show_on_public" className="text-sm cursor-pointer">
          <span className="font-medium">Afficher ce menu sur la page publique d'invitation</span>
          <div className="text-xs text-foreground/60 mt-1">Décochez pour garder ce menu privé (visible uniquement dans votre tableau de bord). Le changement s'applique tout de suite.</div>
        </label>
      </div>

      <div className="bg-card border border-border p-5 mb-6 flex items-start gap-3">
        <input
          id="rsvp_dietary_enabled"
          type="checkbox"
          checked={dietaryOn}
          onChange={async (e) => {
            const on = e.target.checked;
            setDietaryOn(on);
            const { error } = await supabase.from("weddings").update({ rsvp_dietary_enabled: on } as any).eq("id", wedding!.id);
            if (error) { toast.error("Réglage non enregistré"); setDietaryOn(!on); return; }
            toast.success(on ? "Les invités pourront indiquer leurs régimes alimentaires" : "Les régimes alimentaires n'apparaissent plus dans la réponse");
            refresh();
          }}
          className="mt-1 w-4 h-4 accent-gold-dark"
        />
        <label htmlFor="rsvp_dietary_enabled" className="text-sm cursor-pointer">
          <span className="font-medium">Demander les régimes alimentaires particuliers</span>
          <div className="text-xs text-foreground/60 mt-1">Décochez pour ne plus afficher « Régimes alimentaires » et « Autre allergie » dans le formulaire de réponse de vos invités.</div>
        </label>
      </div>

      {!isCocktail && (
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
      )}

      {(menu.display_only || isCocktail) && (
        <div className="bg-card border border-border p-5 mb-6">
          <h3 className="display text-lg mb-3">Style(s) culinaire(s)</h3>
          <p className="text-xs text-foreground/60 mb-3">Sélectionnez les origines / inspirations du menu.</p>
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
          {isCocktail ? (
            <div className="bg-card border border-border p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="display text-lg">Cocktail / Vin d'honneur</h3>
                  <p className="text-xs text-foreground/60">Ajoutez des photos et décrivez les bouchées, boissons ou éléments particuliers.</p>
                </div>
                <button onClick={() => addOption("cocktail_items")} className="text-gold-dark text-sm flex items-center gap-1"><Plus className="w-4 h-4" /> Ajouter</button>
              </div>
              <div className="space-y-3">
                {(menu.cocktail_items || []).map((opt: DishItem, i: number) => (
                  <div key={i} className="flex gap-2 items-start">
                    <DishPhoto url={opt.image_url} onChange={(u) => setOption("cocktail_items", i, "image_url", u)} weddingId={wedding.id} slot={`cocktail-${i}`} />
                    <div className="flex-1 space-y-2">
                      <input value={opt.name} onChange={e => setOption("cocktail_items", i, "name", e.target.value)} placeholder="Ex. Verrines de saumon, champagne rosé…" className="w-full bg-secondary/40 border border-border py-2 px-3" />
                      <textarea value={opt.description || ""} onChange={e => setOption("cocktail_items", i, "description", e.target.value)} placeholder="Description / précisions" rows={2} className="w-full bg-secondary/40 border border-border py-2 px-3 text-sm" />
                    </div>
                    <button onClick={() => removeOption("cocktail_items", i)} className="p-2"><Trash2 className="w-4 h-4 text-destructive" /></button>
                  </div>
                ))}
                {(menu.cocktail_items || []).length === 0 && (
                  <div className="text-sm text-foreground/50 italic py-4 text-center">Aucun élément — cliquez sur "Ajouter" pour commencer.</div>
                )}
              </div>
            </div>
          ) : (
            sections.map(({ key, label }) => (
              <div key={key} className="bg-card border border-border p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="display text-lg">{label}</h3>
                  <button onClick={() => addOption(key)} className="text-gold-dark text-sm flex items-center gap-1"><Plus className="w-4 h-4" /> Ajouter</button>
                </div>
                <div className="space-y-3">
                  {(menu[key] || []).map((opt: DishItem, i: number) => (
                    <div key={i} className="flex gap-2 items-start">
                      <DishPhoto url={opt.image_url} onChange={(u) => setOption(key, i, "image_url", u)} weddingId={wedding.id} slot={`${key}-${i}`} />
                      <div className="flex-1 space-y-2">
                        <input value={opt.name} onChange={e => setOption(key, i, "name", e.target.value)} placeholder="Nom du plat" className="w-full bg-secondary/40 border border-border py-2 px-3" />
                        <input value={opt.description || ""} onChange={e => setOption(key, i, "description", e.target.value)} placeholder="Description" className="w-full bg-secondary/40 border border-border py-2 px-3 text-sm" />
                      </div>
                      <button onClick={() => removeOption(key, i)} className="p-2"><Trash2 className="w-4 h-4 text-destructive" /></button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
          <button onClick={save} className="w-full py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer le menu</button>
        </div>

        <div className="bg-card border border-border p-5">
          {isCocktail ? (
            <>
              <h3 className="display text-lg mb-4">Aperçu — {moment}</h3>
              {(menu.moment_time || menu.moment_location) && (
                <p className="text-sm text-foreground/70 mb-2">{[menu.moment_time, menu.moment_location].filter(Boolean).join(" · ")}</p>
              )}
              {menu.moment_description && <p className="text-sm italic text-foreground/70 mb-4">{menu.moment_description}</p>}
              {(menu.cocktail_items || []).length === 0 ? <div className="text-sm text-foreground/50">Aucun élément.</div> : (
                <ul className="space-y-3">
                  {(menu.cocktail_items || []).map((o: DishItem, i: number) => (
                    <li key={i} className="flex gap-3 border-b border-border pb-2">
                      {o.image_url && <img src={o.image_url} alt="" className="w-14 h-14 object-cover" />}
                      <div>
                        <div className="text-sm font-medium">{o.name}</div>
                        {o.description && <div className="text-xs text-foreground/60">{o.description}</div>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : menu.display_only ? (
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
              {sections.map(({ key, label }) => (menu[key] || []).length > 0 && (
                <div key={key} className="mb-4">
                  <div className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{label}</div>
                  <ul className="text-sm space-y-2">
                    {(menu[key] || []).map((o: DishItem, i: number) => (
                      <li key={i} className="flex gap-3 border-b border-border pb-2">
                        {o.image_url && <img src={o.image_url} alt="" className="w-12 h-12 object-cover" />}
                        <div><span className="font-medium">{o.name}</span>{o.description && <span className="text-foreground/60"> — {o.description}</span>}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </>
          ) : (
            <>
              <h3 className="display text-lg mb-4">Récapitulatif des choix (RSVP confirmés)</h3>
              {sections.map(({ key, label }) => (
                <div key={key} className="mb-4">
                  <div className="text-xs uppercase tracking-widest text-foreground/60 mb-2">{label}</div>
                  {Object.entries(stats[key] || {}).length === 0 ? <div className="text-sm text-foreground/50">—</div> : (
                    <ul className="text-sm space-y-1">
                      {Object.entries(stats[key] || {}).map(([n, c]) => <li key={n} className="flex justify-between border-b border-border py-1"><span>{n}</span><span className="font-medium">{c as number}</span></li>)}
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
