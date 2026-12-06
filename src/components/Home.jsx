import { useEffect, useState } from 'react'
import { categories, societies } from '../data.js'
import { categoryLabel, strings } from '../strings.js'

const LANGS = [
  { id: 'en', label: 'EN' },
  { id: 'hinglish', label: 'Hin' },
  { id: 'hindi', label: 'हिं' },
]

// Straight-line (great-circle) distance in km between two coordinates.
function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

function ChainDivider() {
  return (
    <svg
      className="my-5 block h-5 w-full text-amber"
      role="presentation"
      aria-hidden="true"
    >
      <line
        x1="10"
        y1="10"
        x2="100%"
        y2="10"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="10 8"
        strokeLinecap="round"
        transform="translate(-5 0)"
      />
      <circle cx="5" cy="10" r="5" fill="currentColor" />
      <circle cx="50%" cy="10" r="5" fill="currentColor" />
      <circle
        cx="100%"
        cy="10"
        r="5"
        fill="currentColor"
        transform="translate(-5 0)"
      />
    </svg>
  )
}

function ThemeIcon({ dark }) {
  // Shows the mode you will switch TO.
  return dark ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  )
}

const smallBtn =
  'press flex h-11 flex-1 items-center justify-center gap-1.5 rounded-card border bg-card text-[14px] active:bg-paper'

