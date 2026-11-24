import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Check, X, Pin, PinOff, Trash2, Download } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import { GUESTBOOK_STYLES, resolveGuestbookStyle, withGuestbookStyle, type GuestbookStyleId } from "@/lib/guestbookStyle";

export default function Guestbook() {
  const { wedding, refresh } = useWedding();
  const [entries, setEntries] = useState<any[]>([]);
  const [savingStyle, setSavingStyle] = useState(false);

  async function load() {
    if (!wedding) return;
    const { data } = await supabase.from("guestbook_entries").select("*").eq("wedding_id", wedding.id).order("is_pinned", { ascending: false }).order("created_at", { ascending: false });
    setEntries(data || []);
  }
  useEffect(() => { load(); }, [wedding?.id]);

  if (!wedding) return null;

  const currentStyle = resolveGuestbookStyle(wedding.invitation_content);
  async function selectStyle(style: GuestbookStyleId) {
    if (!wedding || style === currentStyle) return;
    setSavingStyle(true);
    const { error } = await supabase
      .from("weddings")
      .update({ invitation_content: withGuestbookStyle(wedding.invitation_content, style) as any })
      .eq("id", wedding.id);
    if (!error) await refresh();
    setSavingStyle(false);
    if (error) toast.error("Impossible d'enregistrer le style.");
    else toast.success("Format d'affichage enregistré.");
  }

  async function update(id: string, updates: any) { await supabase.from("guestbook_entries").update(updates).eq("id", id); load(); }
  async function remove(id: string) { await supabase.from("guestbook_entries").delete().eq("id", id); load(); }

  function exportPdf() {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Livre d'or — ${wedding.partner1_name} & ${wedding.partner2_name}</title>
      <style>
        @page { margin: 2.5cm; }
        body { font-family: Georgia, serif; color: #1a1a1a; line-height: 1.6; }
        h1 { font-size: 36px; text-align: center; font-style: italic; margin-bottom: 4px; }
        .sub { text-align: center; color: #888; font-size: 12px; letter-spacing: 3px; text-transform: uppercase; margin-bottom: 50px; }
        .entry { padding: 24px 0; border-bottom: 1px solid #e5dfd2; page-break-inside: avoid; }
        .name { font-style: italic; font-size: 18px; color: #C9A96E; }
        .date { font-size: 11px; color: #aaa; }
        .msg { font-size: 14px; margin-top: 8px; }
      </style></head><body>
      <h1>${wedding.partner1_name} & ${wedding.partner2_name}</h1>
      <div class="sub">Livre d'or</div>
      ${entries.filter(e => e.is_approved).map(e => `
        <div class="entry">
          <div class="name">${e.name}</div>
          <div class="date">${format(parseISO(e.created_at), "d MMMM yyyy", { locale: fr })}</div>
          <div class="msg">${(e.message || "").replace(/</g, "&lt;")}</div>
        </div>`).join("")}
      </body></html>`;
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); setTimeout(() => w.print(), 500); }
  }

  const pending = entries.filter(e => !e.is_approved).length;

  return (
    <DashboardLayout title="Livre d'or">
      <div className="bg-card border border-border p-4 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-medium">Affichage sur le site (modèle Lovus)</h2>
            <p className="text-xs text-foreground/60">Choisissez comment les mots validés apparaissent sur votre invitation.</p>
          </div>
          {savingStyle && <span className="text-xs text-foreground/50">Enregistrement…</span>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {GUESTBOOK_STYLES.map((opt) => {
            const active = currentStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={savingStyle}
                onClick={() => selectStyle(opt.id)}
                className={`text-left p-3 border transition-colors ${active ? "border-gold-dark bg-gold/10" : "border-border hover:border-foreground/30"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{opt.label}</span>
                  {active && <span className="text-[10px] uppercase tracking-wider text-gold-dark font-semibold">Actif</span>}
                </div>
                <p className="text-xs text-foreground/60 mt-1">{opt.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-between items-center mb-6">
        <p className="text-sm text-foreground/60">{entries.length} message{entries.length > 1 ? "s" : ""} · {pending} en attente</p>
        <button onClick={exportPdf} className="text-xs uppercase tracking-widest px-4 py-2 border border-foreground/20 hover:border-gold-dark flex items-center gap-2">
          <Download className="w-3.5 h-3.5" /> Exporter en PDF
        </button>
      </div>

      <div className="space-y-3">
        {entries.map(e => (
          <div key={e.id} className={`bg-card border ${e.is_pinned ? "border-gold-dark" : "border-border"} p-4`}>
            <div className="flex justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="display text-lg text-gold-dark">{e.name}</span>
                  {e.is_pinned && <Pin className="w-3 h-3 text-gold-dark" />}
                  {e.is_approved ? <span className="text-[10px] bg-emerald-600/10 text-emerald-700 px-1.5 py-0.5 rounded">Approuvé</span> : <span className="text-[10px] bg-amber-600/10 text-amber-700 px-1.5 py-0.5 rounded">En attente</span>}
                  <span className="text-xs text-foreground/40 ml-auto">{format(parseISO(e.created_at), "d MMM yyyy", { locale: fr })}</span>
                </div>
                <p className="text-sm text-foreground/80 whitespace-pre-wrap">{e.message}</p>
                {e.photo_url && <img src={e.photo_url} alt="" className="mt-3 max-w-xs rounded" />}
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                <button onClick={() => update(e.id, { is_approved: !e.is_approved })} className="p-1.5 hover:bg-secondary rounded" title={e.is_approved ? "Retirer" : "Approuver"}>
                  {e.is_approved ? <X className="w-4 h-4 text-amber-600" /> : <Check className="w-4 h-4 text-emerald-600" />}
                </button>
                <button onClick={() => update(e.id, { is_pinned: !e.is_pinned })} className="p-1.5 hover:bg-secondary rounded" title={e.is_pinned ? "Désépingler" : "Épingler"}>
                  {e.is_pinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                </button>
                <button onClick={() => remove(e.id)} className="p-1.5 hover:bg-destructive/10 rounded text-destructive"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        ))}
        {entries.length === 0 && <div className="text-center py-16 text-foreground/40 text-sm">Aucun message pour le moment</div>}
      </div>
    </DashboardLayout>
  );
}
