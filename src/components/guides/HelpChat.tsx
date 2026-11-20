import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircleQuestion, X, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";

type ChatMsg = { role: "user" | "assistant"; content: string };
type Status = "ready" | "submitted" | "streaming" | "error";

const STORAGE_KEY = "ndc_help_chat_v1";
const ENDPOINT = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/help-chat`;

const SUGGESTIONS = [
  "Comment importer mon plan de table Excel ?",
  "Comment créer un plan d'épargne ?",
  "Comment mes invités partagent-ils leurs photos ?",
  "Comment insérer une action dans un compte rendu ?",
];

function loadMessages(): ChatMsg[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((m) => m?.role && typeof m?.content === "string") : [];
  } catch {
    return [];
  }
}

export function HelpChat({ launcherHidden = false }: { launcherHidden?: boolean }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>(loadMessages);
  const [status, setStatus] = useState<Status>("ready");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Persistance navigateur (une seule conversation, conservée dans ce navigateur)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-60)));
    } catch {
      /* stockage plein : on ignore */
    }
  }, [messages]);

  // Ouverture depuis la page Guides
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("ndc:open-help-chat", onOpen);
    return () => window.removeEventListener("ndc:open-help-chat", onOpen);
  }, []);

  const focusComposer = useCallback(() => {
    requestAnimationFrame(() => {
      composerRef.current?.querySelector("textarea")?.focus();
    });
  }, []);

  useEffect(() => {
    if (open) focusComposer();
  }, [open, focusComposer]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || status === "submitted" || status === "streaming") return;

    const history = [...messages, { role: "user" as const, content: trimmed }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setStatus("submitted");
    setErrorMsg(null);

    try {
      // Session facultative : l'assistant répond aussi aux visiteurs non connectés
      const { data: { session } } = await supabase.auth.getSession();

      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      };
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;

      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers,
        body: JSON.stringify({ messages: history.slice(-20) }),
        signal: ctrl.signal,
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "L'assistant est momentanément indisponible.");
      }

      setStatus("streaming");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      const appendDelta = (delta: string) => {
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last?.role === "assistant") {
            next[next.length - 1] = { ...last, content: last.content + delta };
          }
          return next;
        });
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          try {
            const ev = JSON.parse(data);
            if (ev.delta) appendDelta(ev.delta);
            if (ev.error) throw new Error(ev.error);
          } catch (e) {
            if (e instanceof SyntaxError) continue;
            throw e;
          }
        }
      }
      setStatus("ready");
      focusComposer();
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      const msg = (e as Error)?.message || "Une erreur est survenue.";
      setErrorMsg(msg);
      setStatus("error");
      // Retire la bulle assistant vide laissée par l'échec
      setMessages((prev) => {
        const next = [...prev];
        if (next[next.length - 1]?.role === "assistant" && !next[next.length - 1].content) next.pop();
        return next;
      });
    }
  };

  const handleSubmit = (message: PromptInputMessage) => {
    void send(message.text ?? "");
  };

  const newConversation = () => {
    abortRef.current?.abort();
    setMessages([]);
    setStatus("ready");
    setErrorMsg(null);
    localStorage.removeItem(STORAGE_KEY);
    focusComposer();
  };

  const busy = status === "submitted" || status === "streaming";

  return (
    <>
      {/* Bouton flottant */}
      {!open && !launcherHidden && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-[65] flex items-center gap-2 bg-gold-dark text-soft-black pl-3 pr-4 py-3 rounded-full shadow-2xl hover:bg-gold-dark/90 transition-all hover:scale-105"
          aria-label="Ouvrir l'assistant"
        >
          <MessageCircleQuestion className="w-5 h-5" />
          <span className="text-xs uppercase tracking-widest font-medium hidden sm:inline">Assistant</span>
        </button>
      )}

      {/* Panneau de chat */}
      {open && (
        <div className="fixed bottom-5 right-5 z-[65] w-[400px] max-w-[calc(100vw-2.5rem)] h-[580px] max-h-[calc(100dvh-6rem)] flex flex-col bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-200">
          {/* En-tête */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-secondary/40 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-gold flex items-center justify-center shrink-0">
                <MessageCircleQuestion className="w-4 h-4 text-soft-black" />
              </div>
              <div className="min-w-0">
                <div className="display text-base leading-tight truncate">Assistant Noces de Cana</div>
                <div className="text-[10px] uppercase tracking-widest text-foreground/50">Réponses instantanées</div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={newConversation}
                className="p-2 hover:bg-secondary rounded transition-colors"
                aria-label="Nouvelle conversation"
                title="Nouvelle conversation"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setOpen(false)}
                className="p-2 hover:bg-secondary rounded transition-colors"
                aria-label="Fermer l'assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <Conversation className="flex-1 min-h-0">
            <ConversationContent className="gap-4 p-4">
              {messages.length === 0 && (
                <ConversationEmptyState
                  title="Comment puis-je vous aider ?"
                  description="Je connais toutes les fonctionnalités de l'application : invités, plan de table, budget, documents, souvenirs…"
                >
                  <div className="mt-4 flex flex-col gap-2 w-full max-w-xs">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => void send(s)}
                        className="text-left text-xs px-3 py-2 border border-border rounded-lg hover:border-gold-dark hover:text-gold-dark transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </ConversationEmptyState>
              )}
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <Message key={i} from="user">
                    <MessageContent className="bg-gold-dark text-soft-black rounded-xl px-3.5 py-2 text-sm group-[.is-user]:bg-gold-dark group-[.is-user]:text-soft-black">
                      {m.content}
                    </MessageContent>
                  </Message>
                ) : (
                  <Message key={i} from="assistant">
                    <MessageContent className="text-sm">
                      {m.content ? (
                        <MessageResponse>{m.content}</MessageResponse>
                      ) : status === "submitted" && i === messages.length - 1 ? (
                        <Shimmer className="text-xs">L'assistant réfléchit…</Shimmer>
                      ) : null}
                    </MessageContent>
                  </Message>
                )
              )}
              {errorMsg && (
                <div className="text-xs text-destructive bg-destructive/10 border border-destructive/30 rounded-lg px-3 py-2">
                  {errorMsg}
                </div>
              )}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>

          {/* Compositeur */}
          <div ref={composerRef} className="shrink-0 border-t border-border p-2.5">
            <PromptInput onSubmit={handleSubmit}>
              <PromptInputTextarea
                placeholder="Posez votre question…"
                disabled={busy}
                className="text-sm min-h-[44px]"
              />
              <PromptInputFooter className="justify-end">
                <PromptInputSubmit status={status} disabled={busy} />
              </PromptInputFooter>
            </PromptInput>
          </div>
        </div>
      )}
    </>
  );
}
