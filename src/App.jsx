import { useCallback, useEffect, useRef, useState } from 'react'
import VouchModal from './components/VouchModal.jsx'
import AddWorkerModal from './components/AddWorkerModal.jsx'
import ReportModal from './components/ReportModal.jsx'
import { BottomNav, DesktopNav, SocietySheet } from './components/Nav.jsx'
import HomeScreen from './screens/HomeScreen.jsx'
import CategoryScreen from './screens/CategoryScreen.jsx'
import WorkerScreen from './screens/WorkerScreen.jsx'
import SearchScreen from './screens/SearchScreen.jsx'
import SavedScreen from './screens/SavedScreen.jsx'
import AccountScreen from './screens/AccountScreen.jsx'
import LoginScreen from './screens/LoginScreen.jsx'
import PartnerScreen from './screens/PartnerScreen.jsx'
import ApplyScreen from './screens/ApplyScreen.jsx'
import TeamScreen from './screens/TeamScreen.jsx'
import SocietyScreen from './screens/SocietyScreen.jsx'
import NowScreen from './screens/NowScreen.jsx'
import RequestModal from './components/RequestModal.jsx'
import { LANG_CODES, categoryLabel, strings } from './strings.js'
import { categories, societies, workers as baseWorkers } from './data.js'
import { navigate, useRoute } from './router.js'
import { backend } from './supabase.js'
import { track } from './events.js'
import {
  currentUser,
  listingsFromApplications,
  logout,
  referralsFor,
  residentsList,
  sendRequest,
  submitReferral,
  updateApplication,
  useAccountStore,
} from './accounts.js'
import {
  loadLocal,
  loadRemote,
  pushReport,
  pushVouch,
  saveLocal,
} from './store.js'

const LANG_KEY = 'kaarigar-lang'
const THEME_KEY = 'kaarigar-theme'
const SOCIETY_KEY = 'kaarigar-society'
const DAY = 24 * 60 * 60 * 1000
// Ask "how was the work?" this long after a Call / WhatsApp tap.
const FOLLOWUP_AFTER = (Number(import.meta.env.VITE_FOLLOWUP_MINUTES) || 10) * 60 * 1000

function readPref(key, allowed, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return allowed.includes(raw) ? raw : fallback
  } catch {
    return fallback
  }
}

function writePref(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // storage unavailable — fall back silently
  }
}

function systemTheme() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

