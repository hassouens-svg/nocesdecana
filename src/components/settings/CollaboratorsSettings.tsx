import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Trash2, UserPlus, Users, Eye, EyeOff } from "lucide-react";
import { MAX_COLLABORATORS, canAddCollaborator, collaboratorName } from "@/lib/collaborators";

type Collab = { id: string; first_name: string; last_name: string; email: string; created_at: string };

/** Organisation accesses (email + password) the couple gives to up to 3 people. */
export function CollaboratorsSettings({ wedding, isOwner }: { wedding: any; isOwner: boolean }) {
  const [list, setList] = useState<Collab[]>([]);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [sending, setSending] = useState(false);

  const load = async () => {
    const { data } = await (supabase as any).from("wedding_collaborators").select("id, first_name, last_name, email, created_at")
      .eq("wedding_id", wedding.id).order("created_at");
    setList(data || []);
  };
  useEffect(() => { load(); }, [wedding.id]);

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAddCollaborator(list.length)) return toast.error(`${MAX_COLLABORATORS} accès maximum.`);
    if (form.password.length < 8) return toast.error("Le mot de passe doit faire au moins 8 caractères.");
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke("invite-collaborator", {
        body: { weddingId: wedding.id, ...form, loginUrl: `${window.location.origin}/connexion` },
      });
      const msg = (data as any)?.error || (error ? await (error as any).context?.json?.().then((j: any) => j?.error).catch(() => null) : null);
      if (error || (data as any)?.error) { toast.error(msg || "Impossible de créer l'accès."); return; }
      toast.success((data as any).emailSent
        ? `Accès créé : ${form.firstName} a reçu un mail avec ses accès.`
        : `Accès créé, mais le mail n'a pas pu partir. Transmettez vous-même ses accès à ${form.firstName}.`);
      setForm({ firstName: "", lastName: "", email: "", password: "" });
      load();
    } finally { setSending(false); }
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
        <Users className="w-3.5 h-3.5" /> Accès à l'organisation ({list.length}/{MAX_COLLABORATORS})
      </div>
      <p className="text-sm text-foreground/70">
        Donnez un accès à {MAX_COLLABORATORS} personnes maximum (témoins, famille…). Elles voient et peuvent tout faire sur votre mariage, comme vous.
        Elles reçoivent un mail avec leurs accès, et leur nom apparaît dans les dernières activités.
      </p>

      {list.length > 0 && (
        <ul className="divide-y divide-border border border-border">
          {list.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <div className="min-w-0">
                <div className="font-medium">{collaboratorName(c)}</div>
                <div className="text-xs text-foreground/60 truncate">{c.email}</div>
              </div>
              {isOwner && (
                <button type="button" onClick={() => remove(c)} aria-label={`Retirer l'accès de ${collaboratorName(c)}`} className="text-foreground/50 hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!isOwner ? (
        <p className="text-xs text-foreground/60">Seul le compte des mariés peut ajouter ou retirer des accès.</p>
      ) : canAddCollaborator(list.length) ? (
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
          <button type="submit" disabled={sending} className="px-5 py-2.5 bg-soft-black text-ivory text-xs uppercase tracking-widest flex items-center gap-2 disabled:opacity-50">
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />} Créer l'accès et envoyer le mail
          </button>
        </form>
      ) : (
        <p className="text-xs text-foreground/60">Vous avez atteint les {MAX_COLLABORATORS} accès. Retirez-en un pour en ajouter un autre.</p>
      )}
    </div>
  );
}
