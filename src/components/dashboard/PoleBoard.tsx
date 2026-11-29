import { useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  ArrowLeft, Plus, Trash2, Users, Upload, Loader2, Check, X, FileText,
  LayoutGrid, Table as TableIcon,
} from "lucide-react";
import { TaskBoard } from "@/components/dashboard/TaskBoard";
import { TaskModal } from "@/components/dashboard/TaskModal";
import { canEditPole, isPoleLimited } from "@/lib/collaborators";

export const TASK_STATUSES = [
  { id: "todo", label: "À faire", color: "bg-secondary text-foreground/70" },
  { id: "in_progress", label: "En cours", color: "bg-blue-100 text-blue-800" },
  { id: "done", label: "Terminé", color: "bg-green-100 text-green-800" },
  { id: "late", label: "En retard", color: "bg-red-100 text-red-800" },
  { id: "waiting", label: "En attente", color: "bg-orange-100 text-orange-800" },
] as const;

const fullName = (m: any) => [m?.first_name, m?.last_name].filter(Boolean).join(" ").trim();

/* =========================== POLE CARDS GRID =========================== */
export function PoleBoard({ wedding, poles, members, tasks, taskAssignees, taskPoles = {}, onChange, collaborator = null, initialPoleId = null }: any) {
  const [openPoleId, setOpenPoleId] = useState<string | null>(initialPoleId);

  // Une tâche appartient à un pôle si c'est son pôle principal OU si elle y est rattachée (multi-pôles)
  const tasksForPole = (pid: string) =>
    tasks.filter((t: any) => t.pole_id === pid || (taskPoles[t.id] || []).includes(pid));

  const openPole = poles.find((p: any) => p.id === openPoleId);
  if (openPoleId && openPole) {
    return (
      <PoleDetail
        wedding={wedding}
        pole={openPole}
        poles={poles}
        members={members}
        tasks={tasksForPole(openPole.id)}
        taskAssignees={taskAssignees}
        taskPoles={taskPoles}
        canEdit={canEditPole(collaborator, openPole.id)}
        onBack={() => setOpenPoleId(null)}
        onChange={onChange}
      />
    );
  }

  if (!poles.length) {
    return (
      <div className="bg-card border border-border p-10 text-center">
        <Users className="w-8 h-8 mx-auto mb-3 text-foreground/30" />
        <p className="text-sm text-foreground/60">Aucun pôle pour l'instant. Créez vos pôles dans l'onglet « Pôles & Équipe » ou chargez la checklist type.</p>
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {poles.map((p: any) => {
        const pt = tasksForPole(p.id);
        const done = pt.filter((t: any) => t.status === "done").length;
        const late = pt.filter((t: any) => t.status === "late" || (t.due_date && new Date(t.due_date) < new Date() && t.status !== "done")).length;
        const resp = members.find((m: any) => m.id === p.responsible_member_id);
        const teamCount = members.filter((m: any) => m.pole_id === p.id).length;
        const prog = pt.length ? Math.round((done / pt.length) * 100) : 0;
        return (
          <button
            key={p.id}
            onClick={() => setOpenPoleId(p.id)}
            className="text-left bg-card border border-border p-5 hover:shadow-soft transition-all"
            style={{ borderTop: `3px solid ${p.color}` }}
          >
            {isPoleLimited(collaborator) && canEditPole(collaborator, p.id) && (
              <span className="inline-block mb-2 px-2 py-0.5 text-[10px] uppercase tracking-widest bg-gold text-primary-foreground">Votre pôle</span>
            )}
            <div className="flex items-start justify-between gap-2">
              <h3 className="display text-xl leading-tight">{p.name}</h3>
              <span className="w-3 h-3 rounded-full shrink-0 mt-1.5" style={{ background: p.color }} />
            </div>
            <div className="text-xs text-foreground/60 mt-2">
              <span className="uppercase tracking-widest text-[10px] text-foreground/40">Responsable</span>
              <div className="text-sm text-foreground/80">{resp ? fullName(resp) : "—"}</div>
            </div>
            <div className="text-xs text-foreground/60 mt-2">
              <span className="uppercase tracking-widest text-[10px] text-foreground/40">Mission principale</span>
              <div className="text-sm text-foreground/80 line-clamp-2">{p.mission || "—"}</div>
            </div>
            <div className="mt-4">
              <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-gradient-gold" style={{ width: `${prog}%` }} />
              </div>
              <div className="flex flex-wrap gap-2 mt-2 text-[10px]">
                <span className="px-2 py-0.5 bg-secondary rounded-full">{pt.length} tâche(s)</span>
                <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded-full">{done} terminée(s)</span>
                {late > 0 && <span className="px-2 py-0.5 bg-red-100 text-red-800 rounded-full">{late} en retard</span>}
                <span className="px-2 py-0.5 bg-secondary rounded-full">{teamCount} membre(s)</span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/* ============================= POLE DETAIL ============================= */
function PoleDetail({ wedding, pole, poles, members, tasks, taskAssignees, taskPoles = {}, onBack, onChange, canEdit = true }: any) {
  const [mission, setMission] = useState(pole.mission || "");
  const [description, setDescription] = useState(pole.description || "");
  const [respId, setRespId] = useState(pole.responsible_member_id || "");
  const [saving, setSaving] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [editTask, setEditTask] = useState<any>(null);

  const moveTask = async (id: string, status: string) => {
    const patch: any = { status };
    if (status === "done") patch.progress = 100;
    const { error } = await supabase.from("tasks").update(patch).eq("id", id);
    if (error) toast.error(error.message);
    else onChange();
  };

  /* Retire une tâche de CE pôle uniquement : si elle est rattachée à d'autres pôles
     (ex. pôle de la personne assignée), elle y reste visible. Elle n'est définitivement
     supprimée que si ce pôle est son unique rattachement. */
  const removeFromPole = async (id: string) => {
    const task = tasks.find((t: any) => t.id === id);
    const links: string[] = taskPoles[id] || (task?.pole_id ? [task.pole_id] : []);
    const others = links.filter((pid: string) => pid !== pole.id);
    const shared = others.length > 0 || (!!task?.pole_id && task.pole_id !== pole.id);
    if (shared) {
      await (supabase as any).from("task_poles").delete().eq("task_id", id).eq("pole_id", pole.id);
      if (task?.pole_id === pole.id) {
        await supabase.from("tasks").update({ pole_id: others[0] || null }).eq("id", id);
      }
      toast.success(`Tâche retirée du pôle « ${pole.name} » — elle reste visible dans ses autres pôles.`);
    } else {
      await supabase.from("task_assignees").delete().eq("task_id", id);
      await (supabase as any).from("task_poles").delete().eq("task_id", id);
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) { toast.error(error.message); return; }
      toast.success("Tâche supprimée (elle n'était rattachée à aucun autre pôle)");
    }
    onChange();
  };

  const removeManyFromPole = async (ids: string[]) => {
    if (!ids.length) return;
    let detached = 0, deleted = 0;
    for (const id of ids) {
      const task = tasks.find((t: any) => t.id === id);
      const links: string[] = taskPoles[id] || (task?.pole_id ? [task.pole_id] : []);
      const others = links.filter((pid: string) => pid !== pole.id);
      const shared = others.length > 0 || (!!task?.pole_id && task.pole_id !== pole.id);
      if (shared) {
        await (supabase as any).from("task_poles").delete().eq("task_id", id).eq("pole_id", pole.id);
        if (task?.pole_id === pole.id) await supabase.from("tasks").update({ pole_id: others[0] || null }).eq("id", id);
        detached++;
      } else {
        await supabase.from("task_assignees").delete().eq("task_id", id);
        await (supabase as any).from("task_poles").delete().eq("task_id", id);
        await supabase.from("tasks").delete().eq("id", id);
        deleted++;
      }
    }
    toast.success([detached ? `${detached} retirée(s) du pôle` : "", deleted ? `${deleted} supprimée(s) définitivement` : ""].filter(Boolean).join(" · "));
    onChange();
  };

  const poleMembers = useMemo(() => {
    const inPole = members.filter((m: any) => m.pole_id === pole.id);
    return inPole.length ? inPole : members;
  }, [members, pole.id]);

  const savePole = async () => {
    setSaving(true);
    const { error } = await supabase.from("team_poles")
      .update({ mission, description, responsible_member_id: respId || null })
      .eq("id", pole.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Pôle mis à jour");
    onChange();
  };

  const counts = TASK_STATUSES.map(s => ({ ...s, n: tasks.filter((t: any) => t.status === s.id).length }));

  const addRow = async () => {
    const { error } = await supabase.from("tasks").insert({
      wedding_id: wedding.id, pole_id: pole.id, title: "Nouvelle tâche",
      category: pole.name, status: "todo", priority: "medium", progress: 0,
    });
    if (error) { toast.error(error.message); return; }
    onChange();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button onClick={onBack} className="flex items-center gap-2 text-sm text-foreground/60 hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> Tous les pôles
        </button>
        {canEdit ? <div className="flex gap-2">
          <button onClick={() => setImportOpen(true)} className="flex items-center gap-2 px-3 py-2 border border-border bg-card text-xs md:text-sm hover:bg-secondary">
            <Upload className="w-4 h-4 text-gold-dark" /> Importer un document
          </button>
          <button onClick={savePole} disabled={saving} className="flex items-center gap-2 px-3 py-2 bg-soft-black text-ivory text-xs md:text-sm disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Enregistrer
          </button>
        </div> : <span className="text-xs text-foreground/60 border border-border px-3 py-2">Lecture seule : ce pôle n'est pas le vôtre</span>}
      </div>

      {/* Fiche pôle */}
      <div className="bg-card border border-border p-5" style={{ borderTop: `3px solid ${pole.color}` }}>
        <h2 className="display text-2xl mb-4">{pole.name}</h2>
        <fieldset disabled={!canEdit} className="grid md:grid-cols-2 gap-4 disabled:opacity-80">
          <div>
            <label className="text-[10px] uppercase tracking-widest text-foreground/50">Mission principale</label>
            <input value={mission} onChange={e => setMission(e.target.value)} placeholder="Ex. Garantir le bon déroulé de la cérémonie"
              className="w-full mt-1 bg-background border border-border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-widest text-foreground/50">Responsable</label>
            <select value={respId} onChange={e => setRespId(e.target.value)} className="w-full mt-1 bg-background border border-border px-3 py-2 text-sm">
              <option value="">— Aucun —</option>
              {members.map((m: any) => <option key={m.id} value={m.id}>{fullName(m)}{m.role_label ? ` · ${m.role_label}` : ""}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="text-[10px] uppercase tracking-widest text-foreground/50">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3}
              placeholder="Périmètre, objectifs, points d'attention…"
              className="w-full mt-1 bg-background border border-border px-3 py-2 text-sm" />
          </div>
        </fieldset>
      </div>

      {/* Équipe du pôle : ajout direct, visible aussi dans Pôles & Équipe */}
      <PoleTeam wedding={wedding} pole={pole} members={members} canEdit={canEdit} onChange={onChange} />

      {/* Résumé statuts */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-card border border-border p-4">
          <div className="text-[10px] uppercase tracking-widest text-foreground/50">Total</div>
          <div className="display text-2xl mt-1">{tasks.length}</div>
        </div>
        {counts.map(c => (
          <div key={c.id} className="bg-card border border-border p-4">
            <div className="text-[10px] uppercase tracking-widest text-foreground/50">{c.label}</div>
            <div className="display text-2xl mt-1">{c.n}</div>
          </div>
        ))}
      </div>

      {/* Tableau des tâches */}
      <div className="bg-card border border-border">
        <div className="flex items-center justify-between gap-2 flex-wrap p-4 border-b border-border">
          <h3 className="display text-xl">Tâches du pôle</h3>
          <div className="flex items-center gap-2">
            <div className="flex border border-border">
              <button onClick={() => setView("table")} title="Vue tableau"
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors ${view === "table" ? "bg-soft-black text-ivory" : "bg-card hover:bg-secondary"}`}>
                <TableIcon className="w-3.5 h-3.5" /> Tableau
              </button>
              <button onClick={() => setView("kanban")} title="Vue kanban"
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors ${view === "kanban" ? "bg-soft-black text-ivory" : "bg-card hover:bg-secondary"}`}>
                <LayoutGrid className="w-3.5 h-3.5" /> Kanban
              </button>
            </div>
            {canEdit && <button onClick={addRow} className="text-xs px-3 py-1.5 bg-soft-black text-ivory flex items-center gap-1"><Plus className="w-3 h-3" /> Ligne</button>}
          </div>
        </div>
        {view === "kanban" ? (
          <div className="p-4">
            <TaskBoard
              tasks={tasks}
              poles={poles}
              members={members}
              taskAssignees={taskAssignees}
              onEdit={(t: any) => setEditTask(t)}
              onMove={moveTask}
              onDelete={removeFromPole}
              onDeleteMany={removeManyFromPole}
            />
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr className="bg-secondary/40 text-left text-[10px] uppercase tracking-widest text-foreground/60">
                <th className="p-3 w-[22%]">Tâche</th>
                <th className="p-3 w-[24%]">Description</th>
                <th className="p-3 w-[12%]">Deadline</th>
                <th className="p-3 w-[16%]">Attribué à</th>
                <th className="p-3 w-[12%]">Statut</th>
                <th className="p-3 w-[12%]">Commentaire</th>
                <th className="p-3 w-8" />
              </tr>
            </thead>
            <tbody>
              {tasks.length === 0 && (
                <tr><td colSpan={7} className="p-6 text-center text-foreground/50 text-sm">Aucune tâche. Ajoutez une ligne ou importez un document.</td></tr>
              )}
              {tasks.map((t: any) => (
                <TaskRow key={t.id} task={t} members={poleMembers} assignees={taskAssignees[t.id] || []} onChange={onChange} onRemove={removeFromPole} />
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>

      {editTask && (
        <TaskModal
          task={editTask}
          assignees={taskAssignees[editTask.id] || []}
          weddingId={wedding.id}
          poles={poles}
          members={members}
          onClose={() => setEditTask(null)}
          onSaved={() => { setEditTask(null); onChange(); }}
        />
      )}

      {importOpen && (
        <ImportTasksModal
          wedding={wedding}
          pole={pole}
          members={members}
          onClose={() => setImportOpen(false)}
          onDone={() => { setImportOpen(false); onChange(); }}
        />
      )}
    </div>
  );
}

/* ============================== POLE TEAM ============================== */
/* Team members of this pole. Added here = same team_members rows as « Pôles & Équipe ». */
function PoleTeam({ wedding, pole, members, canEdit, onChange }: any) {
  const team = members.filter((m: any) => m.pole_id === pole.id);
  const empty = { first_name: "", last_name: "", email: "", phone: "", role_label: "" };
  const [f, setF] = useState(empty);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.first_name.trim()) { toast.error("Prénom requis"); return; }
    setBusy(true);
    const { error } = await supabase.from("team_members").insert({
      wedding_id: wedding.id, pole_id: pole.id,
      first_name: f.first_name.trim(), last_name: f.last_name.trim() || null,
      email: f.email.trim() || null, phone: f.phone.trim() || null, role_label: f.role_label.trim() || null,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`${f.first_name.trim()} ajouté·e à l'équipe ${pole.name}`);
    setF(empty); setOpen(false); onChange();
  };

  const remove = async (m: any) => {
    if (!window.confirm(`Retirer ${fullName(m)} de l'équipe ? La personne est supprimée de Pôles & Équipe.`)) return;
    const { error } = await supabase.from("team_members").delete().eq("id", m.id);
    if (error) toast.error(error.message); else onChange();
  };

  const input = "bg-background border border-border px-3 py-2 text-sm";
  return (
    <div className="bg-card border border-border">
      <div className="flex items-center justify-between gap-2 flex-wrap p-4 border-b border-border">
        <h3 className="display text-xl flex items-center gap-2"><Users className="w-4 h-4 text-gold-dark" /> Équipe du pôle <span className="text-sm text-foreground/50">({team.length})</span></h3>
        {canEdit && !open && (
          <button onClick={() => setOpen(true)} className="text-xs px-3 py-1.5 bg-soft-black text-ivory flex items-center gap-1"><Plus className="w-3 h-3" /> Membre</button>
        )}
      </div>
      {open && (
        <form onSubmit={add} className="p-4 border-b border-border grid grid-cols-2 gap-3">
          <input aria-label="Prénom" required maxLength={80} placeholder="Prénom *" value={f.first_name} onChange={e => setF({ ...f, first_name: e.target.value })} className={input} />
          <input aria-label="Nom" maxLength={80} placeholder="Nom" value={f.last_name} onChange={e => setF({ ...f, last_name: e.target.value })} className={input} />
          <input aria-label="Email" type="email" maxLength={255} placeholder="Email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} className={input} />
          <input aria-label="Téléphone" maxLength={40} placeholder="Téléphone" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} className={input} />
          <input aria-label="Rôle" maxLength={80} placeholder="Rôle (ex. Placement des invités)" value={f.role_label} onChange={e => setF({ ...f, role_label: e.target.value })} className={`${input} col-span-2`} />
          <div className="col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => { setOpen(false); setF(empty); }} className="px-3 py-1.5 border border-border text-xs flex items-center gap-1"><X className="w-3 h-3" /> Annuler</button>
            <button type="submit" disabled={busy} className="px-3 py-1.5 bg-soft-black text-ivory text-xs flex items-center gap-1 disabled:opacity-50">
              {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Ajouter à l'équipe
            </button>
          </div>
        </form>
      )}
      {team.length === 0 ? (
        <p className="p-4 text-sm text-foreground/50">Aucun membre dans ce pôle pour l'instant.</p>
      ) : (
        <ul className="divide-y divide-border">
          {team.map((m: any) => (
            <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <div className="font-medium">{fullName(m)}{pole.responsible_member_id === m.id && <span className="ml-2 text-[10px] uppercase tracking-widest text-gold-dark">Responsable</span>}</div>
                <div className="text-xs text-foreground/60 truncate">{[m.role_label, m.email, m.phone].filter(Boolean).join(" · ") || "—"}</div>
              </div>
              {canEdit && (
                <button type="button" onClick={() => remove(m)} aria-label={`Retirer ${fullName(m)} de l'équipe`} className="text-foreground/50 hover:text-destructive shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ============================== TASK ROW ============================== */
function TaskRow({ task, members, assignees, onChange, onRemove }: any) {
  const [f, setF] = useState({
    title: task.title || "", description: task.description || "",
    due_date: task.due_date || "", comment: task.comment || "",
  });
  const [openAssign, setOpenAssign] = useState(false);
  const dirty = useRef(false);

  const set = (k: string, v: string) => { dirty.current = true; setF(p => ({ ...p, [k]: v })); };

  const commit = async () => {
    if (!dirty.current) return;
    dirty.current = false;
    const { error } = await supabase.from("tasks").update({
      title: f.title || "Sans titre", description: f.description || null,
      due_date: f.due_date || null, comment: f.comment || null,
    }).eq("id", task.id);
    if (error) toast.error(error.message);
    else onChange();
  };

  const setStatus = async (status: string) => {
    const { error } = await supabase.from("tasks").update({ status, progress: status === "done" ? 100 : task.progress }).eq("id", task.id);
    if (error) toast.error(error.message); else onChange();
  };

  const toggleAssignee = async (memberId: string) => {
    if (assignees.includes(memberId)) {
      await supabase.from("task_assignees").delete().eq("task_id", task.id).eq("member_id", memberId);
    } else {
      await supabase.from("task_assignees").insert({ task_id: task.id, member_id: memberId });
    }
    onChange();
  };

  const del = () => {
    if (!confirm("Retirer cette tâche de ce pôle ? Si elle n'est rattachée à aucun autre pôle, elle sera définitivement supprimée.")) return;
    onRemove(task.id);
  };

  const names = assignees.map((id: string) => fullName(members.find((m: any) => m.id === id))).filter(Boolean);

  return (
    <tr className="border-t border-border align-top">
      <td className="p-2">
        <input value={f.title} onChange={e => set("title", e.target.value)} onBlur={commit}
          className="w-full bg-transparent border border-transparent hover:border-border focus:border-border px-2 py-1.5 text-sm font-medium" />
      </td>
      <td className="p-2">
        <textarea value={f.description} onChange={e => set("description", e.target.value)} onBlur={commit} rows={2}
          className="w-full bg-transparent border border-transparent hover:border-border focus:border-border px-2 py-1.5 text-xs" />
      </td>
      <td className="p-2">
        <input type="date" value={f.due_date} onChange={e => { set("due_date", e.target.value); }} onBlur={commit}
          className="w-full bg-transparent border border-transparent hover:border-border focus:border-border px-2 py-1.5 text-xs" />
      </td>
      <td className="p-2 relative">
        <button onClick={() => setOpenAssign(o => !o)} className="w-full text-left border border-border px-2 py-1.5 text-xs hover:bg-secondary/50">
          {names.length ? names.join(", ") : <span className="text-foreground/40">Attribuer…</span>}
        </button>
        {openAssign && (
          <div className="absolute z-20 mt-1 w-56 max-h-56 overflow-y-auto bg-card border border-border shadow-soft p-2">
            <div className="flex items-center justify-between mb-1 px-1">
              <span className="text-[10px] uppercase tracking-widest text-foreground/50">Équipe</span>
              <button onClick={() => setOpenAssign(false)}><X className="w-3 h-3 text-foreground/50" /></button>
            </div>
            {members.length === 0 && <p className="text-xs text-foreground/50 px-1 py-2">Aucun membre. Ajoutez-en dans « Pôles & Équipe ».</p>}
            {members.map((m: any) => (
              <label key={m.id} className="flex items-center gap-2 text-xs px-1 py-1.5 hover:bg-secondary/50 cursor-pointer">
                <input type="checkbox" checked={assignees.includes(m.id)} onChange={() => toggleAssignee(m.id)} />
                {fullName(m)}
              </label>
            ))}
          </div>
        )}
      </td>
      <td className="p-2">
        <select value={task.status || "todo"} onChange={e => setStatus(e.target.value)}
          className="w-full bg-background border border-border px-2 py-1.5 text-xs">
          {TASK_STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </td>
      <td className="p-2">
        <textarea value={f.comment} onChange={e => set("comment", e.target.value)} onBlur={commit} rows={2} placeholder="Commentaire…"
          className="w-full bg-transparent border border-transparent hover:border-border focus:border-border px-2 py-1.5 text-xs" />
      </td>
      <td className="p-2">
        <button onClick={del} className="text-foreground/40 hover:text-destructive p-1"><Trash2 className="w-3.5 h-3.5" /></button>
      </td>
    </tr>
  );
}

/* ========================== IMPORT AI MODAL ========================== */
function ImportTasksModal({ wedding, pole, members, onClose, onDone }: any) {
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<any[] | null>(null);
  const [newPeople, setNewPeople] = useState<{ name: string; create: boolean }[]>([]);
  const [saving, setSaving] = useState(false);

  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
  const memberByName = useMemo(() => {
    const m: Record<string, string> = {};
    members.forEach((x: any) => { m[norm(fullName(x))] = x.id; m[norm(x.first_name || "")] = x.id; });
    return m;
  }, [members]);

  const handleFile = async (file: File) => {
    setBusy(true);
    try {
      const b64 = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result).split(",")[1] || "");
        r.onerror = rej;
        r.readAsDataURL(file);
      });
      const { data, error } = await supabase.functions.invoke("import-tasks-doc", {
        body: { fileBase64: b64, mime: file.type, filename: file.name, poleName: pole.name, memberNames: members.map((m: any) => fullName(m)) },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const detected = (data as any)?.tasks || [];
      if (!detected.length) { toast.error("Aucune tâche détectée dans ce document"); setBusy(false); return; }
      setRows(detected.map((t: any) => ({ ...t, keep: true })));
      const unknown = new Set<string>();
      detected.forEach((t: any) => (t.assignees || []).forEach((a: string) => { if (!memberByName[norm(a)]) unknown.add(a); }));
      setNewPeople([...unknown].map(name => ({ name, create: true })));
      toast.success(`${detected.length} tâche(s) détectée(s)`);
    } catch (e: any) {
      toast.error(e?.message || "Erreur d'analyse du document");
    } finally { setBusy(false); }
  };

  const confirmImport = async () => {
    if (!rows) return;
    setSaving(true);
    try {
      // 1. créer les nouvelles personnes validées
      const nameToId: Record<string, string> = { ...memberByName };
      const toCreate = newPeople.filter(p => p.create);
      if (toCreate.length) {
        const payload = toCreate.map(p => {
          const parts = p.name.split(" ");
          return {
            wedding_id: wedding.id, pole_id: pole.id,
            first_name: parts[0], last_name: parts.slice(1).join(" ") || null,
          };
        });
        const { data: created, error } = await supabase.from("team_members").insert(payload).select("id, first_name, last_name");
        if (error) throw error;
        (created || []).forEach((m: any) => { nameToId[norm(fullName(m))] = m.id; });
      }

      // 2. insérer les tâches
      const keep = rows.filter(r => r.keep);
      const inserts = keep.map(r => ({
        wedding_id: wedding.id, pole_id: pole.id, category: pole.name,
        title: r.title, description: r.description || null,
        due_date: r.due_date || null, status: r.status || "todo",
        priority: r.priority || "medium", comment: r.comment || null, progress: r.status === "done" ? 100 : 0,
      }));
      if (!inserts.length) { toast.error("Aucune tâche sélectionnée"); setSaving(false); return; }
      const { data: newTasks, error: tErr } = await supabase.from("tasks").insert(inserts).select("id, title");
      if (tErr) throw tErr;

      // 3. lier les responsables
      const links: any[] = [];
      keep.forEach((r, i) => {
        const tid = newTasks?.[i]?.id;
        if (!tid) return;
        (r.assignees || []).forEach((a: string) => {
          const mid = nameToId[norm(a)];
          if (mid) links.push({ task_id: tid, member_id: mid });
        });
      });
      if (links.length) await supabase.from("task_assignees").insert(links);

      toast.success(`${inserts.length} tâche(s) importée(s)`);
      onDone();
    } catch (e: any) {
      toast.error(e?.message || "Erreur import");
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-border sticky top-0 bg-card">
          <h3 className="display text-xl">Importer des tâches — {pole.name}</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-foreground/50" /></button>
        </div>

        <div className="p-5 space-y-5">
          {!rows && (
            <div className="border border-dashed border-border p-8 text-center">
              <FileText className="w-8 h-8 mx-auto mb-3 text-gold-dark" />
              <p className="text-sm text-foreground/70 mb-4">Importez un document Word ou PDF : l'IA identifie les tâches, les échéances et les personnes responsables.</p>
              <label className="inline-flex items-center gap-2 px-4 py-2 bg-soft-black text-ivory text-sm cursor-pointer">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {busy ? "Analyse en cours…" : "Choisir un fichier"}
                <input type="file" accept=".pdf,.doc,.docx,application/pdf" className="hidden" disabled={busy}
                  onChange={e => { const file = e.target.files?.[0]; if (file) handleFile(file); }} />
              </label>
            </div>
          )}

          {rows && (
            <>
              {newPeople.length > 0 && (
                <div className="border border-border p-4 bg-secondary/20">
                  <div className="flex items-center gap-2 mb-2"><Users className="w-4 h-4 text-gold-dark" /><span className="text-sm font-medium">Personnes non inscrites au projet</span></div>
                  <p className="text-xs text-foreground/60 mb-3">Elles seront ajoutées à l'équipe du pôle « {pole.name} » si vous validez.</p>
                  <div className="flex flex-wrap gap-2">
                    {newPeople.map((p, i) => (
                      <label key={p.name} className="flex items-center gap-2 text-xs border border-border px-2 py-1.5 bg-card cursor-pointer">
                        <input type="checkbox" checked={p.create}
                          onChange={e => setNewPeople(list => list.map((x, j) => j === i ? { ...x, create: e.target.checked } : x))} />
                        {p.name}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="overflow-x-auto border border-border">
                <table className="w-full text-xs min-w-[760px]">
                  <thead>
                    <tr className="bg-secondary/40 text-left uppercase tracking-widest text-[10px] text-foreground/60">
                      <th className="p-2 w-8" />
                      <th className="p-2">Tâche</th>
                      <th className="p-2">Description</th>
                      <th className="p-2">Deadline</th>
                      <th className="p-2">Attribué à</th>
                      <th className="p-2">Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i} className="border-t border-border align-top">
                        <td className="p-2"><input type="checkbox" checked={r.keep} onChange={e => setRows(l => l!.map((x, j) => j === i ? { ...x, keep: e.target.checked } : x))} /></td>
                        <td className="p-2"><input value={r.title} onChange={e => setRows(l => l!.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} className="w-full bg-background border border-border px-2 py-1" /></td>
                        <td className="p-2"><input value={r.description} onChange={e => setRows(l => l!.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} className="w-full bg-background border border-border px-2 py-1" /></td>
                        <td className="p-2"><input type="date" value={r.due_date} onChange={e => setRows(l => l!.map((x, j) => j === i ? { ...x, due_date: e.target.value } : x))} className="w-full bg-background border border-border px-2 py-1" /></td>
                        <td className="p-2 text-foreground/70">{(r.assignees || []).join(", ") || "—"}</td>
                        <td className="p-2">
                          <select value={r.status} onChange={e => setRows(l => l!.map((x, j) => j === i ? { ...x, status: e.target.value } : x))} className="w-full bg-background border border-border px-2 py-1">
                            {TASK_STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2">
                <button onClick={() => setRows(null)} className="px-4 py-2 border border-border text-sm">Recommencer</button>
                <button onClick={confirmImport} disabled={saving} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2 disabled:opacity-50">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Valider l'import
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

