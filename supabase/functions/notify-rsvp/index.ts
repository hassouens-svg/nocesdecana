// Emails BOTH partners when a guest answers the RSVP (side + possible duplicate included).
// Called anonymously by the public RSVP forms right after the answer is saved; it only sends for an
// answer saved in the last 15 minutes, and the idempotency key prevents duplicates.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3.23.8'
import { rsvpCompanionConflictText, rsvpConflictText, rsvpPartnerNote, rsvpRecipients, rsvpSideLabel, rsvpStatusLabel } from '../_shared/rsvpNotify.ts'

const Body = z.object({ wedding_id: z.string().uuid(), guest_id: z.string().uuid(), site_url: z.string().url().max(200).optional() })
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
const fullName = (g: { first_name?: string | null; last_name?: string | null }) => [g.first_name, g.last_name].filter(Boolean).join(' ').trim()

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const parsed = Body.safeParse(await req.json().catch(() => ({})))
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400)
    const { wedding_id, guest_id } = parsed.data
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    const { data: w } = await sb.from('weddings')
      .select('id, partner1_name, partner2_name, partner1_email, partner2_email, email, notify_rsvp, is_suspended')
      .eq('id', wedding_id).maybeSingle()
    if (!w || w.is_suspended) return json({ sent: 0, reason: 'wedding' })
    if (w.notify_rsvp === false) return json({ sent: 0, reason: 'disabled' })

    const { data: g } = await sb.from('guests')
      .select('id, wedding_id, first_name, last_name, side, rsvp_status, guest_count, dietary, message, needs_review, possible_match_id, duplicate_reason, rsvp_responded_at, partner_guest_id')
      .eq('id', guest_id).eq('wedding_id', wedding_id).maybeSingle()
    if (!g || !g.rsvp_responded_at) return json({ sent: 0, reason: 'guest' })
    const respondedAt = new Date(g.rsvp_responded_at).getTime()
    if (Date.now() - respondedAt > 15 * 60 * 1000) return json({ sent: 0, reason: 'too_old' })

    const recipients = rsvpRecipients(w)
    if (!recipients.length) return json({ sent: 0, reason: 'no_email' })

    const [{ data: plusOnes }, { data: match }, { data: all }] = await Promise.all([
      sb.from('guests').select('first_name, last_name, relation, needs_review, duplicate_reason, possible_match_id').eq('invited_by_id', g.id).eq('is_plus_one', true),
      g.possible_match_id
        ? sb.from('guests').select('first_name, last_name, side').eq('id', g.possible_match_id).maybeSingle()
        : Promise.resolve({ data: null }),
      sb.from('guests').select('rsvp_status').eq('wedding_id', wedding_id),
    ])
    const companions = (plusOnes || []).map((p: any) => `${fullName(p)}${p.relation ? ` (${p.relation})` : ''}`).filter(Boolean)
    const yes = (all || []).filter((x: any) => x.rsvp_status === 'yes').length
    const site = (parsed.data.site_url || 'https://nocesdecana.app').replace(/\/$/, '')
    // Unknown side on a probable duplicate: borrow the side of the guest it resembles.
    const sideLabel = g.side || !(match as any)?.side
      ? rsvpSideLabel(g.side, w)
      : `${rsvpSideLabel((match as any).side, w)} (probable)`
    const guestName = fullName(g) || 'Un invité'

    // A companion (e.g. the partner the guest named) resembling a card of the list also needs a check.
    const flagged = (plusOnes || []).find((p: any) => p.needs_review)
    let flaggedText = ''
    if (flagged) {
      const { data: m } = flagged.possible_match_id
        ? await sb.from('guests').select('first_name, last_name').eq('id', flagged.possible_match_id).maybeSingle()
        : { data: null }
      flaggedText = rsvpCompanionConflictText(fullName(flagged), m ? fullName(m) : null, flagged.duplicate_reason)
    }

    // The linked partner (either direction), and whether the guest answered for both.
    const { data: partner } = await sb.from('guests')
      .select('first_name, last_name, rsvp_status, rsvp_responded_at')
      .eq('wedding_id', wedding_id).neq('id', g.id)
      .or(`partner_guest_id.eq.${g.id}${g.partner_guest_id ? `,id.eq.${g.partner_guest_id}` : ''}`)
      .limit(1).maybeSingle()
    const partnerSame = !!partner?.rsvp_responded_at && partner.rsvp_status === g.rsvp_status
      && Math.abs(new Date(partner.rsvp_responded_at).getTime() - respondedAt) < 15 * 60 * 1000
    const partnerNote = partner ? rsvpPartnerNote(fullName(partner), partner.rsvp_status, partnerSame) : ''

    const templateData = {
      partnerNote,
      guestName,
      status: g.rsvp_status,
      statusLabel: rsvpStatusLabel(g.rsvp_status),
      sideLabel,
      guestCount: g.rsvp_status === 'yes' ? g.guest_count : null,
      companions,
      dietary: (g.dietary || []).join(', '),
      message: g.message || '',
      conflict: !!g.needs_review || !!flagged,
      conflictText: [g.needs_review ? rsvpConflictText(g.duplicate_reason, match ? fullName(match) : null) : '', flaggedText].filter(Boolean).join(' '),
      partner1: w.partner1_name,
      partner2: w.partner2_name,
      guestsUrl: `${site}/dashboard/invites`,
      totals: `${yes} réponse${yes > 1 ? 's' : ''} « présent » sur ${(all || []).length} invités dans votre liste`,
    }

    let sent = 0
    for (const to of recipients) {
      const { error } = await sb.functions.invoke('send-transactional-email', {
        body: { templateName: 'rsvp-couple-notification', recipientEmail: to, idempotencyKey: `rsvp-couple-${g.id}-${respondedAt}-${to}`, templateData },
      })
      if (error) console.error('notify-rsvp send failed', to, error)
      else sent += 1
    }
    return json({ sent, recipients: recipients.length })
  } catch (e) {
    console.error(e)
    return json({ error: 'Erreur inattendue' }, 500)
  }
})
