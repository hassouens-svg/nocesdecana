import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

export default function Journal() {
  const { wedding } = useWedding();
  const [entries, setEntries] = useState<any[]>([]);
  const [author, setAuthor] = useState<"p1" | "p2">("p1");
  const [content, setContent] = useState("");

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("journal_entries").select("*").eq("wedding_id", wedding.id).order("created_at", { ascending: false });
    setEntries(data || []);
  };
  useEffect(() => { load(); }, [wedding]);

  if (!wedding) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content) return;
    await supabase.from("journal_entries").insert({ wedding_id: wedding.id, author: author === "p1" ? wedding.partner1_name : wedding.partner2_name, content });
    setContent(""); load();
  };

  return (
    <DashboardLayout title="Journal privé">
      <div className="max-w-2xl mx-auto">
        <div className="bg-card border border-border p-6 mb-8">
          <div className="flex gap-2 mb-3">
            {(["p1", "p2"] as const).map(p => (
              <button key={p} onClick={() => setAuthor(p)} className={`px-3 py-1.5 text-xs uppercase tracking-widest ${author === p ? "bg-gradient-gold text-soft-black" : "border border-border"}`}>
                {p === "p1" ? wedding.partner1_name : wedding.partner2_name}
              </button>
            ))}
          </div>
          <form onSubmit={submit}>
            <textarea value={content} onChange={e => setContent(e.target.value)} rows={5} placeholder="Écrivez vos pensées, vos rêves, vos doutes…" className="w-full bg-secondary/40 border border-border focus:border-gold-dark focus:outline-none py-3 px-4 italic" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.125rem' }} />
            <button type="submit" className="mt-3 px-6 py-2 bg-soft-black text-ivory text-sm uppercase tracking-widest">Ajouter au journal</button>
          </form>
        </div>

        <div className="space-y-6">
          {entries.map(e => (
            <article key={e.id} className="bg-secondary/30 p-6 border-l-2 border-gold">
              <div className="flex justify-between text-xs text-foreground/60 uppercase tracking-widest mb-3">
                <span>{e.author}</span><span>{format(parseISO(e.created_at), "d MMMM yyyy · HH:mm", { locale: fr })}</span>
              </div>
              <p className="italic leading-relaxed whitespace-pre-line" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.125rem' }}>{e.content}</p>
            </article>
          ))}
          {entries.length === 0 && <div className="text-center text-foreground/50 py-12">Votre première entrée vous attend…</div>}
        </div>
      </div>
    </DashboardLayout>
  );
}
