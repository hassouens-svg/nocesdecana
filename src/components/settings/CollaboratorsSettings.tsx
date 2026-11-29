import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Trash2, UserPlus, Users, Eye, EyeOff, Pencil, Check, X } from "lucide-react";
import { accessLabel, collaboratorName, type CollaboratorScope } from "@/lib/collaborators";

type Collab = { id: string; first_name: string; last_name: string; email: string; created_at: string; pole_ids: string[] | null; scope: CollaboratorScope | null };
type Pole = { id: string; name: string; color: string };

/** Pole choice + rights, shared by the creation form and the edit row. */
function PoleRights({ poles, poleIds, scope, onChange }: {
  poles: Pole[]; poleIds: string[]; scope: CollaboratorScope;
  onChange: (v: { poleIds: string[]; scope: CollaboratorScope }) => void;
}) {
  const toggle = (id: string) => {
    const next = poleIds.includes(id) ? poleIds.filter((p) => p !== id) : [...poleIds, id];
    onChange({ poleIds: next, scope: next.length ? scope : "all" });
  };
  return (
    <div className="space-y-3">
      <div>
        <div className="text-[10px] uppercase tracking-widest text-foreground/50 mb-1.5">Pôle(s) de cette personne (facultatif)</div>
        {poles.length === 0 ? (
          <p className="text-xs text-foreground/60">Aucun pôle pour l'instant. Créez vos pôles dans Tâches › Pôles & Équipe pour pouvoir en attribuer.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {poles.map((p) => {
              const on = poleIds.includes(p.id);
              return (
                <button key={p.id} type="button" onClick={() => toggle(p.id)} aria-pressed={on}
                  className={`px-3 py-1.5 text-xs border flex items-center gap-1.5 ${on ? "border-soft-black bg-soft-black text-ivory" : "border-border bg-card hover:bg-secondary"}`}>
                  <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />{p.name}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {poleIds.length > 0 && (
        <div role="radiogroup" aria-label="Droits" className="grid sm:grid-cols-2 gap-2">
          {([
            ["poles", "Modifie seulement ses pôles", "Voit tout le mariage ; gère les tâches, son équipe, ses réunions et la fiche de ses pôles."],
            ["all", "Modifie tout", "Voit et modifie tout le mariage, comme vous."],
          ] as const).map(([v, title, text]) => (
            <button key={v} type="button" role="radio" aria-checked={scope === v} onClick={() => onChange({ poleIds, scope: v })}
              className={`text-left p-3 border text-xs ${scope === v ? "border-gold-dark ring-1 ring-gold-dark bg-background" : "border-border bg-card hover:bg-secondary"}`}>
              <div className="font-medium text-sm">{title}</div>
              <div className="text-foreground/60 mt-0.5">{text}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Organisation accesses (email + password) the couple gives, optionally for one or several poles. */
export function CollaboratorsSettings({ wedding, isOwner }: { wedding: any; isOwner: boolean }) {
  const [list, setList] = useState<Collab[]>([]);
  const [poles, setPoles] = useState<Pole[]>([]);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [rights, setRights] = useState<{ poleIds: string[]; scope: CollaboratorScope }>({ poleIds: [], scope: "poles" });
  const [showPwd, setShowPwd] = useState(false);
  const [sending, setSending] = useState(false);
  const [editing, setEditing] = useState<{ id: string; poleIds: string[]; scope: CollaboratorScope } | null>(null);

  const load = async () => {
    const [c, p] = await Promise.all([
      (supabase as any).from("wedding_collaborators").select("id, first_name, last_name, email, created_at, pole_ids, scope")
        .eq("wedding_id", wedding.id).order("created_at"),
      supabase.from("team_poles").select("id, name, color").eq("wedding_id", wedding.id).order("position"),
    ]);
    setList(c.data || []);
    setPoles((p.data as Pole[]) || []);
  };
  useEffect(() => { load(); }, [wedding.id]);

  const poleNames = (ids: string[] | null) => (ids || []).map((id) => poles.find((p) => p.id === id)?.name).filter(Boolean) as string[];

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) return toast.error("Le mot de passe doit faire au moins 8 caractères.");
    setSending(true);
    try {
      const scope = rights.poleIds.length ? rights.scope : "all";
      const { data, error } = await supabase.functions.invoke("invite-collaborator", {
        body: { weddingId: wedding.id, ...form, poleIds: rights.poleIds, scope, loginUrl: `${window.location.origin}/connexion` },
      });
      const msg = (data as any)?.error || (error ? await (error as any).context?.json?.().then((j: any) => j?.error).catch(() => null) : null);
      if (error || (data as any)?.error) { toast.error(msg || "Impossible de créer l'accès."); return; }
      toast.success((data as any).emailSent
        ? `Accès créé : ${form.firstName} a reçu un mail avec ses accès${rights.poleIds.length ? " et le lien vers son pôle" : ""}.`
        : `Accès créé, mais le mail n'a pas pu partir. Transmettez vous-même ses accès à ${form.firstName}.`);
      setForm({ firstName: "", lastName: "", email: "", password: "" });
      setRights({ poleIds: [], scope: "poles" });
      load();
    } finally { setSending(false); }
  };

  const saveEdit = async () => {
    if (!editing) return;
    const scope = editing.poleIds.length ? editing.scope : "all";
    const { error } = await (supabase as any).from("wedding_collaborators").update({ pole_ids: editing.poleIds, scope }).eq("id", editing.id);
    if (error) { toast.error("Impossible d'enregistrer ces droits."); return; }
    toast.success("Droits mis à jour");
    setEditing(null);
    load();
  };

  const remove = async (c: Collab) => {
    if (!window.confirm(`Retirer l'accès de ${collaboratorName(c)} ? Cette personne ne verra plus votre mariage.`)) return;
    const { error } = await (supabase as any).from("wedding_collaborators").delete().eq("id", c.id);
    if (error) toast.error("Impossible de retirer cet accès."); else { toast.success("Accès retiré"); load(); }
  };

  const input = "w-full bg-card border border-border py-2 px-3 text-sm";
  return (
    <div className="mt-6 border border-border bg-card p-5 md:p-6 space-y-4">
      <div className="text-xs uppercase tracking-widest text-foreground/60 flex items-center gap-2">
        <Users className="w-3.5 h-3.5" /> Accès à l'organisation ({list.length})
      </div>
      <p className="text-sm text-foreground/70">
        Donnez un accès aux personnes qui vous aident (témoins, famille, responsables de pôle…), autant que vous voulez.
        Vous pouvez rattacher un accès à un ou plusieurs pôles : la personne reçoit un mail qui le précise, avec un lien direct vers son pôle.
        Elle voit tout le mariage, et vous choisissez si elle modifie tout ou seulement ses pôles. Son nom apparaît dans les dernières activités.
      </p>

      {list.length > 0 && (
        <ul className="divide-y divide-border border border-border">
          {list.map((c) => (
            <li key={c.id} className="p-3 text-sm space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium">{collaboratorName(c)}</div>
                  <div className="text-xs text-foreground/60 truncate">{c.email}</div>
                  <div className="text-xs text-gold-dark mt-0.5">{accessLabel(c, poleNames(c.pole_ids))}</div>
                </div>
                {isOwner && editing?.id !== c.id && (
                  <div className="flex items-center gap-3 shrink-0">
                    <button type="button" onClick={() => setEditing({ id: c.id, poleIds: c.pole_ids || [], scope: (c.scope as CollaboratorScope) || "all" })}
                      aria-label={`Modifier les pôles et droits de ${collaboratorName(c)}`} className="text-foreground/50 hover:text-foreground">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => remove(c)} aria-label={`Retirer l'accès de ${collaboratorName(c)}`} className="text-foreground/50 hover:text-destructive">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
              {editing?.id === c.id && (
                <div className="border border-border bg-background p-3 space-y-3">
                  <PoleRights poles={poles} poleIds={editing.poleIds} scope={editing.scope} onChange={(v) => setEditing({ ...editing, ...v })} />
                  <div className="flex gap-2 justify-end">
                    <button type="button" onClick={() => setEditing(null)} className="px-3 py-1.5 border border-border text-xs flex items-center gap-1"><X className="w-3 h-3" /> Annuler</button>
                    <button type="button" onClick={saveEdit} className="px-3 py-1.5 bg-soft-black text-ivory text-xs flex items-center gap-1"><Check className="w-3 h-3" /> Enregistrer</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {!isOwner ? (
        <p className="text-xs text-foreground/60">Seul le compte des mariés peut ajouter ou retirer des accès.</p>
      ) : (
        <form onSubmit={invite} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input aria-label="Prénom" required maxLength={80} placeholder="Prénom" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className={input} />
            <input aria-label="Nom" required maxLength={80} placeholder="Nom" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className={input} />
          </div>
          <input aria-label="Email" type="email" required maxLength={255} placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={input} />
          <div className="relative">
            <input aria-label="Mot de passe" type={showPwd ? "text" : "password"} required minLength={8} maxLength={72} placeholder="Mot de passe (8 caractères minimum)"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={`${input} pr-10`} />
            <button type="button" onClick={() => setShowPwd(!showPwd)} aria-label={showPwd ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-foreground/50 hover:text-foreground">
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <PoleRights poles={poles} poleIds={rights.poleIds} scope={rights.scope} onChange={setRights} />
          <button type="submit" disabled={sending} className="px-5 py-2.5 bg-soft-black text-ivory text-xs uppercase tracking-widest flex items-center gap-2 disabled:opacity-50">
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />} Créer l'accès et envoyer le mail
          </button>
        </form>
      )}
    </div>
  );
}
