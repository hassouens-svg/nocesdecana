const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

import { extractText } from 'https://esm.sh/unpdf@0.12.1'
import mammoth from 'https://esm.sh/mammoth@1.8.0?target=deno'
import * as XLSX from 'https://esm.sh/xlsx@0.18.5'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })

  try {
    const { fileBase64, mime, filename } = await req.json()
    if (!fileBase64 || typeof fileBase64 !== 'string') {
      return json({ error: 'fileBase64 required' }, 400)
    }

    const binary = atob(fileBase64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)

    if (bytes.byteLength > 15 * 1024 * 1024) {
      return json({ error: 'Fichier trop volumineux (15 Mo max)' }, 413)
    }

    const name = String(filename || '').toLowerCase()
    const m = String(mime || '')
    const isPdf = m.includes('pdf') || name.endsWith('.pdf')
    const isDocx = m.includes('word') || name.endsWith('.docx') || name.endsWith('.doc')
    const isXls = m.includes('sheet') || m.includes('excel') || m.includes('csv') ||
      name.endsWith('.xlsx') || name.endsWith('.xls') || name.endsWith('.csv')

    let rawText = ''
    if (isPdf) {
      const r = await extractText(bytes, { mergePages: true })
      rawText = String((r as any)?.text || '')
    } else if (isXls) {
      const wb = XLSX.read(bytes, { type: 'array' })

      // 1) Extraction déterministe : plans de table disposés en COLONNES
      const detected: any[] = []
      for (const sn of wb.SheetNames) {
        const grid: string[][] = XLSX.utils.sheet_to_json(wb.Sheets[sn], {
          header: 1, blankrows: true, defval: '', raw: false,
        }) as any
        detected.push(...extractColumnTables(grid))
      }
      if (detected.length) return json({ tables: detected.slice(0, 200) })

      // 2) Sinon, on donne à l'IA une grille avec colonnes explicites (pas du CSV à plat)
      rawText = wb.SheetNames.map((sn) => {
        const grid: string[][] = XLSX.utils.sheet_to_json(wb.Sheets[sn], {
          header: 1, blankrows: true, defval: '', raw: false,
        }) as any
        const body = grid.map((row, ri) =>
          `L${ri + 1} | ` + row.map((c, ci) => `C${ci + 1}:${String(c ?? '').trim()}`).join(' | ')
        ).join('\n')
        return `--- Feuille: ${sn} (grille ligne/colonne) ---\n${body}`
      }).join('\n\n')
    } else if (isDocx) {
      try {
        const r = await (mammoth as any).extractRawText({ buffer: bytes })
        rawText = String(r?.value || '')
      } catch {
        return json({ error: 'Impossible de lire ce document Word' }, 400)
      }
    } else {
      return json({ error: 'Format non supporté (PDF, Word ou Excel)' }, 400)
    }

    rawText = rawText.slice(0, 60000).trim()
    if (!rawText) return json({ tables: [] })


    const apiKey = Deno.env.get('LOVABLE_API_KEY')
    if (!apiKey) return json({ error: 'IA indisponible' }, 500)

    const systemPrompt = `Tu extrais un PLAN DE TABLE de mariage depuis un document brut (PDF, Word ou tableur converti en grille).
Retourne STRICTEMENT ce JSON :
{
  "tables": [
    {
      "name": "Table 1 / Table des mariés / …",
      "capacity": 8,
      "shape": "round" ou "rect",
      "group_name": "catégorie du groupe (ex: Adultes, Enfants, Famille, Amis) ou \\"\\"",
      "notes": "commentaire/remarque associé à cette table ou \\"\\"",
      "guests": ["Prénom Nom", "…"]
    }
  ]
}
Règles STRICTES :
- Pour un tableur simple : la ligne 1 contient les noms des tables, et les invités commencent ligne 2 dans la même colonne jusqu'à la première cellule vide. La ligne 1 ne doit jamais être ajoutée comme invité.
- Le tableur est fourni sous forme de grille : chaque ligne "L<n>" contient des cellules "C<colonne>:valeur". Un nom appartient à la table dont l'en-tête est DANS LA MÊME COLONNE (C identique). Ne mélange JAMAIS des colonnes différentes.
- Les plans sont souvent disposés en colonnes : un en-tête de table en haut d'une colonne, puis les invités en dessous dans cette même colonne.
- Reprends EXACTEMENT le nom d'en-tête trouvé (ex: "Table 1", "Table Émeraude") et EXACTEMENT les noms écrits, sans corriger, sans inventer, sans déplacer un nom d'une table à une autre.
- Reconnais les catégories/regroupements de tables (titres de sections, colonnes "catégorie", couleurs décrites, etc.).
- Reconnais les commentaires/remarques/observations et mets-les dans "notes" de la table concernée.
- capacity : nombre de places si indiqué, sinon le nombre d'invités listés, sinon 8.
- shape : "round" par défaut, "rect" si le document dit rectangulaire/rectangle/impériale.
- Ne saute AUCUNE table ni AUCUN invité. Garde l'ordre du document.
- Pas de texte hors JSON.`

    const aiRes = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'openai/gpt-5.6-sol',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Document :\n\n${rawText}` },
        ],
        response_format: { type: 'json_object' },
      }),
    })

    if (aiRes.status === 429) return json({ error: 'Trop de requêtes, réessaie dans un instant.' }, 429)
    if (aiRes.status === 402) return json({ error: 'Crédits IA épuisés.' }, 402)
    if (!aiRes.ok) {
      const errTxt = await aiRes.text()
      console.error('AI error', aiRes.status, errTxt)
      return json({ error: 'IA indisponible', details: errTxt }, 502)
    }

    const aiJson = await aiRes.json()
    let parsed: any = {}
    try { parsed = JSON.parse(aiJson.choices?.[0]?.message?.content || '{}') } catch { parsed = {} }

    const tables = Array.isArray(parsed.tables) ? parsed.tables.slice(0, 200).map((t: any, i: number) => ({
      name: String(t.name || `Table ${i + 1}`).slice(0, 120),
      capacity: Math.max(1, Math.min(60, parseInt(t.capacity) || (Array.isArray(t.guests) ? t.guests.length : 0) || 8)),
      shape: t.shape === 'rect' ? 'rect' : 'round',
      group_name: String(t.group_name || '').slice(0, 80),
      notes: String(t.notes || '').slice(0, 1000),
      guests: Array.isArray(t.guests) ? t.guests.slice(0, 60).map((g: any) => String(g || '').slice(0, 120)).filter(Boolean) : [],
    })) : []

    return json({ tables })
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

const cell = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim()
const isTableHeader = (s: string) =>
  /^(table|tab\.?|tbl)\b/i.test(s) ||
  /^(mari[ée]s?|honneur|présidence|presidence)\b/i.test(s)

/**
 * Détection déterministe des plans disposés en COLONNES :
 * ligne d'en-tête = noms des tables, puis invités à partir de la ligne suivante
 * dans la MÊME colonne jusqu'à la première cellule vide. Aucun mélange possible.
 */
function extractColumnTables(grid: string[][]) {
  const rows = grid.length
  if (!rows) return []

  // Cas prioritaire demandé : première ligne utile = noms des tables,
  // ligne suivante et suivantes = invités de chaque table jusqu'à cellule vide.
  const firstUsefulRow = grid.findIndex(row => (row || []).some(v => cell(v)))
  if (firstUsefulRow >= 0) {
    const firstLineTables = extractTablesFromHeaderRow(grid, firstUsefulRow, true)
    if (firstLineTables.length) return firstLineTables
  }

  // Secours pour les fichiers avec plusieurs blocs : on cherche seulement les lignes
  // qui contiennent explicitement des en-têtes de table.
  const headerRows = new Set<number>()
  for (let r = 0; r < rows; r++) {
    const line = grid[r] || []
    let count = 0
    for (const c of line) if (isTableHeader(cell(c))) count++
    if (count >= 1) headerRows.add(r)
  }
  if (!headerRows.size) return []

  const out: any[] = []
  for (const r of Array.from(headerRows).sort((a, b) => a - b)) {
    out.push(...extractTablesFromHeaderRow(grid, r, false))
  }

  const withGuests = out.filter(t => t.guests.length > 0)
  return withGuests
}

function extractTablesFromHeaderRow(grid: string[][], headerRow: number, allowAnyHeader: boolean) {
  const rows = grid.length
  const line = grid[headerRow] || []
  const out: any[] = []

  for (let c = 0; c < line.length; c++) {
    const name = cell(line[c])
    if (!name) continue
    if (!allowAnyHeader && !isTableHeader(name)) continue

    const guests: string[] = []
    for (let rr = headerRow + 1; rr < rows; rr++) {
      const v = cell((grid[rr] || [])[c])
      if (!v) break
      if (!allowAnyHeader && isTableHeader(v)) break
      guests.push(v.slice(0, 120))
      if (guests.length >= 60) break
    }

    if (!guests.length) continue
    out.push({
      name: name.slice(0, 120),
      capacity: Math.max(1, Math.min(60, guests.length || 8)),
      shape: 'round',
      group_name: '',
      notes: '',
      guests,
    })
  }

  return out
}

