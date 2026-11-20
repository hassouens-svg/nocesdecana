export type RsvpCandidate = { id: string; roster_id: string | null; first_name: string; last_name: string | null; already_registered?: boolean; registered_by?: string | null };
const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
export function searchRsvpCandidates(roster: RsvpCandidate[], query: string) {
  const q = normalize(query);
  if (q.length < 2) return [];
  const tokens = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  return roster.map(r => {
    const full = normalize(`${r.first_name} ${r.last_name || ""}`);
    const swap = normalize(`${r.last_name || ""} ${r.first_name}`);
    const score = full.startsWith(q) || swap.startsWith(q) ? 3 : full.includes(q) || swap.includes(q) ? 2 : tokens.every(t => full.includes(t)) ? 1 : 0;
    return { r, score };
  }).filter(x => x.score > 0).sort((a,b) => b.score - a.score).map(x => x.r);
}
/** Suggestions for a partner's name: people of the guest list, never the person answering. */
export function searchPartnerCandidates(roster: RsvpCandidate[], query: string, selfId?: string | null) {
  return searchRsvpCandidates(roster.filter(r => !selfId || r.id !== selfId), query).slice(0, 8);
}
