import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import { TeamTaskCard } from "@/components/team/TeamTaskCard";

export default function TeamMemberPage() {
  const { token } = useParams();
  const [member, setMember] = useState<any>(null);
  const [wedding, setWedding] = useState<any>(null);
  const [pole, setPole] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [taskPoles, setTaskPoles] = useState<Record<string, Array<{ name: string; color?: string | null }>>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!token) return;
    const { data: mRows } = await supabase.rpc("get_team_member_by_token", { _token: token });
    const m = Array.isArray(mRows) ? mRows[0] : mRows;
    if (!m) { setLoading(false); return; }
    setMember(m);
    const [{ data: wRows }, { data: pRows }, { data: tRows }, { data: tp }] = await Promise.all([
      supabase.rpc("get_wedding_by_member_token", { _token: token }),
      m.pole_id ? supabase.rpc("get_pole_by_member_token", { _token: token }) : Promise.resolve({ data: null }),
      supabase.rpc("get_tasks_by_member_token", { _token: token }),
      (supabase as any).rpc("get_task_poles_by_member_token", { _token: token }),
    ]);
    setWedding(Array.isArray(wRows) ? wRows[0] : wRows);
    setPole(Array.isArray(pRows) ? pRows[0] : pRows);
    const tasksList = (tRows || []).slice().sort((a: any, b: any) => {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return a.due_date.localeCompare(b.due_date);
    });
    const map: Record<string, Array<{ name: string; color?: string | null }>> = {};
    (tp || []).forEach((r: any) => { (map[r.task_id] ||= []).push({ name: r.pole_name, color: r.pole_color }); });
    setTaskPoles(map);
    setTasks(tasksList);
    setLoading(false);
  };
  useEffect(() => { load(); }, [token]);

  const saveComment = async (taskId: string, comment: string) => {
    const { error } = await (supabase as any).rpc("update_task_comment_by_token", { _token: token, _task_id: taskId, _comment: comment });
    if (error) { toast.error("Erreur d'enregistrement"); return; }
    toast.success("Commentaire enregistré");
    setTasks((ts) => ts.map((t) => t.id === taskId ? { ...t, comment: comment.trim() || null } : t));
  };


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
            {tasks.map(t => (
              <TeamTaskCard key={t.id} task={t} accentColor={pole?.color} poleBadges={taskPoles[t.id] || []} onUpdateProgress={updateProgress} onSaveComment={saveComment} />
            ))}
          </div>
        )}

        <p className="text-xs text-center text-foreground/40 pt-6">Espace personnel sécurisé par lien · Noces de Cana</p>
      </main>
    </div>
  );
}
