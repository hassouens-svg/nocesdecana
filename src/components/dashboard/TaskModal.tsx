import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Trash2, Wallet, X } from "lucide-react";
import { STATUSES } from "./taskConstants";

export function Modal({ title, onClose, children, wide }: any) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className={`bg-background w-full ${wide ? "max-w-2xl" : "max-w-lg"} p-6 max-h-[90vh] overflow-y-auto space-y-3`} onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-2"><h2 className="display text-2xl">{title}</h2><button onClick={onClose}><X /></button></div>
        {children}
      </div>
    </div>
  );
}

export function TaskModal({ task, assignees, weddingId, poles, members, onClose, onSaved }: any) {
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
          actual_amount: payload.deposit_paid, paid_amount: payload.deposit_paid,
          payment_status: payload.deposit_paid >= payload.estimated_cost ? "paid" : (payload.deposit_paid > 0 ? "deposit" : "none"),
        }).eq("id", task.budget_item_id);
      } else {
        const ins = await supabase.from("budget_items").insert({
          wedding_id: weddingId, category: cat, vendor_name: payload.title,
          estimated_amount: payload.estimated_cost, actual_amount: payload.deposit_paid, paid_amount: payload.deposit_paid,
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
                  <input type="time" value={f.start_time} onChange={e => setF({ ...f, start_time: e.target.value })} className="w-full mt-1 bg-card border border-border py-2 px-3" />
                </label>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-foreground/60 block">Échéance
                  <input type="date" value={f.due_date} onChange={e => setF({ ...f, due_date: e.target.value })} className="w-full mt-1 bg-card border border-border py-2 px-3" />
                </label>
                <label className="text-xs text-foreground/60 block">Heure échéance
                  <input type="time" value={f.due_time} onChange={e => setF({ ...f, due_time: e.target.value })} className="w-full mt-1 bg-card border border-border py-2 px-3" />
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
