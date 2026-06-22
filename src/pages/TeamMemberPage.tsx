import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, CheckCircle2, Circle, Clock, AlertCircle, Calendar, Wallet } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";

const STATUS_LABELS: Record<string, string> = {
  todo: "À faire", in_progress: "En cours", waiting: "En attente", done: "Terminé",
};

export default function TeamMemberPage() {
  const { token } = useParams();
  const [member, setMember] = useState<any>(null);
  const [wedding, setWedding] = useState<any>(null);
  const [pole, setPole] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!token) return;
    const { data: mRows } = await supabase.rpc("get_team_member_by_token", { _token: token });
    const m = Array.isArray(mRows) ? mRows[0] : mRows;
    if (!m) { setLoading(false); return; }
    setMember(m);
    const [{ data: wRows }, { data: pRows }, { data: tRows }] = await Promise.all([
      supabase.rpc("get_wedding_by_member_token", { _token: token }),
      m.pole_id ? supabase.rpc("get_pole_by_member_token", { _token: token }) : Promise.resolve({ data: null }),
      supabase.rpc("get_tasks_by_member_token", { _token: token }),
    ]);
    setWedding(Array.isArray(wRows) ? wRows[0] : wRows);
    setPole(Array.isArray(pRows) ? pRows[0] : pRows);
    const tasksList = (tRows || []).slice().sort((a: any, b: any) => {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return a.due_date.localeCompare(b.due_date);
    });
    setTasks(tasksList);
    setLoading(false);
  };
  useEffect(() => { load(); }, [token]);

  const updateProgress = async (taskId: string, progress: number) => {
    const { error } = await supabase.rpc("update_task_progress_by_token", { _token: token, _task_id: taskId, _progress: progress });
    if (error) { toast.error("Erreur"); return; }
    toast.success("Mis à jour");
    load();
    // Notifier les propriétaires du mariage
    try {
      const { data: info } = await supabase.rpc("get_task_notify_info_by_token", { _token: token, _task_id: taskId });
      const row = Array.isArray(info) ? info[0] : info;
      if (row?.owner_user_id) {
        const state = progress >= 100 ? "terminée ✅" : `${progress}%`;
        supabase.functions.invoke("push-send", {
          body: {
            user_ids: [row.owner_user_id],
            pref_key: "task_updated",
            title: `Tâche mise à jour — ${state}`,
            body: `${row.member_name} : ${row.task_title}`,
            url: "/dashboard/taches",
            tag: `task-progress-${taskId}`,
          },
        }).catch(() => {});
      }
    } catch {}
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin" /></div>;
  if (!member) return <div className="min-h-screen flex items-center justify-center text-foreground/60">Lien invalide ou expiré.</div>;

  const stats = {
    total: tasks.length,
    done: tasks.filter(t => t.status === "done").length,
    avg: tasks.length ? Math.round(tasks.reduce((s, t) => s + (t.progress || 0), 0) / tasks.length) : 0,
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="text-xs uppercase tracking-widest text-foreground/50">Espace équipier</div>
          <h1 className="display text-3xl mt-1">Bonjour {member.first_name} 👋</h1>
          {wedding && <div className="text-sm text-foreground/70 mt-2">Mariage de <strong>{wedding.partner1_name} & {wedding.partner2_name}</strong>{wedding.wedding_date && <> · {format(parseISO(wedding.wedding_date), "d MMMM yyyy", { locale: fr })}</>}</div>}
          {pole && (
            <div className="inline-flex items-center gap-2 mt-3 text-xs px-3 py-1 rounded-full text-white" style={{ background: pole.color }}>
              <span className="w-1.5 h-1.5 rounded-full bg-white" /> Pôle {pole.name}
            </div>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-card border border-border p-4"><div className="text-[10px] uppercase tracking-widest text-foreground/50">Tâches</div><div className="display text-2xl mt-1">{stats.total}</div></div>
          <div className="bg-card border border-border p-4"><div className="text-[10px] uppercase tracking-widest text-foreground/50">Terminées</div><div className="display text-2xl mt-1">{stats.done}</div></div>
          <div className="bg-card border border-border p-4"><div className="text-[10px] uppercase tracking-widest text-foreground/50">Avancement</div><div className="display text-2xl mt-1">{stats.avg}%</div></div>
        </div>

        {tasks.length === 0 ? (
          <div className="bg-card border border-border p-12 text-center text-foreground/60">Aucune tâche assignée pour le moment.</div>
        ) : (
          <div className="space-y-3">
            {tasks.map(t => {
              const late = t.due_date && new Date(t.due_date) < new Date() && t.status !== "done";
              return (
                <div key={t.id} className={`bg-card border p-5 ${late ? "border-destructive" : "border-border"}`}>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {t.status === "done" ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> :
                         t.status === "in_progress" ? <Clock className="w-5 h-5 text-blue-600" /> :
                         late ? <AlertCircle className="w-5 h-5 text-destructive" /> :
                         <Circle className="w-5 h-5 text-foreground/40" />}
                        <h3 className="font-medium">{t.title}</h3>
                      </div>
                      {t.description && <p className="text-sm text-foreground/70 mt-2">{t.description}</p>}
                      <div className="flex flex-wrap gap-3 mt-3 text-xs text-foreground/60">
                        <span className="px-2 py-0.5 bg-secondary rounded-full">{STATUS_LABELS[t.status] || t.status}</span>
                        {t.due_date && <span className={`flex items-center gap-1 ${late ? "text-destructive font-medium" : ""}`}><Calendar className="w-3 h-3" />{format(parseISO(t.due_date), "d MMM yyyy", { locale: fr })}{t.due_time ? ` · ${t.due_time.slice(0, 5)}` : ""}</span>}
                        {Number(t.estimated_cost) > 0 && <span className="flex items-center gap-1"><Wallet className="w-3 h-3" />{Number(t.estimated_cost).toLocaleString("fr-FR")} €</span>}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-foreground/60 mb-1.5">
                      <span>Avancement</span><span className="font-medium">{t.progress || 0}%</span>
                    </div>
                    <input type="range" min={0} max={100} step={5} value={t.progress || 0}
                      onChange={(e) => updateProgress(t.id, Number(e.target.value))}
                      className="w-full" />
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => updateProgress(t.id, 0)} className="text-xs border border-border px-3 py-1 hover:bg-secondary">À faire</button>
                      <button onClick={() => updateProgress(t.id, 50)} className="text-xs border border-border px-3 py-1 hover:bg-secondary">À mi-chemin</button>
                      <button onClick={() => updateProgress(t.id, 100)} className="text-xs border border-border px-3 py-1 hover:bg-secondary bg-emerald-50 text-emerald-700">Terminé</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="text-xs text-center text-foreground/40 pt-6">Espace personnel sécurisé par lien · Noces de Cana</p>
      </main>
    </div>
  );
}