// "b 402" / "B-402" / "b402" all count as the same flat.
export function normalizeFlat(flat) {
  return String(flat).toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function daysSince(at) {
  return Math.max(0, Math.floor((Date.now() - at) / DAY))
}

// Seed workers + neighbour-added workers, with every vouch, review and
// report folded in.
function buildWorkers({ vouches, added, reports }, listings = [], isVerified = () => false) {
  return [...baseWorkers, ...added, ...listings].map((worker) => {
    const mine = vouches
      .filter((v) => v.workerId === worker.id)
      .sort((a, b) => b.at - a.at)
    const newReviews = mine
      .filter((v) => v.review)
      .map((v) => ({ flat: v.flat, text: v.review, daysAgo: daysSince(v.at) }))

    return {
      ...worker,
      // Flats whose resident the society secretary has confirmed.
      verifiedFlats: mine.filter((v) => isVerified(v)).map((v) => v.flat),
      monthVouches: mine.filter((v) => Date.now() - v.at < 30 * DAY).length,
      vouchCount: worker.vouchCount + mine.length,
      vouchedBy: [...mine.map((v) => v.flat), ...worker.vouchedBy],
      lastCalledDays: mine.length
        ? Math.min(worker.lastCalledDays, daysSince(mine[0].at))
        : worker.lastCalledDays,
      reviews: [...newReviews, ...(worker.reviews ?? [])],
      reports: reports.filter((r) => r.workerId === worker.id),
    }
  })
}

// "Top pick" = most-vouched worker of each trade in each society, when
// there is more than one to choose from.
function topPickIds(workers) {
  const groups = new Map()
  for (const w of workers) {
    const key = `${w.societyId}:${w.categoryId}`
    groups.set(key, [...(groups.get(key) ?? []), w])
  }
  const ids = new Set()
  for (const group of groups.values()) {
    if (group.length < 2) continue
    ids.add(group.reduce((best, w) => (w.vouchCount > best.vouchCount ? w : best)).id)
  }
  return ids
}

export default function App() {
  const route = useRoute()
  const store = useAccountStore()
  const user = currentUser(store)
  const resident = user?.role === 'resident' ? user : null
  const [societyId, setSocietyId] = useState(() =>
    readPref(SOCIETY_KEY, societies.map((s) => s.id), societies[0].id),
  )
  const [lang, setLang] = useState(() =>
    readPref(LANG_KEY, ['en', 'hinglish', 'hindi', 'marathi'], 'hinglish'),
  )
  // Saved choice wins; otherwise follow the phone/computer's own setting.
  const [theme, setTheme] = useState(
    () => readPref(THEME_KEY, ['light', 'dark'], null) ?? systemTheme(),
  )
  const [data, setData] = useState(loadLocal)
  const [vouchWorker, setVouchWorker] = useState(null)
  const [reportWorker, setReportWorker] = useState(null)
  const [requestWorker, setRequestWorker] = useState(null)
  const [addOpen, setAddOpen] = useState(false)
  const [societyOpen, setSocietyOpen] = useState(false)
  const [flashWorkerId, setFlashWorkerId] = useState(null)
  const [toast, setToast] = useState(null)
  const t = strings[lang]

  const listings = listingsFromApplications(store)
  const verifiedAccounts = new Set(
    residentsList(store).filter((a) => a.flatStatus === 'verified').map((a) => a.id),
  )
  const workers = buildWorkers(data, listings, (v) => v.verified ?? verifiedAccounts.has(v.accountId))
  const topIds = topPickIds(workers)
  const society = societies.find((s) => s.id === societyId) ?? societies[0]
  const routeWorker = route.name === 'worker' ? workers.find((w) => w.id === route.id) : null
  const workersRef = useRef(workers)
  workersRef.current = workers

  // Shared data from Supabase, when configured, replaces the local copy.
  useEffect(() => {
    let cancelled = false
    loadRemote().then((remote) => {
      if (!remote || cancelled) return
      setData((current) => ({ ...current, ...remote }))
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!flashWorkerId) return undefined
    const timer = setTimeout(() => setFlashWorkerId(null), 900)
    return () => clearTimeout(timer)
  }, [flashWorkerId])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#1E2240' : '#FFFFFF')
  }, [theme])

  // Until the user picks a theme, track system light/dark changes live.
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const handle = (event) => {
      if (readPref(THEME_KEY, ['light', 'dark'], null)) return
      setTheme(event.matches ? 'dark' : 'light')
    }
    query.addEventListener('change', handle)
    return () => query.removeEventListener('change', handle)
  }, [])

  useEffect(() => {
    document.documentElement.lang = LANG_CODES[lang]?.html ?? 'en'
  }, [lang])

  // A profile opened from another society's link switches you to it.
  useEffect(() => {
    if (routeWorker && routeWorker.societyId !== societyId) {
      setSocietyId(routeWorker.societyId)
    }
  }, [routeWorker, societyId])

  useEffect(() => {
    const category = categories.find((c) => c.id === route.id)
    const name =
      route.name === 'worker' && routeWorker
        ? routeWorker.name
        : route.name === 'category' && category
          ? categoryLabel(category, lang)
          : null
    document.title = name ? `${name} · Kaarigar` : `Kaarigar — ${t.tagline}`
  }, [route.name, route.id, routeWorker, lang, t.tagline])

  // Remember every Call / WhatsApp tap (links carry data-worker-id), so we
  // can later ask how the work went.
  useEffect(() => {
    function handle(event) {
      const link = event.target.closest?.('a[data-worker-id]')
      if (!link) return
      const id = link.getAttribute('data-worker-id')
      const worker = workersRef.current.find((w) => w.id === id)
      track(worker, link.getAttribute('href')?.startsWith('tel:') ? 'call' : 'whatsapp')
      setData((current) => {
        const contacts = { ...current.contacts, [id]: Date.now() }
        saveLocal('contacts', contacts)
        return { ...current, contacts }
      })
    }
    document.addEventListener('click', handle, true)
    return () => document.removeEventListener('click', handle, true)
  }, [])

  // Count a profile view (app-listed kaarigar only; once an hour per device).
  const routeWorkerId = routeWorker?.id
  useEffect(() => {
    if (routeWorkerId) track(workersRef.current.find((w) => w.id === routeWorkerId), 'view')
  }, [routeWorkerId])

  // New page, start at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route.path])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const showToast = useCallback((message) => {
    setToast({ message, id: Date.now() })
  }, [])

  function update(key, value) {
    saveLocal(key, value)
    setData((current) => ({ ...current, [key]: value }))
  }

  function handleSocietySelect(id) {
    setSocietyId(id)
    writePref(SOCIETY_KEY, id)
  }

  function handleLangChange(next) {
    setLang(next)
    writePref(LANG_KEY, next)
  }

  function handleThemeToggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    writePref(THEME_KEY, next)
  }

  function toggleFavourite(workerId) {
    const has = data.favourites.includes(workerId)
    update(
      'favourites',
      has ? data.favourites.filter((id) => id !== workerId) : [workerId, ...data.favourites],
    )
    showToast(has ? t.unsave : `♥ ${t.myKaarigar}`)
  }

  function forgetContact(workerId) {
    setData((current) => {
      if (!(workerId in current.contacts)) return current
      const contacts = { ...current.contacts }
      delete contacts[workerId]
      saveLocal('contacts', contacts)
      return { ...current, contacts }
    })
  }

  // The most recent contact old enough to ask about, that this flat hasn't
  // already vouched for.
  const followUp = (() => {
    const now = Date.now()
    const candidates = Object.entries(data.contacts ?? {})
      .filter(([, at]) => now - at >= FOLLOWUP_AFTER && now - at < 7 * DAY)
      .sort((a, b) => b[1] - a[1])
    for (const [id, at] of candidates) {
      const worker = workers.find((w) => w.id === id)
      if (!worker) continue
      const flat = resident?.flat
      if (flat && worker.vouchedBy.some((f) => normalizeFlat(f) === normalizeFlat(flat))) continue
      return { worker, at }
    }
    return null
  })()

  // Vouching, reporting and recommending need a resident account, so the
  // flat number comes from a verified login instead of free text.
  function requireResident(message) {
    if (resident) return true
    showToast(message)
    navigate(`/login?role=resident&next=${encodeURIComponent(route.path)}`)
    return false
  }

  function openVouch(worker) {
    if (requireResident(t.loginToVouch)) setVouchWorker(worker)
  }

  function openReport(worker) {
    if (requireResident(t.loginToReport)) setReportWorker(worker)
  }

  function openRequest(worker) {
    if (requireResident(t.loginToVouch)) setRequestWorker(worker)
  }

  async function handleSendRequest(worker, details) {
    const result = await sendRequest(resident, worker, details)
    if (!result.ok) return result
    setRequestWorker(null)
    showToast(t.reqSent)
    return result
  }

  function openRecommend() {
    if (requireResident(t.loginToRecommend)) setAddOpen(true)
  }

  // Team approved an application: residents who recommended this person
  // become their first vouches.
  async function handleApprove(app) {
    if (backend) {
      // The database adds the referral vouches itself — just reload them.
      const remote = await loadRemote()
      if (remote) setData((current) => ({ ...current, ...remote }))
      return
    }
    const referrals = referralsFor(app.phone)
    const newVouches = referrals
      .filter((r) => app.data.societies.includes(r.recommendedBy.societyId))
      .map((r) => ({
        workerId: `a-${app.id}-${r.recommendedBy.societyId}`,
        flat: r.recommendedBy.flat,
        review: '',
        at: Date.now(),
      }))
    if (newVouches.length) update('vouches', [...data.vouches, ...newVouches])
    referrals.forEach((r) =>
      updateApplication(r.id, { status: 'approved' }, { status: 'approved', by: 'team', note: app.id }),
    )
  }

  // Returns an error key for the modal, or nothing on success.
  function handleVouchConfirm(worker, flat, review) {
    const current = workers.find((w) => w.id === worker.id) ?? worker
    const key = normalizeFlat(flat)
    if (current.vouchedBy.some((f) => normalizeFlat(f) === key)) {
      return 'alreadyVouched'
    }
    const vouch = {
      workerId: worker.id,
      accountId: resident?.id,
      flat: flat.toUpperCase(),
      review: review.slice(0, 120),
      at: Date.now(),
    }
    update('vouches', [...data.vouches, vouch])
    forgetContact(worker.id)
    setVouchWorker(null)
    setFlashWorkerId(worker.id)
    showToast(t.vouchDone)
    // Server has the final say (one vouch per flat); undo if it refuses.
    pushVouch(vouch).then((result) => {
      if (result.ok) return
      setData((current) => {
        const vouches = current.vouches.filter((v) => v !== vouch)
        saveLocal('vouches', vouches)
        return { ...current, vouches }
      })
      showToast(result.conflict ? t.alreadyVouched : t.errorTitle)
    })
    return undefined
  }

  function handleReport(worker, flat, reason) {
    const key = normalizeFlat(flat)
    if (data.reports.some((r) => r.workerId === worker.id && normalizeFlat(r.flat) === key)) {
      return 'alreadyReported'
    }
    const report = { workerId: worker.id, flat: flat.toUpperCase(), reason, at: Date.now() }
    update('reports', [...data.reports, report])
    setReportWorker(null)
    showToast(t.reportDone)
    pushReport(report).then((result) => {
      if (result.ok) return
      setData((current) => {
        const reports = current.reports.filter((r) => r !== report)
        saveLocal('reports', reports)
        return { ...current, reports }
      })
      showToast(result.conflict ? t.alreadyReported : t.errorTitle)
    })
    return undefined
  }

  async function handleAddWorker({ name, phone, note, yearsActive }) {
    if (!resident) return
    const result = await submitReferral(resident, {
      name,
      phone,
      note,
      yearsActive,
      categoryId: route.id,
      societyId,
    })
    if (!result.ok) {
      showToast(t[result.error] ?? result.error)
      return
    }
    setAddOpen(false)
    showToast(t.recommendDone)
  }

  const common = {
    lang,
    society,
    workers,
    favourites: data.favourites,
    topIds,
    onFavouriteToggle: toggleFavourite,
    onWhatsAppClick: () => showToast(t.whatsappReady),
  }

  let screen
  switch (route.name) {
    case 'category':
      screen = (
        <CategoryScreen
          key={route.id}
          {...common}
          categoryId={route.id}
          onAddClick={openRecommend}
        />
      )
      break
    case 'worker':
      screen = (
        <WorkerScreen
          lang={lang}
          worker={routeWorker}
          flash={flashWorkerId === route.id}
          favourite={data.favourites.includes(route.id)}
          topPick={topIds.has(route.id)}
          onFavouriteToggle={toggleFavourite}
          onVouchClick={openVouch}
          onReportClick={openReport}
          onRequestClick={openRequest}
          onWhatsAppClick={common.onWhatsAppClick}
        />
      )
      break
    case 'search':
      screen = <SearchScreen {...common} />
      break
    case 'saved':
      screen = <SavedScreen {...common} />
      break
    case 'account':
      screen = (
        <AccountScreen
          lang={lang}
          onLangChange={handleLangChange}
          theme={theme}
          onThemeToggle={handleThemeToggle}
          society={society}
          workers={workers}
          user={user}
          requests={store.requests.filter((r) => r.residentId === user?.id)}
          onVouch={openVouch}
          onToast={showToast}
          onLogout={() => {
            logout()
            showToast(t.logout)
          }}
          onSocietyClick={() => setSocietyOpen(true)}
        />
      )
      break
    case 'login':
      screen = (
        <LoginScreen
          key={route.path}
          lang={lang}
          query={route.query}
          defaultSocietyId={societyId}
          onDone={showToast}
        />
      )
      break
    case 'partner':
      screen = (
        <PartnerScreen
          lang={lang}
          user={user}
          applications={store.applications}
          listings={listings}
          workers={workers}
          requests={store.requests.filter((r) => r.kaarigarId === user?.id)}
          onToast={showToast}
        />
      )
      break
    case 'apply':
      screen = <ApplyScreen lang={lang} user={user} ready={store.ready} />
      break
    case 'now':
      screen = <NowScreen {...common} />
      break
    case 'society':
      screen = <SocietyScreen lang={lang} user={user} store={store} onToast={showToast} />
      break
    case 'team':
    case 'teamApp':
      screen = (
        <TeamScreen
          lang={lang}
          store={store}
          appId={route.name === 'teamApp' ? route.id : null}
          onApprove={handleApprove}
          onToast={showToast}
        />
      )
      break
    default:
      screen = (
        <HomeScreen
          {...common}
          theme={theme}
          onThemeToggle={handleThemeToggle}
          user={user}
          followUp={followUp}
          onFollowGood={(worker) => openVouch(worker)}
          onFollowBad={(worker) => {
            forgetContact(worker.id)
            openReport(worker)
          }}
          onFollowDismiss={(worker) => forgetContact(worker.id)}
          onSocietyClick={() => setSocietyOpen(true)}
        />
      )
  }

  const tabBar = !['worker', 'apply'].includes(route.name)

  return (
    <div className="min-h-[100dvh] bg-paper">
      <DesktopNav
        route={route.name}
        lang={lang}
        onLangChange={handleLangChange}
        theme={theme}
        onThemeToggle={handleThemeToggle}
        society={society}
        onSocietyClick={() => setSocietyOpen(true)}
        savedCount={data.favourites.length}
        user={user}
      />

      <main className={tabBar ? 'pb-20 md:pb-0' : 'md:pb-0'}>{screen}</main>

      {tabBar && <BottomNav route={route.name} lang={lang} savedCount={data.favourites.length} />}

      <SocietySheet
        open={societyOpen}
        lang={lang}
        societyId={societyId}
        workers={workers}
        onSelect={handleSocietySelect}
        onClose={() => setSocietyOpen(false)}
      />

      <VouchModal
        worker={vouchWorker}
        lang={lang}
        fixedFlat={resident?.flat}
        onClose={() => setVouchWorker(null)}
        onConfirm={handleVouchConfirm}
      />

      <RequestModal
        worker={requestWorker}
        lang={lang}
        onClose={() => setRequestWorker(null)}
        onSend={handleSendRequest}
      />

      <ReportModal
        worker={reportWorker}
        lang={lang}
        fixedFlat={resident?.flat}
        onClose={() => setReportWorker(null)}
        onConfirm={handleReport}
      />

      <AddWorkerModal
        open={addOpen}
        category={categories.find((c) => c.id === route.id)}
        society={society}
        lang={lang}
        fixedFlat={resident?.flat}
        onClose={() => setAddOpen(false)}
        onSave={handleAddWorker}
      />

      {toast && (
        <div
          key={toast.id}
          className="toast-pos animate-toast-fade pointer-events-none fixed inset-x-0 z-[60] mx-auto flex w-[calc(100%-32px)] max-w-sm items-center gap-2 rounded-xl bg-ink px-4 py-3.5 text-[14px] text-paper shadow-lift"
          role="status"
        >
          <Check />
          {toast.message}
        </div>
      )}
    </div>
  )
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-amber" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12 5 5 9-10" />
    </svg>
  )
}
