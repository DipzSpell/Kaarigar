import { useState } from 'react'
import { societies } from '../data.js'
import { strings } from '../strings.js'
import BottomSheet from './BottomSheet.jsx'
import { Icon, Link } from './ui.jsx'
import ThemeToggle from './ThemeToggle.jsx'

export const LANGS = [
  { id: 'en', label: 'EN' },
  { id: 'hinglish', label: 'Hin' },
  { id: 'hindi', label: 'हिं' },
  { id: 'marathi', label: 'मरा' },
]

export function LangSwitch({ lang, onLangChange, className = '' }) {
  return (
    <div
      className={`flex h-10 items-center rounded-full border border-line bg-card p-1 ${className}`}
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
              : 'text-inksoft hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Logo({ size = 36, showName = true, lang }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Kaarigar — home">
      <img src="/favicon.svg" alt="" width={size} height={size} className="rounded-[10px]" />
      {showName && (
        <span className="text-[22px] font-semibold tracking-tight text-ink">
          {strings[lang].title}
        </span>
      )}
    </Link>
  )
}

// "📍 Sai Krupa CHS ▾ / Diva East, Thane" — opens the society picker.
export function LocationButton({ society, onClick, compact = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="press flex min-w-0 items-center gap-2 rounded-xl py-1 pr-2 text-left hover:bg-paper"
    >
      <Icon.Pin className="h-6 w-6 shrink-0 text-amberdeep" />
      <span className="min-w-0">
        <span className="flex items-center gap-1">
          <span className={`truncate font-semibold text-ink ${compact ? 'text-[14px]' : 'text-[16px]'}`}>
            {society.name}
          </span>
          <Icon.Chevron className="h-4 w-4 shrink-0 text-ink" />
        </span>
        <span className="block truncate text-[12px] text-inksoft">{society.area}</span>
      </span>
    </button>
  )
}

// Logged in: initials chip to Account. Logged out: a Login button.
export function UserButton({ user, t, compact = false }) {
  if (!user) {
    return (
      <Link
        to="/login"
        className={`press app-on-amber flex shrink-0 items-center justify-center rounded-full bg-amber font-semibold text-ink ${
          compact ? 'h-10 px-4 text-[14px]' : 'h-10 px-5 text-[14px]'
        }`}
      >
        {t.login}
      </Link>
    )
  }
  return (
    <Link
      to={user.role === 'kaarigar' ? '/partner' : '/account'}
      title={user.name}
      aria-label={user.name}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-[14px] font-semibold text-paper"
    >
      {user.name
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()}
    </Link>
  )
}

const TABS = [
  { to: '/', route: 'home', icon: Icon.Home, key: 'navHome' },
  { to: '/search', route: 'search', icon: Icon.Search, key: 'navSearch' },
  { to: '/saved', route: 'saved', icon: Icon.Heart, key: 'navSaved' },
  { to: '/account', route: 'account', icon: Icon.User, key: 'navAccount' },
]

