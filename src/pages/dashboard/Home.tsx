import { useEffect, useRef, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Countdown } from "@/components/Countdown";
import { Users, Wallet, ListChecks, AlertCircle, Activity, Camera, Loader2 } from "lucide-react";
import { parseISO, differenceInDays, format } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";

export default function DashboardHome() {
  const { wedding, refresh } = useWedding();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [stats, setStats] = useState({ guests: { total: 0, yes: 0, no: 0, pending: 0 }, budget: { total: 0, spent: 0 }, tasks: { total: 0, todo: 0, late: 0 } });
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => {
    if (!wedding) return;
    (async () => {
      const [g, b, t, a] = await Promise.all([
        supabase.from("guests").select("rsvp_status, guest_count").eq("wedding_id", wedding.id),
        supabase.from("budget_items").select("estimated_amount, actual_amount").eq("wedding_id", wedding.id),
        supabase.from("tasks").select("status, due_date").eq("wedding_id", wedding.id),
        supabase.from("activities").select("*").eq("wedding_id", wedding.id).order("created_at", { ascending: false }).limit(8),
      ]);
      const guests = g.data || [];
      const tasks = t.data || [];
      const today = new Date();
      setStats({
        guests: {
          total: guests.reduce((s, x) => s + (x.guest_count || 1), 0),
          yes: guests.filter(x => x.rsvp_status === "yes").length,
          no: guests.filter(x => x.rsvp_status === "no").length,
          pending: guests.filter(x => !x.rsvp_status || x.rsvp_status === "no_response").length,
        },
        budget: {
          total: (b.data || []).reduce((s, x) => s + Number(x.estimated_amount || 0), 0),
          spent: (b.data || []).reduce((s, x) => s + Number(x.actual_amount || 0), 0),
        },
        tasks: {
          total: tasks.length,
          todo: tasks.filter(x => x.status !== "done").length,
          late: tasks.filter(x => x.status !== "done" && x.due_date && new Date(x.due_date) < today).length,
        },
      });
      setActivities(a.data || []);
    })();
  }, [wedding]);

  if (!wedding) return null;
  const weddingDate = wedding.wedding_date ? parseISO(wedding.wedding_date) : null;
  const daysLeft = weddingDate ? differenceInDays(weddingDate, new Date()) : null;
  const budgetPct = stats.budget.total > 0 ? Math.min(100, (stats.budget.spent / stats.budget.total) * 100) : 0;
  const rsvpPct = stats.guests.total > 0 ? Math.round(((stats.guests.yes + stats.guests.no) / stats.guests.total) * 100) : 0;

  return (
    <DashboardLayout title={`Bonjour ${wedding.partner1_name} & ${wedding.partner2_name}`}>
      {daysLeft !== null && daysLeft <= 30 && daysLeft >= 0 && (
        <div className="mb-6 p-5 bg-gradient-gold/20 border border-gold flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-gold-dark shrink-0 mt-0.5" />
          <div>
            <div className="font-medium">J-{daysLeft} avant le grand jour</div>
            <div className="text-sm text-foreground/70">Confirmez les derniers détails avec vos prestataires et envoyez les rappels RSVP.</div>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card icon={Users} label="Invités" value={`${stats.guests.yes} ✓`}>
          <div className="text-xs text-foreground/60 mt-1">{stats.guests.no} refus · {stats.guests.pending} en attente</div>
          <div className="mt-3 h-1 bg-secondary rounded overflow-hidden"><div className="h-full bg-gradient-gold" style={{ width: `${rsvpPct}%` }} /></div>
          <div className="text-[10px] text-foreground/50 mt-1">{rsvpPct}% de réponses</div>
        </Card>
        <Card icon={Wallet} label="Budget" value={`${stats.budget.spent.toLocaleString("fr-FR")} €`}>
          <div className="text-xs text-foreground/60 mt-1">sur {stats.budget.total.toLocaleString("fr-FR")} € prévus</div>
          <div className="mt-3 h-1 bg-secondary rounded overflow-hidden">
            <div className={`h-full ${budgetPct > 90 ? "bg-destructive" : budgetPct > 70 ? "bg-orange-500" : "bg-gradient-gold"}`} style={{ width: `${budgetPct}%` }} />
          </div>
        </Card>
        <Card icon={ListChecks} label="Tâches" value={`${stats.tasks.todo}`}>
          <div className="text-xs text-foreground/60 mt-1">restantes</div>
          {stats.tasks.late > 0 && <div className="text-xs text-destructive mt-1 font-medium">⚠ {stats.tasks.late} en retard</div>}
        </Card>
        <Card icon={AlertCircle} label="J-Day">
          {weddingDate ? (
            <>
              <div className="display text-xl">{format(weddingDate, "d MMM yyyy", { locale: fr })}</div>
              <div className="text-xs text-foreground/60 mt-1">{daysLeft} jours restants</div>
            </>
          ) : <div className="text-sm text-foreground/60">Date non définie</div>}
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card border border-border p-6">
          <h3 className="display text-xl mb-6">Compte à rebours</h3>
          {weddingDate && <Countdown date={weddingDate} />}
        </div>
        <div className="bg-card border border-border p-6">
          <div className="flex items-center gap-2 mb-4"><Activity className="w-4 h-4 text-gold-dark" /><h3 className="display text-xl">Dernières activités</h3></div>
          {activities.length === 0 ? (
            <p className="text-sm text-foreground/60">Aucune activité pour le moment.</p>
          ) : (
            <ul className="space-y-3">
              {activities.map((a) => (
                <li key={a.id} className="text-sm border-l-2 border-gold pl-3">
                  <div>{a.description}</div>
                  <div className="text-xs text-foreground/50">{format(parseISO(a.created_at), "d MMM HH:mm", { locale: fr })}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

function Card({ icon: Icon, label, value, children }: any) {
  return (
    <div className="bg-card border border-border p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs uppercase tracking-widest text-foreground/60">{label}</span>
        <Icon className="w-4 h-4 text-gold-dark" strokeWidth={1.5} />
      </div>
      {value && <div className="display text-3xl">{value}</div>}
      {children}
    </div>
  );
}
