import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Search, Download, Upload, Trash2, X } from "lucide-react";
import { toast } from "sonner";

export default function Guests() {
  const { wedding } = useWedding();
  const [guests, setGuests] = useState<any[]>([]);
  const [side, setSide] = useState<string>("p1");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("guests").select("*").eq("wedding_id", wedding.id).order("created_at");
    setGuests(data || []);
  };
  useEffect(() => { load(); }, [wedding]);

  if (!wedding) return null;
  const filtered = guests.filter(g => {
    if (g.side && g.side !== side) return false;
    if (search && !`${g.first_name} ${g.last_name} ${g.email}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter !== "all" && g.rsvp_status !== filter) return false;
    return true;
  });

  const counts = {
    total: guests.length,
    yes: guests.filter(g => g.rsvp_status === "yes").length,
    no: guests.filter(g => g.rsvp_status === "no").length,
    pending: guests.filter(g => !g.rsvp_status || g.rsvp_status === "no_response").length,
  };

  const exportCSV = () => {
    const rows = [["Prénom", "Nom", "Email", "Téléphone", "Côté", "Groupe", "RSVP", "Régimes"]];
    filtered.forEach(g => rows.push([g.first_name, g.last_name || "", g.email || "", g.phone || "", g.side || "", g.group_type || "", g.rsvp_status || "", (g.dietary || []).join(";")]));
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "invites.csv"; a.click();
  };

  const importCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const text = await f.text();
    const lines = text.split("\n").slice(1).filter(Boolean);
    const rows = lines.map(l => {
      const m = l.match(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g) || [];
      return m.map(x => x.replace(/^"|"$|,$/g, "").replace(/""/g, '"').trim());
    });
    const inserts = rows.map(r => ({
      wedding_id: wedding.id,
      first_name: r[0] || "Sans nom",
      last_name: r[1] || null,
      email: r[2] || null,
      phone: r[3] || null,
      side: r[4] || null,
    }));
    const { error } = await supabase.from("guests").insert(inserts);
    if (error) toast.error(error.message); else { toast.success(`${inserts.length} invités importés`); load(); }
  };

  const deleteGuest = async (id: string) => {
    if (!confirm("Supprimer cet invité ?")) return;
    await supabase.from("guests").delete().eq("id", id);
    load();
  };

  return (
    <DashboardLayout title="Gestion des invités">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Total" value={counts.total} />
        <Stat label="Confirmés ✓" value={counts.yes} color="text-green-600" />
        <Stat label="Refusés ✗" value={counts.no} color="text-destructive" />
        <Stat label="Sans réponse" value={counts.pending} color="text-orange-600" />
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex bg-card border border-border">
          {["p1", "p2"].map(s => (
            <button key={s} onClick={() => setSide(s)} className={`px-4 py-2 text-sm ${side === s ? "bg-gradient-gold text-soft-black" : "hover:bg-secondary"}`}>
              Côté {s === "p1" ? wedding.partner1_name : wedding.partner2_name}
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
        <label className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2 cursor-pointer hover:bg-secondary">
          <Upload className="w-4 h-4" /> Import
          <input type="file" accept=".csv" hidden onChange={importCSV} />
        </label>
        <button onClick={exportCSV} className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2 hover:bg-secondary"><Download className="w-4 h-4" /> Export</button>
        <button onClick={() => { setEditing({ side }); setOpen(true); }} className="px-4 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Ajouter</button>
      </div>

      <div className="bg-card border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-secondary">
            <tr>{["Prénom", "Nom", "Email", "Téléphone", "Groupe", "RSVP", "Régimes", ""].map(h => <th key={h} className="text-left p-3 font-medium text-xs uppercase tracking-wider">{h}</th>)}</tr>
          </thead>
          <tbody>
            {filtered.map(g => (
              <tr key={g.id} className="border-t border-border hover:bg-secondary/40 cursor-pointer" onClick={() => { setEditing(g); setOpen(true); }}>
                <td className="p-3">{g.first_name}</td>
                <td className="p-3">{g.last_name}</td>
                <td className="p-3 text-foreground/70">{g.email}</td>
                <td className="p-3 text-foreground/70">{g.phone}</td>
                <td className="p-3">{g.group_type}</td>
                <td className="p-3"><RsvpBadge status={g.rsvp_status} /></td>
                <td className="p-3 text-xs">{(g.dietary || []).join(", ")}</td>
                <td className="p-3"><button onClick={(e) => { e.stopPropagation(); deleteGuest(g.id); }} className="text-foreground/40 hover:text-destructive"><Trash2 className="w-4 h-4" /></button></td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={8} className="p-12 text-center text-foreground/50">Aucun invité</td></tr>}
          </tbody>
        </table>
      </div>

      {open && <GuestDrawer guest={editing} weddingId={wedding.id} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />}
    </DashboardLayout>
  );
}

function Stat({ label, value, color = "" }: { label: string; value: number; color?: string }) {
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
    no: { label: "Refusé", cls: "bg-red-100 text-red-800" },
    no_response: { label: "Aucune", cls: "bg-secondary text-foreground/60" },
  };
  const m = map[status || "no_response"] || map.no_response;
  return <span className={`text-[10px] uppercase tracking-widest px-2 py-1 ${m.cls}`}>{m.label}</span>;
}

function GuestDrawer({ guest, weddingId, onClose, onSaved }: any) {
  const [form, setForm] = useState({
    first_name: guest?.first_name || "",
    last_name: guest?.last_name || "",
    email: guest?.email || "",
    phone: guest?.phone || "",
    side: guest?.side || "p1",
    group_type: guest?.group_type || "",
    guest_count: guest?.guest_count || 1,
    rsvp_status: guest?.rsvp_status || "no_response",
    message: guest?.message || "",
  });
  const save = async () => {
    if (!form.first_name) { toast.error("Prénom requis"); return; }
    const payload = { ...form, wedding_id: weddingId };
    const res = guest?.id
      ? await supabase.from("guests").update(form).eq("id", guest.id)
      : await supabase.from("guests").insert(payload);
    if (res.error) toast.error(res.error.message); else { toast.success("Invité enregistré"); onSaved(); }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative w-full max-w-md bg-background h-full overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="display text-2xl">{guest?.id ? "Modifier" : "Nouvel invité"}</h2>
          <button onClick={onClose}><X /></button>
        </div>
        <div className="p-6 space-y-4">
          {[
            ["first_name", "Prénom"], ["last_name", "Nom"], ["email", "Email"], ["phone", "Téléphone"], ["group_type", "Groupe"]
          ].map(([k, l]) => (
            <Field key={k} label={l}><input value={(form as any)[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} className="input" /></Field>
          ))}
          <Field label="Côté">
            <select value={form.side} onChange={e => setForm({ ...form, side: e.target.value })} className="input">
              <option value="p1">Marié 1</option><option value="p2">Marié 2</option>
            </select>
          </Field>
          <Field label="Statut RSVP">
            <select value={form.rsvp_status} onChange={e => setForm({ ...form, rsvp_status: e.target.value })} className="input">
              <option value="no_response">Sans réponse</option><option value="yes">Confirmé</option><option value="no">Refusé</option>
            </select>
          </Field>
          <Field label="Nombre d'invités">
            <input type="number" min={1} value={form.guest_count} onChange={e => setForm({ ...form, guest_count: +e.target.value })} className="input" />
          </Field>
          <button onClick={save} className="w-full py-3 bg-soft-black text-ivory text-sm tracking-widest uppercase">Enregistrer</button>
        </div>
        <style>{`.input { @apply w-full bg-card border border-border focus:border-gold-dark py-2 px-3 focus:outline-none; }`}</style>
      </div>
    </div>
  );
}

function Field({ label, children }: any) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">{label}</label>
      <div className="[&_input]:w-full [&_input]:bg-card [&_input]:border [&_input]:border-border [&_input]:py-2 [&_input]:px-3 [&_input]:focus:border-gold-dark [&_input]:focus:outline-none [&_select]:w-full [&_select]:bg-card [&_select]:border [&_select]:border-border [&_select]:py-2 [&_select]:px-3">
        {children}
      </div>
    </div>
  );
}
