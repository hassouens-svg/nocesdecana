import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { X, Upload, Loader2, Trash2, Plus, Save, CheckCircle2, FileText, AlertTriangle } from "lucide-react";


type ImportedTable = {
  name: string;
  capacity: number;
  shape: string;
  group_name: string;
  notes: string;
  guests: string[];
};

type Props = {
  weddingId: string;
  onClose: () => void;
  onImported: () => void;
};

const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Import IA d'un plan de table existant (PDF / Word / Excel).
 * Analyse → fenêtre d'édition → enregistrement (plan réel) ou brouillon repris plus tard.
 */
export default function SeatingImportModal({ weddingId, onClose, onImported }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filename, setFilename] = useState("");
  const [draftId, setDraftId] = useState<string | null>(null);
  const [items, setItems] = useState<ImportedTable[] | null>(null);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [guestKeys, setGuestKeys] = useState<Set<string> | null>(null);

  const loadDrafts = async () => {
    const { data } = await (supabase as any)
      .from("seating_import_drafts")
      .select("*")
      .eq("wedding_id", weddingId)
      .order("updated_at", { ascending: false });
    setDrafts(data || []);
  };
  const loadGuestKeys = async () => {
    const { data } = await supabase.from("guests").select("first_name, last_name").eq("wedding_id", weddingId);
    const set = new Set<string>();
    (data || []).forEach(g => {
      const f = norm(g.first_name || "");
      const l = norm(g.last_name || "");
      set.add(f + l);
      set.add(l + f);
    });
    setGuestKeys(set);
  };
  useEffect(() => { loadDrafts(); loadGuestKeys(); }, [weddingId]);

  // Vérification : tous les noms du plan importé figurent-ils dans la liste d'invités ?
  const check = useMemo(() => {
    if (!items || !guestKeys) return null;
    const all: string[] = [];
    const missing: { table: string; name: string }[] = [];
    items.forEach(t => {
      t.guests.forEach(g => {
        const clean = g.trim();
        if (!clean) return;
        all.push(clean);
        if (!guestKeys.has(norm(clean))) missing.push({ table: t.name, name: clean });
      });
    });
    return { total: all.length, missing };
  }, [items, guestKeys]);


  const analyse = async (file: File) => {
    if (file.size > 15 * 1024 * 1024) { toast.error("Fichier trop volumineux (15 Mo max)"); return; }
    setLoading(true);
    setFilename(file.name);
    try {
      const buf = await file.arrayBuffer();
      let bin = "";
      const bytes = new Uint8Array(buf);
      for (let i = 0; i < bytes.length; i += 8192) {
        bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
      }
      const { data, error } = await supabase.functions.invoke("import-seating-doc", {
        body: { fileBase64: btoa(bin), mime: file.type, filename: file.name },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const tables: ImportedTable[] = (data as any)?.tables || [];
      if (!tables.length) { toast.error("Aucune table détectée dans ce document"); return; }
      setItems(tables);
      setDraftId(null);
      toast.success(`${tables.length} table(s) détectée(s)`);
    } catch (e: any) {
      toast.error(e?.message || "Analyse impossible");
    } finally {
      setLoading(false);
    }
  };

  const patch = (i: number, p: Partial<ImportedTable>) =>
    setItems(prev => prev!.map((t, idx) => (idx === i ? { ...t, ...p } : t)));

  const saveDraft = async () => {
    if (!items) return;
    setSaving(true);
    if (draftId) {
      await (supabase as any).from("seating_import_drafts").update({ payload: { tables: items }, filename }).eq("id", draftId);
    } else {
      const { data } = await (supabase as any)
        .from("seating_import_drafts")
        .insert({ wedding_id: weddingId, filename, payload: { tables: items } })
        .select("id").maybeSingle();
      if (data?.id) setDraftId(data.id);
    }
    setSaving(false);
    toast.success("Brouillon enregistré — tu pourras le reprendre plus tard");
    loadDrafts();
  };

  const openDraft = (d: any) => {
    setItems(d.payload?.tables || []);
    setFilename(d.filename || "");
    setDraftId(d.id);
  };

  const deleteDraft = async (id: string) => {
    await (supabase as any).from("seating_import_drafts").delete().eq("id", id);
    if (draftId === id) { setDraftId(null); }
    loadDrafts();
  };

  const applyPlan = async () => {
    if (!items?.length) return;
    setSaving(true);
    try {
      const { data: existing } = await supabase.from("guests").select("id, first_name, last_name").eq("wedding_id", weddingId);
      const byName = new Map((existing || []).map(g => [norm(`${g.first_name || ""}${g.last_name || ""}`), g.id]));
      const { data: currentTables } = await supabase.from("plan_tables").select("id, name").eq("wedding_id", weddingId);
      const tableByName = new Map((currentTables || []).map(t => [norm(t.name || ""), t.id]));

      const palette = ["#C9A96E", "#7C9A92", "#B56576", "#6D6875", "#4A7C9E", "#D08C60", "#5F8D4E", "#9A8C98"];
      const groupColor = new Map<string, string>();
      let gi = 0;

      for (let i = 0; i < items.length; i++) {
        const t = items[i];
        const group = t.group_name?.trim() || null;
        if (group && !groupColor.has(group)) groupColor.set(group, palette[gi++ % palette.length]);

        let tableId = tableByName.get(norm(t.name));
        const payload: any = {
          wedding_id: weddingId,
          name: t.name,
          capacity: t.capacity || 8,
          chair_count: t.capacity || 8,
          shape: t.shape === "rect" ? "rect" : "round",
          group_name: group,
          group_color: group ? groupColor.get(group) : null,
          notes: t.notes?.trim() || null,
          position_x: 60 + (i % 6) * 200,
          position_y: 60 + Math.floor(i / 6) * 170,
          rotation: 0,
        };
        if (tableId) {
          await supabase.from("plan_tables").update(payload).eq("id", tableId);
        } else {
          const { data: ins } = await supabase.from("plan_tables").insert(payload).select("id").maybeSingle();
          tableId = ins?.id;
        }
        if (!tableId) continue;

        for (const full of t.guests) {
          const clean = full.trim();
          if (!clean) continue;
          const key = norm(clean);
          let gid = byName.get(key);
          if (!gid) {
            const parts = clean.split(/\s+/);
            const first = parts.shift() || clean;
            const last = parts.join(" ") || null;
            const { data: ng } = await supabase.from("guests").insert({
              wedding_id: weddingId, first_name: first, last_name: last, table_id: tableId,
            } as any).select("id").maybeSingle();
            if (ng?.id) byName.set(key, ng.id);
            continue;
          }
          await supabase.from("guests").update({ table_id: tableId }).eq("id", gid);
        }
      }

      if (draftId) await (supabase as any).from("seating_import_drafts").delete().eq("id", draftId);
      toast.success("Plan de table importé");
      onImported();
      onClose();
    } catch (e: any) {
      toast.error(e?.message || "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-start md:items-center justify-center p-3 overflow-y-auto">
      <div className="bg-card border border-border w-full max-w-4xl my-6">
        <div className="flex items-center justify-between p-4 border-b border-border sticky top-0 bg-card">
          <div>
            <div className="font-serif text-lg">Importer un plan de table</div>
            <div className="text-xs text-foreground/60">Excel, PDF ou Word — l'IA reconnaît tables, catégories et commentaires</div>
          </div>
          <button onClick={onClose} className="p-2"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-4 space-y-4">
          {!items && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) analyse(f); e.currentTarget.value = ""; }}
              />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={loading}
                className="w-full border-2 border-dashed border-gold-dark/40 py-10 flex flex-col items-center gap-2 hover:bg-gold-soft/10"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin text-gold-dark" /> : <Upload className="w-6 h-6 text-gold-dark" />}
                <span className="text-sm">{loading ? "Analyse du document en cours…" : "Choisir un fichier Excel, PDF ou Word"}</span>
                <span className="text-xs text-foreground/50">15 Mo maximum</span>
              </button>

              {drafts.length > 0 && (
                <div>
                  <div className="text-xs uppercase tracking-wider text-foreground/50 mb-2">Brouillons enregistrés</div>
                  <div className="space-y-2">
                    {drafts.map(d => (
                      <div key={d.id} className="flex items-center gap-2 border border-border p-2">
                        <FileText className="w-4 h-4 text-gold-dark shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm truncate">{d.filename || "Brouillon"}</div>
                          <div className="text-[11px] text-foreground/50">
                            {(d.payload?.tables?.length || 0)} table(s) · {new Date(d.updated_at).toLocaleString("fr-FR")}
                          </div>
                        </div>
                        <button onClick={() => openDraft(d)} className="text-xs px-3 py-1.5 border border-gold-dark text-gold-dark">Reprendre</button>
                        <button onClick={() => deleteDraft(d.id)} className="p-1.5 text-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {items && (
            <>
              <div className="text-xs text-foreground/60">
                {filename} — {items.length} table(s). Modifie tout ce que tu veux avant d'enregistrer.
              </div>

              {check && (
                check.missing.length === 0 ? (
                  <div className="flex items-start gap-2 border border-green-600/40 bg-green-600/10 p-3">
                    <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
                    <div className="text-sm">
                      <div className="font-medium text-green-700">Tout est bon</div>
                      <div className="text-xs text-foreground/70">
                        Les {check.total} personne(s) du plan figurent déjà dans ta liste d'invités.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 border border-amber-500/50 bg-amber-500/10 p-3">
                    <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                    <div className="text-sm min-w-0">
                      <div className="font-medium text-amber-700">
                        {check.missing.length} personne(s) sur {check.total} ne sont pas dans la liste d'invités
                      </div>
                      <div className="text-xs text-foreground/70 mt-1">
                        Elles seront créées automatiquement dans la liste d'invités si tu crées le plan. Corrige l'orthographe ci-dessous si c'est un doublon.
                      </div>
                      <ul className="text-xs text-foreground/80 mt-2 space-y-0.5 max-h-32 overflow-y-auto">
                        {check.missing.map((m, k) => (
                          <li key={k}>• <span className="font-medium">{m.name}</span> <span className="text-foreground/50">({m.table})</span></li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )
              )}


              <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                {items.map((t, i) => (
                  <div key={i} className="border border-border p-3 space-y-2">
                    <div className="grid md:grid-cols-4 gap-2">
                      <input value={t.name} onChange={e => patch(i, { name: e.target.value })}
                        placeholder="Nom de la table" className="border border-border bg-background px-2 py-1.5 text-sm" />
                      <input value={t.group_name} onChange={e => patch(i, { group_name: e.target.value })}
                        placeholder="Catégorie" className="border border-border bg-background px-2 py-1.5 text-sm" />
                      <input type="number" min={1} value={t.capacity} onChange={e => patch(i, { capacity: parseInt(e.target.value) || 1 })}
                        placeholder="Capacité" className="border border-border bg-background px-2 py-1.5 text-sm" />
                      <select value={t.shape} onChange={e => patch(i, { shape: e.target.value })}
                        className="border border-border bg-background px-2 py-1.5 text-sm">
                        <option value="round">Ronde</option>
                        <option value="rect">Rectangulaire</option>
                      </select>
                    </div>
                    <textarea value={t.notes} onChange={e => patch(i, { notes: e.target.value })}
                      placeholder="Commentaire sur la table" rows={2}
                      className="w-full border border-border bg-background px-2 py-1.5 text-sm" />
                    <textarea
                      value={t.guests.join("\n")}
                      onChange={e => patch(i, { guests: e.target.value.split("\n").map(s => s.trim()).filter(Boolean) })}
                      rows={Math.min(10, Math.max(3, t.guests.length + 1))}
                      placeholder="Un invité par ligne"
                      className="w-full border border-border bg-background px-2 py-1.5 text-sm"
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-foreground/50">{t.guests.length} invité(s)</span>
                      <button onClick={() => setItems(items.filter((_, idx) => idx !== i))} className="text-xs text-red-500 flex items-center gap-1">
                        <Trash2 className="w-3.5 h-3.5" /> Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setItems([...items, { name: `Table ${items.length + 1}`, capacity: 8, shape: "round", group_name: "", notes: "", guests: [] }])}
                className="text-xs px-3 py-2 border border-border flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Ajouter une table
              </button>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                <button onClick={() => { setItems(null); setDraftId(null); }} className="px-3 py-2 border border-border text-sm">Changer de fichier</button>
                <button onClick={saveDraft} disabled={saving} className="px-4 py-2 border border-gold-dark text-gold-dark text-sm flex items-center gap-1.5 ml-auto">
                  <Save className="w-4 h-4" /> Enregistrer comme brouillon
                </button>
                <button onClick={applyPlan} disabled={saving} className="px-4 py-2 bg-gold-dark text-ivory text-sm flex items-center gap-1.5">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Créer le plan de table
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
