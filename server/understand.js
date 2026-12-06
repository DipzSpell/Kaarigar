// Server-side half of "describe your problem": takes the user's sentence,
// asks Kimi which trade it needs, returns { category, reason }.
// Runs inside the Vite dev/preview server (see vite.config.js), so the API
// key stays on the machine and never reaches the browser bundle.

export const CATEGORY_IDS = [
  'ac',
  'plumbing',
  'electrical',
  'tv',
  'carpenter',
  'painting',
  'tiles',
]

const SYSTEM_PROMPT = `You help Indian housing-society residents find a tradesperson.
The user describes a household problem in English, Hinglish (Hindi in Latin script) or Hindi.
Pick the ONE trade that fixes it from this list of ids:
ac (AC repair), plumbing, electrical, tv (TV repair), carpenter, painting, tiles (tiles & renovation).
If none fits, use "none".
Reply with JSON only, no prose: {"category":"<id>","reason":"<at most 8 words, same language and script as the user>"}`

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => {
      data += chunk
      if (data.length > 4000) reject(new Error('too large'))
    })
    req.on('end', () => resolve(data))
    req.on('error', reject)
  })
}

function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

function parseAnswer(content) {
  const match = String(content).match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    const parsed = JSON.parse(match[0])
    const category = String(parsed.category || '').trim().toLowerCase()
    if (category !== 'none' && !CATEGORY_IDS.includes(category)) return null
    return {
      category: category === 'none' ? null : category,
      reason: String(parsed.reason || '').slice(0, 80),
    }
  } catch {
    return null
  }
}

export function understandMiddleware(env) {
  const apiKey = env.KIMI_API_KEY
  const baseUrl = (env.KIMI_BASE_URL || 'https://api.moonshot.ai/v1').replace(/\/$/, '')
  const model = env.KIMI_MODEL || 'kimi-latest'

  return async function understand(req, res, next) {
    if (req.url !== '/api/understand') return next()
    if (req.method !== 'POST') return send(res, 405, { error: 'method' })
    if (!apiKey) return send(res, 503, { error: 'no-key' })

    let text
    try {
      text = String(JSON.parse(await readBody(req)).text || '').trim().slice(0, 300)
    } catch {
      return send(res, 400, { error: 'bad-request' })
    }
    if (!text) return send(res, 400, { error: 'empty' })

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          max_tokens: 60,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: text },
          ],
        }),
        signal: AbortSignal.timeout(8000),
      })

      if (!response.ok) {
        console.warn(`[understand] Kimi responded ${response.status}`)
        return send(res, 502, { error: 'upstream', status: response.status })
      }

      const data = await response.json()
      const answer = parseAnswer(data?.choices?.[0]?.message?.content)
      if (!answer) return send(res, 502, { error: 'unparseable' })
      return send(res, 200, { ...answer, source: 'ai' })
    } catch (error) {
      console.warn('[understand] Kimi call failed:', error.message)
      return send(res, 502, { error: 'network' })
    }
  }
}
