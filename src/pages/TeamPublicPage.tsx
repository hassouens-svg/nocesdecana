import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, CheckCircle2, Circle, Clock, AlertCircle, Calendar, Wallet, ArrowLeft } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";

const STATUS_LABELS: Record<string, string> = {
  todo: "À faire", in_progress: "En cours", waiting: "En attente", done: "Terminé",
};

export default function TeamPublicPage() {
  const { slug } = useParams();
  const [wedding, setWedding] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(false);

  useEffect(() => {
    (async () => {
      if (!slug) return;
      const [{ data: wRows }, { data: mRows }] = await Promise.all([
        supabase.rpc("get_wedding_public_by_slug", { _slug: slug }),
        supabase.rpc("get_team_members_by_wedding_slug", { _slug: slug }),
      ]);
      setWedding(Array.isArray(wRows) ? wRows[0] : wRows);
      setMembers(mRows || []);
      setLoading(false);
    })();
  }, [slug]);

  const loadTasks = async (m: any) => {
    setSelected(m);
    setLoadingTasks(true);
    const { data } = await supabase.rpc("get_tasks_by_member_token", { _token: m.share_token });
    const list = (data || []).slice().sort((a: any, b: any) => {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return a.due_date.localeCompare(b.due_date);
    });
    setTasks(list);
    setLoadingTasks(false);
  };

  const updateProgress = async (taskId: string, progress: number) => {
    if (!selected) return;
    const { error } = await supabase.rpc("update_task_progress_by_token", {
      _token: selected.share_token, _task_id: taskId, _progress: progress,
    });
    if (error) { toast.error("Erreur"); return; }
    toast.success("Mis à jour");
    loadTasks(selected);
    try {
      const { data: info } = await supabase.rpc("get_task_notify_info_by_token", { _token: selected.share_token, _task_id: taskId });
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
  if (!wedding) return <div className="min-h-screen flex items-center justify-center text-foreground/60">Mariage introuvable.</div>;

  const stats = selected ? {
    total: tasks.length,
    done: tasks.filter(t => t.status === "done").length,
    avg: tasks.length ? Math.round(tasks.reduce((s, t) => s + (t.progress || 0), 0) / tasks.length) : 0,
  } : null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="text-xs uppercase tracking-widest text-foreground/50">Espace équipe</div>
          <h1 className="display text-3xl mt-1">Mariage de {wedding.partner1_name} & {wedding.partner2_name}</h1>
          {wedding.wedding_date && (
            <div className="text-sm text-foreground/70 mt-2">
              {format(parseISO(wedding.wedding_date), "d MMMM yyyy", { locale: fr })}
            </div>
          )}
          <p className="text-sm text-foreground/60 mt-4">
            {selected ? "Tu peux changer d'équipier en cliquant sur une autre pastille." : "Choisis ton prénom pour voir tes tâches."}
          </p>

          <div className="flex flex-wrap gap-2 mt-4">
            {members.length === 0 && <span className="text-sm text-foreground/50">Aucun équipier pour le moment.</span>}
            {members.map((m) => {
              const isSel = selected?.id === m.id;
              const bg = isSel ? (m.pole_color || wedding.primary_color || "#1f2937") : undefined;
              return (
                <button
                  key={m.id}
                  onClick={() => loadTasks(m)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition ${isSel ? "text-white border-transparent" : "border-border hover:bg-secondary"}`}
                  style={isSel ? { background: bg } : undefined}
                  title={m.pole_name || ""}
                >
                  {m.first_name} {m.last_name || ""}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {!selected ? (
          <div className="bg-card border border-border p-12 text-center text-foreground/60">
            👆 Sélectionne ton nom en haut pour afficher tes tâches.
          </div>
        ) : loadingTasks ? (
          <div className="flex items-center justify-center py-12"><Loader2 className="w-6 h-6 animate-spin" /></div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-widest text-foreground/50">Équipier</div>
                <div className="display text-2xl mt-1">{selected.first_name} {selected.last_name || ""}</div>
                {selected.pole_name && (
                  <div className="inline-flex items-center gap-2 mt-2 text-xs px-3 py-1 rounded-full text-white" style={{ background: selected.pole_color }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-white" /> Pôle {selected.pole_name}
                  </div>
                )}
              </div>
              <button onClick={() => { setSelected(null); setTasks([]); }} className="text-xs flex items-center gap-1 text-foreground/60 hover:text-foreground">
                <ArrowLeft className="w-3 h-3" /> Changer
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="bg-card border border-border p-4"><div className="text-[10px] uppercase tracking-widest text-foreground/50">Tâches</div><div className="display text-2xl mt-1">{stats!.total}</div></div>
              <div className="bg-card border border-border p-4"><div className="text-[10px] uppercase tracking-widest text-foreground/50">Terminées</div><div className="display text-2xl mt-1">{stats!.done}</div></div>
              <div className="bg-card border border-border p-4"><div className="text-[10px] uppercase tracking-widest text-foreground/50">Avancement</div><div className="display text-2xl mt-1">{stats!.avg}%</div></div>
            </div>

            {tasks.length === 0 ? (
              <div className="bg-card border border-border p-12 text-center text-foreground/60">Aucune tâche assignée.</div>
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
          </>
        )}

        <p className="text-xs text-center text-foreground/40 pt-6">Espace équipe · Noces de Cana</p>
      </main>
    </div>
  );
}
