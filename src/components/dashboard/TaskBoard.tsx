import { useState } from "react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { Trash2, CheckSquare } from "lucide-react";
import { BOARD_STATUSES, PRIORITY_COLORS } from "./taskConstants";

/* ------------------------------ KANBAN BOARD ------------------------------ */
/* Board des tâches avec sélection multiple (suppression en masse). */
export function TaskBoard({ tasks, poles, members, taskAssignees, onEdit, onMove, onDelete, onDeleteMany }: any) {
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const allIds = tasks.map((t: any) => t.id);
  const allSelected = allIds.length > 0 && allIds.every((id: string) => selected.includes(id));
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const exitSelect = () => { setSelectMode(false); setSelected([]); };

  const bulkDelete = () => {
    if (!selected.length) return;
    if (!confirm(`Supprimer définitivement ${selected.length} tâche${selected.length > 1 ? "s" : ""} ?`)) return;
    const ids = [...selected];
    exitSelect();
    if (onDeleteMany) onDeleteMany(ids);
    else ids.forEach((id: string) => onDelete(id));
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
        <button
          onClick={() => (selectMode ? exitSelect() : setSelectMode(true))}
          className={`flex items-center gap-2 px-3 py-1.5 text-xs border transition-colors ${selectMode ? "bg-soft-black text-ivory border-soft-black" : "border-border bg-card hover:bg-secondary"}`}
        >
          <CheckSquare className="w-3.5 h-3.5" /> {selectMode ? "Annuler la sélection" : "Sélectionner"}
        </button>
        {selectMode && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-foreground/60">{selected.length} sélectionnée{selected.length > 1 ? "s" : ""}</span>
            <button onClick={() => setSelected(allSelected ? [] : allIds)} className="text-xs px-3 py-1.5 border border-border bg-card hover:bg-secondary">
              {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
            </button>
            <button
              onClick={bulkDelete}
              disabled={!selected.length}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-destructive text-destructive-foreground disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" /> Supprimer
            </button>
          </div>
        )}
      </div>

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
                const isSelected = selected.includes(t.id);
                return (
                  <div
                    key={t.id}
                    onClick={() => (selectMode ? toggle(t.id) : onEdit(t))}
                    className={`relative bg-card p-3 cursor-pointer hover:shadow-soft border ${selectMode && isSelected ? "ring-2 ring-gold-dark border-gold-dark" : late ? "border-destructive" : "border-border"}`}
                    style={pole ? { borderLeft: `4px solid ${pole.color}` } : undefined}
                  >
                    {selectMode && (
                      <div className="absolute top-2.5 left-2.5 z-10" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggle(t.id)}
                          className="w-4 h-4 accent-gold-dark cursor-pointer"
                          aria-label="Sélectionner cette tâche"
                        />
                      </div>
                    )}
                    <div className={selectMode ? "pl-6" : ""}>
                      <div className="flex justify-between items-start gap-2">
                        <div className="font-medium text-sm">{t.title}</div>
                        {!selectMode && (
                          <button
                            onClick={(e) => { e.stopPropagation(); if (confirm("Supprimer cette tâche ?")) onDelete(t.id); }}
                            className="shrink-0 text-foreground/40 hover:text-destructive p-0.5 -mr-1 -mt-1"
                            aria-label="Supprimer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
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
                      {!selectMode && (
                        <div className="flex flex-wrap gap-1 mt-3">
                          {BOARD_STATUSES.filter(c => c.id !== t.status).map(c => (
                            <button key={c.id} onClick={(e) => { e.stopPropagation(); onMove(t.id, c.id); }} className="text-[10px] text-foreground/50 hover:text-foreground border border-border px-2 py-0.5">→ {c.label}</button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
