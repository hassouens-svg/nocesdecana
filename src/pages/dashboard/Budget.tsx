import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Legend } from "recharts";
import { SavingsPlans } from "@/components/dashboard/SavingsPlans";

const CATEGORIES = ["Lieu", "Traiteur", "Photo & Vidéo", "Fleurs", "Musique", "Robe & Costume", "Alliance", "Transport", "Papeterie", "Décorations", "Voyage de noces", "Divers"];
const COLORS = ["#C9A96E", "#9CAF88", "#1E2A47", "#C97D60", "#7BA05B", "#D4AF37", "#5C6B6B", "#B87333", "#3A4A3F", "#8B6F47", "#E8C4C0", "#A8956F"];

export default function Budget() {
  const { wedding, refresh } = useWedding();
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [totalSaved, setTotalSaved] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("budget_items").select("*").eq("wedding_id", wedding.id).order("category");
    setItems(data || []);
  };
  useEffect(() => { load(); }, [wedding]);
  useEffect(() => { setTotal(0); /* loaded from wedding meta later */ }, []);

  if (!wedding) return null;

  const estimated = items.reduce((s, x) => s + Number(x.estimated_amount || 0), 0);
  const actual = items.reduce((s, x) => s + Number(x.actual_amount || 0), 0);
  const remaining = (total || estimated) - actual;
  const pct = (total || estimated) > 0 ? Math.min(100, (actual / (total || estimated)) * 100) : 0;

  const byCategory = CATEGORIES.map((c, i) => ({
    name: c,
    estimated: items.filter(x => x.category === c).reduce((s, x) => s + Number(x.estimated_amount || 0), 0),
    actual: items.filter(x => x.category === c).reduce((s, x) => s + Number(x.actual_amount || 0), 0),
    color: COLORS[i],
  })).filter(c => c.estimated > 0 || c.actual > 0);

  const del = async (id: string) => { await supabase.from("budget_items").delete().eq("id", id); load(); };

  return (
    <DashboardLayout title="Budget">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <div className="bg-card border border-border p-4">
          <div className="text-xs uppercase tracking-widest text-foreground/60 mb-1">Budget total</div>
          <input type="number" value={total || ""} onChange={(e) => setTotal(+e.target.value)} placeholder={estimated.toString()} className="display text-2xl bg-transparent w-full focus:outline-none" />
        </div>
        <Stat label="Engagé" value={`${estimated.toLocaleString("fr-FR")} €`} />
        <Stat label="Dépensé" value={`${actual.toLocaleString("fr-FR")} €`} />
        <Stat label="Restant" value={`${remaining.toLocaleString("fr-FR")} €`} color={remaining < 0 ? "text-destructive" : ""} />
        <Stat label="Épargné" value={`${totalSaved.toLocaleString("fr-FR")} €`} color="text-gold-dark" />
        <Stat label="Disponible" value={`${(totalSaved - actual).toLocaleString("fr-FR")} €`} color={totalSaved - actual < 0 ? "text-destructive" : "text-emerald-700"} />
      </div>

      <div className="bg-card border border-border p-4 mb-6">
        <div className="flex justify-between text-xs mb-2"><span>Avancement budget</span><span>{Math.round(pct)}%</span></div>
        <div className="h-2 bg-secondary overflow-hidden"><div className={`h-full ${pct > 90 ? "bg-destructive" : pct > 70 ? "bg-orange-500" : "bg-gradient-gold"}`} style={{ width: `${pct}%` }} /></div>
      </div>

      {byCategory.length > 0 && (
        <div className="grid lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-card border border-border p-6">
            <h3 className="display text-lg mb-4">Répartition</h3>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={byCategory} dataKey="estimated" nameKey="name" outerRadius={90}>
                  {byCategory.map((c, i) => <Cell key={i} fill={c.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-card border border-border p-6">
            <h3 className="display text-lg mb-4">Prévu vs Réel</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byCategory}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="estimated" fill="#C9A96E" name="Estimé" />
                <Bar dataKey="actual" fill="#1E2A47" name="Réel" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="flex justify-end mb-3">
        <button onClick={() => { setEditing(null); setOpen(true); }} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Nouvelle dépense</button>
      </div>
      <div className="bg-card border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-secondary"><tr>{["Catégorie", "Prestataire", "Estimé", "Réel", "Statut", "Échéance", ""].map(h => <th key={h} className="p-3 text-left text-xs uppercase tracking-wider">{h}</th>)}</tr></thead>
          <tbody>
            {items.map(b => (
              <tr key={b.id} className="border-t border-border hover:bg-secondary/40 cursor-pointer" onClick={() => { setEditing(b); setOpen(true); }}>
                <td className="p-3">{b.category}</td>
                <td className="p-3">{b.vendor_name}</td>
                <td className="p-3">{Number(b.estimated_amount || 0).toLocaleString("fr-FR")} €</td>
                <td className="p-3">{Number(b.actual_amount || 0).toLocaleString("fr-FR")} €</td>
                <td className="p-3 text-xs">{b.payment_status}</td>
                <td className="p-3 text-xs">{b.payment_due_date}</td>
                <td className="p-3"><button onClick={(e) => { e.stopPropagation(); del(b.id); }}><Trash2 className="w-4 h-4 text-foreground/40 hover:text-destructive" /></button></td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={7} className="p-12 text-center text-foreground/50">Aucune dépense</td></tr>}
          </tbody>
        </table>
      </div>
      <SavingsPlans wedding={wedding} onSavedChanged={setTotalSaved} />
      {open && <BudgetModal item={editing} weddingId={wedding.id} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />}
    </DashboardLayout>
  );
}

function Stat({ label, value, color = "" }: any) {
  return <div className="bg-card border border-border p-4"><div className="text-xs uppercase tracking-widest text-foreground/60">{label}</div><div className={`display text-2xl mt-1 ${color}`}>{value}</div></div>;
}

function BudgetModal({ item, weddingId, onClose, onSaved }: any) {
  const [f, setF] = useState({
    category: item?.category || CATEGORIES[0], vendor_name: item?.vendor_name || "",
    estimated_amount: item?.estimated_amount || 0, actual_amount: item?.actual_amount || 0,
    payment_status: item?.payment_status || "none", payment_due_date: item?.payment_due_date || "", notes: item?.notes || "",
  });
  const save = async () => {
    const payload: any = { ...f, payment_due_date: f.payment_due_date || null, wedding_id: weddingId };
    const res = item?.id ? await supabase.from("budget_items").update(f).eq("id", item.id) : await supabase.from("budget_items").insert(payload);
    if (res.error) toast.error(res.error.message); else onSaved();
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between mb-4"><h2 className="display text-2xl">Dépense</h2><button onClick={onClose}><X /></button></div>
        <div className="space-y-3">
          <select value={f.category} onChange={e => setF({ ...f, category: e.target.value })} className="w-full bg-card border border-border py-2 px-3">{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
          <input value={f.vendor_name} onChange={e => setF({ ...f, vendor_name: e.target.value })} placeholder="Prestataire" className="w-full bg-card border border-border py-2 px-3" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" value={f.estimated_amount} onChange={e => setF({ ...f, estimated_amount: +e.target.value })} placeholder="Estimé €" className="bg-card border border-border py-2 px-3" />
            <input type="number" value={f.actual_amount} onChange={e => setF({ ...f, actual_amount: +e.target.value })} placeholder="Réel €" className="bg-card border border-border py-2 px-3" />
          </div>
          <select value={f.payment_status} onChange={e => setF({ ...f, payment_status: e.target.value })} className="w-full bg-card border border-border py-2 px-3">
            <option value="none">Aucun</option><option value="deposit">Acompte versé</option><option value="balance_due">Solde à payer</option><option value="paid">Entièrement payé</option>
          </select>
          <input type="date" value={f.payment_due_date || ""} onChange={e => setF({ ...f, payment_due_date: e.target.value })} className="w-full bg-card border border-border py-2 px-3" />
          <button onClick={save} className="w-full py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button>
        </div>
      </div>
    </div>
  );
}
