/** Organisation accesses the couple can give (email + password, full rights on the wedding). */
export const MAX_COLLABORATORS = 3;

export function canAddCollaborator(current: number) {
  return current < MAX_COLLABORATORS;
}

export function collaboratorName(c: { first_name?: string | null; last_name?: string | null } | null | undefined) {
  return [c?.first_name, c?.last_name].map((s) => (s || "").trim()).filter(Boolean).join(" ");
}

/** Name shown in the activity history: "Vous" for the signed-in person, otherwise the recorded name. */
export function activityActor(a: { actor_id?: string | null; actor_name?: string | null }, currentUserId?: string | null) {
  if (a.actor_id && currentUserId && a.actor_id === currentUserId) return "Vous";
  return (a.actor_name || "").trim() || null;
}
