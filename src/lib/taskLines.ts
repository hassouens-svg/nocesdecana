/* Découpe le texte d'une tâche en lignes distinctes.
   Reconnaît les sauts de ligne et les puces « · », « • », ainsi que les
   tirets en début de ligne. Permet d'afficher en liste verticale une tâche
   qui contient en réalité plusieurs missions. */
export function splitTaskLines(text: string): string[] {
  return String(text || "")
    .split(/\r?\n+|[·•]/g)
    .map((s) => s.replace(/^[-–—]\s+/, "").trim())
    .filter((s) => s.length > 0);
}
