export const STATUSES = [
  { id: "todo", label: "À faire" },
  { id: "in_progress", label: "En cours" },
  { id: "waiting", label: "En attente" },
  { id: "done", label: "Terminé" },
] as const;

export const BOARD_STATUSES = [...STATUSES, { id: "late", label: "En retard" }] as { id: string; label: string }[];

export const PRIORITY_COLORS: Record<string, string> = {
  high: "bg-red-100 text-red-800",
  medium: "bg-orange-100 text-orange-800",
  low: "bg-secondary text-foreground/70",
};
