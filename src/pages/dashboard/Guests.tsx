import { useEffect, useMemo, useRef, useState } from "react";
import { GuestPicker } from "@/components/dashboard/GuestPicker";
import { guestLink, guestsById } from "@/lib/guestLinks";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Search, Download, Upload, Trash2, X, Users, MailCheck, AlertTriangle, Merge, Link2, Check, Eraser, ListChecks, FileText, Heart } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const sideKey = (side?: string | null) => side === "p2" || side === "groom" ? "p2" : "p1";
const isConfirmed = (status?: string | null) => status === "yes" || status === "confirmed";
const isDeclined = (status?: string | null) => status === "no" || status === "declined";
const isPending = (status?: string | null) => !status || status === "no_response" || status === "pending";
const rsvpKey = (status?: string | null) => isConfirmed(status) ? "yes" : isDeclined(status) ? "no" : "no_response";
const matchesRsvpFilter = (status: string | null | undefined, filter: string) => {
  if (filter === "all") return true;
  if (filter === "yes") return isConfirmed(status);
  if (filter === "no") return isDeclined(status);
  if (filter === "no_response") return isPending(status);
  return status === filter;
};

export default function Guests() {
  const { wedding } = useWedding();
  const [guests, setGuests] = useState<any[]>([]);
  const [roster, setRoster] = useState<any[]>([]);
  const [side, setSide] = useState<string>("p1");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [inviteFilter, setInviteFilter] = useState<"all" | "sent" | "not_sent">("all");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [viewListOpen, setViewListOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const loadRequestRef = useRef(0);
  const byId = useMemo(() => guestsById(guests), [guests]);

  const load = async () => {
    if (!wedding) return;
    const requestId = ++loadRequestRef.current;
    const [{ data: g }, { data: r }] = await Promise.all([
      supabase.from("guests").select("*").eq("wedding_id", wedding.id).order("created_at"),
      (supabase as any).from("guest_roster").select("*").eq("wedding_id", wedding.id).order("created_at"),
    ]);
    if (requestId !== loadRequestRef.current) return;
    setGuests(g || []);
    setRoster(r || []);
  };
  useEffect(() => {
    load();
    if (!wedding) return;
    const onFocus = () => { load(); };
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    const channel = supabase
      .channel(`guests-live-${wedding.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "guests", filter: `wedding_id=eq.${wedding.id}` }, () => load())
      .subscribe();
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wedding?.id]);

  if (!wedding) {
    return (
      <DashboardLayout title="Gestion des invités">
        <div className="min-h-[50vh] flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-gold-dark border-t-transparent rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    );
  }
  const filtered = guests.filter(g => {
    if (sideKey(g.side) !== side) return false;
    if (search && !`${g.first_name} ${g.last_name} ${g.email}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (!matchesRsvpFilter(g.rsvp_status, filter)) return false;
    if (inviteFilter === "sent" && !g.invitation_sent) return false;
    if (inviteFilter === "not_sent" && g.invitation_sent) return false;
    return true;
  });
  const sideGuests = guests.filter(g => sideKey(g.side) === side);
  const sentCount = sideGuests.filter(g => g.invitation_sent).length;
  const toggleInvitationSent = async (g: any) => {
    const sent = !g.invitation_sent;
    const at = sent ? new Date().toISOString() : null;
    setGuests(prev => prev.map(x => x.id === g.id ? { ...x, invitation_sent: sent, invitation_sent_at: at } : x));
    const { error } = await supabase.from("guests").update({ invitation_sent: sent, invitation_sent_at: at }).eq("id", g.id);
    if (error) { toast.error(error.message); load(); }
  };

  const sideCounts = {
    p1: guests.filter(g => sideKey(g.side) === "p1").length,
    p2: guests.filter(g => sideKey(g.side) === "p2").length,
  };
  const counts = {
    total: guests.length,
    yes: guests.filter(g => isConfirmed(g.rsvp_status)).length,
    no: guests.filter(g => isDeclined(g.rsvp_status)).length,
    pending: guests.filter(g => isPending(g.rsvp_status)).length,
  };

  const exportCSV = () => {
    const rows = [["Prénom", "Nom", "Email", "Téléphone", "Côté", "Groupe", "RSVP", "Régimes"]];
    filtered.forEach(g => rows.push([g.first_name, g.last_name || "", g.email || "", g.phone || "", g.side || "", g.group_type || "", g.rsvp_status || "", (g.dietary || []).join(";")]));
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "invites.csv"; a.click();
  };

  const exportPDF = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    const title = `Liste des invités — ${wedding.partner1_name} & ${wedding.partner2_name}`;
    doc.setFontSize(14); doc.text(title, 14, 15);
    doc.setFontSize(10); doc.setTextColor(120);
    doc.text(`Côté ${side === "p1" ? wedding.partner1_name : wedding.partner2_name} — ${filtered.length} invité(s) — ${new Date().toLocaleDateString("fr-FR")}`, 14, 22);
    const rsvpLabel = (s?: string) => s === "yes" ? "✓ Confirmé" : s === "no" ? "✗ Refusé" : "—";
    autoTable(doc, {
      startY: 28,
      head: [["Prénom", "Nom", "Email", "Téléphone", "Groupe", "RSVP", "Personnes", "Menu", "Régimes"]],
      body: filtered.map(g => [
        g.first_name || "",
        g.last_name || "",
        g.email || "",
        g.phone || "",
        g.group_type || "",
        rsvpLabel(g.rsvp_status),
        String(g.guest_count || 1),
        [g.starter_choice, g.main_choice, g.dessert_choice].filter(Boolean).join(" / "),
        (g.dietary || []).join(", "),
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
    });
    doc.save(`invites-${wedding.slug || "mariage"}.pdf`);
  };

  const importCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (!lines.length) return;
    // Detect header
    const first = lines[0].toLowerCase();
    const hasHeader = first.includes("prénom") || first.includes("prenom") || first.includes("first") || first.includes("nom");
    const dataLines = hasHeader ? lines.slice(1) : lines;
    const inserts = dataLines.map(l => {
      const cells = l.match(/("(?:[^"]|"")*"|[^,;\t]*)([,;\t]|$)/g) || [];
      const r = cells.map(x => x.replace(/^"|"$|[,;\t]$/g, "").replace(/""/g, '"').trim());
      return {
        wedding_id: wedding.id,
        first_name: r[0] || "Sans nom",
        last_name: r[1] || null,
        email: r[2] || null,
        phone: r[3] || null,
        side: r[4]?.toLowerCase().includes("2") ? "p2" : "p1",
      };
    }).filter(g => g.first_name && g.first_name !== "Sans nom" || g.last_name);
    if (!inserts.length) { toast.error("Aucun invité valide trouvé dans le fichier"); return; }
    const { error } = await supabase.from("guests").insert(inserts);
    if (!error) {
      await (supabase as any).from("guest_roster").insert(inserts.map(i => ({
        wedding_id: i.wedding_id, side: i.side, first_name: i.first_name,
        last_name: i.last_name, email: i.email, phone: i.phone,
      })));
    }
    if (error) toast.error(error.message); else { toast.success(`${inserts.length} invités importés`); load(); }
    e.target.value = "";
  };

  const deleteGuest = async (id: string, name?: string) => {
    if (!confirm(`Supprimer définitivement ${name || "cet invité"} ?\n\nCette action est irréversible. L'invité sera retiré de sa table si applicable.`)) return;
    const { error } = await supabase.from("guests").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Invité supprimé"); load(); }
  };

  const deleteSelected = async () => {
    if (selected.size === 0) return;
    if (!confirm(`Supprimer définitivement ${selected.size} invité(s) ?\n\nCette action est irréversible.`)) return;
    const ids = Array.from(selected);
    const { error } = await supabase.from("guests").delete().in("id", ids);
    if (error) toast.error(error.message);
    else { toast.success(`${ids.length} invité(s) supprimé(s)`); setSelected(new Set()); load(); }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };
  const toggleSelectAll = () => {
    if (filtered.every(g => selected.has(g.id)) && filtered.length > 0) {
      const next = new Set(selected);
      filtered.forEach(g => next.delete(g.id));
      setSelected(next);
    } else {
      const next = new Set(selected);
      filtered.forEach(g => next.add(g.id));
      setSelected(next);
    }
  };
  const markInvitationSent = async (sent: boolean) => {
    if (selected.size === 0) { toast.error("Sélectionnez au moins un invité"); return; }
    const ids = Array.from(selected);
    const { error } = await supabase
      .from("guests")
      .update({ invitation_sent: sent, invitation_sent_at: sent ? new Date().toISOString() : null })
      .in("id", ids);
    if (error) toast.error(error.message);
    else {
      toast.success(`${ids.length} invité(s) ${sent ? "marqué(s) comme invitation envoyée" : "remis à non envoyé"}`);
      setSelected(new Set());
      load();
    }
  };
  const markRsvpStatus = async (status: "yes" | "no" | "no_response") => {
    if (selected.size === 0) { toast.error("Sélectionnez au moins un invité"); return; }
    const ids = Array.from(selected);
    const { error } = await supabase.from("guests").update({ rsvp_status: status }).in("id", ids);
    if (error) toast.error(error.message);
    else {
      const label = status === "yes" ? "confirmé(s)" : status === "no" ? "refusé(s)" : "remis sans réponse";
      toast.success(`${ids.length} invité(s) ${label}`);
      setSelected(new Set());
      load();
    }
  };

  const conflicts = guests.filter(g => g.needs_review);

  const clearUnresponded = async () => {
    const targets = guests.filter(g => sideKey(g.side) === side && isPending(g.rsvp_status) && !g.is_plus_one);
    if (targets.length === 0) { toast.info("Aucun invité sans réponse à retirer de ce côté"); return; }
    if (!confirm(`Retirer ${targets.length} invité(s) sans réponse du côté ${side === "p1" ? wedding.partner1_name : wedding.partner2_name} ?\n\nLes invités qui ont confirmé ou refusé seront conservés.\nCette action est irréversible.`)) return;
    const { error } = await supabase.from("guests").delete().in("id", targets.map(g => g.id));
    if (error) toast.error(error.message);
    else { toast.success(`${targets.length} invité(s) retiré(s)`); load(); }
  };

  return (
    <DashboardLayout title="Gestion des invités">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Total" value={counts.total} />
        <Stat label="Confirmés ✓" value={counts.yes} color="text-green-600" />
        <Stat label="Refusés ✗" value={counts.no} color="text-destructive" />
        <Stat label="Sans réponse" value={counts.pending} color="text-orange-600" />
      </div>

      {conflicts.length > 0 && (
        <ConflictsPanel conflicts={conflicts} allGuests={guests} onChanged={load} />
      )}


      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex bg-card border border-border">
          {["p1", "p2"].map(s => (
            <button key={s} onClick={() => setSide(s)} className={`px-4 py-2 text-sm ${side === s ? "bg-gradient-gold text-soft-black" : "hover:bg-secondary"}`}>
              Côté {s === "p1" ? wedding.partner1_name : wedding.partner2_name} <span className="text-[10px] opacity-60 ml-1">({sideCounts[s as 'p1'|'p2']})</span>
            </button>
          ))}
        </div>
        <div className="flex-1 min-w-[200px] relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-foreground/40" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher…" className="w-full pl-10 pr-3 py-2 bg-card border border-border focus:border-gold-dark focus:outline-none" />
        </div>
        <select value={filter} onChange={e => setFilter(e.target.value)} className="px-3 py-2 bg-card border border-border">
          <option value="all">Tous statuts</option>
          <option value="yes">Confirmés</option>
          <option value="no">Refusés</option>
          <option value="no_response">Sans réponse</option>
        </select>
        <select value={inviteFilter} onChange={e => setInviteFilter(e.target.value as any)} aria-label="Filtrer par invitation envoyée" className="px-3 py-2 bg-card border border-border">
          <option value="all">Toutes les invitations</option>
          <option value="sent">Invitation envoyée</option>
          <option value="not_sent">Pas encore envoyée</option>
        </select>
        <label className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2 cursor-pointer hover:bg-secondary">
          <Upload className="w-4 h-4" /> Import CSV
          <input type="file" accept=".csv" hidden onChange={importCSV} />
        </label>
        <button onClick={exportCSV} className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2 hover:bg-secondary"><Download className="w-4 h-4" /> Export CSV</button>
        <button onClick={exportPDF} className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2 hover:bg-secondary"><FileText className="w-4 h-4" /> Export PDF</button>
        <button onClick={clearUnresponded} title="Retire les invités qui n'ont pas encore répondu — les confirmés/refusés sont conservés" className="px-4 py-2 border border-destructive/40 text-destructive text-sm flex items-center gap-2 hover:bg-destructive/10"><Eraser className="w-4 h-4" /> Vider la liste</button>
        <button onClick={() => setBulkOpen(true)} className="px-4 py-2 border border-gold-dark text-gold-dark text-sm flex items-center gap-2 hover:bg-secondary"><Users className="w-4 h-4" /> Ajout en masse</button>
        <button onClick={() => setViewListOpen(true)} className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2 hover:bg-secondary"><ListChecks className="w-4 h-4" /> Voir liste</button>
        <button onClick={() => setEditing({ side })} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Ajouter 1</button>
      </div>

      {sideGuests.length > 0 && (
        <div className="mb-4 bg-card border border-border px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span className="flex items-center gap-2 font-medium"><MailCheck className="w-4 h-4 text-gold-dark" /> Invitations envoyées : {sentCount} / {sideGuests.length}</span>
          <div className="flex-1 min-w-[140px] h-2 bg-secondary overflow-hidden">
            <div className="h-full bg-gradient-gold transition-all" style={{ width: `${Math.round((sentCount / sideGuests.length) * 100)}%` }} />
          </div>
          <button onClick={() => setInviteFilter(inviteFilter === "not_sent" ? "all" : "not_sent")} className="text-xs uppercase tracking-widest text-gold-dark hover:underline">
            {inviteFilter === "not_sent" ? "Voir tout le monde" : `Voir les ${sideGuests.length - sentCount} restant(s)`}
          </button>
          <span className="text-xs text-foreground/50 w-full">Cochez la case « Invitation » dans le tableau dès que vous avez envoyé l'invitation à quelqu'un.</span>
        </div>
      )}

      {selected.size > 0 && (
        <div className="mb-3 flex items-center gap-3 px-4 py-3 bg-gold-dark/10 border border-gold-dark text-sm flex-wrap">
          <span className="font-medium">{selected.size} sélectionné(s)</span>
          <button onClick={() => markInvitationSent(true)} className="px-3 py-1.5 bg-gold-dark text-ivory text-xs uppercase tracking-widest flex items-center gap-2">
            <MailCheck className="w-3 h-3" /> Marquer invitation envoyée
          </button>
          <button onClick={() => markInvitationSent(false)} className="px-3 py-1.5 border border-border text-xs uppercase tracking-widest">
            Annuler envoi
          </button>
          <button onClick={() => markRsvpStatus("yes")} className="px-3 py-1.5 bg-green-600 text-white text-xs uppercase tracking-widest">
            Tous ont confirmé (Oui)
          </button>
          <button onClick={() => markRsvpStatus("no")} className="px-3 py-1.5 border border-destructive text-destructive text-xs uppercase tracking-widest">
            Tous refusés
          </button>
          <button onClick={() => markRsvpStatus("no_response")} className="px-3 py-1.5 border border-border text-xs uppercase tracking-widest">
            Réinitialiser RSVP
          </button>
          <button onClick={deleteSelected} className="px-3 py-1.5 border border-destructive text-destructive text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-destructive hover:text-white">
            <Trash2 className="w-3 h-3" /> Supprimer la sélection
          </button>
          <button onClick={() => setSelected(new Set())} className="ml-auto text-xs text-foreground/60 hover:text-foreground">Tout désélectionner</button>
        </div>
      )}

      <div className="bg-card border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-secondary">
            <tr>
              <th className="p-3 w-10">
                <input type="checkbox"
                  checked={filtered.length > 0 && filtered.every(g => selected.has(g.id))}
                  onChange={toggleSelectAll} />
              </th>
              {["Prénom", "Nom", "Email", "Téléphone", "Groupe", "Invitation", "RSVP", "Régimes", "Conjoint·e / Invité·e de", ""].map(h => <th key={h} className="text-left p-3 font-medium text-xs uppercase tracking-wider">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {filtered.map(g => {
              const link = guestLink(g, byId);
              return (
              <tr key={g.id} className={`border-t border-border hover:bg-secondary/40 cursor-pointer ${selected.has(g.id) ? "bg-gold-dark/5" : ""}`} onClick={() => setEditing(g)}>
                <td className="p-3" onClick={e => e.stopPropagation()}>
                  <input type="checkbox" checked={selected.has(g.id)} onChange={() => toggleSelect(g.id)} />
                </td>
                <td className="p-3">
                  <span className="inline-flex items-center gap-2">
                    {g.first_name}
                    {g.is_plus_one && (
                      <span title="Accompagnant·e ajouté·e lors du RSVP" className="text-[9px] uppercase tracking-widest px-1.5 py-0.5 bg-gold-dark/15 text-gold-dark border border-gold-dark/30">+1</span>
                    )}
                    {link && (
                      <span title={link.label} className={`text-[9px] uppercase tracking-widest px-1.5 py-0.5 border ${link.kind === "partner" ? "bg-rose-50 text-rose-800 border-rose-200" : "bg-blue-50 text-blue-800 border-blue-200"}`}>
                        {link.kind === "partner" ? "conjoint·e" : "invité·e"}
                      </span>
                    )}
                  </span>
                </td>
                <td className="p-3">{g.last_name}</td>
                <td className="p-3 text-foreground/70">{g.email}</td>
                <td className="p-3 text-foreground/70">{g.phone}</td>
                <td className="p-3">{g.group_type}</td>
                <td className="p-3" onClick={e => e.stopPropagation()}>
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none" title={g.invitation_sent ? "Décocher si l'invitation n'a pas été envoyée" : "Cocher quand l'invitation est envoyée"}>
                    <input type="checkbox" className="w-4 h-4 accent-[hsl(var(--gold-dark))] cursor-pointer" checked={!!g.invitation_sent} onChange={() => toggleInvitationSent(g)}
                      aria-label={`Invitation envoyée à ${g.first_name}`} />
                    <span className={`text-[10px] uppercase tracking-widest whitespace-nowrap ${g.invitation_sent ? "text-gold-dark" : "text-foreground/40"}`}>{g.invitation_sent ? "Envoyée" : "À envoyer"}</span>
                  </label>
                </td>
                <td className="p-3" onClick={e => e.stopPropagation()}><InlineRsvp guest={g} onChanged={load} /></td>
                <td className="p-3 text-xs">{(g.dietary || []).join(", ")}</td>
                <td className="p-3 text-xs">
                  {link ? (
                    <span className={`inline-flex items-center gap-1 whitespace-nowrap px-2 py-0.5 border text-[10px] uppercase tracking-widest ${link.kind === "partner" ? "bg-rose-50 text-rose-800 border-rose-200" : "bg-blue-50 text-blue-800 border-blue-200"}`}>
                      {link.kind === "partner" ? <Heart className="w-3 h-3" /> : <Link2 className="w-3 h-3" />}
                      {link.label}
                    </span>
                  ) : <span className="text-foreground/30">—</span>}
                </td>
                <td className="p-3"><button onClick={(e) => { e.stopPropagation(); deleteGuest(g.id, `${g.first_name} ${g.last_name || ""}`.trim()); }} title="Supprimer cet invité" className="text-foreground/40 hover:text-destructive"><Trash2 className="w-4 h-4" /></button></td>
              </tr>
              );
            })}
            {filtered.length === 0 && <tr><td colSpan={11} className="p-12 text-center text-foreground/50">Aucun invité — clique sur « Ajout en masse » pour saisir ta liste rapidement</td></tr>}
          </tbody>
        </table>
      </div>

      {editing && <GuestDrawer key={editing.id} guest={editing} guests={guests} weddingId={wedding.id} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} onOpenGuest={(g: any) => setEditing(g)} />}
      {bulkOpen && <BulkAddDrawer weddingId={wedding.id} defaultSide={side} partner1={wedding.partner1_name} partner2={wedding.partner2_name} onClose={() => setBulkOpen(false)} onSaved={() => { setBulkOpen(false); load(); }} />}
      {viewListOpen && <ViewListDrawer weddingId={wedding.id} guests={guests} roster={roster} side={side} partner1={wedding.partner1_name} partner2={wedding.partner2_name} onClose={() => setViewListOpen(false)} onOpenGuest={(g) => { setViewListOpen(false); setEditing(g); }} onChanged={load} />}
    </DashboardLayout>
  );
}

function Stat({ label, value, color = "" }: any) {
  return (
    <div className="bg-card border border-border p-4">
      <div className="text-xs uppercase tracking-widest text-foreground/60">{label}</div>
      <div className={`display text-2xl mt-1 ${color}`}>{value}</div>
    </div>
  );
}

function RsvpBadge({ status }: { status?: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    yes: { label: "Confirmé", cls: "bg-green-100 text-green-800" },
    confirmed: { label: "Confirmé", cls: "bg-green-100 text-green-800" },
    no: { label: "Refusé", cls: "bg-red-100 text-red-800" },
    declined: { label: "Refusé", cls: "bg-red-100 text-red-800" },
    no_response: { label: "Aucune", cls: "bg-secondary text-foreground/60" },
    pending: { label: "Aucune", cls: "bg-secondary text-foreground/60" },
  };
  const m = map[status || "no_response"] || map.no_response;
  return <span className={`text-[10px] uppercase tracking-widest px-2 py-1 ${m.cls}`}>{m.label}</span>;
}

function InlineRsvp({ guest, onChanged }: { guest: any; onChanged: () => void }) {
  const [val, setVal] = useState(rsvpKey(guest.rsvp_status));
  useEffect(() => { setVal(rsvpKey(guest.rsvp_status)); }, [guest.rsvp_status]);
  const update = async (next: string) => {
    setVal(next);
    const { supabase } = await import("@/integrations/supabase/client");
    const { error } = await supabase.from("guests").update({ rsvp_status: next, rsvp_responded_at: new Date().toISOString() } as any).eq("id", guest.id);
    if (error) { toast.error(error.message); setVal(rsvpKey(guest.rsvp_status)); }
    else { toast.success("RSVP mis à jour"); onChanged(); }
  };
  const cls = val === "yes" ? "bg-green-100 text-green-800 border-green-300"
    : val === "no" ? "bg-red-100 text-red-800 border-red-300"
    : "bg-secondary text-foreground/60 border-border";
  return (
    <select value={val} onChange={(e) => update(e.target.value)}
      className={`text-[10px] uppercase tracking-widest px-2 py-1 border cursor-pointer ${cls}`}>
      <option value="no_response">Aucune</option>
      <option value="yes">✓ Confirmé</option>
      <option value="no">✗ Refusé</option>
    </select>
  );
}

/* ------------------------------------------------------------------ */
/*  BULK ADD — Excel-like editable grid                               */
/* ------------------------------------------------------------------ */

function BulkAddDrawer({ weddingId, defaultSide, partner1, partner2, onClose, onSaved }: any) {
  const [step, setStep] = useState<"setup" | "grid">("setup");
  const [side, setSide] = useState(defaultSide || "p1");
  const [count, setCount] = useState(20);
  const [rows, setRows] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  const startGrid = () => {
    const n = Math.max(1, Math.min(500, count));
    setRows(Array.from({ length: n }, () => ({ first_name: "", last_name: "", email: "", phone: "", group_type: "" })));
    setStep("grid");
  };

  const updateCell = (i: number, k: string, v: string) => {
    const next = [...rows]; next[i] = { ...next[i], [k]: v }; setRows(next);
  };

  const handlePaste = (e: React.ClipboardEvent, startRow: number) => {
    const text = e.clipboardData.getData("text");
    if (!text.includes("\t") && !text.includes("\n")) return;
    e.preventDefault();
    const lines = text.split(/\r?\n/).filter(Boolean);
    const next = [...rows];
    lines.forEach((line, idx) => {
      const cells = line.split(/\t|;/);
      const i = startRow + idx;
      if (i >= next.length) next.push({ first_name: "", last_name: "", email: "", phone: "", group_type: "" });
      next[i] = {
        first_name: cells[0] || next[i]?.first_name || "",
        last_name: cells[1] || next[i]?.last_name || "",
        email: cells[2] || next[i]?.email || "",
        phone: cells[3] || next[i]?.phone || "",
        group_type: cells[4] || next[i]?.group_type || "",
      };
    });
    setRows(next);
  };

  const addRow = () => setRows([...rows, { first_name: "", last_name: "", email: "", phone: "", group_type: "" }]);
  const removeRow = (i: number) => setRows(rows.filter((_, x) => x !== i));

  const save = async () => {
    const valid = rows.filter(r => (r.first_name?.trim() || r.last_name?.trim() || r.email?.trim() || r.phone?.trim()));
    if (!valid.length) { toast.error("Ajoutez au moins une info (prénom, nom, email ou téléphone)"); return; }
    setSaving(true);
    const inserts = valid.map(r => ({
      wedding_id: weddingId,
      first_name: r.first_name?.trim() || r.last_name?.trim() || r.email?.trim() || "Invité",
      last_name: r.last_name?.trim() || null,
      email: r.email?.trim() || null,
      phone: r.phone?.trim() || null,
      group_type: r.group_type?.trim() || null,
      side,
    }));
    const { error } = await supabase.from("guests").insert(inserts);
    if (!error) {
      await (supabase as any).from("guest_roster").insert(inserts.map(i => ({
        wedding_id: i.wedding_id, side: i.side, first_name: i.first_name,
        last_name: i.last_name, email: i.email, phone: i.phone,
      })));
    }
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success(`${inserts.length} invités ajoutés côté ${side === "p1" ? partner1 : partner2}`); onSaved(); }
  };

  return (
    <div className="fixed inset-0 z-50 flex" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative ml-auto w-full max-w-5xl bg-background h-full overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 className="display text-2xl">Ajout en masse d'invités</h2>
            <p className="text-xs text-foreground/60 mt-1">Saisis ou colle ta liste depuis Excel — aucun champ obligatoire.</p>
          </div>
          <button onClick={onClose}><X /></button>
        </div>

        {step === "setup" && (
          <div className="p-10 flex-1 flex items-center justify-center">
            <div className="max-w-md w-full space-y-6">
              <div>
                <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Côté</label>
                <div className="grid grid-cols-2 gap-2">
                  {[["p1", partner1 || "Marié 1"], ["p2", partner2 || "Marié 2"]].map(([v, l]) => (
                    <button key={v} onClick={() => setSide(v)} className={`py-3 text-sm uppercase tracking-widest ${side === v ? "bg-soft-black text-ivory" : "border border-border bg-card"}`}>{l}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Combien d'invités à ajouter ?</label>
                <input type="number" min={1} max={500} value={count} onChange={e => setCount(Math.max(1, Math.min(500, parseInt(e.target.value) || 1)))}
                  className="w-full bg-card border border-border py-3 px-4 text-2xl display focus:border-gold-dark focus:outline-none" />
                <p className="text-xs text-foreground/50 mt-2">Une grille de {count} lignes va s'ouvrir. Tu pourras coller depuis Excel (Ctrl+V).</p>
              </div>
              <button onClick={startGrid} className="w-full py-4 bg-soft-black text-ivory text-sm uppercase tracking-widest">Ouvrir la grille</button>
            </div>
          </div>
        )}

        {step === "grid" && (
          <>
            <div className="px-6 py-3 bg-secondary/50 text-xs flex flex-wrap gap-4 items-center">
              <span><strong>{rows.length}</strong> lignes — côté <strong>{side === "p1" ? partner1 : partner2}</strong></span>
              <span className="text-foreground/60">💡 Tu peux copier-coller depuis Excel (Tab entre les colonnes)</span>
              <button onClick={addRow} className="ml-auto text-gold-dark hover:underline">+ Ligne</button>
            </div>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-sm">
                <thead className="bg-secondary sticky top-0">
                  <tr>
                    <th className="w-10 p-2 text-foreground/40">#</th>
                    {["Prénom", "Nom", "Email", "Téléphone", "Groupe (famille, amis…)"].map(h => <th key={h} className="text-left p-2 text-xs uppercase tracking-wider">{h}</th>)}
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="text-center text-xs text-foreground/40">{i + 1}</td>
                      {["first_name", "last_name", "email", "phone", "group_type"].map(k => (
                        <td key={k} className="p-0 border-l border-border">
                          <input list={k === "group_type" ? "group-type-options" : undefined}
                            value={r[k] || ""} onChange={e => updateCell(i, k, e.target.value)} onPaste={e => handlePaste(e, i)}
                            className="w-full px-2 py-2 bg-transparent focus:bg-secondary/40 focus:outline-none" />
                        </td>
                      ))}
                      <td className="text-center"><button onClick={() => removeRow(i)} className="text-foreground/30 hover:text-destructive"><Trash2 className="w-3 h-3" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <datalist id="group-type-options">
                <option value="famille" />
                <option value="amis" />
                <option value="collegues" />
                <option value="autres" />
              </datalist>
            </div>
            <div className="p-4 border-t border-border flex justify-between items-center">
              <button onClick={() => setStep("setup")} className="text-sm text-foreground/60">← Recommencer</button>
              <div className="flex gap-2">
                <button onClick={onClose} className="px-4 py-2 border border-border text-sm">Annuler</button>
                <button onClick={save} disabled={saving} className="px-6 py-2 bg-soft-black text-ivory text-sm uppercase tracking-widest disabled:opacity-50">
                  {saving ? "Enregistrement…" : `Enregistrer ${rows.filter(r => r.first_name?.trim() || r.last_name?.trim() || r.email?.trim() || r.phone?.trim()).length} invités`}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Single guest drawer                                               */
/* ------------------------------------------------------------------ */

function GuestDrawer({ guest, guests, weddingId, onClose, onSaved, onOpenGuest }: any) {
  const [form, setForm] = useState({
    first_name: guest?.first_name || "",
    last_name: guest?.last_name || "",
    email: guest?.email || "",
    phone: guest?.phone || "",
    side: guest?.side || "p1",
    group_type: guest?.group_type || "",
    guest_count: guest?.guest_count || 1,
    rsvp_status: guest?.rsvp_status || "no_response",
    marital_status: guest?.marital_status || "",
    may_invite_partner: !!guest?.may_invite_partner,
    partner_guest_id: guest?.partner_guest_id || "",
  });
  const [linkToId, setLinkToId] = useState("");
  const link = guestLink(guest, guestsById(guests));
  const inCouple = form.marital_status === "married" || form.marital_status === "couple" || !!form.partner_guest_id;
  const partnerChoices = (guests || [])
    .filter((g: any) => g.id !== guest?.id && !g.needs_review)
    .sort((a: any, b: any) => `${a.first_name} ${a.last_name || ""}`.localeCompare(`${b.first_name} ${b.last_name || ""}`));
  const linkable = (guests || []).filter((g: any) => g.id !== guest?.id);
  const save = async () => {
    const hasAny = form.first_name?.trim() || form.last_name?.trim() || form.email?.trim() || form.phone?.trim();
    if (!hasAny) { toast.error("Renseignez au moins un champ (prénom, nom, email ou téléphone)"); return; }
    const normalized = { ...form, first_name: (form.first_name?.trim() || form.last_name?.trim() || form.email?.trim() || "Invité") };
    form.first_name = normalized.first_name;
    const row: any = {
      ...form,
      marital_status: form.marital_status || null,
      may_invite_partner: inCouple && form.may_invite_partner,
      partner_guest_id: inCouple && form.partner_guest_id ? form.partner_guest_id : null,
    };
    const payload = { ...row, wedding_id: weddingId };
    const res: any = guest?.id
      ? await supabase.from("guests").update(row).eq("id", guest.id).select("id").single()
      : linkToId
        ? await supabase.from("guests").update(row).eq("id", linkToId).select("id").single()
        : await supabase.from("guests").insert(payload).select("id").single();
    // Link both cards so the seating plan keeps the couple together.
    const savedId = res.data?.id;
    if (!res.error && savedId && row.partner_guest_id) {
      await supabase.from("guests").update({ partner_guest_id: savedId } as any).eq("id", row.partner_guest_id).is("partner_guest_id", null);
    }
    if (res.error) toast.error(res.error.message);
    else { toast.success(linkToId && !guest?.id ? "Invité existant mis à jour" : "Invité enregistré"); onSaved(); }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative w-full max-w-md bg-background h-full overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="display text-2xl">{guest?.id ? "Modifier" : "Nouvel invité"}</h2>
          <button onClick={onClose}><X /></button>
        </div>
        {link && (
          <div className={`flex items-center gap-3 px-6 py-3 border-b border-border ${link.kind === "partner" ? "bg-rose-50" : "bg-blue-50"}`}>
            {link.kind === "partner"
              ? <Heart className="w-4 h-4 shrink-0 text-rose-600" />
              : <Link2 className="w-4 h-4 shrink-0 text-blue-700" />}
            <span className={`text-sm ${link.kind === "partner" ? "text-rose-900" : "text-blue-900"}`}>{link.label}</span>
            {onOpenGuest && link.person && (
              <button onClick={() => onOpenGuest(link.person)} className="ml-auto text-[10px] uppercase tracking-widest underline text-foreground/70 hover:text-foreground whitespace-nowrap">
                Voir sa fiche
              </button>
            )}
          </div>
        )}
        <div className="p-6 space-y-4">
          <Field label="Prénom"><input value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} className="input" /></Field>
          <Field label="Nom"><input value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} className="input" /></Field>
          <Field label="Email"><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="input" /></Field>
          <Field label="Téléphone"><input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="input" /></Field>
          <Field label="Groupe">
            <select value={["famille","amis","collegues","autres"].includes(form.group_type) ? form.group_type : (form.group_type ? "__custom" : "")}
              onChange={e => setForm({ ...form, group_type: e.target.value === "__custom" ? "" : e.target.value })} className="input">
              <option value="">— Choisir —</option>
              <option value="famille">Famille</option>
              <option value="amis">Amis</option>
              <option value="collegues">Collègues</option>
              <option value="autres">Autres</option>
              <option value="__custom">Autre (saisir)…</option>
            </select>
            {(!["famille","amis","collegues","autres",""].includes(form.group_type)) && (
              <input value={form.group_type} onChange={e => setForm({ ...form, group_type: e.target.value })} placeholder="Précisez le groupe" className="input mt-2" />
            )}
          </Field>
          <Field label="Côté">
            <select value={form.side} onChange={e => setForm({ ...form, side: e.target.value })} className="input">
              <option value="p1">Marié 1</option><option value="p2">Marié 2</option>
            </select>
          </Field>
          <Field label="Situation">
            <select value={form.marital_status} onChange={e => setForm({ ...form, marital_status: e.target.value })} className="input">
              <option value="">— Non précisé —</option>
              <option value="single">Célibataire</option>
              <option value="married">Marié·e</option>
              <option value="couple">En couple</option>
            </select>
          </Field>
          {inCouple && (
            <div className="space-y-3 border border-border p-3 bg-secondary/30">
              <label className="flex items-start gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.may_invite_partner} onChange={e => setForm({ ...form, may_invite_partner: e.target.checked })} className="w-4 h-4 accent-gold mt-0.5" />
                <span>
                  <span className="font-medium">Autorisé·e à inviter son conjoint·e</span>
                  <span className="block text-xs text-foreground/60 mt-0.5">Sur son formulaire de réponse, il ou elle verra « Nous vous avons donné la main pour inviter votre conjoint·e » et pourra donner son nom. Les deux seront reliés.</span>
                </span>
              </label>
              <Field label="Son conjoint·e déjà dans ma liste (optionnel)">
                <GuestPicker guests={partnerChoices} value={form.partner_guest_id}
                  onChange={id => setForm({ ...form, partner_guest_id: id })}
                  placeholder="Tapez son nom, ex. « Femme de Frank »" />
                <p className="text-xs text-foreground/60 mt-1">Par exemple « Femme de Frank » : quand il donnera son vrai nom, vous pourrez fusionner les deux fiches dans « Réponses à vérifier ».</p>
              </Field>
            </div>
          )}
          <Field label="Statut RSVP">
            <select value={form.rsvp_status} onChange={e => setForm({ ...form, rsvp_status: e.target.value })} className="input">
              <option value="no_response">Sans réponse</option><option value="yes">Confirmé</option><option value="no">Refusé</option>
            </select>
          </Field>
          <Field label="Nombre d'invités"><input type="number" min={1} value={form.guest_count} onChange={e => setForm({ ...form, guest_count: +e.target.value })} className="input" /></Field>
          {!guest?.id && linkable.length > 0 && (
            <Field label="Relier à un invité existant (optionnel)">
              <select value={linkToId} onChange={e => setLinkToId(e.target.value)} className="input">
                <option value="">— Créer un nouvel invité —</option>
                {linkable.map((g: any) => (
                  <option key={g.id} value={g.id}>
                    {g.first_name} {g.last_name || ""}{g.email ? ` · ${g.email}` : ""}
                  </option>
                ))}
              </select>
              {linkToId && (
                <p className="text-xs text-amber-700 mt-1">
                  Les informations saisies remplaceront celles de l'invité existant (aucun doublon ne sera créé).
                </p>
              )}
            </Field>
          )}
          <button onClick={save} className="w-full py-3 bg-soft-black text-ivory text-sm tracking-widest uppercase">Enregistrer</button>
        </div>
        <style>{`.input { width: 100%; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); padding: 0.5rem 0.75rem; outline: none; } .input:focus { border-color: hsl(var(--gold-dark)); }`}</style>
      </div>
    </div>
  );
}

function Field({ label, children }: any) {
  return <div><label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">{label}</label>{children}</div>;
}

/**
 * Panel shown at the top of the guest list when RSVPs came in with a name
 * that doesn't exactly match anyone in the list (same last name only,
 * or same first name only). The couple picks the resolution per line.
 */
function ConflictsPanel({ conflicts, allGuests, onChanged }:
  { conflicts: any[]; allGuests: any[]; onChanged: () => void }) {
  const [open, setOpen] = useState(true);
  const [linkTargets, setLinkTargets] = useState<Record<string, string>>({});
  const byId = new Map(allGuests.map(g => [g.id, g]));

  const merge = async (source: any, targetId: string) => {
    const target = byId.get(targetId);
    if (!target) return;
    if (!confirm(
      `Fusionner « ${source.first_name} ${source.last_name || ""} » (RSVP) dans « ${target.first_name} ${target.last_name || ""} » ?\n\n` +
      (source.is_plus_one
        ? `Le nom donné par l'invité remplacera « ${target.first_name} ${target.last_name || ""} », la réponse sera copiée et le lien avec la personne qui l'invite gardé. La fiche en doublon sera supprimée.`
        : `Le RSVP (statut, menu, régimes, message…) sera copié sur l'invité existant, et la fiche en doublon supprimée.`)
    )) return;
    const { error } = await (supabase as any).rpc("guests_merge", { _source_id: source.id, _target_id: targetId });
    if (error) toast.error(error.message);
    else { toast.success("Fusionné avec succès"); onChanged(); }
  };

  const keepSeparate = async (source: any) => {
    const { error } = await (supabase as any).rpc("guests_clear_review", { _id: source.id });
    if (error) toast.error(error.message);
    else { toast.success("Gardé comme invité séparé"); onChanged(); }
  };

  const reasonLabel = (r?: string) =>
    r === "partner_named" ? "conjoint·e indiqué·e"
    : r === "same_name" ? "même nom"
    : r === "same_last_name" ? "même nom de famille"
    : r === "same_first_name" ? "même prénom"
    : "similaire";

  return (
    <div className="mb-6 border-2 border-orange-400 bg-orange-50">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-3 p-4 text-left">
        <AlertTriangle className="w-5 h-5 text-orange-600 shrink-0" />
        <div className="flex-1">
          <div className="text-sm font-medium text-orange-900">
            {conflicts.length} réponse{conflicts.length > 1 ? "s" : ""} RSVP à vérifier
          </div>
          <div className="text-xs text-orange-800/80">
            Ces personnes ont répondu avec un nom proche d'un invité déjà dans la liste. Vérifiez s'il s'agit du même invité.
          </div>
        </div>
        <span className="text-xs uppercase tracking-widest text-orange-700">{open ? "Masquer" : "Voir"}</span>
      </button>

      {open && (
        <div className="border-t border-orange-200 divide-y divide-orange-100">
          {conflicts.map(source => {
            const suggested = source.possible_match_id ? byId.get(source.possible_match_id) : null;
            const chosen = linkTargets[source.id] || source.possible_match_id || "";
            const others = allGuests
              .filter(g => g.id !== source.id && !g.needs_review)
              .sort((a, b) => `${a.first_name} ${a.last_name || ""}`.localeCompare(`${b.first_name} ${b.last_name || ""}`));
            return (
              <div key={source.id} className="p-4 bg-white">
                <div className="flex flex-wrap items-center gap-2 text-sm mb-3">
                  <span className="font-medium">{source.first_name} {source.last_name}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-orange-100 text-orange-800">
                    RSVP {source.rsvp_status === "yes" ? "confirmé" : source.rsvp_status === "no" ? "refusé" : "reçu"}
                  </span>
                  {source.is_plus_one && byId.get(source.invited_by_id) && (
                    <span className="text-xs text-foreground/70">
                      {source.duplicate_reason === "partner_named" ? "conjoint·e de" : "accompagnant·e de"} <b>{byId.get(source.invited_by_id).first_name} {byId.get(source.invited_by_id).last_name || ""}</b>{source.relation ? ` (${source.relation})` : ""}
                    </span>
                  )}
                  {suggested && (
                    <span className="text-xs text-foreground/60">
                      → suggestion : <b>{suggested.first_name} {suggested.last_name}</b> ({reasonLabel(source.duplicate_reason)})
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={chosen}
                    onChange={e => setLinkTargets(t => ({ ...t, [source.id]: e.target.value }))}
                    className="text-sm border border-border px-2 py-1.5 bg-white min-w-[220px]"
                  >
                    <option value="">— Choisir l'invité à fusionner —</option>
                    {others.map(g => (
                      <option key={g.id} value={g.id}>{g.first_name} {g.last_name || ""}</option>
                    ))}
                  </select>

                  <button
                    onClick={() => chosen && merge(source, chosen)}
                    disabled={!chosen}
                    className="px-3 py-1.5 bg-orange-600 text-white text-xs uppercase tracking-widest flex items-center gap-2 disabled:opacity-40"
                  >
                    <Merge className="w-3 h-3" /> Fusionner
                  </button>

                  <button
                    onClick={() => keepSeparate(source)}
                    className="px-3 py-1.5 border border-border text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-secondary"
                  >
                    <Check className="w-3 h-3" /> Garder séparé
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  VIEW LIST — full guest list with RSVP correspondence              */
/* ------------------------------------------------------------------ */

const norm = (s?: string | null) => (s || "")
  .toLowerCase()
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]/g, "");

// Split a name into normalized tokens (handles multi-word names, hyphens, spaces).
const tokens = (s?: string | null) => (s || "")
  .toLowerCase()
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .split(/[^a-z0-9]+/)
  .filter(t => t.length > 0);

// Levenshtein distance (small strings; typo tolerance for names like OUENSSAVI/OUENSAVI).
function editDistance(a: string, b: string) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  const dp: number[] = new Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]; dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[n];
}
// Two tokens are "similar" if equal, one is a prefix of the other (≥3 chars), or edit distance ≤1 (≥4) / ≤2 (≥7).
function tokenSim(a: string, b: string) {
  if (!a || !b) return false;
  if (a === b) return true;
  const min = Math.min(a.length, b.length);
  if (min >= 3 && (a.startsWith(b) || b.startsWith(a))) return true;
  const d = editDistance(a, b);
  if (min >= 7) return d <= 2;
  if (min >= 4) return d <= 1;
  return false;
}
// Count how many roster tokens have a fuzzy match in guest tokens.
function coverage(rTokens: string[], gTokens: string[]) {
  let hits = 0;
  const used = new Set<number>();
  for (const rt of rTokens) {
    const idx = gTokens.findIndex((gt, i) => !used.has(i) && tokenSim(rt, gt));
    if (idx >= 0) { hits++; used.add(idx); }
  }
  return hits;
}

// Score a roster entry against a guest. Returns { score, kind } where kind is:
//   'exact'  → auto-match (all roster tokens covered, ≥2 tokens or full guest coverage)
//   'partial'→ possible conflict (some overlap)
//   'none'   → no meaningful overlap
function scoreMatch(rTokens: string[], gTokens: string[]): { score: number; kind: "exact" | "partial" | "none" } {
  if (!rTokens.length || !gTokens.length) return { score: 0, kind: "none" };
  const rHits = coverage(rTokens, gTokens);
  const gHits = coverage(gTokens, rTokens);
  const rCov = rHits / rTokens.length;
  const gCov = gHits / gTokens.length;
  // Exact: every roster token matches AND (roster has ≥2 tokens OR every guest token also matches)
  if (rCov === 1 && (rTokens.length >= 2 || gCov === 1)) return { score: 1, kind: "exact" };
  if (gCov === 1 && (gTokens.length >= 2 || rCov === 1)) return { score: 1, kind: "exact" };
  if (rHits >= 1 || gHits >= 1) return { score: (rCov + gCov) / 2, kind: "partial" };
  return { score: 0, kind: "none" };
}

function ViewListDrawer({ weddingId, guests, roster, side, partner1, partner2, onClose, onOpenGuest, onChanged }:
  { weddingId: string; guests: any[]; roster: any[]; side: string; partner1: string; partner2: string; onClose: () => void; onOpenGuest: (g: any) => void; onChanged: () => void }) {
  const [currentSide, setCurrentSide] = useState(side);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "yes" | "no" | "pending" | "conflict">("all");


  const sideRoster = roster.filter(r => sideKey(r.side) === currentSide);
  const sideGuests = guests.filter(g => sideKey(g.side) === currentSide && !g.is_plus_one);

  // For each roster entry, compute exact match + list of partial (conflict) candidates.
  const rows = sideRoster
    .map((r) => {
      const rTok = [...tokens(r.first_name), ...tokens(r.last_name)];
      const rejected: string[] = Array.isArray(r.rejected_guest_ids) ? r.rejected_guest_ids : [];

      // Manual override — user validated this pair earlier.
      if (r.matched_guest_id) {
        const forced = sideGuests.find(g => g.id === r.matched_guest_id);
        if (forced) return { roster: r, exact: forced, partials: [] as any[], confirmed: true };
      }

      const scored = sideGuests
        .filter(g => !rejected.includes(g.id))
        .map(g => {
          const gTok = [...tokens(g.first_name), ...tokens(g.last_name)];
          return { g, ...scoreMatch(rTok, gTok) };
        })
        .filter(s => s.kind !== "none")
        .sort((a, b) => b.score - a.score);

      const exacts = scored.filter(s => s.kind === "exact");
      const partials = scored.filter(s => s.kind === "partial").map(s => s.g);
      // If exactly one 'exact' match → auto-confirm. If multiple exacts → treat as conflict.
      if (exacts.length === 1) return { roster: r, exact: exacts[0].g, partials, confirmed: false };
      if (exacts.length > 1) return { roster: r, exact: null as any, partials: [...exacts.map(s => s.g), ...partials], confirmed: false };
      return { roster: r, exact: null as any, partials, confirmed: false };
    })
    .sort((a, b) => `${a.roster.first_name} ${a.roster.last_name || ""}`.localeCompare(`${b.roster.first_name} ${b.roster.last_name || ""}`));

  const rosterIds = new Set<string>();
  rows.forEach(r => { if (r.exact) rosterIds.add(r.exact.id); r.partials.forEach(p => rosterIds.add(p.id)); });
  const unlisted = sideGuests.filter(g => !rosterIds.has(g.id) && !isPending(g.rsvp_status));

  const q = norm(search);
  const matchesStatus = (r: any) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "conflict") return !r.exact && r.partials.length > 0;
    if (statusFilter === "pending") return !r.exact && r.partials.length === 0;
    if (statusFilter === "yes") return isConfirmed(r.exact?.rsvp_status);
    if (statusFilter === "no") return isDeclined(r.exact?.rsvp_status);
    return true;
  };
  const searchedRows = q ? rows.filter(r =>
    norm(`${r.roster.first_name} ${r.roster.last_name || ""} ${r.roster.email || ""}`).includes(q) ||
    (r.exact && norm(`${r.exact.first_name} ${r.exact.last_name || ""} ${r.exact.email || ""}`).includes(q)) ||
    r.partials.some(p => norm(`${p.first_name} ${p.last_name || ""} ${p.email || ""}`).includes(q))
  ) : rows;
  const filteredRows = searchedRows.filter(matchesStatus);
  const filteredUnlisted = (statusFilter === "all" || statusFilter === "yes" || statusFilter === "no")
    ? (q ? unlisted.filter(g => norm(`${g.first_name} ${g.last_name || ""} ${g.email || ""}`).includes(q)) : unlisted)
        .filter(g => statusFilter === "all" ? true : statusFilter === "yes" ? isConfirmed(g.rsvp_status) : isDeclined(g.rsvp_status))
    : [];


  const stats = {
    total: rows.length,
    yes: rows.filter(r => isConfirmed(r.exact?.rsvp_status)).length,
    no: rows.filter(r => isDeclined(r.exact?.rsvp_status)).length,
    pending: rows.filter(r => !r.exact && r.partials.length === 0).length,
    conflicts: rows.filter(r => !r.exact && r.partials.length > 0).length,
    unlisted: unlisted.length,
  };

  const seedFromGuests = async () => {
    if (!confirm("Copier les invités actuels de ce côté dans la liste maître ?")) return;
    setSaving(true);
    const payload = sideGuests.map(g => ({
      wedding_id: weddingId, side: currentSide,
      first_name: g.first_name, last_name: g.last_name, email: g.email, phone: g.phone,
    }));
    const { error } = await (supabase as any).from("guest_roster").insert(payload);
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success(`${payload.length} invités enregistrés dans la liste maître`); onChanged(); }
  };

  const removeRoster = async (id: string) => {
    if (!confirm("Retirer cette entrée de la liste maître ? (les réponses RSVP reçues restent intactes)")) return;
    const { error } = await (supabase as any).from("guest_roster").delete().eq("id", id);
    if (error) toast.error(error.message); else onChanged();
  };

  const confirmMatch = async (rosterId: string, guestId: string) => {
    const { error } = await (supabase as any).from("guest_roster").update({ matched_guest_id: guestId }).eq("id", rosterId);
    if (error) toast.error(error.message); else { toast.success("Correspondance confirmée"); onChanged(); }
  };

  const rejectMatch = async (rosterRow: any, guestId: string) => {
    const rejected: string[] = Array.isArray(rosterRow.rejected_guest_ids) ? [...rosterRow.rejected_guest_ids] : [];
    if (!rejected.includes(guestId)) rejected.push(guestId);
    const patch: any = { rejected_guest_ids: rejected };
    if (rosterRow.matched_guest_id === guestId) patch.matched_guest_id = null;
    const { error } = await (supabase as any).from("guest_roster").update(patch).eq("id", rosterRow.id);
    if (error) toast.error(error.message); else onChanged();
  };

  const unlinkMatch = async (rosterId: string) => {
    const { error } = await (supabase as any).from("guest_roster").update({ matched_guest_id: null }).eq("id", rosterId);
    if (error) toast.error(error.message); else onChanged();
  };

  const rowBadge = (r: any) => {
    if (r.exact) {
      const s = r.exact.rsvp_status;
      const suffix = r.confirmed ? " (validé)" : "";
      if (s === "yes") return <span className="text-[10px] uppercase tracking-widest px-2 py-1 bg-green-100 text-green-800 border border-green-300">✓ Confirmé{suffix}</span>;
      if (s === "no") return <span className="text-[10px] uppercase tracking-widest px-2 py-1 bg-red-100 text-red-800 border border-red-300">✗ Refusé{suffix}</span>;
      return <span className="text-[10px] uppercase tracking-widest px-2 py-1 bg-blue-100 text-blue-800 border border-blue-300">Reçu{suffix}</span>;
    }
    if (r.partials.length > 0) return <span className="text-[10px] uppercase tracking-widest px-2 py-1 bg-orange-100 text-orange-800 border border-orange-300">⚠ Conflit possible</span>;
    return <span className="text-[10px] uppercase tracking-widest px-2 py-1 bg-secondary text-foreground/60 border border-border">Pas de réponse</span>;
  };

  return (
    <div className="fixed inset-0 z-50 flex" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative ml-auto w-full max-w-5xl bg-background h-full overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 className="display text-2xl">Liste maître des invités</h2>
            <p className="text-xs text-foreground/60 mt-1">Ta liste initiale reste ici même si tu vides le tableau. Le matching tolère l'ordre, les accents, les fautes de frappe et les prénoms/noms multiples.</p>
          </div>
          <button onClick={onClose}><X /></button>
        </div>

        <div className="px-6 py-3 bg-secondary/50 text-xs flex flex-wrap gap-3 items-center">
          <div className="flex bg-card border border-border">
            {[["p1", partner1 || "Marié 1"], ["p2", partner2 || "Marié 2"]].map(([v, l]) => (
              <button key={v} onClick={() => setCurrentSide(v)} className={`px-4 py-1.5 text-xs uppercase tracking-widest ${currentSide === v ? "bg-gradient-gold text-soft-black" : "hover:bg-secondary"}`}>{l}</button>
            ))}
          </div>
          <span><strong>{stats.total}</strong> dans la liste maître</span>
          <span className="text-green-700">✓ {stats.yes} confirmés</span>
          <span className="text-red-700">✗ {stats.no} refusés</span>
          <span className="text-foreground/60">— {stats.pending} sans réponse</span>
          {stats.conflicts > 0 && <span className="text-orange-700">⚠ {stats.conflicts} conflit(s)</span>}
          {stats.unlisted > 0 && <span className="text-blue-700">+ {stats.unlisted} hors liste</span>}
        </div>

        <div className="px-6 py-3 border-b border-border space-y-2">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher dans la liste maître..."
            className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-2 px-3 text-sm focus:outline-none" />
          <div className="flex flex-wrap gap-1.5">
            {([
              ["all", `Tous (${stats.total})`],
              ["yes", `✓ Confirmés (${stats.yes})`],
              ["no", `✗ Refusés (${stats.no})`],
              ["pending", `Sans réponse (${stats.pending})`],
              ["conflict", `⚠ Conflits (${stats.conflicts})`],
            ] as const).map(([v, l]) => (
              <button key={v} onClick={() => setStatusFilter(v)}
                className={`px-3 py-1 text-[10px] uppercase tracking-widest border ${statusFilter === v ? "bg-soft-black text-ivory border-soft-black" : "bg-card border-border hover:bg-secondary"}`}>
                {l}
              </button>
            ))}
          </div>
        </div>


        {sideRoster.length === 0 && (
          <div className="px-6 py-4 bg-gold-dark/10 border-b border-gold-dark/30 text-sm flex items-center justify-between gap-4">
            <span>La liste maître de ce côté est vide. Tu peux la remplir avec tes invités actuels pour démarrer le matching.</span>
            <button onClick={seedFromGuests} disabled={saving || sideGuests.length === 0} className="px-4 py-2 bg-soft-black text-ivory text-xs uppercase tracking-widest disabled:opacity-50">
              {saving ? "…" : `Utiliser mes ${sideGuests.length} invités`}
            </button>
          </div>
        )}

        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary sticky top-0">
              <tr>
                <th className="w-10 p-2 text-foreground/40">#</th>
                {["Prénom", "Nom", "Email", "Téléphone", "Statut", "Détail", ""].map(h => <th key={h} className="text-left p-2 text-xs uppercase tracking-wider">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r, i) => {
                const g = r.exact || r.partials[0];
                const isConflict = !r.exact && r.partials.length > 0;
                return (
                <tr key={r.roster.id}
                  onClick={() => g && onOpenGuest(g)}
                  className={`border-t border-border ${g ? "cursor-pointer" : ""} hover:bg-secondary/40 ${isConflict ? "bg-orange-50" : r.exact?.rsvp_status === "yes" ? "bg-green-50/40" : ""}`}>
                  <td className="text-center text-xs text-foreground/40">{i + 1}</td>
                  <td className="p-2">{r.roster.first_name}</td>
                  <td className="p-2">{r.roster.last_name}</td>
                  <td className="p-2 text-foreground/70">{r.roster.email || (r.exact?.email)}</td>
                  <td className="p-2 text-foreground/70">{r.roster.phone || (r.exact?.phone)}</td>
                  <td className="p-2">{rowBadge(r)}</td>
                  <td className="p-2 text-xs text-foreground/60">
                    {r.exact ? (
                      <div className="flex items-center gap-2">
                        <span>→ {r.exact.first_name} {r.exact.last_name || ""}</span>
                        {r.confirmed && (
                          <button onClick={(e) => { e.stopPropagation(); unlinkMatch(r.roster.id); }}
                            className="text-[10px] underline text-foreground/50 hover:text-destructive">annuler</button>
                        )}
                      </div>
                    ) : isConflict ? (
                      <div className="space-y-1">
                        {r.partials.slice(0, 3).map(p => (
                          <div key={p.id} className="flex items-center gap-2">
                            <span className="flex-1">Peut-être : <strong>{p.first_name} {p.last_name || ""}</strong>{p.rsvp_status ? ` (${p.rsvp_status === "yes" ? "oui" : p.rsvp_status === "no" ? "non" : "?"})` : ""}</span>
                            <button onClick={(e) => { e.stopPropagation(); confirmMatch(r.roster.id, p.id); }}
                              className="px-2 py-0.5 text-[10px] uppercase tracking-widest bg-green-600 text-white hover:bg-green-700">Confirmer</button>
                            <button onClick={(e) => { e.stopPropagation(); rejectMatch(r.roster, p.id); }}
                              className="px-2 py-0.5 text-[10px] uppercase tracking-widest border border-border hover:bg-secondary">Rejeter</button>
                          </div>
                        ))}
                      </div>
                    ) : ""}
                  </td>
                  <td className="p-2 text-right">
                    <button onClick={(e) => { e.stopPropagation(); removeRoster(r.roster.id); }} title="Retirer de la liste maître" className="text-foreground/30 hover:text-destructive"><Trash2 className="w-3 h-3" /></button>
                  </td>
                </tr>
              );})}
              {filteredUnlisted.length > 0 && (
                <>
                  <tr><td colSpan={8} className="p-2 bg-blue-50 text-[10px] uppercase tracking-widest text-blue-800">Réponses reçues hors liste maître</td></tr>
                  {filteredUnlisted.map((g, i) => (
                    <tr key={g.id} onClick={() => onOpenGuest(g)} className="border-t border-border cursor-pointer hover:bg-secondary/40 bg-blue-50/30">
                      <td className="text-center text-xs text-foreground/40">+{i + 1}</td>
                      <td className="p-2">{g.first_name}</td>
                      <td className="p-2">{g.last_name}</td>
                      <td className="p-2 text-foreground/70">{g.email}</td>
                      <td className="p-2 text-foreground/70">{g.phone}</td>
                      <td className="p-2"><span className="text-[10px] uppercase tracking-widest px-2 py-1 bg-blue-100 text-blue-800 border border-blue-300">Hors liste</span></td>
                      <td className="p-2 text-xs text-foreground/60">A répondu {g.rsvp_status === "yes" ? "oui" : g.rsvp_status === "no" ? "non" : ""}</td>
                      <td></td>
                    </tr>
                  ))}
                </>
              )}
              {filteredRows.length === 0 && filteredUnlisted.length === 0 && <tr><td colSpan={8} className="p-12 text-center text-foreground/50">{q ? "Aucun résultat pour cette recherche" : "Aucune entrée dans la liste maître de ce côté"}</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-border flex justify-between items-center gap-3">
          <button
            onClick={() => {
              const FILTER_LABELS: Record<string, string> = {
                all: "Tous", yes: "Confirmés", no: "Refusés", pending: "Sans réponse", conflict: "Conflits",
              };
              const doc = new jsPDF({ orientation: "landscape" });
              const sideLabel = currentSide === "p1" ? partner1 : partner2;
              doc.setFontSize(14); doc.text(`Liste maître des invités — Côté ${sideLabel}`, 14, 15);
              doc.setFontSize(10); doc.setTextColor(120);
              doc.text(`Filtre : ${FILTER_LABELS[statusFilter]}${search ? ` · Recherche : « ${search} »` : ""} — ${filteredRows.length} entrée(s) exportée(s) sur ${rows.length} — ${new Date().toLocaleDateString("fr-FR")}`, 14, 22);
              autoTable(doc, {
                startY: 28,
                head: [["#", "Prénom", "Nom", "Email", "Téléphone", "Statut", "Correspondance"]],
                body: filteredRows.map((r, i) => {
                  const s = r.exact?.rsvp_status;
                  const statusLabel = r.exact
                    ? (s === "yes" ? "✓ Confirmé" : s === "no" ? "✗ Refusé" : "Reçu")
                    : (r.partials.length > 0 ? "⚠ Conflit possible" : "Pas de réponse");
                  const match = r.exact
                    ? `${r.exact.first_name} ${r.exact.last_name || ""}${r.confirmed ? " (validé)" : ""}`
                    : r.partials.length > 0
                      ? r.partials.slice(0, 3).map(p => `? ${p.first_name} ${p.last_name || ""}`).join(" | ")
                      : "";
                  return [String(i + 1), r.roster.first_name || "", r.roster.last_name || "", r.roster.email || "", r.roster.phone || "", statusLabel, match];
                }),
                styles: { fontSize: 8, cellPadding: 2 },
                headStyles: { fillColor: [30, 30, 30], textColor: 255 },
              });
              if (filteredUnlisted.length > 0) {
                autoTable(doc, {
                  head: [["Réponses reçues hors liste maître"]],
                  body: filteredUnlisted.map(g => [`${g.first_name} ${g.last_name || ""} — ${g.email || ""} — RSVP ${g.rsvp_status === "yes" ? "oui" : g.rsvp_status === "no" ? "non" : g.rsvp_status || ""}`]),
                  styles: { fontSize: 8, cellPadding: 2 },
                  headStyles: { fillColor: [180, 200, 220], textColor: 20 },
                });
              }
              doc.save(`liste-maitre-${currentSide}-${statusFilter}.pdf`);
            }}
            className="px-4 py-2 border border-border text-sm flex items-center gap-2 hover:bg-secondary"
          >
            <FileText className="w-4 h-4" /> Exporter la liste en PDF
          </button>
          <button onClick={onClose} className="px-6 py-2 bg-soft-black text-ivory text-sm uppercase tracking-widest">Fermer</button>
        </div>
      </div>
    </div>
  );
}


