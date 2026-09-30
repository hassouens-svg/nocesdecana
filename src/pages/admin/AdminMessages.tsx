import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Mail, MailOpen, Trash2, RefreshCw, Reply, Send, PenSquare } from "lucide-react";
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
    setReplyText("");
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

  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [compose, setCompose] = useState({ to: "", name: "", subject: "", message: "" });

  const sendMail = async (payload: Record<string, unknown>) => {
    setSending(true);
    const { data, error } = await supabase.functions.invoke("admin-send-email", { body: payload });
    setSending(false);
    if (error || (data as { error?: string })?.error) {
      let details = (data as { error?: string })?.error || error?.message || "Erreur";
      try { const ctx = (error as { context?: Response })?.context; if (ctx) details = (await ctx.json()).error || details; } catch { /* ignore */ }
      toast.error(`Envoi impossible : ${details}`);
      return false;
    }
    toast.success("Email envoyé !");
    return true;
  };

  const sendReply = async (m: Msg) => {
    if (!replyText.trim()) return toast.error("Écrivez votre réponse.");
    const ok = await sendMail({
      to: m.email, name: m.name,
      subject: `Re: ${m.subject || "Votre message — Noces de Cana"}`,
      message: replyText, originalMessage: m.message.slice(0, 4000), supportMessageId: m.id,
    });
    if (ok) setReplyText("");
  };

  const sendCompose = async () => {
    if (!compose.to || !compose.subject || !compose.message) return toast.error("Destinataire, sujet et message requis.");
    const ok = await sendMail(compose);
    if (ok) { setCompose({ to: "", name: "", subject: "", message: "" }); setComposeOpen(false); }
  };

  const field = "w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-slate-900";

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
          <div className="flex gap-2">
          <button
            onClick={() => setComposeOpen((v) => !v)}
            className="px-3 py-2 bg-slate-900 text-white text-xs rounded flex items-center gap-2 hover:bg-slate-800"
          >
            <PenSquare className="w-3.5 h-3.5" /> Nouvel email
          </button>
          <button
            onClick={() => void load()}
            className="px-3 py-2 border border-slate-300 text-xs rounded flex items-center gap-2 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} /> Actualiser
          </button>
          </div>
        </div>

        {composeOpen && (
          <div className="bg-white border border-slate-200 rounded p-4 space-y-3">
            <div className="text-sm font-medium text-slate-900">Envoyer un email depuis noreply@notify.nocesdecana.app</div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input className={field} type="email" placeholder="Email du destinataire" value={compose.to} onChange={(e) => setCompose({ ...compose, to: e.target.value })} />
              <input className={field} placeholder="Prénom (optionnel)" value={compose.name} onChange={(e) => setCompose({ ...compose, name: e.target.value })} />
            </div>
            <input className={field} placeholder="Sujet" value={compose.subject} onChange={(e) => setCompose({ ...compose, subject: e.target.value })} />
            <textarea className={field} rows={6} placeholder="Votre message" value={compose.message} onChange={(e) => setCompose({ ...compose, message: e.target.value })} />
            <button disabled={sending} onClick={() => void sendCompose()} className="px-4 py-2 bg-slate-900 text-white text-xs rounded flex items-center gap-2 hover:bg-slate-800 disabled:opacity-50">
              {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} Envoyer
            </button>
          </div>
        )}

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
                      <textarea
                        className={`${field} mt-4`}
                        rows={5}
                        placeholder={`Répondre à ${m.name}…`}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                      />
                      <div className="flex flex-wrap gap-2 mt-3">
                        <button
                          disabled={sending}
                          onClick={() => void sendReply(m)}
                          className="px-3 py-2 bg-slate-900 text-white text-xs rounded flex items-center gap-2 hover:bg-slate-800 disabled:opacity-50"
                        >
                          {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} Envoyer la réponse
                        </button>
                        <a
                          href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject || "Votre message — Noces de Cana")}`}
                          className="px-3 py-2 border border-slate-300 text-slate-700 text-xs rounded flex items-center gap-2 hover:bg-slate-50"
                        >
                          <Reply className="w-3.5 h-3.5" /> Ouvrir ma messagerie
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
