import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Heart, PenLine, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { resolveGuestbookStyle, type GuestbookStyleId } from "@/lib/guestbookStyle";

export interface GuestbookEntry {
  id: string;
  name: string;
  message: string;
  is_pinned?: boolean | null;
  created_at?: string | null;
}

const SAMPLE_ENTRIES: GuestbookEntry[] = [
  { id: "s1", name: "Claire & Thomas", message: "Tous nos vœux de bonheur pour cette magnifique journée. Tellement hâte de célébrer votre amour !" },
  { id: "s2", name: "Maman", message: "Que votre union soit remplie de rires, de tendresse et de merveilleux souvenirs." },
  { id: "s3", name: "Julien", message: "Félicitations aux futurs mariés ! On prépare déjà nos meilleurs pas de danse." },
];

interface Props {
  weddingId: string;
  content?: Record<string, unknown>;
  preview?: boolean;
  demo?: boolean;
  gold: string;
  grey: string;
  script: React.CSSProperties;
}

export function LovusGuestbook({ weddingId, content, preview, demo, gold, grey, script }: Props) {
  const reduce = useReducedMotion();
  const style: GuestbookStyleId = resolveGuestbookStyle(content);
  const [entries, setEntries] = useState<GuestbookEntry[]>(demo || preview ? SAMPLE_ENTRIES : []);
  const [loaded, setLoaded] = useState(Boolean(demo || preview));
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!weddingId || demo || preview) return;
    supabase
      .from("guestbook_entries")
      .select("id, name, message, is_pinned, created_at")
      .eq("wedding_id", weddingId)
      .eq("is_approved", true)
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setEntries((data as GuestbookEntry[]) || []);
        setLoaded(true);
      });
  }, [weddingId, demo, preview]);

  useEffect(() => {
    if (style !== "spotlight" || entries.length <= 1 || paused || reduce) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % entries.length), 5000);
    return () => clearInterval(t);
  }, [style, entries.length, paused, reduce]);

  const activeIdx = entries.length ? idx % entries.length : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !message.trim() || demo || preview) return;
    setSending(true);
    const { error } = await supabase.from("guestbook_entries").insert({
      wedding_id: weddingId,
      name: name.trim(),
      message: message.trim(),
    });
    setSending(false);
    if (!error) {
      setName("");
      setMessage("");
      setSent(true);
    }
  }

  if (!loaded) return null;

  const marqueeItems = entries.length > 0 ? [...entries, ...entries] : [];
  const marqueeDuration = Math.max(18, entries.length * 7);

  return (
    <section className="py-[calc(4.5rem*var(--lv-sp,1))] px-5 overflow-hidden" style={{ background: "rgba(0,0,0,.025)" }}>
      <style>{`
        @keyframes lv-marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .lv-marquee-track {
          display: flex;
          width: max-content;
          animation: lv-marquee var(--lv-mq-dur, 28s) linear infinite;
        }
        .lv-marquee-wrap:hover .lv-marquee-track {
          animation-play-state: paused;
        }
      `}</style>

      <div className="max-w-[1040px] mx-auto text-center">
        <div className="flex items-center justify-center gap-3 text-[length:calc(12px*var(--lv-fs,1))] uppercase tracking-[0.25em] font-bold" style={{ color: grey }}>
          <span className="h-px w-8 opacity-40" style={{ background: gold }} />
          <span>Livre d&apos;or</span>
          <span className="h-px w-8 opacity-40" style={{ background: gold }} />
        </div>
        <h2 className="mt-3 text-[length:calc(36px*var(--lv-fs,1))] sm:text-[length:calc(48px*var(--lv-fs,1))] leading-tight" style={{ ...script, color: grey }}>
          Les mots de nos proches
        </h2>
      </div>

      {entries.length === 0 ? (
        <p className="mt-6 text-center text-[length:calc(14px*var(--lv-fs,1))] opacity-75">
          Soyez le premier à laisser un mot aux mariés.
        </p>
      ) : style === "marquee" ? (
        <div className="lv-marquee-wrap mt-10 -mx-5 overflow-hidden" aria-label="Messages du livre d'or">
          <div
            className={reduce ? "flex flex-wrap justify-center gap-5 px-5" : "lv-marquee-track gap-5 px-5"}
            style={{ ["--lv-mq-dur" as string]: `${marqueeDuration}s` } as React.CSSProperties}
          >
            {(reduce ? entries : marqueeItems).map((item, i) => (
              <article
                key={`${item.id}-${i}`}
                className="w-[290px] sm:w-[340px] shrink-0 rounded-2xl p-6 text-left shadow-sm flex flex-col justify-between"
                style={{ background: "var(--inv-secondary)", border: "1px solid rgba(0,0,0,.07)" }}
              >
                <p className="text-[length:calc(14px*var(--lv-fs,1))] leading-[1.75] italic whitespace-pre-line">
                  « {item.message} »
                </p>
                <div className="mt-5 pt-3 flex items-center gap-2 border-t border-black/5">
                  <Heart className="w-3.5 h-3.5 shrink-0" style={{ color: gold, fill: gold }} />
                  <span className="text-[length:calc(18px*var(--lv-fs,1))] truncate" style={{ ...script, color: grey }}>
                    {item.name}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : style === "spotlight" ? (
        <div
          className="mt-10 max-w-[680px] mx-auto text-center"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div
            className="relative rounded-2xl px-7 py-10 sm:px-12 sm:py-12 shadow-sm min-h-[200px] flex flex-col items-center justify-center"
            style={{ background: "var(--inv-secondary)", border: "1px solid rgba(0,0,0,.07)" }}
          >
            <span className="text-[48px] leading-none opacity-25 select-none" style={{ ...script, color: gold }}>&ldquo;</span>
            <AnimatePresence mode="wait">
              <motion.div
                key={entries[activeIdx].id}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: 0.55 }}
                className="w-full"
              >
                <p className="text-[length:calc(16px*var(--lv-fs,1))] sm:text-[length:calc(18px*var(--lv-fs,1))] leading-[1.85] italic whitespace-pre-line">
                  {entries[activeIdx].message}
                </p>
                <p className="mt-5 text-[length:calc(24px*var(--lv-fs,1))]" style={{ ...script, color: gold }}>
                  — {entries[activeIdx].name}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
          {entries.length > 1 && (
            <div className="mt-5 flex items-center justify-center gap-4">
              <button
                type="button"
                aria-label="Message précédent"
                onClick={() => setIdx((i) => (i - 1 + entries.length) % entries.length)}
                className="p-2 rounded-full hover:opacity-70"
                style={{ color: grey }}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-1.5">
                {entries.slice(0, 10).map((e, i) => (
                  <button
                    key={e.id}
                    type="button"
                    aria-label={`Message ${i + 1}`}
                    onClick={() => setIdx(i)}
                    className="h-2 rounded-full transition-all"
                    style={{ width: i === activeIdx ? 20 : 8, background: i === activeIdx ? gold : "rgba(0,0,0,.18)" }}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label="Message suivant"
                onClick={() => setIdx((i) => (i + 1) % entries.length)}
                className="p-2 rounded-full hover:opacity-70"
                style={{ color: grey }}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-10 max-w-[1040px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {entries.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl p-6 text-left shadow-sm flex flex-col justify-between"
              style={{
                background: "var(--inv-secondary)",
                border: item.is_pinned ? `1px solid ${gold}` : "1px solid rgba(0,0,0,.07)",
              }}
            >
              <p className="text-[length:calc(14px*var(--lv-fs,1))] leading-[1.75] italic whitespace-pre-line">
                « {item.message} »
              </p>
              <div className="mt-5 pt-3 flex items-center gap-2 border-t border-black/5">
                <Heart className="w-3.5 h-3.5 shrink-0" style={{ color: gold, fill: gold }} />
                <span className="text-[length:calc(18px*var(--lv-fs,1))] truncate" style={{ ...script, color: grey }}>
                  {item.name}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {!preview && (
        <div className="mt-10 text-center">
          {!formOpen ? (
            <button
              type="button"
              onClick={() => { setFormOpen(true); setSent(false); }}
              className="inline-flex items-center gap-2 px-7 py-3 text-[length:calc(12px*var(--lv-fs,1))] font-bold uppercase tracking-[0.15em] rounded-[30px] hover:opacity-90 transition-opacity"
              style={{ background: gold, color: "var(--inv-on-accent)" }}
            >
              <PenLine className="w-4 h-4" /> Laisser un mot
            </button>
          ) : (
            <div
              className="max-w-[500px] mx-auto rounded-2xl p-6 text-left shadow-sm relative"
              style={{ background: "var(--inv-secondary)", border: "1px solid rgba(0,0,0,.08)" }}
            >
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setFormOpen(false)}
                className="absolute right-4 top-4 p-1 opacity-60 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
              {sent ? (
                <div className="text-center py-4">
                  <p className="text-[length:calc(15px*var(--lv-fs,1))] font-medium" style={{ color: grey }}>
                    Merci pour votre mot !
                  </p>
                  <p className="mt-1 text-[length:calc(13px*var(--lv-fs,1))] opacity-75">
                    Il apparaîtra sur le site dès validation par les mariés.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <p className="text-[length:calc(13px*var(--lv-fs,1))] font-bold uppercase tracking-[0.15em]" style={{ color: grey }}>
                    Écrire dans le livre d&apos;or
                  </p>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Votre prénom ou nom"
                    className="w-full rounded-lg border border-black/15 bg-transparent px-3.5 py-2.5 text-[length:calc(14px*var(--lv-fs,1))] outline-none focus:border-black/40"
                  />
                  <textarea
                    required
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Votre message aux mariés…"
                    className="w-full rounded-lg border border-black/15 bg-transparent px-3.5 py-2.5 text-[length:calc(14px*var(--lv-fs,1))] outline-none focus:border-black/40 resize-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || demo}
                    className="w-full py-2.5 text-[length:calc(12px*var(--lv-fs,1))] font-bold uppercase tracking-[0.15em] rounded-[30px] disabled:opacity-50"
                    style={{ background: gold, color: "var(--inv-on-accent)" }}
                  >
                    {sending ? "Envoi…" : "Envoyer mon mot"}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}