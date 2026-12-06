// Accounts, OTP login, kaarigar applications and the team session.
//
// Two modes, picked by src/supabase.js:
//   SUPABASE (VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY set): real phone
//     OTP via Supabase Auth, profiles/applications in Postgres guarded by
//     row-level security (see supabase/schema.sql), team = Supabase users
//     listed in team_members.
//   LOCAL DEMO (no keys): everything in this browser, OTP shown on screen,
//     team panel behind VITE_TEAM_PIN.
// The rest of the app uses the same functions either way.

import { useSyncExternalStore } from 'react'
import { backend, fromE164, supabase, toE164 } from './supabase.js'

const KEYS = {
  accounts: 'kaarigar-accounts',
  session: 'kaarigar-session',
  applications: 'kaarigar-applications',
  draft: 'kaarigar-apply-draft',
}

export const TEAM_PIN = import.meta.env.VITE_TEAM_PIN || '2026'

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) ?? fallback : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full or blocked — state still lives in memory for this visit
  }
}

function sessionStorageGet(key) {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}

// ---------- tiny store with React subscription ----------

let state = backend
  ? { accounts: [], session: null, applications: [], team: false, publicListings: [], ready: false }
  : {
      accounts: read(KEYS.accounts, []),
      session: read(KEYS.session, null), // { accountId }
      applications: read(KEYS.applications, []),
      team: sessionStorageGet('kaarigar-team') === '1',
      publicListings: [],
      ready: true,
    }
const listeners = new Set()

function set(patch) {
  state = { ...state, ...patch }
  if (!backend) {
    if ('accounts' in patch) write(KEYS.accounts, state.accounts)
    if ('session' in patch) write(KEYS.session, state.session)
    if ('applications' in patch) write(KEYS.applications, state.applications)
  }
  listeners.forEach((fn) => fn())
}

export function useAccountStore() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => state,
  )
}

export function currentUser(s = state) {
  return s.session ? s.accounts.find((a) => a.id === s.session.accountId) ?? null : null
}

// ---------- validation ----------

export const isMobile = (v) => /^[6-9]\d{9}$/.test(v)
export const cleanMobile = (v) => String(v).replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
export const isPincode = (v) => /^[1-9]\d{5}$/.test(v)
export const isPan = (v) => /^[A-Z]{5}\d{4}[A-Z]$/.test(v)

// Aadhaar numbers end in a Verhoeff check digit and never start with 0 or 1.
const D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6], [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8], [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4], [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
]
const P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2], [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0], [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5], [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
]
export function isAadhaar(value) {
  const digits = String(value).replace(/\s/g, '')
  if (!/^[2-9]\d{11}$/.test(digits)) return false
  let c = 0
  digits
    .split('')
    .reverse()
    .forEach((d, i) => {
      c = D[c][P[i % 8][Number(d)]]
    })
  return c === 0
}

export function ageOn(dob, today = new Date()) {
  const d = new Date(dob)
  if (Number.isNaN(d.getTime())) return -1
  let age = today.getFullYear() - d.getFullYear()
  const m = today.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age -= 1
  return age
}

export const maskPhone = (p) => (p ? `${p.slice(0, 2)}••••••${p.slice(-2)}` : '')

// ---------- row mapping (Supabase) ----------

const profileFromRow = (r) => ({
  id: r.id,
  role: r.role,
  phone: r.phone,
  name: r.name,
  societyId: r.society_id,
  flat: r.flat,
  createdAt: Date.parse(r.created_at),
})

const appFromRow = (r) => ({
  id: r.id,
  type: r.type,
  accountId: r.account_id,
  phone: r.phone,
  status: r.status,
  data: r.data ?? {},
  docs: r.docs ?? {},
  checks: r.checks ?? {},
  note: r.note ?? '',
  recommendedBy: r.recommended_by,
  history: r.history ?? [],
  live: r.live,
  createdAt: Date.parse(r.created_at),
  updatedAt: Date.parse(r.updated_at),
})

const listingFromRow = (r) => ({
  id: r.id,
  type: 'application',
  status: 'approved',
  phone: r.phone,
  data: {
    fullName: r.name,
    trade: r.trade,
    societies: r.societies ?? [],
    experience: r.experience,
    about: r.about,
    visitCharge: r.visit_charge,
  },
  docs: { photo: r.photo },
  live: { availableToday: r.available_today, visitCharge: r.visit_charge },
  updatedAt: Date.parse(r.updated_at),
})

// Error text for the UI. Network failures become the 'networkError' key,
// which screens translate; other messages come from Supabase as-is.
const friendly = (error) => {
  const message = error?.message || ''
  if (/fetch|network|timeout/i.test(message)) return 'networkError'
  return message || 'networkError'
}

// ---------- Supabase hydration ----------

async function loadApplications() {
  const { data, error } = await supabase
    .from('applications')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) {
    console.warn('[accounts] applications:', error.message)
    return
  }
  set({ applications: data.map(appFromRow) })
}