export function DesktopNav({ route, lang, onLangChange, theme, onThemeToggle, society, onSocietyClick, savedCount, user }) {
  const t = strings[lang]
  return (
    <header className="sticky top-0 z-40 hidden border-b border-line bg-card/95 backdrop-blur md:block">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-3 px-6 lg:gap-4 lg:px-8">
        <Logo lang={lang} />
        <span className="hidden h-8 w-px bg-line lg:block" />
        <div className="w-[170px] min-w-0 shrink-0 lg:w-[200px]">
          <LocationButton society={society} onClick={onSocietyClick} compact />
        </div>

        <Link
          to="/search"
          className="flex h-11 min-w-[160px] flex-1 items-center gap-2.5 rounded-xl border border-line bg-paper px-4 text-[14px] text-inksoft hover:border-amber"
        >
          <Icon.Search className="h-[18px] w-[18px] shrink-0" />
          <span className="truncate">{t.searchPlaceholder}</span>
        </Link>

        <nav className="flex items-center gap-1" aria-label="Main">
          {TABS.filter((tab) => tab.route !== 'search').map((tab) => {
            const active = route === tab.route
            const TabIcon = tab.icon
            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-current={active ? 'page' : undefined}
                aria-label={t[tab.key]}
                title={t[tab.key]}
                className={`relative flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold ${
                  active ? 'bg-ambertint text-amberdeep' : 'text-inksoft hover:text-ink'
                }`}
              >
                <TabIcon className="h-[18px] w-[18px]" {...(tab.route === 'saved' ? { filled: active } : {})} />
                <span className="hidden xl:inline">{t[tab.key]}</span>
                {tab.route === 'saved' && savedCount > 0 && (
                  <span className="app-on-amber ml-0.5 rounded-full bg-amber px-1.5 text-[11px] text-ink">
                    {savedCount}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        <LangSwitch lang={lang} onLangChange={onLangChange} className="hidden shrink-0 lg:flex" />
        <ThemeToggle
          theme={theme}
          onToggle={onThemeToggle}
          labels={{ toLight: t.themeLight, toDark: t.themeDark, name: t.themeLabel }}
        />
        <UserButton user={user} t={t} />
      </div>
    </header>
  )
}

export function BottomNav({ route, lang, savedCount }) {
  const t = strings[lang]
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 backdrop-blur md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label="Main"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-4">
        {TABS.map((tab) => {
          const active = route === tab.route
          const TabIcon = tab.icon
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                active ? 'text-amberdeep' : 'text-inksoft'
              }`}
            >
              {active && (
                <span className="absolute top-0 h-[3px] w-10 rounded-b-full bg-amber" aria-hidden="true" />
              )}
              <span className="relative">
                <TabIcon className="h-6 w-6" {...(tab.route === 'saved' ? { filled: active } : {})} />
                {tab.route === 'saved' && savedCount > 0 && (
                  <span className="absolute -right-2 -top-1 min-w-[16px] rounded-full bg-danger px-1 text-center text-[10px] leading-4 text-white">
                    {savedCount}
                  </span>
                )}
              </span>
              {t[tab.key]}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

// Straight-line (great-circle) distance in km between two coordinates.
function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(a))
}

export function SocietySheet({ open, lang, societyId, workers, onSelect, onClose }) {
  const t = strings[lang]
  const [locating, setLocating] = useState(false)
  const [message, setMessage] = useState(null)
  const [address, setAddress] = useState('')

  if (!open) return null

  function pick(id, note) {
    onSelect(id)
    setMessage(note ?? null)
    onClose()
  }

  function handleLocate() {
    setMessage(null)
    if (!navigator.geolocation) {
      setMessage({ error: true, text: t.locateError })
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false)
        const nearest = societies
          .map((s) => ({ s, d: haversineKm(coords.latitude, coords.longitude, s.lat, s.lng) }))
          .sort((a, b) => a.d - b.d)[0]
        if (nearest) pick(nearest.s.id)
        else setMessage({ error: true, text: t.locateError })
      },
      () => {
        setLocating(false)
        setMessage({ error: true, text: t.locateError })
      },
      { timeout: 10000, maximumAge: 60000 },
    )
  }

  function handleAddress(event) {
    event.preventDefault()
    const text = address.trim().toLowerCase()
    if (!text) return
    const match = societies.find(
      (s) =>
        s.name.toLowerCase().includes(text) ||
        s.area.toLowerCase().includes(text) ||
        text.includes(s.area.toLowerCase().split(',')[0]),
    )
    if (match) pick(match.id)
    else setMessage({ error: true, text: t.addressNotFound })
  }

  return (
    <BottomSheet title={t.selectSociety} closeLabel={t.close} onClose={onClose}>
      <button
        type="button"
        onClick={handleLocate}
        disabled={locating}
        className="press mt-4 flex h-12 w-full items-center gap-3 rounded-xl border border-amber/60 bg-ambertint/60 px-4 text-[15px] font-semibold text-amberdeep disabled:opacity-70"
      >
        <Icon.Locate className="h-5 w-5" />
        {locating ? t.locateBusy : t.locateBtn}
      </button>

      <form onSubmit={handleAddress} className="mt-3 flex gap-2">
        <label htmlFor="sheet-address" className="sr-only">
          {t.addressLabel}
        </label>
        <input
          id="sheet-address"
          value={address}
          onChange={(event) => {
            setAddress(event.target.value)
            setMessage(null)
          }}
          placeholder={t.addressPlaceholder}
          className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-card px-3.5 text-[15px] text-ink placeholder:text-inksoft/70 focus:border-amber focus:outline-none"
        />
        <button
          type="submit"
          className="press app-on-amber h-12 shrink-0 rounded-xl bg-amber px-4 text-[15px] font-semibold text-ink"
        >
          {t.addressBtn}
        </button>
      </form>

      {message && (
        <p className={`mt-2 text-[13px] ${message.error ? 'text-danger' : 'text-amberdeep'}`} role="status">
          {message.text}
        </p>
      )}

      <ul className="mt-4 flex flex-col gap-2" role="list">
        {societies.map((society) => {
          const count = workers.filter((w) => w.societyId === society.id).length
          const active = society.id === societyId
          return (
            <li key={society.id}>
              <button
                type="button"
                onClick={() => pick(society.id)}
                aria-pressed={active}
                className={`press flex w-full items-center gap-3 rounded-xl border p-3.5 text-left ${
                  active ? 'border-amber bg-ambertint/60' : 'border-line bg-card hover:bg-paper'
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper text-[20px]" aria-hidden="true">
                  {society.type === 'village' ? '🏡' : '🏢'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-ink">{society.name}</span>
                  <span className="block truncate text-[13px] text-inksoft">
                    {society.area} · {count} {t.kaarigarIn}
                  </span>
                </span>
                {active && <Icon.Check className="h-5 w-5 shrink-0 text-amberdeep" />}
              </button>
            </li>
          )
        })}
      </ul>
    </BottomSheet>
  )
}
