import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Mail, MailOpen, Trash2, RefreshCw, Reply } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

type Msg = {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  source: string | null;
  read: boolean;
  created_at: string;
};

export default function AdminMessages() {
  const [messages, setMessages] = useState<Msg[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    const { data, error } = await supabase
      .from("support_messages")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setMessages((data as Msg[]) || []);
    setRefreshing(false);
  };

  useEffect(() => { void load(); }, []);

  const toggleOpen = async (m: Msg) => {
    const next = openId === m.id ? null : m.id;
    setOpenId(next);
    if (next && !m.read) {
      const { error } = await supabase.from("support_messages").update({ read: true }).eq("id", m.id);
      if (!error) {
        setMessages((prev) => prev?.map((x) => (x.id === m.id ? { ...x, read: true } : x)) || null);
      }
    }
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("support_messages").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setMessages((prev) => prev?.filter((x) => x.id !== id) || null);
    if (openId === id) setOpenId(null);
    toast.success("Message supprimé");
  };

  const unread = messages?.filter((m) => !m.read).length || 0;

  return (
    <AdminLayout title="Messages de contact">
      <div className="max-w-3xl space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600">
            {unread > 0 ? (
              <span className="font-medium text-slate-900">{unread} message{unread > 1 ? "s" : ""} non lu{unread > 1 ? "s" : ""}</span>
            ) : (
              "Tous les messages sont lus"
            )}
          </p>
          <button
            onClick={() => void load()}
            className="px-3 py-2 border border-slate-300 text-xs rounded flex items-center gap-2 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} /> Actualiser
          </button>
        </div>

        {!messages ? (
          <div className="flex justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
        ) : messages.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded p-10 text-center text-sm text-slate-500">
            Aucun message pour le moment. Les messages envoyés via le bouton « Contact » du site apparaîtront ici.
          </div>
        ) : (
          <div className="space-y-2">
            {messages.map((m) => {
              const open = openId === m.id;
              return (
                <div key={m.id} className={`bg-white border rounded overflow-hidden transition-colors ${m.read ? "border-slate-200" : "border-amber-400/60"}`}>
                  <button
                    onClick={() => void toggleOpen(m)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
                  >
                    <span className={`shrink-0 ${m.read ? "text-slate-400" : "text-amber-600"}`}>
                      {m.read ? <MailOpen className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm truncate ${m.read ? "text-slate-700" : "font-semibold text-slate-900"}`}>
                        {m.name}
                        {m.subject ? <span className="text-slate-500 font-normal"> — {m.subject}</span> : null}
                      </div>
                      <div className="text-xs text-slate-500 truncate">{m.email}</div>
                    </div>
                    <div className="text-[11px] text-slate-400 shrink-0">
                      {format(parseISO(m.created_at), "d MMM · HH:mm", { locale: fr })}
                    </div>
                  </button>
                  {open && (
                    <div className="px-4 pb-4 pt-1 border-t border-slate-100">
                      {m.source && <div className="text-[11px] text-slate-400 mb-2">Envoyé depuis : {m.source}</div>}
                      <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{m.message}</p>
                      <div className="flex gap-2 mt-4">
                        <a
                          href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject || "Votre message — Noces de Cana")}`}
                          className="px-3 py-2 bg-slate-900 text-white text-xs rounded flex items-center gap-2 hover:bg-slate-800"
                        >
                          <Reply className="w-3.5 h-3.5" /> Répondre par email
                        </a>
                        <button
                          onClick={() => void remove(m.id)}
                          className="px-3 py-2 border border-red-200 text-red-600 text-xs rounded flex items-center gap-2 hover:bg-red-50"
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