export async function loadPublicListings() {
  if (!backend) return
  const { data, error } = await supabase.from('public_listings').select('*')
  if (error) {
    console.warn('[accounts] listings:', error.message)
    return
  }
  set({ publicListings: data.map(listingFromRow) })
}

// Load profile, team flag and visible applications for a signed-in user.
async function hydrate(authUser) {
  const [{ data: profile }, { data: team }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
    supabase.rpc('is_team'),
  ])
  set({
    accounts: profile ? [profileFromRow(profile)] : [],
    session: profile ? { accountId: profile.id } : null,
    team: Boolean(team),
  })
  await loadApplications()
  return profile ? profileFromRow(profile) : null
}

if (backend) {
  supabase.auth.getSession().then(async ({ data }) => {
    if (data.session) await hydrate(data.session.user)
    await loadPublicListings()
    set({ ready: true })
  })
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
      set({ accounts: [], session: null, applications: [], team: false })
    }
  })
}

// ---------- OTP login ----------

const otps = new Map() // local demo: phone -> { code, expires }

// Resolves { ok, demoCode? , error? }. Supabase sends a real SMS (or uses a
// dashboard test number); local demo returns the code to show on screen.
export async function sendOtp(phone) {
  if (backend) {
    const { error } = await supabase.auth.signInWithOtp({ phone: toE164(phone) })
    return error ? { ok: false, error: friendly(error) } : { ok: true }
  }
  const code = String(Math.floor(1000 + Math.random() * 9000))
  otps.set(phone, { code, expires: Date.now() + 5 * 60 * 1000 })
  return { ok: true, demoCode: code }
}

// Resolves { ok, account } — account is null for a new user who still
// needs to fill in their details.
export async function verifyOtp(phone, code) {
  if (backend) {
    const { data, error } = await supabase.auth.verifyOtp({
      phone: toE164(phone),
      token: String(code).trim(),
      type: 'sms',
    })
    if (error) return { ok: false, error: 'wrongOtp' }
    const account = await hydrate(data.user)
    return { ok: true, account }
  }
  const entry = otps.get(phone)
  if (!entry || entry.expires < Date.now() || entry.code !== String(code).trim()) {
    return { ok: false, error: 'wrongOtp' }
  }
  otps.delete(phone)
  const account = state.accounts.find((a) => a.phone === phone) ?? null
  if (account) set({ session: { accountId: account.id } })
  return { ok: true, account }
}

export async function createAccount({ role, phone, name, societyId, flat }) {
  if (backend) {
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return { ok: false, error: 'Session expired — log in again' }
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: auth.user.id,
        role,
        name: name.trim(),
        phone: fromE164(auth.user.phone),
        society_id: societyId ?? null,
        flat: flat ? flat.trim().toUpperCase() : null,
      })
      .select()
      .single()
    if (error) return { ok: false, error: friendly(error) }
    const account = profileFromRow(data)
    set({ accounts: [account], session: { accountId: account.id } })
    await loadApplications()
    return { ok: true, account }
  }
  const account = {
    id: 'acc-' + Date.now().toString(36),
    role, // 'resident' | 'kaarigar'
    phone,
    name: name.trim(),
    societyId: societyId ?? null,
    flat: flat ? flat.trim().toUpperCase() : null,
    createdAt: Date.now(),
  }
  set({ accounts: [...state.accounts, account], session: { accountId: account.id } })
  return { ok: true, account }
}

export async function logout() {
  if (backend) {
    await supabase.auth.signOut()
    set({ accounts: [], session: null, applications: [], team: false })
    return
  }
  set({ session: null })
}

// ---------- team ----------

// Supabase: email + password of a user listed in team_members.
// Local demo: the PIN.
export async function teamLogin({ pin, email, password }) {
  if (backend) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { ok: false, error: 'teamPinWrong' }
    await hydrate(data.user)
    if (!state.team) {
      await supabase.auth.signOut()
      set({ team: false })
      return { ok: false, error: 'teamNotMember' }
    }
    return { ok: true }
  }
  if (String(pin).trim() !== TEAM_PIN) return { ok: false, error: 'teamPinWrong' }
  try {
    sessionStorage.setItem('kaarigar-team', '1')
  } catch {
    // ignore
  }
  set({ team: true })
  return { ok: true }
}

export async function teamLogout() {
  if (backend) {
    await logout()
    return
  }
  try {
    sessionStorage.removeItem('kaarigar-team')
  } catch {
    // ignore
  }
  set({ team: false })
}

// ---------- applications ----------

function newAppId() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let id = 'KG-'
  for (let i = 0; i < 6; i += 1) id += alphabet[Math.floor(Math.random() * alphabet.length)]
  return id
}

export function applicationFor(accountId) {
  return state.applications.find((a) => a.type === 'application' && a.accountId === accountId) ?? null
}

export function loadDraft() {
  return read(KEYS.draft, null)
}

export function saveDraft(draft) {
  write(KEYS.draft, draft)
}

export function clearDraft() {
  write(KEYS.draft, null)
}

