import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Legend } from "recharts";
import { SavingsPlans } from "@/components/dashboard/SavingsPlans";
import { PAYMENT_STATUSES, budgetPrice, budgetSpent, isPartialStatus, totalSpent } from "@/lib/budget";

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
  // "Dépensé" follows the payment status: paid = full price, partly paid = amount already paid.
  const actual = totalSpent(items);
  const remaining = (total || estimated) - actual;
  const pct = (total || estimated) > 0 ? Math.min(100, (actual / (total || estimated)) * 100) : 0;

  const byCategory = CATEGORIES.map((c, i) => ({
    name: c,
    estimated: items.filter(x => x.category === c).reduce((s, x) => s + Number(x.estimated_amount || 0), 0),
    actual: items.filter(x => x.category === c).reduce((s, x) => s + budgetSpent(x), 0),
    color: COLORS[i],
  })).filter(c => c.estimated > 0 || c.actual > 0);

  const del = async (id: string) => { await supabase.from("budget_items").delete().eq("id", id); load(); };

  // Inline changes update the totals immediately, then save.
  const patch = async (id: string, changes: Record<string, unknown>) => {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, ...changes } : x)));
    const { error } = await supabase.from("budget_items").update(changes as any).eq("id", id);
    if (error) { toast.error("Modification non enregistrée"); load(); }
  };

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
          <thead className="bg-secondary"><tr>{["Catégorie", "Prestataire", "Estimé", "Réel", "Statut", "Déjà payé", "Échéance", ""].map(h => <th key={h} className="p-3 text-left text-xs uppercase tracking-wider">{h}</th>)}</tr></thead>
          <tbody>
            {items.map(b => {
              const paid = b.payment_status === "paid";
              const partial = isPartialStatus(b.payment_status);
              const rowTone = paid ? "bg-success-soft hover:bg-success-soft/80" : partial ? "bg-warning-soft hover:bg-warning-soft/80" : "hover:bg-secondary/40";
              const stop = (e: React.SyntheticEvent) => e.stopPropagation();
              return (
              <tr key={b.id} data-status={b.payment_status || "none"} className={`border-t border-border cursor-pointer transition-colors ${rowTone}`} onClick={() => { setEditing(b); setOpen(true); }}>
                <td className={`p-3 ${paid ? "border-l-4 border-l-success" : partial ? "border-l-4 border-l-warning" : "border-l-4 border-l-transparent"}`}>{b.category}</td>
                <td className="p-3">{b.vendor_name}</td>
                <td className="p-3">{Number(b.estimated_amount || 0).toLocaleString("fr-FR")} €</td>
                <td className="p-3">{Number(b.actual_amount || 0).toLocaleString("fr-FR")} €</td>
                <td className="p-3" onClick={stop}>
                  <select aria-label={`Statut de ${b.vendor_name || b.category}`} value={b.payment_status || "none"}
                    onChange={(e) => patch(b.id, { payment_status: e.target.value })}
                    className={`text-xs bg-card border py-1 px-2 ${paid ? "border-success text-success font-medium" : partial ? "border-warning text-warning" : "border-border"}`}>
                    {PAYMENT_STATUSES.map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
                  </select>
                </td>
                <td className="p-3 whitespace-nowrap" onClick={stop}>
                  {partial ? (
                    <span className="inline-flex items-center gap-1">
                      <input type="number" min={0} aria-label={`Montant déjà payé pour ${b.vendor_name || b.category}`} defaultValue={b.paid_amount ?? ""} placeholder="0"
                        onBlur={(e) => { const v = e.target.value === "" ? null : Math.max(0, +e.target.value); if (v !== (b.paid_amount ?? null)) patch(b.id, { paid_amount: v }); }}
                        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                        className="w-24 bg-card border border-warning py-1 px-2 text-xs" />
                      <span className="text-xs text-foreground/60">/ {budgetPrice(b).toLocaleString("fr-FR")} €</span>
                    </span>
                  ) : (
                    <span className={paid ? "text-success font-medium" : "text-foreground/40"}>{budgetSpent(b).toLocaleString("fr-FR")} €{paid && " ✓"}</span>
                  )}
                </td>
                <td className="p-3 text-xs">{b.payment_due_date}</td>
                <td className="p-3"><button aria-label="Supprimer la dépense" onClick={(e) => { e.stopPropagation(); del(b.id); }}><Trash2 className="w-4 h-4 text-foreground/40 hover:text-destructive" /></button></td>
              </tr>
              );
            })}
            {items.length === 0 && <tr><td colSpan={8} className="p-12 text-center text-foreground/50">Aucune dépense</td></tr>}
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
    payment_status: item?.payment_status || "none", paid_amount: item?.paid_amount ?? "", payment_due_date: item?.payment_due_date || "", notes: item?.notes || "",
  });
  const save = async () => {
    const clean: any = { ...f, payment_due_date: f.payment_due_date || null, paid_amount: f.paid_amount === "" ? null : Math.max(0, Number(f.paid_amount)) };
    const res = item?.id ? await supabase.from("budget_items").update(clean).eq("id", item.id) : await supabase.from("budget_items").insert({ ...clean, wedding_id: weddingId });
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
          <select aria-label="Statut du paiement" value={f.payment_status} onChange={e => setF({ ...f, payment_status: e.target.value })} className="w-full bg-card border border-border py-2 px-3">
            {PAYMENT_STATUSES.map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
          </select>
          {isPartialStatus(f.payment_status) && (
            <label className="block text-xs text-foreground/70">Montant déjà payé (€)
              <input type="number" min={0} value={f.paid_amount} onChange={e => setF({ ...f, paid_amount: e.target.value as any })} placeholder="Ex. 500" className="mt-1 w-full bg-card border border-border py-2 px-3 text-sm" />
            </label>
          )}
          <input type="date" value={f.payment_due_date || ""} onChange={e => setF({ ...f, payment_due_date: e.target.value })} className="w-full bg-card border border-border py-2 px-3" />
          <button onClick={save} className="w-full py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button>
        </div>
      </div>
    </div>
  );
}
