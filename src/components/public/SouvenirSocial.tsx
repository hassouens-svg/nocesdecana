import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Eye, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";

type Comment = { id: string; author_name: string; content: string; created_at: string };

export function SouvenirSocial({ photoId, views, commentCount }: { photoId: string; views: number; commentCount: number }) {
  const [v, setV] = useState(views);
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [count, setCount] = useState(commentCount);
  const [name, setName] = useState(() => { try { return localStorage.getItem("ndc_comment_name") || ""; } catch { return ""; } });
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const key = `ndc_viewed_${photoId}`;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch { /* ignore */ }
    supabase.rpc("souvenir_add_view" as any, { _photo_id: photoId }).then(({ error }) => { if (!error) setV(x => x + 1); });
  }, [photoId]);

  async function loadComments() {
    const { data } = await supabase.rpc("souvenir_get_comments" as any, { _photo_id: photoId });
    setComments((data as any) || []);
  }
  function toggle() { setOpen(o => !o); if (!comments) loadComments(); }

  async function send() {
    if (!name.trim() || !text.trim()) { toast.error("Indiquez votre prénom et un message"); return; }
    setSending(true);
    const { error } = await supabase.rpc("souvenir_add_comment" as any, { _photo_id: photoId, _name: name, _content: text });
    setSending(false);
    if (error) { toast.error("Commentaire non envoyé"); return; }
    try { localStorage.setItem("ndc_comment_name", name.trim()); } catch { /* ignore */ }
    setText(""); setCount(c => c + 1); loadComments();
  }

  return (
    <div className="px-4 py-3 border-t border-soft-black/5">
      <div className="flex items-center justify-between text-xs text-soft-black/60">
        <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {v.toLocaleString("fr-FR")} vue{v > 1 ? "s" : ""}</span>
        <button onClick={toggle} className="flex items-center gap-1 hover:text-soft-black">
          <MessageCircle className="w-3.5 h-3.5" /> {count} commentaire{count > 1 ? "s" : ""}
        </button>
      </div>
      {open && (
        <div className="mt-3 space-y-3">
          {comments?.map(c => (
            <div key={c.id} className="flex gap-2">
              <div className="w-7 h-7 shrink-0 rounded-full bg-gold-light/40 flex items-center justify-center text-xs text-gold-dark">{c.author_name.charAt(0).toUpperCase()}</div>
              <div className="bg-soft-black/5 rounded-2xl px-3 py-2 text-sm">
                <div className="font-medium text-xs">{c.author_name}</div>
                <div className="whitespace-pre-wrap">{c.content}</div>
              </div>
            </div>
          ))}
          <div className="space-y-2">
            {!localStorage.getItem("ndc_comment_name") && (
              <input value={name} onChange={e => setName(e.target.value)} maxLength={60} placeholder="Votre prénom"
                className="w-full border border-soft-black/15 px-3 py-2 text-sm bg-white" />
            )}
            <div className="flex gap-2">
              <input value={text} onChange={e => setText(e.target.value)} maxLength={500} placeholder="Écrire un commentaire…"
                onKeyDown={e => e.key === "Enter" && send()}
                className="flex-1 border border-soft-black/15 px-3 py-2 text-sm bg-white rounded-full" />
              <button onClick={send} disabled={sending} className="text-gold-dark disabled:opacity-50"><Send className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
