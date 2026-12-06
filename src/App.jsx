import { useCallback, useEffect, useRef, useState } from 'react'
import Home from './components/Home.jsx'
import WorkerList from './components/WorkerList.jsx'
import VouchModal from './components/VouchModal.jsx'
import AddWorkerModal from './components/AddWorkerModal.jsx'
import { strings } from './strings.js'
import { categories, societies, workers as baseWorkers } from './data.js'

const LANG_KEY = 'kaarigar-lang'
const THEME_KEY = 'kaarigar-theme'
const STORAGE_KEY = 'kaarigar-vouches'
const ADDED_KEY = 'kaarigar-added-workers'

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : fallback
  } catch {
    return fallback
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value))
  } catch {
    // storage unavailable — fall back silently
  }
}

function readTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function readLang() {
  try {
    const raw = localStorage.getItem(LANG_KEY)
    if (raw === 'en' || raw === 'hindi' || raw === 'hinglish') return raw
  } catch {
    // ignore
  }
  return 'hinglish'
}

function readAddedWorkers() {
  const list = readStore(ADDED_KEY, [])
  return Array.isArray(list)
    ? list.filter((w) => w && typeof w.id === 'string' && typeof w.name === 'string')
    : []
}

// "b 402" / "B-402" / "b402" all count as the same flat.
function normalizeFlat(flat) {
  return String(flat).toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function mergeWorkers(vouches, added) {
  return [...baseWorkers, ...added].map((worker) => {
    const entry = vouches[worker.id]
    if (!entry) return worker
    const addedCount = Number(entry.addedCount) || 0
    const addedFlats = Array.isArray(entry.addedFlats) ? entry.addedFlats : []
    return {
      ...worker,
      vouchCount: worker.vouchCount + addedCount,
      vouchedBy: [...addedFlats, ...worker.vouchedBy],
      lastCalledDays: addedCount > 0 ? 0 : worker.lastCalledDays,
    }
  })
}

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(min-width: 768px)').matches
  })

  useEffect(() => {
    const query = window.matchMedia('(min-width: 768px)')
    const handleChange = (event) => setIsDesktop(event.matches)
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [])

  return isDesktop
}

function ChainMotif() {
  return (
    <svg
      className="my-8 block h-5 w-[360px] max-w-full text-amber"
      role="presentation"
      aria-hidden="true"
    >
      <line
        x1="10"
        y1="10"
        x2="350"
        y2="10"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="10 8"
        strokeLinecap="round"
      />
      <circle cx="10" cy="10" r="5" fill="currentColor" />
      <circle cx="180" cy="10" r="5" fill="currentColor" />
      <circle cx="350" cy="10" r="5" fill="currentColor" />
    </svg>
  )
}

function PitchPanel({ t }) {
  return (
    <aside className="pitch-panel flex flex-col justify-center bg-ink px-12 py-16 xl:px-20">
      <h1 className="text-[48px] font-semibold text-paper xl:text-[56px]">
        {t.title}
      </h1>

      <ChainMotif />

      <h2 className="max-w-[520px] text-[32px] font-semibold leading-tight text-paper xl:text-[40px]">
        {t.pitchHeadline}
      </h2>

      <p className="mt-8 max-w-[520px] text-[18px] leading-[1.5] text-[#C9CEE4] xl:text-[20px]">
        {t.pitchBody}
      </p>

      <div className="mt-10 flex gap-12">
        <div>
          <p className="text-[32px] font-semibold text-amber">0%</p>
          <p className="text-[15px] text-[#8C93B5]">{t.pitchCommission}</p>
        </div>
        <div>
          <p className="text-[32px] font-semibold text-amber">0</p>
          <p className="text-[15px] text-[#8C93B5]">{t.pitchApp}</p>
        </div>
        <div>
          <p className="text-[32px] font-semibold text-amber">
            {societies.length}
          </p>
          <p className="text-[15px] text-[#8C93B5]">{t.pitchSocieties}</p>
        </div>
      </div>

      <p className="mt-10 text-[15px] text-[#8C93B5]">{t.pitchTeam}</p>
    </aside>
  )
}

