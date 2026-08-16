import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, X, PiggyBank, AlertTriangle, Check } from "lucide-react";
import { toast } from "sonner";
import { format, addMonths, parseISO, startOfMonth, isBefore } from "date-fns";
import { fr } from "date-fns/locale";

type Plan = {
  id: string;
  wedding_id: string;
  name: string;
  participants: string[];
  monthly_amount: number;
  duration_months: number;
  start_date: string;
  end_date: string;
  target_amount: number;
  notes: string | null;
};

type Contribution = {
  id: string;
  plan_id: string;
  participant: string | null;
  period_month: string;
  amount: number;
  paid: boolean;
  paid_at: string | null;
};

export function SavingsPlans({ wedding, onSavedChanged }: { wedding: any; onSavedChanged?: (totalSaved: number) => void }) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [contribs, setContribs] = useState<Contribution[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Plan | null>(null);

  const load = async () => {
    if (!wedding) return;
    const { data: p } = await (supabase as any).from("savings_plans").select("*").eq("wedding_id", wedding.id).order("created_at");
    setPlans(p || []);
    const ids = (p || []).map((x: Plan) => x.id);
    if (ids.length) {
      const { data: c } = await (supabase as any).from("savings_contributions").select("*").in("plan_id", ids);
      setContribs(c || []);
    } else {
      setContribs([]);
    }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [wedding?.id]);

  // Montant épargné recalculé depuis le plan courant (le montant mensuel peut
  // avoir été modifié après la saisie des versements).
  const totalSaved = useMemo(
    () => plans.reduce((sum, p) => {
      const paidCount = contribs.filter(c => c.plan_id === p.id && c.paid).length;
      return sum + paidCount * Number(p.monthly_amount || 0);
    }, 0),
    [contribs, plans]
  );
  useEffect(() => { onSavedChanged?.(totalSaved); /* eslint-disable-next-line */ }, [totalSaved]);


  const toggle = async (plan: Plan, participant: string, periodMonth: string, existing?: Contribution) => {
    if (existing) {
      const nextPaid = !existing.paid;
      await (supabase as any).from("savings_contributions").update({
        paid: nextPaid,
        amount: plan.monthly_amount,
        paid_at: nextPaid ? new Date().toISOString() : null,
      }).eq("id", existing.id);

    } else {
      await (supabase as any).from("savings_contributions").insert({
        plan_id: plan.id,
        participant,
        period_month: periodMonth,
        amount: plan.monthly_amount,
        paid: true,
        paid_at: new Date().toISOString(),
      });
    }
    load();
  };

  const del = async (id: string) => {
    if (!confirm("Supprimer ce plan d'épargne ?")) return;
    await (supabase as any).from("savings_plans").delete().eq("id", id);
    load();
  };

  if (!wedding) return null;

  return (
    <div className="mt-10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <PiggyBank className="w-5 h-5 text-gold-dark" />
          <h2 className="display text-2xl">Plans d'épargne</h2>
        </div>
        <button
          onClick={() => { setEditing(null); setOpen(true); }}
          className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Nouveau plan
        </button>
      </div>

      {plans.length === 0 ? (
        <div className="bg-card border border-border p-8 text-center text-foreground/60 text-sm">
          Créez un plan d'épargne pour vous fixer un objectif mensuel et suivre chaque versement.
        </div>
      ) : (
        <div className="grid gap-4">
          {plans.map(p => (
            <PlanCard
              key={p.id}
              plan={p}
              contributions={contribs.filter(c => c.plan_id === p.id)}
              onToggle={toggle}
              onEdit={() => { setEditing(p); setOpen(true); }}
              onDelete={() => del(p.id)}
            />
          ))}
        </div>
      )}

      {open && (
        <PlanModal
          plan={editing}
          wedding={wedding}
          onClose={() => setOpen(false)}
          onSaved={() => { setOpen(false); load(); }}
        />
      )}
    </div>
  );
}

