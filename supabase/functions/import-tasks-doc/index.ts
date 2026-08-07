const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

import { extractText } from 'https://esm.sh/unpdf@0.12.1'
import mammoth from 'https://esm.sh/mammoth@1.8.0?target=deno'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })

  try {
    const { fileBase64, mime, filename, poleName, memberNames } = await req.json()
    if (!fileBase64 || typeof fileBase64 !== 'string') {
      return new Response(JSON.stringify({ error: 'fileBase64 required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const binary = atob(fileBase64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)

    if (bytes.byteLength > 15 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: 'Fichier trop volumineux (15 Mo max)' }), {
        status: 413, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const name = String(filename || '').toLowerCase()
    const isPdf = (mime || '').includes('pdf') || name.endsWith('.pdf')
    const isDocx = (mime || '').includes('word') || name.endsWith('.docx') || name.endsWith('.doc')

    let rawText = ''
    if (isPdf) {
      const r = await extractText(bytes, { mergePages: true })
      rawText = String((r as any)?.text || '')
    } else if (isDocx) {
      try {
        const r = await (mammoth as any).extractRawText({ buffer: bytes })
        rawText = String(r?.value || '')
      } catch {
        return new Response(JSON.stringify({ error: 'Impossible de lire ce document Word' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
    } else {
      return new Response(JSON.stringify({ error: 'Format non supporté (PDF ou Word seulement)' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    rawText = rawText.slice(0, 60000).trim()
    if (!rawText) {
      return new Response(JSON.stringify({ tasks: [] }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const apiKey = Deno.env.get('LOVABLE_API_KEY')
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'IA indisponible' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const known = Array.isArray(memberNames) ? memberNames.slice(0, 80) : []
    const systemPrompt = `Tu extrais une liste de tâches d'organisation de mariage depuis un document brut${poleName ? ` concernant le pôle « ${poleName} »` : ''}.
Retourne STRICTEMENT en JSON :
{
  "tasks": [
    { "title": "…", "description": "…", "due_date": "YYYY-MM-DD ou \\"\\"", "assignees": ["Prénom Nom", …], "status": "todo|in_progress|done|late", "priority": "high|medium|low", "comment": "…" }
  ]
}
Règles :
- Reprends EXACTEMENT les intitulés du document, ne résume pas, ne saute aucune tâche.
- assignees = personnes responsables citées pour cette tâche (noms tels qu'écrits). Vide si aucune.
${known.length ? `- Personnes déjà inscrites sur le projet : ${known.join(', ')}. Si un nom du document correspond (même approximativement), utilise l'orthographe de cette liste.` : ''}
- status par défaut "todo", priority par défaut "medium".
- Si un champ manque, mets une chaîne vide "".
- Pas de texte hors JSON.`

    const aiRes = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Document :\n\n${rawText}` },
        ],
        response_format: { type: 'json_object' },
      }),
    })

    if (!aiRes.ok) {
      const errTxt = await aiRes.text()
      console.error('AI error', aiRes.status, errTxt)
      return new Response(JSON.stringify({ error: 'IA indisponible', details: errTxt }), {
        status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const aiJson = await aiRes.json()
    let parsed: any = {}
    try { parsed = JSON.parse(aiJson.choices?.[0]?.message?.content || '{}') } catch { parsed = {} }

    const allowedStatus = ['todo', 'in_progress', 'waiting', 'done', 'late']
    const allowedPriority = ['high', 'medium', 'low']
    const tasks = Array.isArray(parsed.tasks) ? parsed.tasks.slice(0, 200).map((t: any) => ({
      title: String(t.title || '').slice(0, 300).trim(),
      description: String(t.description || '').slice(0, 1000),
      due_date: /^\d{4}-\d{2}-\d{2}$/.test(String(t.due_date || '')) ? String(t.due_date) : '',
      assignees: Array.isArray(t.assignees) ? t.assignees.map((a: any) => String(a || '').slice(0, 120).trim()).filter(Boolean).slice(0, 10) : [],
      status: allowedStatus.includes(t.status) ? t.status : 'todo',
      priority: allowedPriority.includes(t.priority) ? t.priority : 'medium',
      comment: String(t.comment || '').slice(0, 1000),
    })).filter((t: any) => t.title) : []

    return new Response(JSON.stringify({ tasks }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message || e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
