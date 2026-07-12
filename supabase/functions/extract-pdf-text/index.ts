const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

import { extractText } from 'https://esm.sh/unpdf@0.12.1'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })

  try {
    const { fileBase64, poleNames } = await req.json()
    if (!fileBase64 || typeof fileBase64 !== 'string') {
      return new Response(JSON.stringify({ error: 'fileBase64 required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const binary = atob(fileBase64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)

    if (bytes.byteLength > 15 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: 'PDF trop volumineux (15 Mo maximum)' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const result = await extractText(bytes, { mergePages: true })
    const rawText = String((result as any)?.text || '').slice(0, 60000).trim()

    if (!rawText) {
      return new Response(JSON.stringify({ html: '', text: '', title: '', meetingDate: null, names: [], poles: [] }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Call Lovable AI to structure the content
    const apiKey = Deno.env.get('LOVABLE_API_KEY')
    if (!apiKey) {
      // fallback: return raw text only
      return new Response(JSON.stringify({ html: naiveHtml(rawText), text: rawText, title: '', meetingDate: null, names: [], poles: [] }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const knownPoles = Array.isArray(poleNames) ? poleNames.slice(0, 30) : []
    const systemPrompt = `Tu es un assistant qui restructure fidèlement un compte rendu de réunion de mariage extrait d'un PDF (le texte brut peut avoir des sauts de ligne perdus, des accents mal reconnus, un ordre parfois cassé).
Ta tâche :
1. Reconstitue la STRUCTURE originale (titre principal, sections numérotées, sous-titres, listes à puces).
2. Utilise UNIQUEMENT ces balises HTML : <h1>, <h2>, <h3>, <p>, <ul>, <ol>, <li>, <strong>, <em>. PAS de style inline, PAS de div.
3. Repère les sections numérotées (« 1. », « 2. »…) et transforme-les en <h2>. Les sous-sections en <h3>.
4. Les puces (« • », « - », « o ») deviennent <ul><li>.
5. NE RÉSUME PAS, NE PARAPHRASE PAS : garde toutes les phrases telles quelles (corrige seulement OCR évident, accents, espaces).
6. Extrais les noms de personnes cités (participants, responsables) et les noms de pôles/équipes évoqués.
${knownPoles.length ? `Pôles déjà existants dans l'app : ${knownPoles.join(', ')}. Aligne les noms détectés dessus si correspondance.` : ''}

Réponds STRICTEMENT en JSON :
{
  "title": "titre du CR (ex: 'CR réunion 28/07/2026')",
  "meetingDate": "YYYY-MM-DD ou null",
  "html": "<h1>…</h1><h2>1. …</h2><ul><li>…</li></ul>…",
  "names": ["Prénom Nom", …],
  "poles": ["Accueil", "Logistique", …]
}`

    const aiRes = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Texte brut extrait du PDF :\n\n${rawText}` },
        ],
        response_format: { type: 'json_object' },
      }),
    })

    if (!aiRes.ok) {
      const errTxt = await aiRes.text()
      console.error('AI error', aiRes.status, errTxt)
      return new Response(JSON.stringify({ html: naiveHtml(rawText), text: rawText, title: '', meetingDate: null, names: [], poles: [], warning: 'AI indisponible' }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const aiJson = await aiRes.json()
    let parsed: any = {}
    try { parsed = JSON.parse(aiJson.choices?.[0]?.message?.content || '{}') } catch { parsed = {} }

    return new Response(JSON.stringify({
      html: String(parsed.html || naiveHtml(rawText)),
      text: rawText,
      title: String(parsed.title || ''),
      meetingDate: parsed.meetingDate || null,
      names: Array.isArray(parsed.names) ? parsed.names.slice(0, 60) : [],
      poles: Array.isArray(parsed.poles) ? parsed.poles.slice(0, 30) : [],
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message || e) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

function naiveHtml(text: string) {
  return text
    .split(/\n{2,}|\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map((l) => {
      const safe = l.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!))
      if (/^\d+\.\s+/.test(l)) return `<h2>${safe}</h2>`
      if (/^[-•·o]\s+/.test(l)) return `<ul><li>${safe.replace(/^[-•·o]\s+/, '')}</li></ul>`
      return `<p>${safe}</p>`
    })
    .join('')
}
