const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

import { extractText } from 'https://esm.sh/unpdf@0.12.1'
import mammoth from 'https://esm.sh/mammoth@1.8.0?target=deno'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })

  try {
    const { fileBase64, mime, filename } = await req.json()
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
      } catch (e) {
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
      return new Response(JSON.stringify({ slots: [] }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const apiKey = Deno.env.get('LOVABLE_API_KEY')
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'IA indisponible' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const systemPrompt = `Tu extrais un déroulé/planning de mariage depuis un document brut.
Retourne STRICTEMENT en JSON :
{
  "slots": [
    { "start_time": "HH:MM", "end_time": "HH:MM", "description": "…", "in_charge": "…", "location": "…", "comment": "…" }
  ]
}
Règles :
- start_time et end_time au format 24h "HH:MM". Si une seule heure est donnée, remplis start_time et laisse end_time = start_time.
- Ne saute AUCUNE étape présente dans le document.
- Respecte l'ordre chronologique du document.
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
    const slots = Array.isArray(parsed.slots) ? parsed.slots.slice(0, 200).map((s: any) => ({
      start_time: normTime(s.start_time),
      end_time: normTime(s.end_time || s.start_time),
      description: String(s.description || '').slice(0, 500),
      in_charge: String(s.in_charge || '').slice(0, 200),
      location: String(s.location || '').slice(0, 200),
      comment: String(s.comment || '').slice(0, 500),
    })) : []

    return new Response(JSON.stringify({ slots }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message || e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

function normTime(t: any): string {
  const s = String(t || '').trim()
  const m = s.match(/(\d{1,2})[h:.\s]?(\d{0,2})/)
  if (!m) return ''
  const h = Math.min(23, parseInt(m[1] || '0', 10))
  const mm = Math.min(59, parseInt(m[2] || '0', 10) || 0)
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}
