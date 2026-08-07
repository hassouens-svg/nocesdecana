import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import {
  Plus, X, Sparkles, Users, ListChecks, GanttChart, Wallet,
  Copy, Trash2, Check, Mail, Phone, ExternalLink, Layers, Network, Loader2, Download,
  Filter
} from "lucide-react";
import { toast } from "sonner";
import { buildOrgChartData, buildOrgChartPdf } from "@/lib/orgChartPdf";
import { generateTasksPdf } from "@/lib/tasksPdf";
import { PoleBoard } from "@/components/dashboard/PoleBoard";

import { format as fmtDate } from "date-fns";
import {
  addMonths, format, parseISO, differenceInDays,
  startOfWeek, addWeeks, addDays, isAfter, isBefore, max as dmax, min as dmin
} from "date-fns";
import { fr } from "date-fns/locale";

const STATUSES = [
  { id: "todo", label: "À faire" },
  { id: "in_progress", label: "En cours" },
  { id: "waiting", label: "En attente" },
  { id: "done", label: "Terminé" },
] as const;

const PRIORITY_COLORS: Record<string, string> = {
  high: "bg-red-100 text-red-800",
  medium: "bg-orange-100 text-orange-800",
  low: "bg-secondary text-foreground/70",
};

const POLE_COLORS = ["#C9A96E", "#7A8B7A", "#B98A6E", "#6E8AB9", "#B96E9C", "#9CB96E", "#6EB9B0", "#B9A86E"];

const BOARD_STATUSES = [...STATUSES, { id: "late", label: "En retard" }] as { id: string; label: string }[];

const TABS = ["Vue d'ensemble", "Tableau", "Par pôle", "Pôles & Équipe", "Gantt"] as const;
type Tab = typeof TABS[number];

