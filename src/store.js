// Where vouches, added kaarigar and reports live.
//
// Always: localStorage, so the app works offline and with no setup.
// Optionally: Supabase (shared between neighbours), switched on by setting
// VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env. Tables and the
// one-vouch-per-flat constraint are in supabase/schema.sql.

const KEYS = {
  vouches: 'kaarigar-vouch-list',
  added: 'kaarigar-added-workers',
  reports: 'kaarigar-reports',
  favourites: 'kaarigar-favourites',
  legacyVouches: 'kaarigar-vouches',
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export const remoteEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY)

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage unavailable — state still lives in memory for this visit
  }
}

// Old format: { workerId: { addedCount, addedFlats: [newest first] } }.
function migrateLegacyVouches() {
  const legacy = read(KEYS.legacyVouches, null)
  if (!legacy || typeof legacy !== 'object') return []
  const list = []
  for (const [workerId, entry] of Object.entries(legacy)) {
    const flats = Array.isArray(entry?.addedFlats) ? entry.addedFlats : []
    flats.forEach((flat, index) =>
      list.push({ workerId, flat: String(flat), review: '', at: Date.now() - index }),
    )
  }
  return list
}

const isObj = (x) => x && typeof x === 'object'

export function loadLocal() {
  let vouches = read(KEYS.vouches, null)
  if (!Array.isArray(vouches)) {
    vouches = migrateLegacyVouches()
    write(KEYS.vouches, vouches)
  }
  const added = read(KEYS.added, [])
  const reports = read(KEYS.reports, [])
  const favourites = read(KEYS.favourites, [])
  return {
    vouches: vouches.filter((v) => isObj(v) && v.workerId && v.flat),
    added: Array.isArray(added)
      ? added.filter((w) => isObj(w) && typeof w.id === 'string' && w.name)
      : [],
    reports: Array.isArray(reports)
      ? reports.filter((r) => isObj(r) && r.workerId && r.flat)
      : [],
    favourites: Array.isArray(favourites)
      ? favourites.filter((id) => typeof id === 'string')
      : [],
  }
}

export function saveLocal(key, value) {
  write(KEYS[key], value)
}

// ---------- Supabase (optional) ----------

async function rest(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
    signal: AbortSignal.timeout(8000),
  })
  if (response.status === 409) return { conflict: true }
  if (!response.ok) throw new Error(`Supabase ${response.status}`)
  return response.status === 204 || response.status === 201
    ? {}
    : response.json()
}

// Shared state from Supabase, in the same shape as loadLocal(), or null when
// Supabase is off or unreachable (the app then keeps its local state).
export async function loadRemote() {
  if (!remoteEnabled) return null
  try {
    const [vouches, added, reports] = await Promise.all([
      rest('vouches?select=worker_id,flat_number,review,created_at&order=created_at.asc'),
      rest('workers?select=*&order=created_at.asc'),
      rest('reports?select=worker_id,flat_number,reason,created_at'),
    ])
    return {
      vouches: vouches.map((v) => ({
        workerId: v.worker_id,
        flat: v.flat_number,
        review: v.review || '',
        at: Date.parse(v.created_at),
      })),
      added: added.map((w) => ({
        id: w.id,
        name: w.name,
        categoryId: w.category_id,
        societyId: w.society_id,
        phone: w.phone,
        note: w.note || '',
        yearsActive: w.years_active || 0,
        vouchCount: 0,
        vouchedBy: [],
        lastCalledDays: 0,
        createdAt: Date.parse(w.created_at),
      })),
      reports: reports.map((r) => ({
        workerId: r.worker_id,
        flat: r.flat_number,
        reason: r.reason,
        at: Date.parse(r.created_at),
      })),
    }
  } catch (error) {
    console.warn('[store] Supabase load failed, staying local:', error.message)
    return null
  }
}

// Writes return { conflict: true } when the database already has that
// (worker, flat) pair, so the UI can say "already vouched".
export async function pushVouch({ workerId, flat, review }) {
  if (!remoteEnabled) return {}
  return rest('vouches', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ worker_id: workerId, flat_number: flat, review: review || null }),
  }).catch((error) => {
    console.warn('[store] vouch not synced:', error.message)
    return {}
  })
}

export async function pushWorker(worker) {
  if (!remoteEnabled) return {}
  return rest('workers', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({
      id: worker.id,
      name: worker.name,
      category_id: worker.categoryId,
      society_id: worker.societyId,
      phone: worker.phone,
      note: worker.note || null,
      years_active: worker.yearsActive || 0,
    }),
  }).catch((error) => {
    console.warn('[store] worker not synced:', error.message)
    return {}
  })
}

export async function pushReport({ workerId, flat, reason }) {
  if (!remoteEnabled) return {}
  return rest('reports', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ worker_id: workerId, flat_number: flat, reason }),
  }).catch((error) => {
    console.warn('[store] report not synced:', error.message)
    return {}
  })
}
