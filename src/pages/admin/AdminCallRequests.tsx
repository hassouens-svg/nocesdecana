import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, RefreshCw, Trash2, Phone, Mail, CalendarClock, ChevronDown, ChevronUp } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

type CallRequest = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  preferred_date: string;
  preferred_slot: string;
  message: string | null;
  status: "new" | "contacted" | "scheduled" | "done";
  created_at: string;
};

const STATUSES: { value: CallRequest["status"]; label: string; cls: string }[] = [
  { value: "new", label: "Nouveau", cls: "bg-amber-100 text-amber-800 border-amber-300" },
  { value: "contacted", label: "Contacté", cls: "bg-blue-100 text-blue-800 border-blue-300" },
  { value: "scheduled", label: "Planifié", cls: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  { value: "done", label: "Terminé", cls: "bg-slate-100 text-slate-600 border-slate-300" },
];

const statusMeta = (s: CallRequest["status"]) => STATUSES.find((x) => x.value === s) || STATUSES[0];

export default function AdminCallRequests() {
  const [requests, setRequests] = useState<CallRequest[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<"all" | CallRequest["status"]>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = async () => {
    setRefreshing(true);
    const { data, error } = await (supabase as any)
      .from("call_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setRequests((data as CallRequest[]) || []);
    setRefreshing(false);
  };

  useEffect(() => { void load(); }, []);

  const setStatus = async (id: string, status: CallRequest["status"]) => {
    const { error } = await (supabase as any).from("call_requests").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    setRequests((prev) => prev?.map((r) => (r.id === id ? { ...r, status } : r)) || null);
    toast.success("Statut mis à jour");
  };

  const remove = async (id: string) => {
    const { error } = await (supabase as any).from("call_requests").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setRequests((prev) => prev?.filter((r) => r.id !== id) || null);
    if (openId === id) setOpenId(null);
    toast.success("Demande supprimée");
  };

  const filtered = requests?.filter((r) => filter === "all" || r.status === filter) || [];
  const newCount = requests?.filter((r) => r.status === "new").length || 0;

  return (
    <AdminLayout title="Demandes d'échange">
      <div className="max-w-4xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {newCount > 0 ? (
              <span className="font-medium text-slate-900">{newCount} nouvelle{newCount > 1 ? "s" : ""} demande{newCount > 1 ? "s" : ""} d'échange</span>
            ) : (
              "Aucune nouvelle demande"
            )}
          </p>
          <button
            onClick={() => void load()}
            className="px-3 py-2 border border-slate-300 text-xs rounded flex items-center gap-2 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} /> Actualiser
          </button>
        </div>

        {/* Filtres par statut */}
        <div className="flex flex-wrap gap-2">
          {[{ value: "all" as const, label: "Toutes" }, ...STATUSES].map((s) => (
            <button
              key={s.value}
              onClick={() => setFilter(s.value)}
              className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                filter === s.value
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-300 hover:border-slate-500"
              }`}
            >
              {s.label}
              {s.value !== "all" && requests ? ` (${requests.filter((r) => r.status === s.value).length})` : ""}
            </button>
          ))}
        </div>

        {!requests ? (
          <div className="flex justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded p-10 text-center text-sm text-slate-500">
            Aucune demande pour le moment. Les créneaux réservés depuis la page « L'équipe » apparaîtront ici.
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((r) => {
              const open = openId === r.id;
              const meta = statusMeta(r.status);
              return (
                <div key={r.id} className={`bg-white border rounded overflow-hidden ${r.status === "new" ? "border-amber-400/60" : "border-slate-200"}`}>
                  <button
                    onClick={() => setOpenId(open ? null : r.id)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
                  >
                    <span className={`shrink-0 px-2 py-1 rounded-full border text-[10px] font-semibold uppercase tracking-wide ${meta.cls}`}>
                      {meta.label}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm truncate ${r.status === "new" ? "font-semibold text-slate-900" : "text-slate-700"}`}>
                        {r.first_name} {r.last_name}
                      </div>
                      <div className="text-xs text-slate-500 truncate flex items-center gap-1">
                        <CalendarClock className="w-3 h-3" />
                        {format(parseISO(r.preferred_date), "EEEE d MMMM", { locale: fr })} à {r.preferred_slot}
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-400 shrink-0 hidden sm:block">
                      {format(parseISO(r.created_at), "d MMM · HH:mm", { locale: fr })}
                    </div>
                    {open ? <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />}
                  </button>
                  {open && (
                    <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-3">
                      <div className="grid sm:grid-cols-2 gap-2 text-sm text-slate-700">
                        <div className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <a href={`mailto:${r.email}`} className="hover:underline">{r.email}</a>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {r.phone ? <a href={`tel:${r.phone}`} className="hover:underline">{r.phone}</a> : <span className="text-slate-400">Non renseigné</span>}
                        </div>
                      </div>
                      {r.message && (
                        <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed bg-slate-50 border border-slate-100 rounded p-3">
                          « {r.message} »
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={r.status}
                          onChange={(e) => void setStatus(r.id, e.target.value as CallRequest["status"])}
                          className="px-3 py-2 border border-slate-300 text-xs rounded bg-white"
                        >
                          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                        <a
                          href={`mailto:${r.email}?subject=${encodeURIComponent("Votre échange avec l'équipe Noces de Cana")}`}
                          className="px-3 py-2 bg-slate-900 text-white text-xs rounded flex items-center gap-2 hover:bg-slate-800"
                        >
                          <Mail className="w-3.5 h-3.5" /> Contacter
                        </a>
                        {r.phone && (
                          <a
                            href={`tel:${r.phone}`}
                            className="px-3 py-2 border border-slate-300 text-slate-700 text-xs rounded flex items-center gap-2 hover:bg-slate-50"
                          >
                            <Phone className="w-3.5 h-3.5" /> Appeler
                          </a>
                        )}
                        <button
                          onClick={() => void remove(r.id)}
                          className="px-3 py-2 border border-red-200 text-red-600 text-xs rounded flex items-center gap-2 hover:bg-red-50 ml-auto"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Supprimer
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
