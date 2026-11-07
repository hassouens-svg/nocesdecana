/** Refresh server fields without discarding fields changed locally since the last read. */
export function mergePageDraft(current: Record<string, any> | null, previous: Record<string, any> | null, incoming: Record<string, any>) {
  if (!current || !previous || current.id !== incoming.id) return incoming;
  const next = { ...incoming };
  for (const key of Object.keys(current)) {
    if (JSON.stringify(current[key]) !== JSON.stringify(previous[key])) next[key] = current[key];
  }
  return next;
}