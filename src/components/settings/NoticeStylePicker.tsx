import { NOTICE_POSITIONS, NOTICE_SIZES, type NoticeStyle } from "@/lib/rsvpRules";

/** Place (top / bottom) and size of one sentence on the answer form. */
export function NoticeStylePicker({ value, onChange, label }: { value: NoticeStyle; onChange: (v: NoticeStyle) => void; label: string }) {
  const sel = "bg-card border border-border py-1.5 px-2 text-xs";
  return (
    <div className="flex flex-wrap gap-2 items-center text-xs text-foreground/70">
      <select aria-label={`Position : ${label}`} value={value.position || "top"} onChange={(e) => onChange({ ...value, position: e.target.value as any })} className={sel}>
        {NOTICE_POSITIONS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
      </select>
      <select aria-label={`Taille : ${label}`} value={value.size || "md"} onChange={(e) => onChange({ ...value, size: e.target.value as any })} className={sel}>
        {NOTICE_SIZES.map((s) => <option key={s.id} value={s.id}>Texte {s.label.toLowerCase()}</option>)}
      </select>
    </div>
  );
}
