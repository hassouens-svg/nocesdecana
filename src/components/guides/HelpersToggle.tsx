import { useState } from "react";
import { ChevronDown, ChevronLeft, MessageCircleQuestion } from "lucide-react";

const KEY = "ndc_helpers_hidden";

/** Whether the Contact / Assistant buttons are tucked away (remembered on this device). */
export function useHelpersHidden(): [boolean, (v: boolean) => void] {
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
  });
  const set = (v: boolean) => {
    try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* private mode */ }
    setHidden(v);
  };
  return [hidden, set];
}

/** Small handle to hide the two floating buttons, or bring them back. */
export function HelpersToggle({ hidden, onToggle }: { hidden: boolean; onToggle: () => void }) {
  if (hidden) {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-label="Afficher les boutons Contact et Assistant"
        title="Afficher Contact et Assistant"
        className="fixed bottom-5 right-0 z-[63] flex items-center gap-1 bg-gold-dark text-soft-black pl-2 pr-2.5 py-2.5 rounded-l-full shadow-lg hover:pl-3 transition-all"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
        <MessageCircleQuestion className="w-4 h-4" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="Masquer les boutons Contact et Assistant"
      title="Masquer Contact et Assistant"
      className="fixed bottom-[140px] right-7 z-[63] w-7 h-7 flex items-center justify-center rounded-full bg-card text-foreground/70 border border-border shadow-md hover:text-foreground transition-colors"
    >
      <ChevronDown className="w-4 h-4" />
    </button>
  );
}
