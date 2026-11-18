// Pure helpers for the "new RSVP" email sent to both partners (no Deno/npm imports: unit-tested from src/test).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface NotifyWedding {
  partner1_name?: string | null
  partner2_name?: string | null
  partner1_email?: string | null
  partner2_email?: string | null
  email?: string | null
}

/** Both partners' emails (deduplicated). Falls back to the contact email only when neither partner filled one. */
export function rsvpRecipients(w: NotifyWedding): string[] {
  const clean = (e?: string | null) => (e || '').trim().toLowerCase()
  const own = [clean(w.partner1_email), clean(w.partner2_email)].filter((e) => EMAIL_RE.test(e))
  const list = own.length ? own : [clean(w.email)].filter((e) => EMAIL_RE.test(e))
  return Array.from(new Set(list))
}

/** "Côté Emmanuella" / "Côté Hass" / "Côté non précisé". */
export function rsvpSideLabel(side: string | null | undefined, w: NotifyWedding): string {
  const s = (side || '').toLowerCase()
  if (['p1', 'bride', 'mariee', 'mariée', 'partner1'].includes(s)) return `Côté ${w.partner1_name || 'marié·e 1'}`
  if (['p2', 'groom', 'marie', 'marié', 'partner2'].includes(s)) return `Côté ${w.partner2_name || 'marié·e 2'}`
  return 'Côté non précisé'
}

export function rsvpStatusLabel(status: string | null | undefined): string {
  if (status === 'yes') return 'Sera présent·e'
  if (status === 'no') return 'Ne pourra pas venir'
  if (status === 'maybe') return 'Peut-être'
  return 'Réponse sans présence indiquée'
}

export function rsvpConflictText(reason: string | null | undefined, matchName: string | null | undefined): string {
  const who = matchName ? `« ${matchName} »` : 'un invité déjà présent dans votre liste'
  if (reason === 'same_last_name') return `Cette réponse porte le même nom de famille que ${who}. Vérifiez s'il s'agit de la même personne.`
  if (reason === 'same_first_name') return `Cette réponse porte le même prénom que ${who}. Vérifiez s'il s'agit de la même personne.`
  return `Cette réponse ressemble à ${who}. Vérifiez s'il s'agit de la même personne.`
}

/** Plain, personal subject (no emoji, no promotional words) to stay in the main inbox. */
export function rsvpSubject(guestName: string, status: string | null | undefined, sideLabel: string, conflict: boolean): string {
  const verb = status === 'yes' ? 'a confirmé sa présence' : status === 'no' ? 'ne pourra pas venir' : 'a répondu'
  return `${conflict ? 'À vérifier : ' : ''}${guestName} ${verb} (${sideLabel.replace(/^Côté/, 'côté')})`
}

/** A companion the guest named (often their partner) looks like a card already in the list. */
export function rsvpCompanionConflictText(companion: string, matchName: string | null | undefined, reason?: string | null): string {
  const target = matchName ? `« ${matchName} »` : 'une fiche de votre liste'
  return reason === 'partner_named'
    ? `Son conjoint·e « ${companion} » correspond peut-être à ${target} : fusionnez les deux fiches pour garder le vrai nom.`
    : `L'accompagnant·e « ${companion} » correspond peut-être à ${target} : vérifiez s'il s'agit de la même personne.`
}

/**
 * Line about the guest's linked partner. `sameAnswer` = the partner's card got the
 * guest's answer within the same few minutes (the guest answered for both).
 */
export function rsvpPartnerNote(partnerName: string, partnerStatus: string | null | undefined, sameAnswer: boolean): string {
  if (!partnerName) return ''
  if (sameAnswer && (partnerStatus === 'yes' || partnerStatus === 'no')) {
    return `${partnerName} — ${partnerStatus === 'yes' ? 'présence confirmée aussi' : 'ne viendra pas non plus'} (réponse donnée pour les deux)`
  }
  if (partnerStatus === 'yes' || partnerStatus === 'no' || partnerStatus === 'maybe') return `${partnerName} — ${rsvpStatusLabel(partnerStatus).toLowerCase()} (sa propre réponse)`
  return `${partnerName} — n'a pas encore répondu`
}
