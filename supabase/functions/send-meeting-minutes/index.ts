import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  try {
    const { weddingId, minutesId, title, meetingDate, poleId, contentHtml, pdfUrl, pdfFileName } = await req.json()
    if (!weddingId || !minutesId) {
      return new Response(JSON.stringify({ error: 'weddingId and minutesId required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: wedding } = await supabase.from('weddings').select('partner1_name, partner2_name').eq('id', weddingId).maybeSingle()

    let poleName = ''
    let q = supabase.from('team_members').select('id, first_name, last_name, email, pole_id').eq('wedding_id', weddingId).not('email', 'is', null)
    if (poleId) {
      q = q.eq('pole_id', poleId)
      const { data: pole } = await supabase.from('team_poles').select('name').eq('id', poleId).maybeSingle()
      poleName = pole?.name || ''
    }
    const { data: members } = await q
    const recipients = (members || []).filter((m: any) => m.email && /.+@.+\..+/.test(m.email))
    if (recipients.length === 0) {
      return new Response(JSON.stringify({ success: true, sent: 0 }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }
    const ts = Date.now()
    const results = await Promise.allSettled(recipients.map(async (m: any) => {
      const { error } = await supabase.functions.invoke('send-transactional-email', {
        body: {
          templateName: 'meeting-minutes',
          recipientEmail: m.email,
          idempotencyKey: `cr-${minutesId}-${m.id}-${ts}`,
          templateData: {
            memberName: [m.first_name, m.last_name].filter(Boolean).join(' '),
            partner1: wedding?.partner1_name || '',
            partner2: wedding?.partner2_name || '',
            title: title || 'Réunion',
            meetingDate: meetingDate || '',
            poleName,
            contentHtml: contentHtml || '',
            pdfUrl: pdfUrl || '',
            pdfFileName: pdfFileName || 'compte-rendu.pdf',
          },
        },
      })
      if (error) throw error
    }))
    const sent = results.filter(r => r.status === 'fulfilled').length
    return new Response(JSON.stringify({ success: true, sent, failed: results.length - sent }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message || e) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})
