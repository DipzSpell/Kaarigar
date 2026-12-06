// Where vouches, reports and favourites live.
//
// Always: localStorage, so the app works offline and with no setup.
// With Supabase configured (src/supabase.js): vouches and reports are shared
// between neighbours. Writes go through the logged-in user's session, and
// the database sets the flat from their profile (supabase/schema.sql).
import { backend, supabase } from './supabase.js'

const KEYS = {
  vouches: 'kaarigar-vouch-list',
  added: 'kaarigar-added-workers',
  reports: 'kaarigar-reports',
  favourites: 'kaarigar-favourites',
  contacts: 'kaarigar-contacts',
  legacyVouches: 'kaarigar-vouches',
}

export const remoteEnabled = backend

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
  const contacts = read(KEYS.contacts, {})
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
    // workerId -> when this device last tapped Call / WhatsApp for them.
    contacts: contacts && typeof contacts === 'object' && !Array.isArray(contacts) ? contacts : {},
  }
}

export function saveLocal(key, value) {
  write(KEYS[key], value)
}

// ---------- Supabase ----------

// Shared vouches and reports, in the same shape as loadLocal(), or null when
// Supabase is off or unreachable (the app then keeps its local state).
export async function loadRemote() {
  if (!backend) return null
  const [vouches, reports] = await Promise.all([
    // public_vouches adds whether the society has confirmed that flat.
    supabase.from('public_vouches').select('worker_id,flat_number,review,created_at,flat_verified').order('created_at'),
    supabase.from('reports').select('worker_id,flat_number,reason,created_at'),
  ])
  if (vouches.error || reports.error) {
    console.warn('[store] Supabase load failed, staying local:', (vouches.error || reports.error).message)
    return null
  }
  return {
    vouches: vouches.data.map((v) => ({
      workerId: v.worker_id,
      flat: v.flat_number,
      review: v.review || '',
      verified: Boolean(v.flat_verified),
      at: Date.parse(v.created_at),
    })),
    reports: reports.data.map((r) => ({
      workerId: r.worker_id,
      flat: r.flat_number,
      reason: r.reason,
      at: Date.parse(r.created_at),
    })),
  }
}

// Resolves { ok } or { ok: false, conflict } when that flat already vouched.
// The flat sent here is ignored by the database — it uses the profile's.
export async function pushVouch({ workerId, review }) {
  if (!backend) return { ok: true }
  const { error } = await supabase
    .from('vouches')
    .insert({ worker_id: workerId, flat_number: '-', review: review || null })
  if (!error) return { ok: true }
  if (error.code === '23505') return { ok: false, conflict: true }
  console.warn('[store] vouch not saved:', error.message)
  return { ok: false, error: error.message }
}

export async function pushReport({ workerId, reason }) {
  if (!backend) return { ok: true }
  const { error } = await supabase
    .from('reports')
    .insert({ worker_id: workerId, flat_number: '-', reason })
  if (!error) return { ok: true }
  if (error.code === '23505') return { ok: false, conflict: true }
  console.warn('[store] report not saved:', error.message)
  return { ok: false, error: error.message }
}
