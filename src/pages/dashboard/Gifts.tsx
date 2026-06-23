import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

export default function Gifts() {
  const { wedding } = useWedding();
  const [tab, setTab] = useState<"list" | "cagnotte">("list");
  const [items, setItems] = useState<any[]>([]);
  const [cag, setCag] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = async () => {
    if (!wedding) return;
    const [{ data: g }, { data: c }] = await Promise.all([
      supabase.from("gift_items").select("*").eq("wedding_id", wedding.id).order("created_at", { ascending: false }),
      supabase.from("cagnotte").select("*").eq("wedding_id", wedding.id).maybeSingle(),
    ]);
    setItems(g || []);
    setCag(c || { wedding_id: wedding.id, title: "Notre voyage de noces", goal_amount: 3000, current_amount: 0 });
  };
  useEffect(() => { load(); }, [wedding]);

  if (!wedding) return null;

  const saveCag = async () => {
    const payload: any = { ...cag };
    const res = cag.id ? await supabase.from("cagnotte").update(payload).eq("id", cag.id) : await supabase.from("cagnotte").insert(payload);
    if (res.error) toast.error(res.error.message); else { toast.success("Cagnotte enregistrée"); load(); }
  };

  const del = async (id: string) => { if (!confirm("Supprimer ?")) return; await supabase.from("gift_items").delete().eq("id", id); load(); };

  return (
    <DashboardLayout title="Cadeaux & Cagnotte">
      <div className="flex gap-2 mb-6">
        {[["list", "Liste de cadeaux"], ["cagnotte", "Cagnotte"]].map(([v, l]) => (
          <button key={v} onClick={() => setTab(v as any)} className={`px-4 py-2 text-sm ${tab === v ? "bg-soft-black text-ivory" : "border border-border bg-card"}`}>{l}</button>
        ))}
      </div>

      {tab === "list" && (
        <>
          <div className="flex justify-end mb-4">
            <button onClick={() => { setEditing(null); setOpen(true); }} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Ajouter un cadeau</button>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map(g => (
              <div key={g.id} className="bg-card border border-border p-4">
                {g.image_url && <img src={g.image_url} alt={g.title} className="aspect-video object-cover w-full mb-3" />}
                <div className="flex justify-between"><div className="display text-lg">{g.title}</div><button onClick={() => del(g.id)}><Trash2 className="w-4 h-4 text-foreground/40 hover:text-destructive" /></button></div>
                <p className="text-sm text-foreground/70 mt-1">{g.description}</p>
                <div className="flex justify-between mt-3 text-sm">
                  <span className="font-medium">{Number(g.price || 0).toLocaleString("fr-FR")} €</span>
                  {g.reserved_by_name
                    ? <span className="text-xs bg-gold/20 text-gold-dark px-2 py-1">✓ Réservé par {g.reserved_by_name}</span>
                    : <span className="text-xs px-2 py-1 bg-green-100 text-green-700">Disponible</span>}
                </div>
                {g.reservation_note && <p className="text-xs italic text-foreground/60 mt-2">"{g.reservation_note}"</p>}
                <div className="flex gap-3 mt-3">
                  <button onClick={() => { setEditing(g); setOpen(true); }} className="text-xs text-gold-dark">Modifier</button>
                  {g.reserved_by_name && (
                    <button onClick={async () => { if (!confirm("Annuler la réservation ?")) return; await supabase.from("gift_items").update({ reserved_by_name: null, reserved_at: null, reservation_note: null }).eq("id", g.id); load(); }} className="text-xs text-foreground/50 hover:text-destructive">Annuler résa</button>
                  )}
                </div>
              </div>
            ))}
            {items.length === 0 && <div className="col-span-full text-center text-foreground/50 py-12">Aucun cadeau dans la liste</div>}
          </div>
          {open && <GiftModal item={editing} weddingId={wedding.id} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />}
        </>
      )}

      {tab === "cagnotte" && cag && (
        <div className="max-w-xl bg-card border border-border p-6 space-y-3">
          <input value={cag.title || ""} onChange={e => setCag({ ...cag, title: e.target.value })} placeholder="Titre" className="w-full bg-secondary/40 border border-border py-2 px-3 display text-lg" />
          <textarea value={cag.description || ""} onChange={e => setCag({ ...cag, description: e.target.value })} placeholder="Description" rows={3} className="w-full bg-secondary/40 border border-border py-2 px-3" />
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs uppercase tracking-widest text-foreground/60">Objectif (€)</label><input type="number" value={cag.goal_amount || 0} onChange={e => setCag({ ...cag, goal_amount: +e.target.value })} className="w-full bg-secondary/40 border border-border py-2 px-3" /></div>
            <div><label className="text-xs uppercase tracking-widest text-foreground/60">Reçu (€)</label><input type="number" value={cag.current_amount || 0} onChange={e => setCag({ ...cag, current_amount: +e.target.value })} className="w-full bg-secondary/40 border border-border py-2 px-3" /></div>
          </div>

          <div className="border-t border-border pt-4 mt-2 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={!!cag.show_after_rsvp} onChange={e => setCag({ ...cag, show_after_rsvp: e.target.checked })} className="mt-1 accent-gold" />
              <div>
                <div className="text-sm font-medium">Afficher la liste de cadeaux après le RSVP</div>
                <div className="text-xs text-foreground/60">Juste après avoir confirmé sa présence, l'invité voit votre liste de cadeaux & cagnotte avec votre message d'accueil.</div>
              </div>
            </label>
            <div>
              <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">Message d'accueil après RSVP</label>
              <textarea value={cag.intro_message || ""} onChange={e => setCag({ ...cag, intro_message: e.target.value })} rows={3} placeholder="Vous souhaitez faire notre bonheur ? Voici quelques idées qui nous feraient plaisir…" className="w-full bg-secondary/40 border border-border py-2 px-3" />
            </div>
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">🔗 Lien de paiement direct (Revolut, PayPal, Lydia, Leetchi…)</label>
            <input value={cag.payment_url || ""} onChange={e => setCag({ ...cag, payment_url: e.target.value })} placeholder="https://revolut.me/votreusername  ou  https://paypal.me/…" className="w-full bg-secondary/40 border border-border py-2 px-3" />
            <p className="text-[11px] text-foreground/50 mt-1">Astuce Revolut : ouvre l'app → Paiements → "Mon @username" → copie le lien <code>revolut.me/…</code>. Tes invités cliqueront sur un bouton « Donner » qui les emmène directement sur la page de paiement.</p>
          </div>
          <input value={cag.iban || ""} onChange={e => setCag({ ...cag, iban: e.target.value })} placeholder="IBAN (optionnel — alternative au lien)" className="w-full bg-secondary/40 border border-border py-2 px-3" />
          <div className="h-2 bg-secondary"><div className="h-full bg-gradient-gold" style={{ width: `${Math.min(100, (cag.current_amount / cag.goal_amount) * 100 || 0)}%` }} /></div>
          <button onClick={saveCag} className="px-6 py-2 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button>
        </div>
      )}
    </DashboardLayout>
  );
}

