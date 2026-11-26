import { useEffect, useState } from "react";
import { normalizeHexColor } from "@/lib/colorNames";

/** Colour picker with a directly editable #RRGGBB code. */
export function HexColorInput({ label, value, onChange, compact = false }: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  compact?: boolean;
}) {
  const [draft, setDraft] = useState(value || "#000000");
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    setDraft(value || "#000000");
    setInvalid(false);
  }, [value]);

  const commit = () => {
    const hex = normalizeHexColor(draft);
    if (!hex) {
      setInvalid(true);
      return;
    }
    setDraft(hex);
    setInvalid(false);
    onChange(hex);
  };

  return (
    <div className={compact ? "w-[92px]" : "w-full"}>
      <div className={`flex items-center gap-2 border bg-background px-2 ${invalid ? "border-destructive" : "border-border"} ${compact ? "py-1" : "h-10"}`}>
        <input
          type="color"
          aria-label={`${label} — sélecteur`}
          value={normalizeHexColor(value) || "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className={`${compact ? "h-7 w-7" : "h-8 w-9"} shrink-0 cursor-pointer border-0 bg-transparent p-0`}
        />
        <input
          aria-label={`${label} — code couleur`}
          value={draft}
          onChange={(e) => { setDraft(e.target.value); setInvalid(false); }}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            }
          }}
          placeholder="#C9A96E"
          maxLength={7}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          className={`${compact ? "w-[54px] px-0 text-[10px]" : "w-full text-sm"} min-w-0 border-0 bg-transparent font-mono uppercase text-foreground outline-none placeholder:text-muted-foreground`}
        />
      </div>
      {invalid && <p className="mt-1 text-[10px] text-destructive">Code attendu : #C9A96E</p>}
    </div>
  );
}
