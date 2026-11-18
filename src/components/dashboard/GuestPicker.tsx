import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { searchRsvpCandidates } from "@/lib/rsvpSearch";

type G = { id: string; first_name: string; last_name?: string | null };

/** Type a name, pick a guest of the list (autocomplete). */
export function GuestPicker({ guests, value, onChange, placeholder = "Tapez un nom…" }: {
  guests: G[]; value: string; onChange: (id: string) => void; placeholder?: string;
}) {
  const selected = guests.find(g => g.id === value);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const roster = useMemo(() => guests.map(g => ({ id: g.id, roster_id: null, first_name: g.first_name, last_name: g.last_name ?? null })), [guests]);
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roster.slice(0, 8);
    if (q.length < 2) return roster.filter(r => `${r.first_name} ${r.last_name || ""}`.toLowerCase().split(/\s+/).some(w => w.startsWith(q))).slice(0, 8);
    return searchRsvpCandidates(roster, query).slice(0, 8);
  }, [roster, query]);

  if (selected) {
    return (
      <div className="input flex items-center justify-between gap-2">
        <span className="truncate">{selected.first_name} {selected.last_name || ""}</span>
        <button type="button" aria-label="Retirer" onClick={() => { onChange(""); setQuery(""); }} className="text-foreground/50 hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }
  return (
    <div className="relative">
      <input value={query} placeholder={placeholder} autoComplete="off" className="input"
        onChange={e => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)} />
      {open && (
        <ul className="absolute z-30 left-0 right-0 top-full mt-1 bg-background border border-border shadow-soft max-h-60 overflow-auto">
          {suggestions.length === 0 ? (
            <li className="px-3 py-2 text-xs text-foreground/60">Aucun invité ne correspond.</li>
          ) : suggestions.map(r => (
            <li key={r.id}>
              <button type="button" onMouseDown={e => { e.preventDefault(); onChange(r.id); setOpen(false); setQuery(""); }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-secondary/60">
                {r.first_name} {r.last_name || ""}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