export default function App() {
  const [screen, setScreen] = useState('home')
  const [societyId, setSocietyId] = useState('s1')
  const [categoryId, setCategoryId] = useState(null)
  const [lang, setLang] = useState(readLang)
  const [theme, setTheme] = useState(readTheme)
  const [vouches, setVouches] = useState(() => readStore(STORAGE_KEY, {}))
  const [addedWorkers, setAddedWorkers] = useState(readAddedWorkers)
  const [vouchWorker, setVouchWorker] = useState(null)
  const [addOpen, setAddOpen] = useState(false)
  const [flashWorkerId, setFlashWorkerId] = useState(null)
  const [toast, setToast] = useState(null)
  const scrollRef = useRef(null)
  const isDesktop = useIsDesktop()

  const workers = mergeWorkers(vouches, addedWorkers)

  useEffect(() => {
    if (!flashWorkerId) return undefined
    const timer = setTimeout(() => setFlashWorkerId(null), 700)
    return () => clearTimeout(timer)
  }, [flashWorkerId])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = lang === 'hindi' ? 'hi' : 'en'
  }, [lang])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  // Every screen change starts at the top — both the page (mobile) and the
  // phone frame's own scroller (desktop).
  useEffect(() => {
    window.scrollTo(0, 0)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [screen, categoryId])

  const showToast = useCallback((message) => {
    setToast({ message, id: Date.now() })
  }, [])

  function handleCategorySelect(id) {
    setCategoryId(id)
    setScreen('list')
  }

  function handleLangChange(next) {
    setLang(next)
    writeStore(LANG_KEY, next)
  }

  function handleThemeToggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    writeStore(THEME_KEY, next)
  }

  // Returns an error key for the modal, or nothing on success.
  function handleVouchConfirm(worker, flat) {
    const current = workers.find((w) => w.id === worker.id) ?? worker
    const key = normalizeFlat(flat)
    if (current.vouchedBy.some((f) => normalizeFlat(f) === key)) {
      return 'alreadyVouched'
    }

    const display = flat.toUpperCase()
    const entry = vouches[worker.id]
    const next = {
      ...vouches,
      [worker.id]: {
        addedCount: (entry ? Number(entry.addedCount) || 0 : 0) + 1,
        addedFlats: [
          display,
          ...(entry && Array.isArray(entry.addedFlats) ? entry.addedFlats : []),
        ],
      },
    }

    writeStore(STORAGE_KEY, next)
    setVouches(next)
    setVouchWorker(null)
    setFlashWorkerId(worker.id)
    showToast(strings[lang].vouchDone)
    return undefined
  }

  function handleAddWorker({ name, phone, note, yearsActive, flat }) {
    const worker = {
      id: 'u' + Date.now().toString(36),
      name,
      categoryId,
      societyId,
      phone,
      vouchCount: 1,
      vouchedBy: [flat.toUpperCase()],
      yearsActive,
      lastCalledDays: 0,
      note,
    }
    const next = [...addedWorkers, worker]
    writeStore(ADDED_KEY, next)
    setAddedWorkers(next)
    setAddOpen(false)
    setFlashWorkerId(worker.id)
    showToast(strings[lang].addDone)
  }

  const screens = (
    <>
      {screen === 'home' && (
        <Home
          societyId={societyId}
          workers={workers}
          onSocietyChange={setSocietyId}
          onCategorySelect={handleCategorySelect}
          lang={lang}
          onLangChange={handleLangChange}
          theme={theme}
          onThemeToggle={handleThemeToggle}
        />
      )}

      {screen === 'list' && (
        <WorkerList
          categoryId={categoryId}
          societyId={societyId}
          workers={workers}
          flashWorkerId={flashWorkerId}
          lang={lang}
          onBack={() => setScreen('home')}
          onVouchClick={setVouchWorker}
          onWhatsAppClick={() => showToast(strings[lang].whatsappReady)}
          onAddClick={() => setAddOpen(true)}
        />
      )}
    </>
  )

  const overlays = (
    <>
      <VouchModal
        worker={vouchWorker}
        lang={lang}
        onClose={() => setVouchWorker(null)}
        onConfirm={handleVouchConfirm}
      />

      <AddWorkerModal
        open={addOpen}
        category={categories.find((c) => c.id === categoryId)}
        society={societies.find((s) => s.id === societyId)}
        lang={lang}
        onClose={() => setAddOpen(false)}
        onSave={handleAddWorker}
      />

      {toast && (
        <div
          key={toast.id}
          className="animate-toast-fade pointer-events-none fixed inset-x-0 z-[60] mx-4 flex items-center gap-2 rounded-[12px] bg-ink px-4 py-3.5 text-[14px] text-paper shadow-lg"
          style={{ bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))' }}
          role="status"
        >
          <span aria-hidden="true">✓</span>
          {toast.message}
        </div>
      )}
    </>
  )

  if (!isDesktop) {
    return (
      <>
        {screens}
        {overlays}
      </>
    )
  }

  return (
    <div className="app-shell">
      <PitchPanel t={strings[lang]} />
      <div className="flex items-center justify-center bg-paper p-6">
        <div className="app-frame">
          <div ref={scrollRef} className="app-scroll">
            {screens}
          </div>
          {overlays}
        </div>
      </div>
    </div>
  )
}
