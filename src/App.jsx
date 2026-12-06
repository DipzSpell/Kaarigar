import { useCallback, useEffect, useState } from 'react'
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
import { strings } from './strings.js'
import { categories, societies, workers as baseWorkers } from './data.js'
import { useRoute } from './router.js'
import {
  loadLocal,
  loadRemote,
  pushReport,
  pushVouch,
  pushWorker,
  saveLocal,
} from './store.js'

const LANG_KEY = 'kaarigar-lang'
const THEME_KEY = 'kaarigar-theme'
const SOCIETY_KEY = 'kaarigar-society'
const DAY = 24 * 60 * 60 * 1000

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

// "b 402" / "B-402" / "b402" all count as the same flat.
export function normalizeFlat(flat) {
  return String(flat).toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function daysSince(at) {
  return Math.max(0, Math.floor((Date.now() - at) / DAY))
}

// Seed workers + neighbour-added workers, with every vouch, review and
// report folded in.
function buildWorkers({ vouches, added, reports }) {
  return [...baseWorkers, ...added].map((worker) => {
    const mine = vouches
      .filter((v) => v.workerId === worker.id)
      .sort((a, b) => b.at - a.at)
    const newReviews = mine
      .filter((v) => v.review)
      .map((v) => ({ flat: v.flat, text: v.review, daysAgo: daysSince(v.at) }))

    return {
      ...worker,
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
  const [societyId, setSocietyId] = useState(() =>
    readPref(SOCIETY_KEY, societies.map((s) => s.id), societies[0].id),
  )
  const [lang, setLang] = useState(() =>
    readPref(LANG_KEY, ['en', 'hinglish', 'hindi'], 'hinglish'),
  )
  const [theme, setTheme] = useState(() =>
    readPref(THEME_KEY, ['light', 'dark'], 'light'),
  )
  const [data, setData] = useState(loadLocal)
  const [vouchWorker, setVouchWorker] = useState(null)
  const [reportWorker, setReportWorker] = useState(null)
  const [addOpen, setAddOpen] = useState(false)
  const [societyOpen, setSocietyOpen] = useState(false)
  const [flashWorkerId, setFlashWorkerId] = useState(null)
  const [toast, setToast] = useState(null)
  const t = strings[lang]

  const workers = buildWorkers(data)
  const topIds = topPickIds(workers)
  const society = societies.find((s) => s.id === societyId) ?? societies[0]
  const routeWorker = route.name === 'worker' ? workers.find((w) => w.id === route.id) : null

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

  useEffect(() => {
    document.documentElement.lang = lang === 'hindi' ? 'hi' : 'en'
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
          ? lang === 'hindi' ? category.hindi : category.name
          : null
    document.title = name ? `${name} · Kaarigar` : `Kaarigar — ${t.tagline}`
  }, [route.name, route.id, routeWorker, lang, t.tagline])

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

  // Returns an error key for the modal, or nothing on success.
  function handleVouchConfirm(worker, flat, review) {
    const current = workers.find((w) => w.id === worker.id) ?? worker
    const key = normalizeFlat(flat)
    if (current.vouchedBy.some((f) => normalizeFlat(f) === key)) {
      return 'alreadyVouched'
    }
    const vouch = {
      workerId: worker.id,
      flat: flat.toUpperCase(),
      review: review.slice(0, 120),
      at: Date.now(),
    }
    update('vouches', [...data.vouches, vouch])
    pushVouch(vouch)
    setVouchWorker(null)
    setFlashWorkerId(worker.id)
    showToast(t.vouchDone)
    return undefined
  }

  function handleReport(worker, flat, reason) {
    const key = normalizeFlat(flat)
    if (data.reports.some((r) => r.workerId === worker.id && normalizeFlat(r.flat) === key)) {
      return 'alreadyReported'
    }
    const report = { workerId: worker.id, flat: flat.toUpperCase(), reason, at: Date.now() }
    update('reports', [...data.reports, report])
    pushReport(report)
    setReportWorker(null)
    showToast(t.reportDone)
    return undefined
  }

  function handleAddWorker({ name, phone, note, yearsActive, flat }) {
    const worker = {
      id: 'u' + Date.now().toString(36),
      name,
      categoryId: route.id,
      societyId,
      phone,
      vouchCount: 0,
      vouchedBy: [],
      yearsActive,
      lastCalledDays: 0,
      note,
    }
    // The person adding them is their first vouch.
    const vouch = { workerId: worker.id, flat: flat.toUpperCase(), review: '', at: Date.now() }
    const added = [...data.added, worker]
    const vouches = [...data.vouches, vouch]
    saveLocal('added', added)
    saveLocal('vouches', vouches)
    setData((current) => ({ ...current, added, vouches }))
    pushWorker(worker).then(() => pushVouch(vouch))
    setAddOpen(false)
    showToast(t.addDone)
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
          onAddClick={() => setAddOpen(true)}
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
          onVouchClick={setVouchWorker}
          onReportClick={setReportWorker}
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
          onSocietyClick={() => setSocietyOpen(true)}
        />
      )
      break
    default:
      screen = (
        <HomeScreen
          {...common}
          theme={theme}
          onThemeToggle={handleThemeToggle}
          onSocietyClick={() => setSocietyOpen(true)}
        />
      )
  }

  const tabBar = route.name !== 'worker'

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
        onClose={() => setVouchWorker(null)}
        onConfirm={handleVouchConfirm}
      />

      <ReportModal
        worker={reportWorker}
        lang={lang}
        onClose={() => setReportWorker(null)}
        onConfirm={handleReport}
      />

      <AddWorkerModal
        open={addOpen}
        category={categories.find((c) => c.id === route.id)}
        society={society}
        lang={lang}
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
