// Accounts, OTP login, kaarigar applications and the team session.
//
// DEMO STORAGE: everything lives in this browser (localStorage). OTPs are
// generated here and shown on screen instead of being sent by SMS. For
// production, swap issueOtp/checkOtp for an SMS provider (e.g. MSG91 or
// Firebase Phone Auth) and move accounts/applications to the backend.

import { useSyncExternalStore } from 'react'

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

// ---------- tiny store with React subscription ----------

let state = {
  accounts: read(KEYS.accounts, []),
  session: read(KEYS.session, null), // { accountId }
  applications: read(KEYS.applications, []),
  team: sessionStorageGet('kaarigar-team') === '1',
}
const listeners = new Set()

function sessionStorageGet(key) {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}

function set(patch) {
  state = { ...state, ...patch }
  if ('accounts' in patch) write(KEYS.accounts, state.accounts)
  if ('session' in patch) write(KEYS.session, state.session)
  if ('applications' in patch) write(KEYS.applications, state.applications)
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

// ---------- OTP (demo) ----------

const otps = new Map() // phone -> { code, expires }

export function issueOtp(phone) {
  const code = String(Math.floor(1000 + Math.random() * 9000))
  otps.set(phone, { code, expires: Date.now() + 5 * 60 * 1000 })
  return code // shown on screen as a "demo SMS"
}

export function checkOtp(phone, code) {
  const entry = otps.get(phone)
  if (!entry || entry.expires < Date.now() || entry.code !== String(code).trim()) return false
  otps.delete(phone)
  return true
}

// ---------- accounts ----------

export function findAccount(phone) {
  return state.accounts.find((a) => a.phone === phone) ?? null
}

export function login(accountId) {
  set({ session: { accountId } })
}

export function logout() {
  set({ session: null })
}

export function createAccount({ role, phone, name, societyId, flat }) {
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
  return account
}

// ---------- team ----------

export function teamLogin(pin) {
  if (String(pin).trim() !== TEAM_PIN) return false
  try {
    sessionStorage.setItem('kaarigar-team', '1')
  } catch {
    // ignore
  }
  set({ team: true })
  return true
}

export function teamLogout() {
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

// Create or resubmit the kaarigar's own application.
export function submitApplication(account, { data, docs }) {
  const existing = applicationFor(account.id)
  const now = Date.now()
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
    return updated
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
  return app
}

// A resident recommends someone; the team invites them to apply.
export function submitReferral(resident, { name, phone, note, yearsActive, categoryId, societyId }) {
  const now = Date.now()
  const app = {
    id: newAppId(),
    type: 'referral',
    accountId: null,
    phone,
    status: 'submitted',
    createdAt: now,
    updatedAt: now,
    data: {
      fullName: name,
      trade: categoryId,
      societies: [societyId],
      experience: yearsActive,
      about: note,
    },
    docs: {},
    checks: {},
    note: '',
    recommendedBy: { accountId: resident.id, name: resident.name, flat: resident.flat, societyId: resident.societyId },
    history: [{ status: 'submitted', at: now, by: 'resident' }],
  }
  set({ applications: [app, ...state.applications] })
  return app
}

export function referralsFor(phone) {
  return state.applications.filter((a) => a.type === 'referral' && a.phone === phone)
}

export function updateApplication(id, patch, historyEntry) {
  set({
    applications: state.applications.map((a) =>
      a.id === id
        ? {
            ...a,
            ...patch,
            updatedAt: Date.now(),
            history: historyEntry ? [...a.history, { at: Date.now(), ...historyEntry }] : a.history,
          }
        : a,
    ),
  })
}

// Approved applications become public listings — one per society served.
export function listingsFromApplications(applications) {
  return applications
    .filter((a) => a.type === 'application' && a.status === 'approved')
    .flatMap((a) =>
      a.data.societies.map((societyId) => ({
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