function PlanCard({
  plan, contributions, onToggle, onEdit, onDelete,
}: {
  plan: Plan;
  contributions: Contribution[];
  onToggle: (plan: Plan, participant: string, periodMonth: string, existing?: Contribution) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const start = parseISO(plan.start_date);
  const months = Array.from({ length: plan.duration_months }, (_, i) => startOfMonth(addMonths(start, i)));
  const participants = plan.participants?.length ? plan.participants : ["Commun"];
  const now = startOfMonth(new Date());

  const paidCount = contributions.filter(c => c.paid).length;
  const paidTotal = paidCount * Number(plan.monthly_amount || 0);
  const target = Number(plan.monthly_amount || 0) * plan.duration_months * participants.length;
  const scheduledPast = participants.length * months.filter(m => !isBefore(now, m)).length;
  const paidPast = contributions.filter(c => c.paid && !isBefore(now, parseISO(c.period_month))).length;
  const late = Math.max(0, scheduledPast - paidPast);
  const progress = target > 0 ? Math.min(100, (paidTotal / target) * 100) : 0;


  return (
    <div className="bg-card border border-border p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="display text-xl">{plan.name}</h3>
            {late > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest bg-destructive/10 text-destructive px-2 py-0.5 rounded">
                <AlertTriangle className="w-3 h-3" /> {late} en retard
              </span>
            )}
          </div>
          <div className="text-xs text-foreground/60 mt-1">
            {participants.join(" · ")} — {Number(plan.monthly_amount).toLocaleString("fr-FR")} €/mois par personne pendant {plan.duration_months} mois
            {participants.length > 1 && <> · soit {(Number(plan.monthly_amount) * participants.length).toLocaleString("fr-FR")} €/mois au total</>}
          </div>
          <div className="text-xs text-foreground/50">
            Du {format(parseISO(plan.start_date), "d MMM yyyy", { locale: fr })} au {format(parseISO(plan.end_date), "d MMM yyyy", { locale: fr })}
          </div>
        </div>
        <div className="flex gap-1">
          <button onClick={onEdit} className="text-xs px-3 py-1.5 border border-border hover:border-gold-dark">Modifier</button>
          <button onClick={onDelete} className="p-1.5 hover:bg-destructive/10 rounded"><Trash2 className="w-4 h-4 text-destructive" /></button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4 text-sm">
        <div><div className="text-[10px] uppercase tracking-widest text-foreground/50">Objectif</div><div className="display text-lg">{target.toLocaleString("fr-FR")} €</div></div>
        <div><div className="text-[10px] uppercase tracking-widest text-foreground/50">Épargné</div><div className="display text-lg">{paidTotal.toLocaleString("fr-FR")} €</div><div className="text-[10px] text-foreground/50">{paidCount} versement{paidCount > 1 ? "s" : ""} × {Number(plan.monthly_amount).toLocaleString("fr-FR")} €</div></div>
        <div><div className="text-[10px] uppercase tracking-widest text-foreground/50">Reste</div><div className="display text-lg">{Math.max(0, target - paidTotal).toLocaleString("fr-FR")} €</div></div>
      </div>


      <div className="h-2 bg-secondary overflow-hidden mb-4">
        <div className="h-full bg-gradient-gold" style={{ width: `${progress}%` }} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-foreground/50">
              <th className="text-left p-2 sticky left-0 bg-card">Mois</th>
              {participants.map(p => <th key={p} className="p-2 text-center">{p}</th>)}
            </tr>
          </thead>
          <tbody>
            {months.map(m => {
              const key = format(m, "yyyy-MM-dd");
              const isPast = !isBefore(now, m);
              return (
                <tr key={key} className="border-t border-border">
                  <td className="p-2 sticky left-0 bg-card whitespace-nowrap">{format(m, "MMM yyyy", { locale: fr })}</td>
                  {participants.map(pp => {
                    const c = contributions.find(x => x.participant === pp && x.period_month.startsWith(format(m, "yyyy-MM")));
                    const paid = !!c?.paid;
                    const late = isPast && !paid;
                    return (
                      <td key={pp} className="p-2 text-center">
                        <button
                          onClick={() => onToggle(plan, pp, key, c)}
                          className={`w-7 h-7 border flex items-center justify-center mx-auto transition ${
                            paid ? "bg-emerald-600 border-emerald-600 text-white"
                            : late ? "border-destructive text-destructive hover:bg-destructive/10"
                            : "border-border hover:border-gold-dark"
                          }`}
                          title={paid ? "Versé" : late ? "En retard" : "À verser"}
                        >
                          {paid && <Check className="w-4 h-4" />}
                          {!paid && late && <AlertTriangle className="w-3 h-3" />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PlanModal({ plan, wedding, onClose, onSaved }: any) {
  const defaultParticipants = [wedding?.partner1_name, wedding?.partner2_name].filter(Boolean);
  const [f, setF] = useState({
    name: plan?.name || "Épargne mariage",
    participants: (plan?.participants?.length ? plan.participants : defaultParticipants).join(", "),
    monthly_amount: plan?.monthly_amount || 200,
    duration_months: plan?.duration_months || 12,
    start_date: plan?.start_date || new Date().toISOString().slice(0, 10),
    notes: plan?.notes || "",
  });

  const participants = f.participants.split(",").map(s => s.trim()).filter(Boolean);
  const end = format(addMonths(parseISO(f.start_date), Number(f.duration_months)), "yyyy-MM-dd");
  const target = Number(f.monthly_amount) * Number(f.duration_months) * Math.max(1, participants.length);

  const save = async () => {
    if (!f.name.trim()) return toast.error("Nom requis");
    if (!participants.length) return toast.error("Au moins un participant");
    const payload = {
      wedding_id: wedding.id,
      name: f.name,
      participants,
      monthly_amount: Number(f.monthly_amount),
      duration_months: Number(f.duration_months),
      start_date: f.start_date,
      end_date: end,
      target_amount: target,
      notes: f.notes || null,
    };
    const res = plan?.id
      ? await (supabase as any).from("savings_plans").update(payload).eq("id", plan.id)
      : await (supabase as any).from("savings_plans").insert(payload);
    if (res.error) return toast.error(res.error.message);
    // Réaligne les versements déjà saisis sur le nouveau montant mensuel.
    if (plan?.id) {
      await (supabase as any).from("savings_contributions")
        .update({ amount: Number(f.monthly_amount) }).eq("plan_id", plan.id);
    }
    toast.success("Plan enregistré");
    onSaved();

  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-background p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between mb-4">
          <h2 className="display text-2xl">Plan d'épargne</h2>
          <button onClick={onClose}><X /></button>
        </div>
        <div className="space-y-3 text-sm">
          <label className="block">
            <span className="text-xs uppercase tracking-widest text-foreground/60">Nom du plan</span>
            <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} className="mt-1 w-full bg-card border border-border py-2 px-3" />
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-widest text-foreground/60">Participants (séparés par virgule)</span>
            <input value={f.participants} onChange={e => setF({ ...f, participants: e.target.value })} className="mt-1 w-full bg-card border border-border py-2 px-3" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs uppercase tracking-widest text-foreground/60">Montant / mois par personne (€)</span>
              <input type="number" value={f.monthly_amount} onChange={e => setF({ ...f, monthly_amount: +e.target.value })} className="mt-1 w-full bg-card border border-border py-2 px-3" />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-widest text-foreground/60">Durée (mois)</span>
              <input type="number" value={f.duration_months} onChange={e => setF({ ...f, duration_months: +e.target.value })} className="mt-1 w-full bg-card border border-border py-2 px-3" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs uppercase tracking-widest text-foreground/60">Date de début</span>
              <input type="date" value={f.start_date} onChange={e => setF({ ...f, start_date: e.target.value })} className="mt-1 w-full bg-card border border-border py-2 px-3" />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-widest text-foreground/60">Date de fin</span>
              <input type="date" value={end} disabled className="mt-1 w-full bg-secondary border border-border py-2 px-3 text-foreground/60" />
            </label>
          </div>
          <div className="bg-secondary p-3 text-center">
            <div className="text-[10px] uppercase tracking-widest text-foreground/60">Total à la fin</div>
            <div className="display text-2xl text-gold-dark">{target.toLocaleString("fr-FR")} €</div>
            <div className="text-[10px] text-foreground/60 mt-1">
              {Number(f.monthly_amount).toLocaleString("fr-FR")} € × {Number(f.duration_months)} mois × {Math.max(1, participants.length)} personne{participants.length > 1 ? "s" : ""}
            </div>
          </div>

          <textarea value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} placeholder="Notes" rows={2} className="w-full bg-card border border-border py-2 px-3" />
          <button onClick={save} className="w-full py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button>
        </div>
      </div>
    </div>
  );
}
