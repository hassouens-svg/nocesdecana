/** Organisation accesses the couple gives (email + password), as many as they want.
 *  scope "all": edits the whole wedding. scope "poles": sees everything, edits only its poles
 *  (pole card, tasks, team members, meeting minutes) — enforced by the database policies. */
export type CollaboratorScope = "all" | "poles";

export interface CollaboratorAccess {
  scope?: CollaboratorScope | string | null;
  pole_ids?: string[] | null;
}

export function collaboratorName(c: { first_name?: string | null; last_name?: string | null } | null | undefined) {
  return [c?.first_name, c?.last_name].map((s) => (s || "").trim()).filter(Boolean).join(" ");
}

/** True when the signed-in person may only edit their own poles. */
export function isPoleLimited(c: CollaboratorAccess | null | undefined) {
  return !!c && c.scope === "poles";
}

/** Can the signed-in person edit this pole? Owners (no collaborator row) and full collaborators edit everything. */
export function canEditPole(c: CollaboratorAccess | null | undefined, poleId: string | null | undefined) {
  if (!isPoleLimited(c)) return true;
  return !!poleId && (c!.pole_ids || []).includes(poleId);
}

/** Can the signed-in person edit this task (main pole or any linked pole)? */
export function canEditTask(c: CollaboratorAccess | null | undefined, task: { pole_id?: string | null } | null | undefined, linkedPoles: string[] = []) {
  if (!isPoleLimited(c)) return true;
  return canEditPole(c, task?.pole_id) || linkedPoles.some((p) => canEditPole(c, p));
}

/** Short French description of an access, e.g. "Pôles Cérémonie et Déco · modifie seulement ses pôles". */
export function accessLabel(c: CollaboratorAccess, poleNames: string[]) {
  const names = poleNames.filter(Boolean);
  const poles = names.length > 1 ? `Pôles ${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}` : names.length ? `Pôle ${names[0]}` : "";
  const rights = isPoleLimited(c) ? "modifie seulement ses pôles" : "modifie tout";
  return [poles, rights].filter(Boolean).join(" · ");
}

/** Only same-site paths are allowed as a redirect after login (no "//evil.com"). */
export function safeRedirect(path: string | null | undefined) {
  return path && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : null;
}

/** Name shown in the activity history: "Vous" for the signed-in person, otherwise the recorded name. */
export function activityActor(a: { actor_id?: string | null; actor_name?: string | null }, currentUserId?: string | null) {
  if (a.actor_id && currentUserId && a.actor_id === currentUserId) return "Vous";
  return (a.actor_name || "").trim() || null;
}
