import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { giftSettingsSchema, giftSectionLabel } from "@/lib/gifts";

export default function Gifts() {
  const { wedding, refresh } = useWedding();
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
    setCag(c || { wedding_id: wedding.id, title: "Un cadeau pour les mariés", goal_amount: null, current_amount: 0, show_on_invitation: true, show_after_rsvp: false, payment_button_label: "Faire un cadeau", section_label: "Cadeaux & dons" });
  };
  useEffect(() => { load(); }, [wedding]);

  if (!wedding) return null;

  const saveCag = async () => {
    const parsed = giftSettingsSchema.safeParse({ ...cag, current_amount: Number(cag.current_amount || 0), goal_amount: cag.goal_amount ? Number(cag.goal_amount) : null, payment_button_label: cag.payment_button_label || "Faire un cadeau", section_label: giftSectionLabel(cag), show_on_invitation: cag.show_on_invitation !== false, show_after_rsvp: !!cag.show_after_rsvp });
    if (!parsed.success) { toast.error("Vérifiez les textes, les montants et le lien de paiement (https://)."); return; }
    const payload: any = { ...parsed.data, wedding_id: wedding.id };
    const res = cag.id ? await supabase.from("cagnotte").update(payload).eq("id", cag.id) : await supabase.from("cagnotte").insert(payload);
    if (res.error) toast.error(res.error.message); else {
      toast.success("Cadeaux et dons enregistrés");
      await refresh(); load();
    }
  };

  const del = async (id: string) => { if (!confirm("Supprimer ?")) return; await supabase.from("gift_items").delete().eq("id", id); load(); };

  return (
    <DashboardLayout title="Cadeaux & dons">
      {cag && <div className="mb-6 border-y border-border py-4 space-y-3">
        <label className="block text-sm max-w-md">Nom de la rubrique sur votre invitation
          <input aria-label="Nom de la rubrique cadeaux" maxLength={60} value={cag.section_label ?? ""} placeholder="Cadeaux & dons" onChange={e => setCag({ ...cag, section_label: e.target.value })} className="mt-2 w-full bg-card border border-border py-2 px-3" />
          <span className="block text-xs text-foreground/60 mt-1">Ex. : « Liste de mariage », « Notre cagnotte », « Participer à notre voyage ». Affiché sur le bouton de l'invitation et en haut de la page cadeaux.</span>
        </label>
        <label className="flex items-center gap-3"><input type="checkbox" checked={cag.show_on_invitation !== false} onChange={e => setCag({ ...cag, show_on_invitation: e.target.checked })} />Afficher sur la page d’invitation</label>
        <label className="flex items-center gap-3"><input type="checkbox" checked={!!cag.show_after_rsvp} onChange={e => setCag({ ...cag, show_after_rsvp: e.target.checked })} />Afficher après la réponse au RSVP</label>
        <Button onClick={saveCag}>Enregistrer</Button>
      </div>}
      <div className="flex gap-2 mb-6">
        {[["list", "Liste de cadeaux"], ["cagnotte", "Dons / cagnotte"]].map(([v, l]) => (
          <button key={v} onClick={() => setTab(v as any)} className={`px-4 py-2 text-sm ${tab === v ? "bg-soft-black text-ivory" : "border border-border bg-card"}`}>{l}</button>
        ))}
      </div>

      {tab === "list" && (
        <>
          {/* Visible banner so the "show after RSVP" setting isn't buried in the Cagnotte tab */}
          {cag && (
            <div className="mb-4 border border-gold/40 bg-gold/5 p-4 rounded">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-[220px]">
                  <input
                    type="checkbox"
                    checked={!!cag.show_after_rsvp}
                    onChange={e => setCag({ ...cag, show_after_rsvp: e.target.checked })}
                    className="mt-1 accent-gold w-4 h-4"
                  />
                  <div>
                    <div className="text-sm font-medium">Afficher cette liste après le RSVP</div>
                    <div className="text-xs text-foreground/60">Une fois l'invité inscrit, il verra cette liste sur la page de confirmation et la recevra dans l'email.</div>
                  </div>
                </label>
                <button
                  onClick={saveCag}
                  className="px-4 py-2 bg-soft-black text-ivory text-xs uppercase tracking-widest"
                >
                  Enregistrer
                </button>
              </div>
              <div className="mt-3">
                <label className="text-[11px] uppercase tracking-widest text-foreground/60 block mb-1">Message d'accueil (optionnel)</label>
                <textarea
                  value={cag.intro_message || ""}
                  onChange={e => setCag({ ...cag, intro_message: e.target.value })}
                  rows={2}
                  placeholder="Vous souhaitez faire notre bonheur ? Voici quelques idées qui nous feraient plaisir…"
                  className="w-full bg-background border border-border py-2 px-3 text-sm"
                />
              </div>
            </div>
          )}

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
          <label className="flex items-center gap-3"><input type="checkbox" checked={Number(cag.goal_amount) > 0} onChange={e => setCag({ ...cag, goal_amount: e.target.checked ? 3000 : null })} />Cagnotte avec un objectif</label>
          {Number(cag.goal_amount) > 0 && <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs uppercase tracking-widest text-foreground/60">Objectif (€)</label><input type="number" value={cag.goal_amount || 0} onChange={e => setCag({ ...cag, goal_amount: +e.target.value })} className="w-full bg-secondary/40 border border-border py-2 px-3" /></div>
            <div><label className="text-xs uppercase tracking-widest text-foreground/60">Reçu (€)</label><input type="number" value={cag.current_amount || 0} onChange={e => setCag({ ...cag, current_amount: +e.target.value })} className="w-full bg-secondary/40 border border-border py-2 px-3" /></div>
          </div>}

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
          <label className="block text-sm">Texte du bouton de don<input aria-label="Texte du bouton de don" maxLength={100} value={cag.payment_button_label || ""} onChange={e => setCag({ ...cag, payment_button_label: e.target.value })} className="mt-2 w-full bg-secondary/40 border border-border py-2 px-3" /></label>
          {Number(cag.goal_amount) > 0 && <div className="h-2 bg-secondary"><div className="h-full bg-gradient-gold" style={{ width: `${Math.min(100, (cag.current_amount / cag.goal_amount) * 100 || 0)}%` }} /></div>}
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
  const [uploading, setUploading] = useState(false);

  const handleImage = async (file: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `gifts/${weddingId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("gallery").upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("gallery").getPublicUrl(path);
      setF((prev) => ({ ...prev, image_url: data.publicUrl }));
    } catch (e: any) {
      toast.error(e.message || "Échec de l'envoi");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!f.title) return toast.error("Titre requis");
    const payload: any = { ...f, wedding_id: weddingId };
    const res = item?.id ? await supabase.from("gift_items").update(f).eq("id", item.id) : await supabase.from("gift_items").insert(payload);
    if (res.error) toast.error(res.error.message); else onSaved();
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between mb-4"><h2 className="display text-2xl">Cadeau</h2><button onClick={onClose}><X /></button></div>
        <div className="space-y-3">
          <input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="Nom du cadeau" className="w-full bg-card border border-border py-2 px-3" />
          <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="Description (optionnel)" rows={3} className="w-full bg-card border border-border py-2 px-3" />
          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">Prix (€)</label>
            <input type="number" value={f.price} onChange={e => setF({ ...f, price: +e.target.value })} placeholder="0" className="w-full bg-card border border-border py-2 px-3" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Photo du produit</label>
            {f.image_url && (
              <div className="mb-2 relative inline-block">
                <img src={f.image_url} alt="" className="w-32 h-32 object-cover border border-border" />
                <button type="button" onClick={() => setF({ ...f, image_url: "" })} className="absolute -top-2 -right-2 bg-soft-black text-ivory rounded-full w-6 h-6 text-xs">×</button>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files?.[0] && handleImage(e.target.files[0])}
              className="block w-full text-sm file:mr-3 file:py-2 file:px-4 file:border-0 file:bg-soft-black file:text-ivory file:text-xs file:uppercase file:tracking-widest file:cursor-pointer"
            />
            {uploading && <p className="text-xs text-foreground/60 mt-1">Envoi en cours…</p>}
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">Lien vers la boutique</label>
            <input value={f.external_url} onChange={e => setF({ ...f, external_url: e.target.value })} placeholder="https://…" className="w-full bg-card border border-border py-2 px-3" />
          </div>
          <button onClick={save} disabled={uploading} className="w-full py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest disabled:opacity-50">Enregistrer</button>
        </div>
      </div>
    </div>
  );
}