function GiftModal({ item, weddingId, onClose, onSaved }: any) {
  const [f, setF] = useState({
    title: item?.title || "", description: item?.description || "", price: item?.price || 0, image_url: item?.image_url || "", external_url: item?.external_url || "",
  });
  const save = async () => {
    if (!f.title) return toast.error("Titre requis");
    const payload: any = { ...f, wedding_id: weddingId };
    const res = item?.id ? await supabase.from("gift_items").update(f).eq("id", item.id) : await supabase.from("gift_items").insert(payload);
    if (res.error) toast.error(res.error.message); else onSaved();
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between mb-4"><h2 className="display text-2xl">Cadeau</h2><button onClick={onClose}><X /></button></div>
        <div className="space-y-3">
          <input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="Titre" className="w-full bg-card border border-border py-2 px-3" />
          <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="Description" rows={3} className="w-full bg-card border border-border py-2 px-3" />
          <input type="number" value={f.price} onChange={e => setF({ ...f, price: +e.target.value })} placeholder="Prix €" className="w-full bg-card border border-border py-2 px-3" />
          <input value={f.image_url} onChange={e => setF({ ...f, image_url: e.target.value })} placeholder="URL image" className="w-full bg-card border border-border py-2 px-3" />
          <input value={f.external_url} onChange={e => setF({ ...f, external_url: e.target.value })} placeholder="Lien boutique" className="w-full bg-card border border-border py-2 px-3" />
          <button onClick={save} className="w-full py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button>
        </div>
      </div>
    </div>
  );
}