export default function Tasks() {
  const { wedding } = useWedding();
  const [tab, setTab] = useState<Tab>("Vue d'ensemble");
  const [tasks, setTasks] = useState<any[]>([]);
  const [poles, setPoles] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [taskOpen, setTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [taskAssignees, setTaskAssignees] = useState<Record<string, string[]>>({});

  const [filterDate, setFilterDate] = useState("");
  const [filterPole, setFilterPole] = useState("");
  const [filterMember, setFilterMember] = useState("");

  const load = async () => {
    if (!wedding) return;
    const [t, p, m] = await Promise.all([
      supabase.from("tasks").select("*").eq("wedding_id", wedding.id).order("due_date", { nullsFirst: false }),
      supabase.from("team_poles").select("*").eq("wedding_id", wedding.id).order("position"),
      supabase.from("team_members").select("*").eq("wedding_id", wedding.id).order("first_name"),
    ]);
    const taskList = t.data || [];
    setTasks(taskList);
    setPoles(p.data || []);
    setMembers(m.data || []);
    if (taskList.length) {
      const { data: ta } = await supabase.from("task_assignees").select("task_id, member_id").in("task_id", taskList.map((x: any) => x.id));
      const map: Record<string, string[]> = {};
      (ta || []).forEach((a: any) => { (map[a.task_id] ||= []).push(a.member_id); });
      setTaskAssignees(map);
    } else {
      setTaskAssignees({});
    }
  };
  useEffect(() => { load(); }, [wedding]);

  const filteredTasks = useMemo(() => {
    if (!filterDate && !filterPole && !filterMember) return tasks;
    return tasks.filter((t: any) => {
      if (filterDate && t.due_date !== filterDate) return false;
      if (filterPole && t.pole_id !== filterPole) return false;
      if (filterMember && !(taskAssignees[t.id] || []).includes(filterMember)) return false;
      return true;
    });
  }, [tasks, filterDate, filterPole, filterMember, taskAssignees]);

  const loadTemplate = async () => {
    if (!wedding?.wedding_date) { toast.error("Définissez d'abord la date du mariage"); return; }
    const d = parseISO(wedding.wedding_date);

    // 1. Pôles type d'organisation mariage
    const polesTpl: { name: string; color: string; icon: string }[] = [
      { name: "Cérémonie", color: "#C9A96E", icon: "heart" },
      { name: "Réception & Lieu", color: "#7A8B7A", icon: "home" },
      { name: "Traiteur & Boissons", color: "#B98A6E", icon: "utensils" },
      { name: "Décoration & Fleurs", color: "#B96E9C", icon: "flower" },
      { name: "Photo & Vidéo", color: "#6E8AB9", icon: "camera" },
      { name: "Musique & Animation", color: "#9CB96E", icon: "music" },
      { name: "Tenues & Beauté", color: "#6EB9B0", icon: "shirt" },
      { name: "Papeterie & Invitations", color: "#B9A86E", icon: "mail" },
      { name: "Logistique & Administratif", color: "#8A8A8A", icon: "clipboard" },
    ];

    // n'ajouter que les pôles qui n'existent pas déjà (par nom)
    const existingNames = new Set(poles.map((p: any) => p.name.toLowerCase()));
    const newPoles = polesTpl.filter(p => !existingNames.has(p.name.toLowerCase()))
      .map((p, i) => ({ ...p, wedding_id: wedding.id, position: poles.length + i }));
    if (newPoles.length) {
      await supabase.from("team_poles").insert(newPoles);
    }

    // recharger pour récupérer les ids
    const { data: allPoles } = await supabase.from("team_poles").select("*").eq("wedding_id", wedding.id);
    const poleByName: Record<string, string> = {};
    (allPoles || []).forEach((p: any) => { poleByName[p.name] = p.id; });

    // 2. Tâches type liées aux pôles
    const tpl: { m: number; title: string; pole: string; cost?: number; priority?: string }[] = [
      // 12 mois avant
      { m: 12, title: "Fixer le budget global", pole: "Logistique & Administratif", priority: "high" },
      { m: 12, title: "Établir la liste des invités", pole: "Logistique & Administratif", priority: "high" },
      { m: 12, title: "Réserver le lieu de réception", pole: "Réception & Lieu", priority: "high" },
      { m: 12, title: "Choisir la date et envoyer les save-the-date", pole: "Papeterie & Invitations" },
      // 10 mois
      { m: 10, title: "Réserver le traiteur", pole: "Traiteur & Boissons", priority: "high" },
      { m: 10, title: "Réserver le photographe", pole: "Photo & Vidéo", priority: "high" },
      { m: 10, title: "Réserver le vidéaste", pole: "Photo & Vidéo" },
      { m: 10, title: "Réserver l'officiant / lieu de cérémonie", pole: "Cérémonie", priority: "high" },
      // 8 mois
      { m: 8, title: "Choisir la robe de mariée", pole: "Tenues & Beauté", priority: "high" },
      { m: 8, title: "Choisir le costume du marié", pole: "Tenues & Beauté" },
      { m: 8, title: "Réserver le DJ ou groupe musical", pole: "Musique & Animation" },
      { m: 8, title: "Définir le thème et la palette de couleurs", pole: "Décoration & Fleurs" },
      // 6 mois
      { m: 6, title: "Envoyer les faire-part", pole: "Papeterie & Invitations", priority: "high" },
      { m: 6, title: "Réserver le fleuriste", pole: "Décoration & Fleurs" },
      { m: 6, title: "Choisir les alliances", pole: "Cérémonie" },
      { m: 6, title: "Organiser l'hébergement des invités", pole: "Réception & Lieu" },
      // 4 mois
      { m: 4, title: "Dégustation menu chez le traiteur", pole: "Traiteur & Boissons" },
      { m: 4, title: "Choisir le gâteau de mariage", pole: "Traiteur & Boissons" },
      { m: 4, title: "Préparer la cérémonie (textes, lectures)", pole: "Cérémonie" },
      { m: 4, title: "Essayages tenues", pole: "Tenues & Beauté" },
      // 3 mois
      { m: 3, title: "Finaliser la playlist", pole: "Musique & Animation" },
      { m: 3, title: "Commander les décorations", pole: "Décoration & Fleurs" },
      { m: 3, title: "Préparer le plan de table", pole: "Logistique & Administratif" },
      { m: 3, title: "Réserver les transports (mariés + invités)", pole: "Logistique & Administratif" },
      // 2 mois
      { m: 2, title: "Confirmer tous les prestataires", pole: "Logistique & Administratif", priority: "high" },
      { m: 2, title: "Relancer les RSVP", pole: "Papeterie & Invitations" },
      { m: 2, title: "Réserver coiffeur & maquilleur", pole: "Tenues & Beauté" },
      // 1 mois
      { m: 1, title: "Menu définitif et nombre final d'invités", pole: "Traiteur & Boissons", priority: "high" },
      { m: 1, title: "Plan de table définitif", pole: "Logistique & Administratif", priority: "high" },
      { m: 1, title: "Briefing avec les témoins", pole: "Cérémonie" },
      { m: 1, title: "Essai coiffure & maquillage", pole: "Tenues & Beauté" },
      // semaine du mariage
      { m: 0, title: "Préparer la valise lune de miel", pole: "Logistique & Administratif" },
      { m: 0, title: "Récupérer les tenues", pole: "Tenues & Beauté", priority: "high" },
      { m: 0, title: "Briefing final prestataires", pole: "Logistique & Administratif", priority: "high" },
    ];

    // 2bis. Relink existing tasks (no pole) by category/title to the matching pole
    const existingTitles = new Set(tasks.map((t: any) => t.title.toLowerCase()));
    const toRelink = tasks.filter((t: any) => !t.pole_id && (poleByName[t.category] || poleByName[t.pole_name] || tpl.find(x => x.title === t.title)));
    for (const t of toRelink) {
      const tplItem = tpl.find(x => x.title === t.title);
      const poleName = tplItem?.pole || t.category;
      const pid = poleByName[poleName];
      if (pid) await supabase.from("tasks").update({ pole_id: pid, category: poleName }).eq("id", t.id);
    }

    // 3. Insert only tasks that don't already exist (by title)
    const newTasks = tpl.filter(t => !existingTitles.has(t.title.toLowerCase()));
    const inserts = newTasks.map(t => ({
      wedding_id: wedding.id,
      title: t.title,
      category: t.pole,
      pole_id: poleByName[t.pole] || null,
      status: "todo",
      priority: t.priority || "medium",
      due_date: format(addMonths(d, -t.m), "yyyy-MM-dd"),
      start_date: format(addMonths(d, -(t.m + 1)), "yyyy-MM-dd"),
      progress: 0,
    }));
    if (inserts.length) await supabase.from("tasks").insert(inserts);
    toast.success(`${newPoles.length} pôles ajoutés · ${inserts.length} nouvelles tâches · ${toRelink.length} tâches reliées`);
    load();
  };

  const moveTask = async (id: string, status: string) => {
    const patch: any = { status };
    if (status === "done") patch.progress = 100;
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    const { error } = await supabase.from("tasks").update(patch).eq("id", id);
    if (error) { toast.error(error.message); load(); }
  };

  const deleteTask = async (id: string) => {
    await supabase.from("task_assignees").delete().eq("task_id", id);
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    setTasks((ts) => ts.filter((t) => t.id !== id));
    toast.success("Tâche supprimée");
  };

  if (!wedding) return null;

  const stats = {
    total: tasks.length,
    done: tasks.filter(t => t.status === "done").length,
    progress: tasks.length ? Math.round(tasks.reduce((s, t) => s + (t.progress || (t.status === "done" ? 100 : 0)), 0) / tasks.length) : 0,
    cost: tasks.reduce((s, t) => s + Number(t.estimated_cost || 0), 0),
    paid: tasks.reduce((s, t) => s + Number(t.deposit_paid || 0), 0),
  };

  return (
    <DashboardLayout title="Gestion de projet">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div className="flex gap-1 bg-secondary/40 p-1 rounded">
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-3 md:px-4 py-2 text-xs md:text-sm rounded transition-all ${tab === t ? "bg-background shadow-sm font-medium" : "text-foreground/60 hover:text-foreground"}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={loadTemplate} className="px-3 py-2 border border-border bg-card text-xs md:text-sm flex items-center gap-2"><Sparkles className="w-4 h-4 text-gold-dark" /> Checklist type</button>
          <button onClick={async () => {
            if (!tasks.length) { toast.error("Aucune tâche à exporter"); return; }
            try {
              const polesById: Record<string, any> = Object.fromEntries(poles.map(p => [p.id, p]));
              const membersById: Record<string, any> = Object.fromEntries(members.map(m => [m.id, m]));
              const blob = await generateTasksPdf({
                weddingTitle: `${wedding.partner1_name} & ${wedding.partner2_name}`,
                weddingDate: wedding.wedding_date,
                tasks: tasks.map(t => ({
                  title: t.title, description: t.description, status: t.status, priority: t.priority,
                  due_date: t.due_date, start_date: t.start_date, due_time: t.due_time, start_time: t.start_time, progress: t.progress,
                  pole_name: t.pole_id ? polesById[t.pole_id]?.name : null,
                  assignee_names: (taskAssignees[t.id] || []).map((mid: string) => [membersById[mid]?.first_name, membersById[mid]?.last_name].filter(Boolean).join(" ")).filter(Boolean),
                })),
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a"); a.href = url;
              a.download = `taches-${wedding.partner1_name}-${wedding.partner2_name}.pdf`.toLowerCase().replace(/\s+/g, "-");
              a.click(); URL.revokeObjectURL(url);
              toast.success("PDF exporté");
            } catch (e: any) { toast.error(e?.message || "Erreur export PDF"); }
          }} className="px-3 py-2 border border-border bg-card text-xs md:text-sm flex items-center gap-2"><Download className="w-4 h-4 text-gold-dark" /> Exporter PDF</button>
          <button onClick={() => { setEditingTask(null); setTaskOpen(true); }} className="px-3 py-2 bg-soft-black text-ivory text-xs md:text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Tâche</button>
        </div>
      </div>

      {tab === "Vue d'ensemble" && (
        <Overview stats={stats} poles={poles} members={members} tasks={tasks} taskAssignees={taskAssignees} />
      )}
      {tab === "Tableau" && (
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-foreground/50" />
            <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} className="px-2 py-1.5 border border-border bg-card text-xs" />
            <select value={filterPole} onChange={(e) => setFilterPole(e.target.value)} className="px-2 py-1.5 border border-border bg-card text-xs">
              <option value="">Tous les pôles</option>
              {poles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={filterMember} onChange={(e) => setFilterMember(e.target.value)} className="px-2 py-1.5 border border-border bg-card text-xs">
              <option value="">Tous les membres</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.first_name} {m.last_name || ""}</option>)}
            </select>
            {(filterDate || filterPole || filterMember) && (
              <button onClick={() => { setFilterDate(""); setFilterPole(""); setFilterMember(""); }} className="text-xs text-foreground/60 hover:text-foreground underline">Réinitialiser</button>
            )}
          </div>
          <Board
            tasks={filteredTasks}
            poles={poles}
            members={members}
            taskAssignees={taskAssignees}
            onEdit={(t: any) => { setEditingTask(t); setTaskOpen(true); }}
            onMove={moveTask}
            onDelete={deleteTask}
          />
        </div>
      )}
      {tab === "Par pôle" && (
        <PoleBoard
          wedding={wedding}
          poles={poles}
          members={members}
          tasks={tasks}
          taskAssignees={taskAssignees}
          onChange={load}
        />
      )}

      {tab === "Pôles & Équipe" && (
        <PolesAndTeam wedding={wedding} poles={poles} members={members} onChange={load} />
      )}
      {tab === "Gantt" && (
        <Gantt tasks={tasks} poles={poles} weddingDate={wedding.wedding_date} onEdit={(t) => { setEditingTask(t); setTaskOpen(true); }} />
      )}

      {taskOpen && (
        <TaskModal
          task={editingTask}
          assignees={editingTask ? (taskAssignees[editingTask.id] || []) : []}
          weddingId={wedding.id}
          poles={poles}
          members={members}
          onClose={() => setTaskOpen(false)}
          onSaved={() => { setTaskOpen(false); load(); }}
        />
      )}
    </DashboardLayout>
  );
}

