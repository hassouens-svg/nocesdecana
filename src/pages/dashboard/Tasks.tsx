import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, X, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { addMonths, format, parseISO } from "date-fns";

const COLUMNS = [
  { id: "todo", label: "À faire" },
  { id: "in_progress", label: "En cours" },
  { id: "waiting", label: "En attente" },
  { id: "done", label: "Terminé" },
];

const CATEGORIES = ["Lieu", "Traiteur", "Fleurs", "Musique", "Photo & Vidéo", "Robe & Costume", "Alliance", "Transport", "Papeterie", "Décorations", "Voyage de noces", "Administratif", "Autre"];

const PRIORITY_COLORS: Record<string, string> = { high: "bg-red-100 text-red-800", medium: "bg-orange-100 text-orange-800", low: "bg-secondary text-foreground/70" };

export default function Tasks() {
  const { wedding } = useWedding();
  const [tasks, setTasks] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("tasks").select("*").eq("wedding_id", wedding.id).order("due_date");
    setTasks(data || []);
  };
  useEffect(() => { load(); }, [wedding]);

  const loadTemplate = async () => {
    if (!wedding?.wedding_date) { toast.error("Définissez d'abord la date du mariage dans Paramètres"); return; }
    const d = parseISO(wedding.wedding_date);
    const tpl = [
      [12, "Fixer le budget", "Administratif"], [12, "Réserver le lieu", "Lieu"], [12, "Choisir le traiteur", "Traiteur"],
      [9, "Réserver le photographe", "Photo & Vidéo"], [9, "Réserver les musiciens", "Musique"], [9, "Choisir la robe & le costume", "Robe & Costume"],
      [6, "Envoyer les faire-part", "Papeterie"], [6, "Liste invités finale", "Administratif"],
      [3, "Menu définitif", "Traiteur"], [3, "Plan de table", "Administratif"], [3, "Décorations", "Décorations"],
      [1, "Rappel RSVP", "Administratif"], [1, "Briefing prestataires", "Administratif"],
    ];
    const inserts = tpl.map(([m, title, cat]) => ({
      wedding_id: wedding.id as string,
      title: String(title),
      category: String(cat),
      status: "todo",
      priority: "medium",
      due_date: format(addMonths(d, -(m as number)), "yyyy-MM-dd"),
    }));
    await supabase.from("tasks").insert(inserts);
    toast.success("Checklist chargée"); load();
  };

  const move = async (id: string, status: string) => {
    await supabase.from("tasks").update({ status }).eq("id", id);
    load();
  };

  if (!wedding) return null;

  return (
    <DashboardLayout title="Tâches">
      <div className="flex justify-end gap-3 mb-6">
        <button onClick={loadTemplate} className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2"><Sparkles className="w-4 h-4 text-gold-dark" /> Charger la checklist type</button>
        <button onClick={() => { setEditing(null); setOpen(true); }} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Nouvelle tâche</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {COLUMNS.map(col => (
          <div key={col.id} className="bg-secondary/40 p-3 rounded">
            <div className="text-xs uppercase tracking-widest text-foreground/60 mb-3 px-2">{col.label} ({tasks.filter(t => t.status === col.id).length})</div>
            <div className="space-y-2">
              {tasks.filter(t => t.status === col.id).map(t => {
                const late = t.due_date && new Date(t.due_date) < new Date() && t.status !== "done";
                return (
                  <div key={t.id} onClick={() => { setEditing(t); setOpen(true); }} className={`bg-card p-3 cursor-pointer hover:shadow-soft border ${late ? "border-destructive" : "border-border"}`}>
                    <div className="font-medium text-sm">{t.title}</div>
                    <div className="flex items-center gap-2 mt-2">
                      {t.category && <span className="text-[10px] uppercase tracking-wider bg-gold/20 text-gold-dark px-2 py-0.5">{t.category}</span>}
                      {t.priority && <span className={`text-[10px] px-2 py-0.5 ${PRIORITY_COLORS[t.priority]}`}>{t.priority}</span>}
                    </div>
                    {t.due_date && <div className={`text-xs mt-2 ${late ? "text-destructive font-medium" : "text-foreground/60"}`}>📅 {format(parseISO(t.due_date), "d MMM")}</div>}
                    <div className="flex gap-1 mt-3">
                      {COLUMNS.filter(c => c.id !== t.status).map(c => (
                        <button key={c.id} onClick={(e) => { e.stopPropagation(); move(t.id, c.id); }} className="text-[10px] text-foreground/50 hover:text-foreground border border-border px-2 py-0.5">→ {c.label}</button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {open && <TaskModal task={editing} weddingId={wedding.id} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />}
    </DashboardLayout>
  );
}

function TaskModal({ task, weddingId, onClose, onSaved }: any) {
  const [f, setF] = useState({
    title: task?.title || "", description: task?.description || "", category: task?.category || "",
    priority: task?.priority || "medium", due_date: task?.due_date || "", status: task?.status || "todo", assigned_to: task?.assigned_to || "",
  });
  const save = async () => {
    if (!f.title) { toast.error("Titre requis"); return; }
    const payload: any = { ...f, due_date: f.due_date || null, wedding_id: weddingId };
    const res = task?.id ? await supabase.from("tasks").update(f).eq("id", task.id) : await supabase.from("tasks").insert(payload);
    if (res.error) toast.error(res.error.message); else onSaved();
  };
  const del = async () => { if (!task?.id) return; if (!confirm("Supprimer ?")) return; await supabase.from("tasks").delete().eq("id", task.id); onSaved(); };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="bg-background w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6"><h2 className="display text-2xl">{task?.id ? "Modifier" : "Nouvelle tâche"}</h2><button onClick={onClose}><X /></button></div>
        <div className="space-y-3">
          <input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="Titre" className="w-full bg-card border border-border py-2 px-3" />
          <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="Description" rows={3} className="w-full bg-card border border-border py-2 px-3" />
          <div className="grid grid-cols-2 gap-3">
            <select value={f.category} onChange={e => setF({ ...f, category: e.target.value })} className="bg-card border border-border py-2 px-3">
              <option value="">Catégorie</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={f.priority} onChange={e => setF({ ...f, priority: e.target.value })} className="bg-card border border-border py-2 px-3">
              <option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option>
            </select>
            <input type="date" value={f.due_date} onChange={e => setF({ ...f, due_date: e.target.value })} className="bg-card border border-border py-2 px-3" />
            <select value={f.status} onChange={e => setF({ ...f, status: e.target.value })} className="bg-card border border-border py-2 px-3">
              {COLUMNS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <input value={f.assigned_to} onChange={e => setF({ ...f, assigned_to: e.target.value })} placeholder="Assignée à" className="w-full bg-card border border-border py-2 px-3" />
          <div className="flex justify-between gap-3 pt-3">
            {task?.id && <button onClick={del} className="text-destructive text-sm">Supprimer</button>}
            <button onClick={save} className="ml-auto px-6 py-2 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button>
          </div>
        </div>
      </div>
    </div>
  );
}
