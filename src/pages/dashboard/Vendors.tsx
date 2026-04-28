import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Star, X, Mail, Phone, AlertCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { differenceInDays, parseISO } from "date-fns";

export default function Vendors() {
  const { wedding } = useWedding();
  const [vendors, setVendors] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("vendors").select("*").eq("wedding_id", wedding.id);
    setVendors(data || []);
  };
  useEffect(() => { load(); }, [wedding]);

  if (!wedding) return null;

  return (
    <DashboardLayout title="Prestataires">
      <div className="flex justify-end mb-6">
        <button onClick={() => { setEditing(null); setOpen(true); }} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Nouveau prestataire</button>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {vendors.map(v => {
          const daysLeft = v.payment_due_date ? differenceInDays(parseISO(v.payment_due_date), new Date()) : null;
          const late = daysLeft !== null && daysLeft < 0;
          const soon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;
          return (
            <div key={v.id} onClick={() => { setEditing(v); setOpen(true); }} className="bg-card border border-border p-5 cursor-pointer hover:shadow-soft">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="display text-lg">{v.name}</div>
                  <div className="text-xs uppercase tracking-widest text-foreground/60">{v.service_type}</div>
                </div>
                {late && <span className="text-[10px] bg-destructive text-destructive-foreground px-2 py-1 uppercase tracking-widest">En retard</span>}
                {soon && !late && <AlertCircle className="w-4 h-4 text-orange-500" />}
              </div>
              <div className="text-sm text-foreground/70 space-y-1 mt-3">
                {v.contact_email && <div className="flex items-center gap-2"><Mail className="w-3 h-3" /> {v.contact_email}</div>}
                {v.contact_phone && <div className="flex items-center gap-2"><Phone className="w-3 h-3" /> {v.contact_phone}</div>}
              </div>
              <div className="mt-3 pt-3 border-t border-border flex justify-between text-sm">
                <span>Total : <strong>{Number(v.contract_amount || 0).toLocaleString("fr-FR")} €</strong></span>
                {v.satisfaction && <div className="flex">{[...Array(5)].map((_, i) => <Star key={i} className={`w-3 h-3 ${i < v.satisfaction ? "fill-gold text-gold" : "text-border"}`} />)}</div>}
              </div>
            </div>
          );
        })}
        {vendors.length === 0 && <div className="col-span-full text-center text-foreground/50 py-12">Aucun prestataire</div>}
      </div>
      {open && <VendorModal v={editing} weddingId={wedding.id} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />}
    </DashboardLayout>
  );
}

function VendorModal({ v, weddingId, onClose, onSaved }: any) {
  const [f, setF] = useState({
    name: v?.name || "", service_type: v?.service_type || "", contact_email: v?.contact_email || "", contact_phone: v?.contact_phone || "",
    contract_amount: v?.contract_amount || 0, deposit_paid: v?.deposit_paid || 0, payment_due_date: v?.payment_due_date || "",
    payment_status: v?.payment_status || "none", notes: v?.notes || "", satisfaction: v?.satisfaction || 0,
  });
  const save = async () => {
    if (!f.name) return toast.error("Nom requis");
    const payload: any = { ...f, payment_due_date: f.payment_due_date || null, wedding_id: weddingId };
    const res = v?.id ? await supabase.from("vendors").update(f).eq("id", v.id) : await supabase.from("vendors").insert(payload);
    if (res.error) toast.error(res.error.message); else onSaved();
  };
  const del = async () => { if (!confirm("Supprimer ?")) return; await supabase.from("vendors").delete().eq("id", v.id); onSaved(); };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between mb-4"><h2 className="display text-2xl">Prestataire</h2><button onClick={onClose}><X /></button></div>
        <div className="space-y-3">
          <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="Nom" className="w-full bg-card border border-border py-2 px-3" />
          <input value={f.service_type} onChange={e => setF({ ...f, service_type: e.target.value })} placeholder="Type (Photographe…)" className="w-full bg-card border border-border py-2 px-3" />
          <div className="grid grid-cols-2 gap-3">
            <input value={f.contact_email} onChange={e => setF({ ...f, contact_email: e.target.value })} placeholder="Email" className="bg-card border border-border py-2 px-3" />
            <input value={f.contact_phone} onChange={e => setF({ ...f, contact_phone: e.target.value })} placeholder="Téléphone" className="bg-card border border-border py-2 px-3" />
            <input type="number" value={f.contract_amount} onChange={e => setF({ ...f, contract_amount: +e.target.value })} placeholder="Contrat €" className="bg-card border border-border py-2 px-3" />
            <input type="number" value={f.deposit_paid} onChange={e => setF({ ...f, deposit_paid: +e.target.value })} placeholder="Acompte €" className="bg-card border border-border py-2 px-3" />
            <input type="date" value={f.payment_due_date || ""} onChange={e => setF({ ...f, payment_due_date: e.target.value })} className="bg-card border border-border py-2 px-3" />
            <select value={f.payment_status} onChange={e => setF({ ...f, payment_status: e.target.value })} className="bg-card border border-border py-2 px-3">
              <option value="none">Aucun</option><option value="deposit">Acompte</option><option value="balance_due">Solde dû</option><option value="paid">Payé</option>
            </select>
          </div>
          <textarea value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} placeholder="Notes" rows={3} className="w-full bg-card border border-border py-2 px-3" />
          <div>
            <div className="text-xs uppercase tracking-widest text-foreground/60 mb-2">Satisfaction</div>
            <div className="flex gap-1">{[1, 2, 3, 4, 5].map(n => <button key={n} onClick={() => setF({ ...f, satisfaction: n })}><Star className={`w-6 h-6 ${n <= f.satisfaction ? "fill-gold text-gold" : "text-border"}`} /></button>)}</div>
          </div>
          <div className="flex justify-between gap-3 pt-3">
            {v?.id && <button onClick={del} className="text-destructive text-sm flex items-center gap-1"><Trash2 className="w-4 h-4" /> Supprimer</button>}
            <button onClick={save} className="ml-auto px-6 py-2 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button>
          </div>
        </div>
      </div>
    </div>
  );
}