/* ----------------------------- OVERVIEW ----------------------------- */
function Overview({ stats, poles, members, tasks, taskAssignees }: any) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Tâches" value={stats.total} />
        <Stat label="Terminées" value={`${stats.done}/${stats.total}`} />
        <Stat label="Avancement" value={`${stats.progress}%`} />
        <Stat label="Coût total" value={`${stats.cost.toLocaleString("fr-FR")} €`} />
        <Stat label="Acomptes versés" value={`${stats.paid.toLocaleString("fr-FR")} €`} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border p-5">
          <div className="flex items-center gap-2 mb-4"><Layers className="w-4 h-4 text-gold-dark" /><h3 className="display text-xl">Avancement par pôle</h3></div>
          {poles.length === 0 && <p className="text-sm text-foreground/60">Aucun pôle. Créez-en dans l'onglet Pôles & Équipe.</p>}
          <div className="space-y-3">
            {poles.map((p: any) => {
              const pt = tasks.filter((t: any) => t.pole_id === p.id);
              const prog = pt.length ? Math.round(pt.reduce((s: number, t: any) => s + (t.progress || (t.status === "done" ? 100 : 0)), 0) / pt.length) : 0;
              const cost = pt.reduce((s: number, t: any) => s + Number(t.estimated_cost || 0), 0);
              return (
                <div key={p.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />{p.name}</span>
                    <span className="text-foreground/60 text-xs">{pt.length} tâches · {cost.toLocaleString("fr-FR")} € · {prog}%</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden"><div className="h-full" style={{ width: `${prog}%`, background: p.color }} /></div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-card border border-border p-5">
          <div className="flex items-center gap-2 mb-4"><Users className="w-4 h-4 text-gold-dark" /><h3 className="display text-xl">Charge par membre</h3></div>
          {members.length === 0 && <p className="text-sm text-foreground/60">Aucun membre d'équipe pour l'instant.</p>}
          <div className="space-y-3">
            {members.map((m: any) => {
              const mt = tasks.filter((t: any) => (taskAssignees[t.id] || []).includes(m.id));
              const prog = mt.length ? Math.round(mt.reduce((s: number, t: any) => s + (t.progress || (t.status === "done" ? 100 : 0)), 0) / mt.length) : 0;
              const open = mt.filter((t: any) => t.status !== "done").length;
              return (
                <div key={m.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{m.first_name} {m.last_name || ""}{m.role_label && <span className="text-xs text-foreground/50"> · {m.role_label}</span>}</span>
                    <span className="text-foreground/60 text-xs">{open} en cours · {prog}%</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden"><div className="h-full bg-gradient-gold" style={{ width: `${prog}%` }} /></div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: any }) {
  return (
    <div className="bg-card border border-border p-4">
      <div className="text-[10px] uppercase tracking-widest text-foreground/50">{label}</div>
      <div className="display text-2xl mt-1">{value}</div>
    </div>
  );
}

/* ------------------------------ BOARD ------------------------------- */
function Board({ tasks, poles, members, taskAssignees, onEdit, onMove, onDelete }: any) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
      {BOARD_STATUSES.map(col => (
        <div key={col.id} className="bg-secondary/40 p-3 rounded">
          <div className="text-xs uppercase tracking-widest text-foreground/60 mb-3 px-2">{col.label} ({tasks.filter((t: any) => t.status === col.id).length})</div>
          <div className="space-y-2">
            {tasks.filter((t: any) => t.status === col.id).map((t: any) => {
              const pole = poles.find((p: any) => p.id === t.pole_id);
              const assigneeIds = taskAssignees[t.id] || [];
              const assignees = assigneeIds.map((id: string) => members.find((m: any) => m.id === id)).filter(Boolean);
              const late = t.due_date && new Date(t.due_date) < new Date() && t.status !== "done";
              return (
                <div key={t.id} onClick={() => onEdit(t)} className={`relative bg-card p-3 cursor-pointer hover:shadow-soft border ${late ? "border-destructive" : "border-border"}`}
                  style={pole ? { borderLeft: `4px solid ${pole.color}` } : undefined}>
                  <div className="flex justify-between items-start gap-2">
                    <div className="font-medium text-sm">{t.title}</div>
                    <button
                      onClick={(e) => { e.stopPropagation(); if (confirm("Supprimer cette tâche ?")) onDelete(t.id); }}
                      className="shrink-0 text-foreground/40 hover:text-destructive p-0.5 -mr-1 -mt-1"
                      aria-label="Supprimer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    {pole
                      ? <span className="text-[10px] px-2 py-0.5 rounded-full text-white font-medium" style={{ background: pole.color }}>● {pole.name}</span>
                      : <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-foreground/60">Sans pôle</span>}
                    {t.priority && <span className={`text-[10px] px-2 py-0.5 ${PRIORITY_COLORS[t.priority]}`}>{t.priority}</span>}
                    {Number(t.estimated_cost) > 0 && <span className="text-[10px] px-2 py-0.5 bg-secondary text-foreground/70">{Number(t.estimated_cost).toLocaleString("fr-FR")} €</span>}
                  </div>
                  {assignees.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {assignees.map((m: any) => (
                        <span key={m.id} className="text-[10px] px-2 py-0.5 bg-secondary rounded-full text-foreground/70">👤 {m.first_name} {m.last_name || ""}</span>
                      ))}
                    </div>
                  )}
                  {(t.progress > 0 || t.status === "in_progress") && (
                    <div className="mt-2">
                      <div className="h-1 bg-secondary rounded-full overflow-hidden"><div className="h-full bg-gold-dark" style={{ width: `${t.progress || 0}%` }} /></div>
                      <div className="text-[10px] text-foreground/50 mt-0.5">{t.progress || 0}%</div>
                    </div>
                  )}
                  {t.due_date && <div className={`text-xs mt-2 ${late ? "text-destructive font-medium" : "text-foreground/60"}`}>📅 {format(parseISO(t.due_date), "d MMM")}{t.due_time ? ` · ${t.due_time.slice(0, 5)}` : ""}</div>}
                  <div className="flex flex-wrap gap-1 mt-3">
                    {BOARD_STATUSES.filter(c => c.id !== t.status).map(c => (
                      <button key={c.id} onClick={(e) => { e.stopPropagation(); onMove(t.id, c.id); }} className="text-[10px] text-foreground/50 hover:text-foreground border border-border px-2 py-0.5">→ {c.label}</button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------------- PÔLES & ÉQUIPE -------------------------- */
function PolesAndTeam({ wedding, poles, members, onChange }: any) {
  const [poleModal, setPoleModal] = useState<any>(null);
  const [memberModal, setMemberModal] = useState<any>(null);
  const [orgBusy, setOrgBusy] = useState<"download" | "send" | null>(null);

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/equipe/${token}`;
    navigator.clipboard.writeText(url);
    toast.success("Lien copié — envoyez-le à votre équipier");
  };

  const generateOrgChart = async (mode: "download" | "send") => {
    if (poles.length === 0) { toast.error("Créez d'abord au moins un pôle"); return; }
    setOrgBusy(mode);
    try {
      const data = buildOrgChartData({
        weddingTitle: `${wedding.partner1_name} & ${wedding.partner2_name}`,
        weddingDate: wedding.wedding_date ? fmtDate(parseISO(wedding.wedding_date), "d MMMM yyyy", { locale: fr }) : "",
        poles, members,
      });
      const { blob, filename } = await buildOrgChartPdf(data);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url);

      if (mode === "send") {
        const path = `org-charts/${wedding.id}/${Date.now()}.pdf`;
        const { error: upErr } = await supabase.storage.from("gallery").upload(path, blob, { contentType: "application/pdf", upsert: true });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from("gallery").getPublicUrl(path);
        const { data: res, error } = await supabase.functions.invoke("send-org-chart", {
          body: { weddingId: wedding.id, pdfUrl: pub.publicUrl },
        });
        if (error) throw error;
        const sent = (res as any)?.sent ?? 0;
        if (sent === 0) toast.warning("PDF téléchargé — aucun membre avec email");
        else toast.success(`Organigramme envoyé à ${sent} membre(s)`);
      } else {
        toast.success("Organigramme téléchargé");
      }
    } catch (e: any) {
      toast.error("Erreur : " + (e?.message || ""));
    } finally { setOrgBusy(null); }
  };

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border p-5">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <Network className="w-4 h-4 text-gold-dark" />
            <div>
              <div className="font-medium text-sm">Organigramme de l'événement</div>
              <div className="text-xs text-foreground/60">Génère un PDF visuel avec direction, adjoints et toutes les équipes</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => generateOrgChart("download")} disabled={!!orgBusy} className="flex items-center gap-2 px-3 py-2 border border-border text-sm hover:bg-secondary disabled:opacity-50">
              {orgBusy === "download" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Télécharger
            </button>
            <button onClick={() => generateOrgChart("send")} disabled={!!orgBusy} className="flex items-center gap-2 px-3 py-2 bg-soft-black text-ivory text-sm hover:bg-gradient-gold hover:text-soft-black transition-all disabled:opacity-50">
              {orgBusy === "send" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />} Générer & envoyer à tous
            </button>
          </div>
        </div>
        <p className="text-xs text-foreground/50 mt-3">Astuce : pour la <strong>direction</strong>, ajoutez un membre <em>sans pôle</em> avec le rôle « Directrice de l'événement ». Pour les <strong>adjoints</strong>, ajoutez des membres <em>sans pôle</em> avec « Adjoint(e) ». Dans chaque pôle, mettez « Chef d'équipe » et « Adjoint » selon les rôles.</p>
      </div>

      <div className="bg-card border border-border p-5">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <Users className="w-4 h-4 text-gold-dark" />
            <div>
              <div className="font-medium text-sm">Page publique de l'équipe</div>
              <div className="text-xs text-foreground/60">Partagez ce lien avec toute l'équipe — chacun clique son nom et voit ses tâches</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <code className="text-xs bg-secondary px-2 py-1 rounded text-foreground/70 hidden sm:inline">{typeof window !== "undefined" ? `${window.location.origin}/${wedding?.slug}/equipe` : ""}</code>
            <button
              onClick={() => {
                const url = `${window.location.origin}/${wedding.slug}/equipe`;
                navigator.clipboard.writeText(url);
                toast.success("Lien copié");
              }}
              className="flex items-center gap-2 px-3 py-2 bg-soft-black text-ivory text-sm hover:bg-gradient-gold hover:text-soft-black transition-all"
            >
              <Copy className="w-4 h-4" /> Copier le lien
            </button>
          </div>
        </div>
      </div>

    <div className="grid lg:grid-cols-2 gap-6">
      <div className="bg-card border border-border p-5">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2"><Layers className="w-4 h-4 text-gold-dark" /><h3 className="display text-xl">Pôles d'organisation</h3></div>
          <button onClick={() => setPoleModal({})} className="text-xs px-3 py-1.5 bg-soft-black text-ivory flex items-center gap-1"><Plus className="w-3 h-3" /> Pôle</button>
        </div>
        {poles.length === 0 && <p className="text-sm text-foreground/60">Créez des pôles (ex. Logistique, Cérémonie, Décoration) pour structurer vos tâches.</p>}
        <div className="space-y-2">
          {poles.map((p: any) => {
            const count = members.filter((m: any) => m.pole_id === p.id).length;
            return (
              <div key={p.id} className="flex items-center justify-between border border-border p-3 hover:bg-secondary/30">
                <div className="flex items-center gap-3">
                  <span className="w-3 h-3 rounded-full" style={{ background: p.color }} />
                  <div>
                    <div className="font-medium text-sm">{p.name}</div>
                    <div className="text-xs text-foreground/50">{count} membre(s)</div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setPoleModal(p)} className="text-xs text-foreground/60 hover:text-foreground px-2">Modifier</button>
                  <button onClick={async () => { if (confirm("Supprimer ce pôle ?")) { await supabase.from("team_poles").delete().eq("id", p.id); onChange(); } }} className="text-foreground/40 hover:text-destructive p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-card border border-border p-5">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2"><Users className="w-4 h-4 text-gold-dark" /><h3 className="display text-xl">Équipe</h3></div>
          <button onClick={() => setMemberModal({})} className="text-xs px-3 py-1.5 bg-soft-black text-ivory flex items-center gap-1"><Plus className="w-3 h-3" /> Membre</button>
        </div>
        {members.length === 0 && <p className="text-sm text-foreground/60">Ajoutez des membres et générez leur lien personnel pour qu'ils suivent leurs tâches.</p>}
        <div className="space-y-2">
          {members.map((m: any) => {
            const pole = poles.find((p: any) => p.id === m.pole_id);
            return (
              <div key={m.id} className="border border-border p-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm">{m.first_name} {m.last_name || ""}</div>
                    {m.role_label && <div className="text-xs text-foreground/60">{m.role_label}</div>}
                    <div className="flex flex-wrap gap-3 mt-1.5 text-xs text-foreground/50">
                      {m.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{m.email}</span>}
                      {m.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{m.phone}</span>}
                      {pole && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: pole.color }} />{pole.name}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => copyLink(m.share_token)} className="text-xs flex items-center gap-1 border border-border px-2 py-1 hover:bg-secondary"><Copy className="w-3 h-3" /> Lien</button>
                    <button onClick={() => setMemberModal(m)} className="text-xs text-foreground/60 hover:text-foreground px-2">Modifier</button>
                    <button onClick={async () => { if (confirm("Retirer ce membre ?")) { await supabase.from("team_members").delete().eq("id", m.id); onChange(); } }} className="text-foreground/40 hover:text-destructive p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {poleModal !== null && <PoleModal pole={poleModal} weddingId={wedding.id} polesCount={poles.length} onClose={() => setPoleModal(null)} onSaved={() => { setPoleModal(null); onChange(); }} />}
      {memberModal !== null && <MemberModal member={memberModal} weddingId={wedding.id} poles={poles} onClose={() => setMemberModal(null)} onSaved={() => { setMemberModal(null); onChange(); }} />}
    </div>
    </div>
  );
}

/* ------------------------------ GANTT ------------------------------- */
function Gantt({ tasks, poles, weddingDate, onEdit }: any) {
  const dated = tasks.filter((t: any) => t.start_date || t.due_date).map((t: any) => {
    const s = t.start_date ? parseISO(t.start_date) : parseISO(t.due_date);
    const e = t.due_date ? parseISO(t.due_date) : parseISO(t.start_date);
    return { ...t, _s: dmin([s, e]), _e: dmax([s, e]) };
  });

  const minDate = useMemo(() => {
    if (!dated.length) return new Date();
    return startOfWeek(dated.reduce((acc: Date, t: any) => isBefore(t._s, acc) ? t._s : acc, dated[0]._s), { weekStartsOn: 1 });
  }, [dated]);

  const maxDate = useMemo(() => {
    const candidates: Date[] = dated.map((t: any) => t._e);
    if (weddingDate) candidates.push(parseISO(weddingDate));
    if (!candidates.length) return addWeeks(new Date(), 8);
    return addWeeks(candidates.reduce((acc, d) => isAfter(d, acc) ? d : acc, candidates[0]), 1);
  }, [dated, weddingDate]);

  const totalDays = Math.max(differenceInDays(maxDate, minDate), 7);
  const dayWidth = 24;
  const totalWidth = totalDays * dayWidth;

  const weeks: Date[] = [];
  for (let d = minDate; isBefore(d, maxDate); d = addWeeks(d, 1)) weeks.push(d);

  const grouped = poles.length
    ? poles.map((p: any) => ({ pole: p, items: dated.filter((t: any) => t.pole_id === p.id) }))
        .concat([{ pole: { id: "_none", name: "Sans pôle", color: "#999" }, items: dated.filter((t: any) => !t.pole_id) }])
        .filter((g: any) => g.items.length > 0)
    : [{ pole: { id: "_all", name: "Toutes les tâches", color: "#C9A96E" }, items: dated }];

  if (!dated.length) {
    return <div className="bg-card border border-border p-12 text-center text-foreground/60">
      <GanttChart className="w-10 h-10 mx-auto mb-3 text-foreground/30" />
      Aucune tâche datée. Ajoutez une date de début et une échéance pour visualiser le rétroplanning.
    </div>;
  }

  const wDate = weddingDate ? parseISO(weddingDate) : null;
  const wOffset = wDate ? differenceInDays(wDate, minDate) * dayWidth : null;

  return (
    <div className="bg-card border border-border overflow-auto">
      <div className="min-w-fit">
        {/* Header */}
        <div className="flex sticky top-0 bg-card border-b border-border z-10">
          <div className="w-64 shrink-0 px-4 py-3 text-xs uppercase tracking-widest text-foreground/50 border-r border-border">Tâche</div>
          <div className="relative" style={{ width: totalWidth }}>
            <div className="flex">
              {weeks.map((w, i) => (
                <div key={i} className="border-r border-border/50 text-[10px] text-foreground/50 px-1 py-3" style={{ width: dayWidth * 7 }}>
                  {format(w, "d MMM", { locale: fr })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Rows */}
        <div className="relative">
          {wOffset !== null && (
            <div className="absolute top-0 bottom-0 w-px bg-red-500 z-10" style={{ left: 256 + wOffset }}>
              <div className="absolute -top-1 -translate-x-1/2 text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded-sm whitespace-nowrap">
                Jour J · {format(wDate!, "d MMM", { locale: fr })}
              </div>
            </div>
          )}

          {grouped.map((g: any) => (
            <div key={g.pole.id}>
              <div className="flex bg-secondary/30 border-b border-border">
                <div className="w-64 shrink-0 px-4 py-2 text-xs font-semibold flex items-center gap-2 border-r border-border">
                  <span className="w-2 h-2 rounded-full" style={{ background: g.pole.color }} />{g.pole.name}
                </div>
                <div style={{ width: totalWidth }} />
              </div>
              {g.items.map((t: any) => {
                const offset = differenceInDays(t._s, minDate) * dayWidth;
                const w = Math.max((differenceInDays(t._e, t._s) + 1) * dayWidth, 12);
                const late = t.due_date && new Date(t.due_date) < new Date() && t.status !== "done";
                return (
                  <div key={t.id} className="flex border-b border-border/50 hover:bg-secondary/20 cursor-pointer" onClick={() => onEdit(t)}>
                    <div className="w-64 shrink-0 px-4 py-2 text-xs border-r border-border truncate" title={t.title}>{t.title}</div>
                    <div className="relative py-2" style={{ width: totalWidth, height: 32 }}>
                      <div
                        className={`absolute top-1.5 h-5 rounded text-[10px] text-white flex items-center px-1.5 overflow-hidden shadow-sm ${late ? "ring-1 ring-red-500" : ""}`}
                        style={{ left: offset, width: w, background: g.pole.color, opacity: t.status === "done" ? 0.5 : 1 }}
                      >
                        <div className="absolute inset-y-0 left-0 bg-white/30" style={{ width: `${t.progress || (t.status === "done" ? 100 : 0)}%` }} />
                        <span className="relative truncate">{t.progress || 0}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ MODALS ------------------------------ */
function PoleModal({ pole, weddingId, polesCount, onClose, onSaved }: any) {
  const [f, setF] = useState({
    name: pole?.name || "",
    color: pole?.color || POLE_COLORS[polesCount % POLE_COLORS.length],
  });
  const save = async () => {
    if (!f.name) { toast.error("Nom requis"); return; }
    const res = pole?.id
      ? await supabase.from("team_poles").update(f).eq("id", pole.id)
      : await supabase.from("team_poles").insert({ ...f, wedding_id: weddingId, position: polesCount });
    if (res.error) toast.error(res.error.message); else onSaved();
  };
  return (
    <Modal title={pole?.id ? "Modifier le pôle" : "Nouveau pôle"} onClose={onClose}>
      <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="Nom du pôle (ex. Logistique)" className="w-full bg-card border border-border py-2 px-3" />
      <div>
        <div className="text-xs uppercase tracking-widest text-foreground/60 mb-2">Couleur</div>
        <div className="flex flex-wrap gap-2">
          {POLE_COLORS.map(c => (
            <button key={c} onClick={() => setF({ ...f, color: c })} className={`w-8 h-8 rounded-full ${f.color === c ? "ring-2 ring-offset-2 ring-soft-black" : ""}`} style={{ background: c }} />
          ))}
        </div>
      </div>
      <div className="flex justify-end pt-3"><button onClick={save} className="px-6 py-2 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button></div>
    </Modal>
  );
}

function MemberModal({ member, weddingId, poles, onClose, onSaved }: any) {
  const [f, setF] = useState({
    first_name: member?.first_name || "",
    last_name: member?.last_name || "",
    email: member?.email || "",
    phone: member?.phone || "",
    role_label: member?.role_label || "",
    pole_id: member?.pole_id || "",
  });
  const save = async () => {
    if (!f.first_name) { toast.error("Prénom requis"); return; }
    const payload = { ...f, pole_id: f.pole_id || null };
    const res = member?.id
      ? await supabase.from("team_members").update(payload).eq("id", member.id)
      : await supabase.from("team_members").insert({ ...payload, wedding_id: weddingId });
    if (res.error) toast.error(res.error.message); else onSaved();
  };
  return (
    <Modal title={member?.id ? "Modifier le membre" : "Nouveau membre"} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3">
        <input value={f.first_name} onChange={e => setF({ ...f, first_name: e.target.value })} placeholder="Prénom *" className="bg-card border border-border py-2 px-3" />
        <input value={f.last_name} onChange={e => setF({ ...f, last_name: e.target.value })} placeholder="Nom" className="bg-card border border-border py-2 px-3" />
        <input value={f.email} onChange={e => setF({ ...f, email: e.target.value })} placeholder="Email" className="bg-card border border-border py-2 px-3" />
        <input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} placeholder="Téléphone" className="bg-card border border-border py-2 px-3" />
        <input value={f.role_label} onChange={e => setF({ ...f, role_label: e.target.value })} placeholder="Rôle (ex. Témoin)" className="bg-card border border-border py-2 px-3 col-span-2" />
        <select value={f.pole_id} onChange={e => setF({ ...f, pole_id: e.target.value })} className="bg-card border border-border py-2 px-3 col-span-2">
          <option value="">Sans pôle</option>
          {poles.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      {member?.share_token && (
        <div className="text-xs bg-secondary/40 p-3 rounded">
          <div className="text-foreground/60 mb-1">Lien personnel à transmettre :</div>
          <code className="break-all text-foreground">{window.location.origin}/equipe/{member.share_token}</code>
        </div>
      )}
      <div className="flex justify-end pt-3"><button onClick={save} className="px-6 py-2 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button></div>
    </Modal>
  );
}

function TaskModal({ task, assignees, weddingId, poles, members, onClose, onSaved }: any) {
  const [f, setF] = useState({
    title: task?.title || "",
    description: task?.description || "",
    category: task?.category || "",
    priority: task?.priority || "medium",
    start_date: task?.start_date || "",
    due_date: task?.due_date || "",
    start_time: task?.start_time || "",
    due_time: task?.due_time || "",
    status: task?.status || "todo",
    pole_id: task?.pole_id || "",
    assigneeIds: assignees || [],
    progress: task?.progress ?? 0,
    estimated_cost: task?.estimated_cost ?? 0,
    deposit_paid: task?.deposit_paid ?? 0,
  });

  // Un membre peut appartenir à plusieurs pôles : on affiche tous les membres, peu importe le pôle de la tâche
  const filteredMembers = members;

  const save = async () => {
    if (!f.title) { toast.error("Titre requis"); return; }
    const pole = poles.find((p: any) => p.id === f.pole_id);
    const payload: any = {
      title: f.title,
      description: f.description,
      category: f.category || (pole?.name ?? null),
      priority: f.priority,
      start_date: f.start_date || null,
      due_date: f.due_date || null,
      start_time: f.start_time || null,
      due_time: f.due_time || null,
      status: f.status,
      pole_id: f.pole_id || null,
      member_id: null,
      progress: Number(f.progress) || 0,
      estimated_cost: Number(f.estimated_cost) || 0,
      deposit_paid: Number(f.deposit_paid) || 0,
    };
    if (payload.status === "done" && !payload.progress) payload.progress = 100;

    const previousAssignees = assignees || [];
    let taskId = task?.id;
    if (taskId) {
      const r = await supabase.from("tasks").update(payload).eq("id", taskId);
      if (r.error) { toast.error(r.error.message); return; }
    } else {
      const r = await supabase.from("tasks").insert({ ...payload, wedding_id: weddingId }).select().maybeSingle();
      if (r.error) { toast.error(r.error.message); return; }
      taskId = r.data?.id;
    }

    // Update assignees
    if (taskId) {
      await supabase.from("task_assignees").delete().eq("task_id", taskId);
      if (f.assigneeIds.length) {
        const inserts = f.assigneeIds.map((mid: string) => ({ task_id: taskId, member_id: mid }));
        await supabase.from("task_assignees").insert(inserts);
      }
    }

    // Notify newly-assigned members (email + push)
    const newAssignees = f.assigneeIds.filter((id: string) => !previousAssignees.includes(id));
    for (const mid of newAssignees) {
      const member = members.find((m: any) => m.id === mid);
      if (member) {
        const taskUrl = member.share_token ? `${window.location.origin}/equipe/${member.share_token}` : `${window.location.origin}/dashboard/taches`;
        const { data: w } = await supabase.from("weddings").select("partner1_name, partner2_name").eq("id", weddingId).maybeSingle();
        if (member.email) {
          supabase.functions.invoke("send-transactional-email", {
            body: {
              templateName: "task-assigned",
              recipientEmail: member.email,
              idempotencyKey: `task-assigned-${taskId}-${mid}`,
              templateData: {
                memberName: `${member.first_name || ""} ${member.last_name || ""}`.trim(),
                partner1: w?.partner1_name, partner2: w?.partner2_name,
                taskTitle: payload.title,
                taskDescription: payload.description,
                dueDate: payload.due_date,
                priority: payload.priority,
                poleName: pole?.name,
                taskUrl,
              },
            },
          }).catch(() => {});
        }
        // Try to find user_id via auth mapping if available; otherwise skip push
        if (member.user_id) {
          supabase.functions.invoke("push-send", {
            body: {
              user_ids: [member.user_id],
              pref_key: "task_assigned",
              title: "Nouvelle tâche attribuée",
              body: payload.title,
              url: "/dashboard/taches",
              tag: `task-${taskId}`,
            },
          }).catch(() => {});
        }
      }
    }

    // Lien budget auto
    if (taskId && Number(payload.estimated_cost) > 0) {
      const cat = pole?.name || payload.category || "Tâches";
      if (task?.budget_item_id) {
        await supabase.from("budget_items").update({
          category: cat, vendor_name: payload.title,
          estimated_amount: payload.estimated_cost,
          actual_amount: payload.deposit_paid,
          payment_status: payload.deposit_paid >= payload.estimated_cost ? "paid" : (payload.deposit_paid > 0 ? "deposit" : "none"),
        }).eq("id", task.budget_item_id);
      } else {
        const ins = await supabase.from("budget_items").insert({
          wedding_id: weddingId, category: cat, vendor_name: payload.title,
          estimated_amount: payload.estimated_cost, actual_amount: payload.deposit_paid,
          payment_status: payload.deposit_paid >= payload.estimated_cost ? "paid" : (payload.deposit_paid > 0 ? "deposit" : "none"),
        }).select().maybeSingle();
        if (ins.data?.id) await supabase.from("tasks").update({ budget_item_id: ins.data.id }).eq("id", taskId);
      }
    }

    toast.success("Tâche enregistrée");
    onSaved();
  };

  const del = async () => {
    if (!task?.id || !confirm("Supprimer cette tâche ?")) return;
    if (task.budget_item_id) await supabase.from("budget_items").delete().eq("id", task.budget_item_id);
    await supabase.from("tasks").delete().eq("id", task.id);
    onSaved();
  };

  return (
    <Modal title={task?.id ? "Modifier la tâche" : "Nouvelle tâche"} onClose={onClose} wide>
      <input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="Titre" className="w-full bg-card border border-border py-2 px-3" />
      <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="Description" rows={2} className="w-full bg-card border border-border py-2 px-3" />

      <div className="grid grid-cols-2 gap-3">
        <select value={f.pole_id} onChange={e => setF({ ...f, pole_id: e.target.value })} className="bg-card border border-border py-2 px-3">
          <option value="">Sans pôle</option>
          {poles.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={f.priority} onChange={e => setF({ ...f, priority: e.target.value })} className="bg-card border border-border py-2 px-3">
          <option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option>
        </select>
        <select value={f.status} onChange={e => setF({ ...f, status: e.target.value })} className="bg-card border border-border py-2 px-3 col-span-2">
          {STATUSES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <div className="col-span-2">
          <div className="text-xs text-foreground/60 mb-1">Attribuer à</div>
          <div className="max-h-36 overflow-y-auto border border-border p-2 space-y-1 bg-card">
            {filteredMembers.length === 0 && <div className="text-xs text-foreground/40">Aucun membre disponible</div>}
            {filteredMembers.map((m: any) => (
              <label key={m.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-secondary/50 px-1 rounded">
                <input type="checkbox" checked={f.assigneeIds.includes(m.id)} onChange={(e) => {
                  const ids = new Set(f.assigneeIds);
                  if (e.target.checked) ids.add(m.id); else ids.delete(m.id);
                  setF({ ...f, assigneeIds: Array.from(ids) });
                }} className="accent-gold-dark" />
                <span>{m.first_name} {m.last_name || ""}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="col-span-2">
          <div className="flex gap-2 mb-2">
            <button type="button" onClick={() => { const d = f.due_date || f.start_date || ""; setF({ ...f, start_date: d, due_date: d }); }}
              className={`px-3 py-1.5 text-xs border ${f.start_date && f.due_date && f.start_date === f.due_date ? "bg-soft-black text-ivory border-soft-black" : "border-border bg-card"}`}>
              Date fixe
            </button>
            <button type="button" onClick={() => setF({ ...f, start_date: f.start_date && f.start_date !== f.due_date ? f.start_date : "" })}
              className={`px-3 py-1.5 text-xs border ${(!f.start_date || !f.due_date || f.start_date !== f.due_date) ? "bg-soft-black text-ivory border-soft-black" : "border-border bg-card"}`}>
              Plage de dates
            </button>
          </div>
          {f.start_date && f.due_date && f.start_date === f.due_date ? (
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-foreground/60 block">Date du jour
                <input type="date" value={f.due_date} onChange={e => setF({ ...f, due_date: e.target.value, start_date: e.target.value })} className="w-full mt-1 bg-card border border-border py-2 px-3" />
              </label>
              <label className="text-xs text-foreground/60 block">Heure
                <input type="time" value={f.due_time} onChange={e => setF({ ...f, due_time: e.target.value, start_time: e.target.value })} className="w-full mt-1 bg-card border border-border py-2 px-3" />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-xs text-foreground/60 block">Début
                  <input type="date" value={f.start_date} onChange={e => setF({ ...f, start_date: e.target.value })} className="w-full mt-1 bg-card border border-border py-2 px-3" />
                </label>
                <label className="text-xs text-foreground/60 block">Heure début
                  <input type="time" value={f.start_time} onChange={e => setF({ ...f, start_time: e.target.value })} className="w-full bg-card border border-border py-2 px-3" />
                </label>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-foreground/60 block">Échéance
                  <input type="date" value={f.due_date} onChange={e => setF({ ...f, due_date: e.target.value })} className="w-full mt-1 bg-card border border-border py-2 px-3" />
                </label>
                <label className="text-xs text-foreground/60 block">Heure échéance
                  <input type="time" value={f.due_time} onChange={e => setF({ ...f, due_time: e.target.value })} className="w-full bg-card border border-border py-2 px-3" />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      <div>
        <div className="text-xs text-foreground/60 mb-1">Avancement : {f.progress}%</div>
        <input type="range" min={0} max={100} step={5} value={f.progress} onChange={e => setF({ ...f, progress: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="border-t border-border pt-3">
        <div className="flex items-center gap-2 text-sm mb-2"><Wallet className="w-4 h-4 text-gold-dark" /><span className="font-medium">Budget</span><span className="text-xs text-foreground/50">(si renseigné, une ligne sera ajoutée au module Budget)</span></div>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-foreground/60">Coût estimé (€)
            <input type="number" min="0" step="0.01" value={f.estimated_cost} onChange={e => setF({ ...f, estimated_cost: e.target.value as any })} className="w-full mt-1 bg-card border border-border py-2 px-3" />
          </label>
          <label className="text-xs text-foreground/60">Acompte versé (€)
            <input type="number" min="0" step="0.01" value={f.deposit_paid} onChange={e => setF({ ...f, deposit_paid: e.target.value as any })} className="w-full mt-1 bg-card border border-border py-2 px-3" />
          </label>
        </div>
      </div>

      <div className="flex justify-between gap-3 pt-3">
        {task?.id && <button onClick={del} className="text-destructive text-sm flex items-center gap-1"><Trash2 className="w-4 h-4" /> Supprimer</button>}
        <button onClick={save} className="ml-auto px-6 py-2 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button>
      </div>
    </Modal>
  );
}

function Modal({ title, onClose, children, wide }: any) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className={`bg-background w-full ${wide ? "max-w-2xl" : "max-w-lg"} p-6 max-h-[90vh] overflow-y-auto space-y-3`} onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-2"><h2 className="display text-2xl">{title}</h2><button onClick={onClose}><X /></button></div>
        {children}
      </div>
    </div>
  );
}
