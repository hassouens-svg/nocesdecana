import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  try {
    const { weddingId, pdfUrl } = await req.json()
    if (!weddingId || !pdfUrl) {
      return new Response(JSON.stringify({ error: 'weddingId and pdfUrl required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: wedding } = await supabase.from('weddings').select('partner1_name, partner2_name').eq('id', weddingId).maybeSingle()
    const { data: members } = await supabase.from('team_members').select('id, first_name, last_name, email').eq('wedding_id', weddingId).not('email', 'is', null)
    const recipients = (members || []).filter((m: any) => m.email && /.+@.+\..+/.test(m.email))
    if (recipients.length === 0) {
      return new Response(JSON.stringify({ success: true, sent: 0 }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }
    const ts = Date.now()
    const results = await Promise.allSettled(recipients.map(async (m: any) => {
      const { error } = await supabase.functions.invoke('send-transactional-email', {
        body: {
          templateName: 'org-chart',
          recipientEmail: m.email,
          idempotencyKey: `org-${weddingId}-${m.id}-${ts}`,
          templateData: {
            memberName: [m.first_name, m.last_name].filter(Boolean).join(' '),
            partner1: wedding?.partner1_name || '',
            partner2: wedding?.partner2_name || '',
            pdfUrl,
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
