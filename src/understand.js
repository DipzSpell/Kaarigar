// "Kya problem hai?" — turn a sentence like "nal tapak raha hai" into a
// trade. matchLocal() is instant and offline; askKimi() asks the server
// (server/understand.js) and falls back to matchLocal() if AI is down.

// Latin keywords match as whole words (so "ac" doesn't hit "back");
// Devanagari ones match as substrings.
const KEYWORDS = {
  ac: [
    'ac', 'a.c', 'aircon', 'air conditioner', 'cooling', 'thanda', 'thandi',
    'gas filling', 'split', 'compressor', 'एसी', 'ठंडा', 'ठंडी', 'कूलिंग', 'थंड',
  ],
  plumbing: [
    'nal', 'tap', 'leak', 'leakage', 'tapak', 'tapakta', 'tapak raha', 'pipe',
    'paani', 'pani', 'water', 'drain', 'block', 'jam', 'flush', 'toilet',
    'basin', 'sink', 'tanki', 'tank', 'geyser', 'नल', 'पाइप', 'पानी', 'लीक',
    'टपक', 'नाली', 'टंकी', 'गीज़र', 'फ्लश', 'नळ', 'गळ', 'पाणी', 'गटार',
  ],
  electrical: [
    'bijli', 'light', 'switch', 'wiring', 'wire', 'fan', 'pankha', 'mcb',
    'fuse', 'short circuit', 'current', 'socket', 'plug', 'inverter',
    'tubelight', 'bulb', 'spark', 'meter', 'बिजली', 'पंखा', 'लाइट', 'स्विच',
    'करंट', 'वायरिंग', 'बल्ब', 'वीज', 'दिवा',
  ],
  tv: [
    'tv', 't.v', 'television', 'remote', 'set top', 'setup box', 'dish',
    'led tv', 'screen', 'टीवी', 'रिमोट',
  ],
  carpenter: [
    'door', 'darwaza', 'darwaja', 'furniture', 'table', 'chair', 'kursi',
    'cupboard', 'almari', 'almirah', 'lakdi', 'wood', 'wooden', 'bed', 'palang',
    'drawer', 'hinge', 'kabja', 'shelf', 'wardrobe', 'बढ़ई', 'दरवाज़ा',
    'दरवाजा', 'लकड़ी', 'अलमारी', 'कुर्सी', 'पलंग', 'सुतार', 'लाकूड', 'कपाट', 'खुर्ची',
  ],
  painting: [
    'paint', 'painting', 'rang', 'colour', 'color', 'putty', 'deewar', 'diwar',
    'wall', 'polish', 'seelan', 'damp', 'peeling', 'पेंट', 'रंग', 'दीवार',
    'पुट्टी', 'सीलन', 'भिंत', 'ओल', 'रंगकाम',
  ],
  tiles: [
    'tile', 'tiles', 'floor', 'flooring', 'marble', 'granite', 'renovation',
    'farsh', 'grout', 'kitchen platform', 'टाइल', 'फर्श', 'मार्बल', 'फरशी',
  ],
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const MATCHERS = Object.entries(KEYWORDS).map(([id, words]) => ({
  id,
  tests: words.map((word) =>
    /[ऀ-ॿ]/.test(word)
      ? (text) => text.includes(word)
      : ((re) => (text) => re.test(text))(
          new RegExp(`(^|[^a-z])${escapeRegex(word)}($|[^a-z])`),
        ),
  ),
}))

// Category ids ranked by how many keywords hit, best first.
export function matchLocal(text) {
  const normalized = ` ${String(text).toLowerCase()} `
  return MATCHERS.map(({ id, tests }) => ({
    id,
    score: tests.reduce((sum, test) => sum + (test(normalized) ? 1 : 0), 0),
  }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.id)
}

// Kimi is opt-in: set VITE_ENABLE_KIMI=true (plus the KIMI_* server
// variables) in .env. Off by default, the app uses matchLocal() only.
export const aiEnabled = import.meta.env.VITE_ENABLE_KIMI === 'true'

// Resolves to { category, reason, source: 'ai' | 'local' }. Never rejects.
export async function askKimi(text) {
  if (!aiEnabled) {
    return { category: matchLocal(text)[0] ?? null, reason: '', source: 'local' }
  }
  try {
    const response = await fetch('/api/understand', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(10000),
    })
    if (response.ok) {
      const data = await response.json()
      if (data && data.source === 'ai') {
        return { category: data.category, reason: data.reason, source: 'ai' }
      }
    }
  } catch {
    // network / timeout — use the offline matcher below
  }
  return { category: matchLocal(text)[0] ?? null, reason: '', source: 'local' }
}