export default function Home({
  societyId,
  workers,
  onSocietyChange,
  onCategorySelect,
  lang,
  onLangChange,
  theme,
  onThemeToggle,
}) {
  const t = strings[lang]
  const [locating, setLocating] = useState(false)
  const [locateResult, setLocateResult] = useState(null)
  const [showAddress, setShowAddress] = useState(false)
  const [address, setAddress] = useState('')
  const [addressResult, setAddressResult] = useState(null)
  const [query, setQuery] = useState('')
  // True only for the first-load entrance window. Flipping it off keeps the
  // one-shot class away on every later re-render (lang, theme, society).
  const [entering, setEntering] = useState(true)

  useEffect(() => {
    if (!entering) return
    const total = 240 + 40 * Math.max(categories.length - 1, 0)
    const timer = setTimeout(() => setEntering(false), total)
    return () => clearTimeout(timer)
  }, [entering])

  const societyWorkers = workers.filter((w) => w.societyId === societyId)
  const q = query.trim().toLowerCase()
  const matches = q
    ? societyWorkers
        .filter((w) => w.name.toLowerCase().includes(q))
        .sort((a, b) => b.vouchCount - a.vouchCount)
    : []

  function handleSocietyChange(nextId) {
    setLocateResult(null)
    setAddressResult(null)
    onSocietyChange(nextId)
  }

  function handleAddressSubmit(event) {
    event.preventDefault()
    const text = address.trim().toLowerCase()
    if (!text) return

    const match = societies.find(
      (society) =>
        society.name.toLowerCase().includes(text) ||
        society.area.toLowerCase().includes(text) ||
        text.includes(society.area.toLowerCase().split(',')[0]),
    )

    setLocateResult(null)
    if (match) {
      onSocietyChange(match.id)
      setAddressResult({ name: match.name })
      return
    }
    setAddressResult({ address: address.trim() })
  }

  function handleLocate() {
    setLocateResult(null)
    setAddressResult(null)

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocateResult({ error: true })
      return
    }

    setLocating(true)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords

        const nearest = societies.reduce((best, society) => {
          const distance =
            haversineKm(latitude, longitude, society.lat, society.lng) || 0
          if (!best || distance < best.distance) {
            return { society, distance }
          }
          return best
        }, null)

        setLocating(false)

        if (!nearest) {
          setLocateResult({ error: true })
          return
        }

        onSocietyChange(nearest.society.id)
        setLocateResult({
          name: nearest.society.name,
          distance: nearest.distance,
        })
      },
      () => {
        setLocating(false)
        setLocateResult({ error: true })
      },
      { timeout: 10000, maximumAge: 60000 },
    )
  }

  return (
    <div className="mx-auto max-w-[480px] px-5 pb-10 pt-6">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[32px] font-semibold leading-tight text-ink">
            {t.title}
          </h1>
          <p className="mt-0.5 text-[14px] leading-snug text-inksoft">
            {t.tagline}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onThemeToggle}
            aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
            title={theme === 'dark' ? t.themeLight : t.themeDark}
            className="press flex h-10 w-10 items-center justify-center rounded-full border border-line bg-card text-inksoft"
          >
            <ThemeIcon dark={theme === 'dark'} />
          </button>

          <div
            className="flex h-10 items-center rounded-full border border-line bg-card p-1"
            role="group"
            aria-label="Language"
          >
            {LANGS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={lang === option.id}
                onClick={() => onLangChange(option.id)}
                className={`press h-8 min-w-[36px] rounded-full px-2 text-[13px] ${
                  lang === option.id
                    ? 'app-on-amber bg-amber font-semibold text-ink'
                    : 'text-inksoft'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <ChainDivider />

      <label htmlFor="society" className="mb-1.5 block text-[13px] text-inksoft">
        {t.society}
      </label>
      <select
        id="society"
        value={societyId}
        onChange={(event) => handleSocietyChange(event.target.value)}
        className="h-12 w-full rounded-card border border-line bg-card px-3.5 text-[15px] text-ink focus:border-amber focus:outline-none"
      >
        {societies.map((society) => (
          <option key={society.id} value={society.id}>
            {society.name} - {society.area}
          </option>
        ))}
      </select>

      <div className="mt-2.5 flex gap-2.5">
        <button
          type="button"
          onClick={handleLocate}
          disabled={locating}
          className={`${smallBtn} border-amber text-amberdeep disabled:opacity-70`}
        >
          <span aria-hidden="true">📍</span>
          {locating ? t.locateBusy : t.locateBtn}
        </button>
        <button
          type="button"
          onClick={() => setShowAddress((v) => !v)}
          aria-expanded={showAddress}
          className={`${smallBtn} ${
            showAddress ? 'border-amber text-amberdeep' : 'border-line text-inksoft'
          }`}
        >
          <span aria-hidden="true">🏠</span>
          {t.addressToggle}
        </button>
      </div>

      {showAddress && (
        <form onSubmit={handleAddressSubmit} className="mt-2.5 flex gap-2.5">
          <label htmlFor="address" className="sr-only">
            {t.addressLabel}
          </label>
          <input
            id="address"
            type="text"
            autoFocus
            value={address}
            onChange={(event) => {
              setAddress(event.target.value)
              setAddressResult(null)
            }}
            placeholder={t.addressPlaceholder}
            className="h-11 min-w-0 flex-1 rounded-card border border-line bg-card px-3.5 text-[15px] text-ink placeholder:text-inksoft/70 focus:border-amber focus:outline-none"
          />
          <button
            type="submit"
            className="press app-on-amber h-11 shrink-0 rounded-card bg-amber px-4 text-[15px] font-semibold text-ink active:bg-amberdeep"
          >
            {t.addressBtn}
          </button>
        </form>
      )}

      <div aria-live="polite">
        {locateResult && (
          <p
            className={`mt-2 text-[13px] ${
              locateResult.error ? 'text-inksoft' : 'text-amberdeep'
            }`}
          >
            {locateResult.error
              ? t.locateError
              : `✓ ${locateResult.name} — ${locateResult.distance.toFixed(1)} ${t.kmAway}`}
          </p>
        )}

        {addressResult && (
          <p
            className={`mt-2 text-[13px] ${
              addressResult.name ? 'text-amberdeep' : 'text-inksoft'
            }`}
          >
            {addressResult.name
              ? `✓ ${addressResult.name} ${t.addressFoundWord}`
              : t.addressNotFound}
          </p>
        )}
      </div>

      <div className="relative mt-6">
        <label htmlFor="search" className="sr-only">
          {t.searchPlaceholder}
        </label>
        <span
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-inksoft"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </span>
        <input
          id="search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.searchPlaceholder}
          autoComplete="off"
          className="h-12 w-full rounded-card border border-line bg-card pl-10 pr-3.5 text-[15px] text-ink placeholder:text-inksoft/70 focus:border-amber focus:outline-none"
        />
      </div>

      {q ? (
        <div className="mt-3 flex flex-col gap-2" aria-live="polite">
          {matches.length === 0 ? (
            <p className="rounded-card border border-dashed border-line bg-card p-4 text-center text-[14px] text-inksoft">
              {t.searchEmpty}
            </p>
          ) : (
            matches.map((worker) => {
              const category = categories.find((c) => c.id === worker.categoryId)
              return (
                <button
                  key={worker.id}
                  type="button"
                  onClick={() => onCategorySelect(worker.categoryId)}
                  className="press flex items-center gap-3 rounded-card border border-line bg-card p-3 text-left active:bg-paper"
                >
                  <span className="text-[22px]" aria-hidden="true">
                    {category.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-ink">
                      {worker.name}
                    </span>
                    <span className="block text-[13px] text-inksoft">
                      {categoryLabel(category, lang)}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-ambertint px-2.5 py-1 text-[13px] font-semibold text-amberdeep">
                    {worker.vouchCount} 👍
                  </span>
                </button>
              )
            })
          )}
        </div>
      ) : (
        <>
          <h2 className="mb-4 mt-6 text-[20px] font-semibold text-ink">
            {t.whatWork}
          </h2>

          <div className="grid grid-cols-2 gap-3">
            {categories.map((category, index) => {
              const count = societyWorkers.filter(
                (worker) => worker.categoryId === category.id,
              ).length

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => onCategorySelect(category.id)}
                  style={
                    entering ? { animationDelay: `${index * 40}ms` } : undefined
                  }
                  className={`press press-category min-h-[112px] rounded-card border-y border-r border-l-[3px] border-line bg-card p-4 text-left active:bg-paper ${
                    entering ? 'enter' : ''
                  } ${count > 0 ? 'border-l-amber' : 'border-l-line'}`}
                >
                  <span className="block text-[24px] leading-none" aria-hidden="true">
                    {category.icon}
                  </span>
                  <span className="mt-2 block text-[15px] font-semibold leading-tight text-ink">
                    {categoryLabel(category, lang)}
                  </span>
                  {lang === 'hinglish' && (
                    <span className="mt-0.5 block text-[13px] text-inksoft">
                      {category.hindi}
                    </span>
                  )}
                  <span
                    className={`mt-2 block text-[13px] ${
                      count > 0 ? 'text-amberdeep' : 'text-inksoft'
                    }`}
                  >
                    {count > 0 ? `${count} ${t.countWord}` : t.noCount}
                  </span>
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
