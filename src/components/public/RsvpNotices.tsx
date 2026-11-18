import type { NoticePosition, RsvpNotice } from "@/lib/rsvpRules";

const SIZE: Record<RsvpNotice["size"], string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg md:text-xl",
};

/** Sentences the couple wrote for the answer form, at the chosen place and size. */
export function RsvpNotices({ notices, position, accent, rounded = false }: { notices: RsvpNotice[]; position: NoticePosition; accent: string; rounded?: boolean }) {
  const list = notices.filter((n) => n.position === position);
  if (!list.length) return null;
  return (
    <div data-notices={position} className={`border-l-2 bg-secondary/30 px-4 py-3 space-y-2 text-foreground/85 italic whitespace-pre-line ${rounded ? "rounded-lg" : ""}`} style={{ borderColor: accent }}>
      {list.map((n) => <p key={n.key} className={`${SIZE[n.size]} leading-relaxed`}>{n.text}</p>)}
    </div>
  );
}
