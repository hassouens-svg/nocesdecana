import { useEffect, useState } from "react";
import { CheckCircle2, Circle, Clock, AlertCircle, Calendar, Wallet, MessageSquare, Loader2, Save } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { splitTaskLines } from "@/lib/taskLines";

const STATUS_LABELS: Record<string, string> = {
  todo: "À faire", in_progress: "En cours", waiting: "En attente", done: "Terminé", late: "En retard",
};

/* Carte de tâche des espaces équipiers.
   Si le titre contient plusieurs missions (séparées par « · » ou des sauts de
   ligne), la première sert d'en-tête et les autres sont disposées en liste
   numérotée verticale — sans cases à cocher.
   Affiche aussi la ou les pastilles des pôles auxquels la tâche est rattachée,
   et permet à l'équipier d'écrire puis d'enregistrer un commentaire. */
export function TeamTaskCard({ task: t, accentColor, poleBadges = [], onUpdateProgress, onSaveComment }: {
  task: any;
  accentColor?: string | null;
  poleBadges?: Array<{ name: string; color?: string | null }>;
  onUpdateProgress: (taskId: string, progress: number) => void;
  onSaveComment?: (taskId: string, comment: string) => Promise<void> | void;
}) {
  const late = t.due_date && new Date(t.due_date) < new Date() && t.status !== "done";
  const lines = splitTaskLines(t.title);
  const hasSub = lines.length > 1;
  const headline = hasSub ? lines[0] : t.title;
  const subs = hasSub ? lines.slice(1) : [];
  const accent = accentColor || undefined;

  const [comment, setComment] = useState<string>(t.comment || "");
  const [savingComment, setSavingComment] = useState(false);
  const [open, setOpen] = useState<boolean>(!!t.comment);
  useEffect(() => { setComment(t.comment || ""); }, [t.comment]);

  const dirty = (comment || "") !== (t.comment || "");

  const save = async () => {
    if (!onSaveComment) return;
    setSavingComment(true);
    try { await onSaveComment(t.id, comment); } finally { setSavingComment(false); }
  };

  return (
    <div
      className={`bg-card border p-5 ${late ? "border-destructive" : "border-border"}`}
      style={accent ? { borderLeft: `4px solid ${accent}` } : undefined}
    >
      <div className="flex items-center gap-2">
        {t.status === "done" ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" /> :
          t.status === "in_progress" ? <Clock className="w-5 h-5 text-blue-600 shrink-0" /> :
          late ? <AlertCircle className="w-5 h-5 text-destructive shrink-0" /> :
          <Circle className="w-5 h-5 text-foreground/40 shrink-0" />}
        <h3 className="font-medium">{headline}</h3>
        {poleBadges.length > 0 && (
          <div className="ml-auto flex flex-wrap gap-1 justify-end">
            {poleBadges.map((p) => (
              <span
                key={p.name}
                className="text-[10px] px-2 py-0.5 rounded-full text-white whitespace-nowrap"
                style={{ background: p.color || "#8a8a8a" }}
                title={`Pôle ${p.name}`}
              >
                {p.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {subs.length > 0 && (
        <ul className="mt-3 bg-secondary/40 rounded p-3 space-y-2">
          {subs.map((s, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/80">
              <span
                className="shrink-0 w-5 h-5 rounded-full text-[10px] font-medium flex items-center justify-center text-white bg-gold-dark mt-0.5"
                style={accent ? { background: accent } : undefined}
              >{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ul>
      )}

      {t.description && <p className="text-sm text-foreground/70 mt-2 whitespace-pre-line">{t.description}</p>}

      <div className="flex flex-wrap gap-3 mt-3 text-xs text-foreground/60">
        <span className="px-2 py-0.5 bg-secondary rounded-full">{STATUS_LABELS[t.status] || t.status}</span>
        {t.due_date && <span className={`flex items-center gap-1 ${late ? "text-destructive font-medium" : ""}`}><Calendar className="w-3 h-3" />{format(parseISO(t.due_date), "d MMM yyyy", { locale: fr })}{t.due_time ? ` · ${t.due_time.slice(0, 5)}` : ""}</span>}
        {Number(t.estimated_cost) > 0 && <span className="flex items-center gap-1"><Wallet className="w-3 h-3" />{Number(t.estimated_cost).toLocaleString("fr-FR")} €</span>}
      </div>

      <div className="mt-4">
        <div className="flex justify-between text-xs text-foreground/60 mb-1.5">
          <span>Avancement</span><span className="font-medium">{t.progress || 0}%</span>
        </div>
        <input type="range" min={0} max={100} step={5} value={t.progress || 0}
          onChange={(e) => onUpdateProgress(t.id, Number(e.target.value))}
          className="w-full" />
        <div className="flex gap-2 mt-2 flex-wrap">
          <button onClick={() => onUpdateProgress(t.id, 0)} className="text-xs border border-border px-3 py-1 hover:bg-secondary">À faire</button>
          <button onClick={() => onUpdateProgress(t.id, 50)} className="text-xs border border-border px-3 py-1 hover:bg-secondary">À mi-chemin</button>
          <button onClick={() => onUpdateProgress(t.id, 100)} className="text-xs border border-border px-3 py-1 hover:bg-secondary bg-emerald-50 text-emerald-700">Terminé</button>
        </div>
      </div>

      {onSaveComment && (
        <div className="mt-4 border-t border-border pt-3">
          {!open ? (
            <button onClick={() => setOpen(true)} className="text-xs flex items-center gap-1.5 text-foreground/60 hover:text-foreground">
              <MessageSquare className="w-3.5 h-3.5" /> Ajouter un commentaire
            </button>
          ) : (
            <>
              <div className="text-[11px] uppercase tracking-widest text-foreground/50 flex items-center gap-1.5">
                <MessageSquare className="w-3 h-3" /> Mon commentaire
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                placeholder="Avancement, blocages, informations utiles…"
                className="w-full mt-1.5 px-3 py-2 border border-border bg-background text-sm resize-y"
              />
              <div className="flex items-center gap-2 mt-2">
                <button
                  onClick={save}
                  disabled={savingComment || !dirty}
                  className="text-xs flex items-center gap-1.5 px-3 py-1.5 bg-soft-black text-ivory disabled:opacity-50"
                >
                  {savingComment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Enregistrer
                </button>
                {!dirty && !savingComment && (t.comment ? <span className="text-[11px] text-foreground/50">Commentaire enregistré</span> : null)}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
