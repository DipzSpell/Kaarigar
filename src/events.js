// Listing analytics for kaarigar who joined through the app: profile
// views, Call taps and WhatsApp taps.
//   Supabase: rows in listing_events (anyone can add; only that kaarigar
//     and the team can read — see supabase/schema.sql).
//   Local demo: this browser only.
import { backend, supabase } from './supabase.js'

const KEY = 'kaarigar-events'
const VIEW_GAP = 60 * 60 * 1000 // count one view per listing per hour per device

function readLocal() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function writeLocal(list) {
  try {
    // Keep the last 2,000 events so storage can't grow forever.
    localStorage.setItem(KEY, JSON.stringify(list.slice(-2000)))
  } catch {
    // ignore
  }
}

function seenRecently(workerId) {
  try {
    const key = `kaarigar-viewed-${workerId}`
    const last = Number(sessionStorage.getItem(key)) || 0
    if (Date.now() - last < VIEW_GAP) return true
    sessionStorage.setItem(key, String(Date.now()))
  } catch {
    // ignore
  }
  return false
}

// kind: 'view' | 'call' | 'whatsapp'
export function track(worker, kind) {
  if (!worker?.applicationId) return
  if (kind === 'view' && seenRecently(worker.id)) return
  if (backend) {
    supabase
      .from('listing_events')
      .insert({ worker_id: worker.id, application_id: worker.applicationId, kind })
      .then(({ error }) => error && console.warn('[events]', error.message))
    return
  }
  writeLocal([...readLocal(), { workerId: worker.id, applicationId: worker.applicationId, kind, at: Date.now() }])
}

// Events for one application in the last `days` days: [{ kind, at }].
export async function loadEvents(applicationId, days = 30) {
  const since = Date.now() - days * 86400000
  if (backend) {
    const { data, error } = await supabase
      .from('listing_events')
      .select('kind,created_at')
      .eq('application_id', applicationId)
      .gte('created_at', new Date(since).toISOString())
    if (error) {
      console.warn('[events]', error.message)
      return []
    }
    return data.map((e) => ({ kind: e.kind, at: Date.parse(e.created_at) }))
  }
  return readLocal().filter((e) => e.applicationId === applicationId && e.at >= since)
}
