// Owner of a wedding creates an organisation access for someone: account with email + password,
// collaborator row (optionally linked to poles, with full rights or rights on those poles only),
// and an automatic email with the access details and a link straight to their pole.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3.23.8'

const Body = z.object({
  weddingId: z.string().uuid(),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(72),
  loginUrl: z.string().url().max(300).optional(),
  poleIds: z.array(z.string().uuid()).max(50).optional(),
  scope: z.enum(['all', 'poles']).optional(),
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const token = (req.headers.get('Authorization') || '').replace('Bearer ', '')
    const { data: { user: caller } } = await sb.auth.getUser(token)
    if (!caller) return json({ error: 'Connexion requise' }, 401)

    const parsed = Body.safeParse(await req.json())
    if (!parsed.success) return json({ error: 'Champs invalides : prénom, nom, email et mot de passe (8 caractères minimum) sont obligatoires.' }, 400)
    const { weddingId, firstName, lastName, password } = parsed.data
    const email = parsed.data.email.toLowerCase()

    const { data: wedding } = await sb.from('weddings').select('id, user_id, partner1_name, partner2_name, email').eq('id', weddingId).maybeSingle()
    if (!wedding) return json({ error: 'Mariage introuvable' }, 404)
    const { data: isAdmin } = await sb.from('admins').select('id').eq('user_id', caller.id).maybeSingle()
    if (wedding.user_id !== caller.id && !isAdmin) return json({ error: 'Seul le compte des mariés peut créer des accès.' }, 403)

    // Poles must belong to this wedding; "poles only" rights need at least one pole.
    const askedPoles = [...new Set(parsed.data.poleIds || [])]
    let poles: { id: string; name: string }[] = []
    if (askedPoles.length) {
      const { data } = await sb.from('team_poles').select('id, name, position').eq('wedding_id', weddingId).in('id', askedPoles).order('position')
      poles = (data || []) as any[]
      if (poles.length !== askedPoles.length) return json({ error: 'Un des pôles choisis est introuvable.' }, 400)
    }
    const scope = parsed.data.scope === 'poles' ? 'poles' : 'all'
    if (scope === 'poles' && !poles.length) return json({ error: 'Choisissez au moins un pôle pour un accès limité à ses pôles.' }, 400)

    // Existing account? Link it without touching its password.
    const { data: existingId } = await sb.rpc('find_auth_user_id', { _email: email })
    let userId = existingId as string | null
    let newAccount = false
    if (userId === wedding.user_id) return json({ error: 'Cet email est déjà celui du compte des mariés.' }, 400)
    if (!userId) {
      const { data: created, error } = await sb.auth.admin.createUser({
        email, password, email_confirm: true,
        user_metadata: { first_name: firstName, last_name: lastName, role: 'collaborator' },
      })
      if (error || !created?.user) return json({ error: error?.message || 'Création du compte impossible' }, 400)
      userId = created.user.id
      newAccount = true
    }

    const { data: row, error: insErr } = await sb.from('wedding_collaborators').insert({
      wedding_id: weddingId, user_id: userId, first_name: firstName, last_name: lastName, email, invited_by: caller.id,
      pole_ids: poles.map((p) => p.id), scope,
    }).select('*').single()
    if (insErr) {
      if (newAccount) await sb.auth.admin.deleteUser(userId!)
      const dup = /duplicate|unique/i.test(insErr.message)
      return json({ error: dup ? 'Cette personne a déjà un accès à ce mariage.' : insErr.message }, 400)
    }

    const inviterName = [caller.user_metadata?.first_name, caller.user_metadata?.last_name].filter(Boolean).join(' ')
      || `${wedding.partner1_name} & ${wedding.partner2_name}`
    const loginUrl = parsed.data.loginUrl || 'https://nocesdecana.app/connexion'
    // Link to the person's pole: login page, then Tâches › Par pôle opened on their first pole.
    let poleUrl = ''
    if (poles.length) {
      const u = new URL(loginUrl)
      u.searchParams.set('redirect', `/dashboard/taches?wedding=${weddingId}&pole=${poles[0].id}`)
      poleUrl = u.toString()
    }
    const { error: mailErr } = await sb.functions.invoke('send-transactional-email', {
      body: {
        templateName: 'collaborator-invite',
        recipientEmail: email,
        idempotencyKey: `collab-invite-${row.id}`,
        templateData: {
          firstName,
          partner1: wedding.partner1_name,
          partner2: wedding.partner2_name,
          inviterName,
          email,
          password: newAccount ? password : '',
          existingAccount: !newAccount,
          loginUrl,
          poleNames: poles.map((p) => p.name),
          poleUrl,
          scope,
        },
      },
    })
    if (mailErr) console.error('collaborator mail failed', mailErr)

    return json({ collaborator: row, newAccount, emailSent: !mailErr })
  } catch (e) {
    console.error(e)
    return json({ error: (e as Error).message || 'Erreur inattendue' }, 500)
  }
})