// Create or resubmit the kaarigar's own application. Resolves { ok, app }.
export async function submitApplication(account, { data, docs }) {
  const existing = applicationFor(account.id)
  const now = Date.now()

  if (backend) {
    // Status, checks, phone and history are set by the database trigger.
    const query = existing
      ? supabase.from('applications').update({ data, docs }).eq('id', existing.id)
      : supabase.from('applications').insert({
          id: newAppId(),
          type: 'application',
          account_id: account.id,
          phone: account.phone,
          data,
          docs,
        })
    const { data: row, error } = await query.select().single()
    if (error) return { ok: false, error: friendly(error) }
    const app = appFromRow(row)
    set({ applications: [app, ...state.applications.filter((a) => a.id !== app.id)] })
    return { ok: true, app }
  }

  if (existing) {
    const updated = {
      ...existing,
      data,
      docs,
      status: 'submitted',
      updatedAt: now,
      history: [...existing.history, { status: 'submitted', at: now, by: 'kaarigar' }],
    }
    set({ applications: state.applications.map((a) => (a.id === existing.id ? updated : a)) })
    return { ok: true, app: updated }
  }
  const app = {
    id: newAppId(),
    type: 'application',
    accountId: account.id,
    phone: account.phone,
    status: 'submitted',
    createdAt: now,
    updatedAt: now,
    data,
    docs,
    checks: { phone: true },
    note: '',
    history: [{ status: 'submitted', at: now, by: 'kaarigar' }],
    live: { availableToday: true, visitCharge: data.visitCharge },
  }
  set({ applications: [app, ...state.applications] })
  return { ok: true, app }
}

// A resident recommends someone; the team invites them to apply.
export async function submitReferral(resident, { name, phone, note, yearsActive, categoryId, societyId }) {
  const now = Date.now()
  const data = {
    fullName: name,
    trade: categoryId,
    societies: [societyId],
    experience: yearsActive,
    about: note,
  }

  if (backend) {
    // recommended_by and history are filled in by the database trigger.
    const { data: row, error } = await supabase
      .from('applications')
      .insert({ id: newAppId(), type: 'referral', phone, data })
      .select()
      .single()
    if (error) return { ok: false, error: friendly(error) }
    set({ applications: [appFromRow(row), ...state.applications] })
    return { ok: true }
  }

  const app = {
    id: newAppId(),
    type: 'referral',
    accountId: null,
    phone,
    status: 'submitted',
    createdAt: now,
    updatedAt: now,
    data,
    docs: {},
    checks: {},
    note: '',
    recommendedBy: { accountId: resident.id, name: resident.name, flat: resident.flat, societyId: resident.societyId },
    history: [{ status: 'submitted', at: now, by: 'resident' }],
  }
  set({ applications: [app, ...state.applications] })
  return { ok: true }
}

export function referralsFor(phone) {
  return state.applications.filter((a) => a.type === 'referral' && a.phone === phone)
}

// Team decisions, checklist ticks and the kaarigar's live settings.
// Updates the screen at once; resolves { ok, error } once saved.
export async function updateApplication(id, patch, historyEntry) {
  const before = state.applications
  const target = before.find((a) => a.id === id)
  if (!target) return { ok: false, error: 'Not found' }
  const entry = historyEntry ? { at: Date.now(), ...historyEntry } : null
  const next = {
    ...target,
    ...patch,
    updatedAt: Date.now(),
    history: entry ? [...target.history, entry] : target.history,
  }
  set({ applications: before.map((a) => (a.id === id ? next : a)) })

  if (!backend) return { ok: true }

  const row = {}
  if ('status' in patch) row.status = patch.status
  if ('note' in patch) row.note = patch.note
  if ('checks' in patch) row.checks = patch.checks
  if ('live' in patch) row.live = patch.live
  if (entry) row.history = next.history
  const { error } = await supabase.from('applications').update(row).eq('id', id)
  if (error) {
    set({ applications: before }) // roll back
    return { ok: false, error: friendly(error) }
  }
  // Approval changes referrals and vouches on the server — refetch.
  if (patch.status === 'approved') {
    await Promise.all([loadApplications(), loadPublicListings()])
  }
  if ('live' in patch) await loadPublicListings()
  return { ok: true }
}

// Approved applications become public listings — one per society served.
export function listingsFromApplications(s = state) {
  const source = backend
    ? s.publicListings
    : s.applications.filter((a) => a.type === 'application' && a.status === 'approved')
  return source.flatMap((a) =>
    (a.data.societies ?? []).map((societyId) => ({
      id: `a-${a.id}-${societyId}`,
      applicationId: a.id,
      name: a.data.fullName,
      categoryId: a.data.trade,
      societyId,
      phone: a.phone,
      vouchCount: 0,
      vouchedBy: [],
      yearsActive: Number(a.data.experience) || 0,
      lastCalledDays: Math.max(0, Math.floor((Date.now() - a.updatedAt) / 86400000)),
      note: a.data.about,
      visitCharge: Number(a.live?.visitCharge ?? a.data.visitCharge) || 0,
      availableToday: a.live?.availableToday ?? true,
      verified: true,
      photoId: a.docs.photo ?? null,
      reviews: [],
    })),
  )
}
