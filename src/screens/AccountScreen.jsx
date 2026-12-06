import { societies } from '../data.js'
import { strings } from '../strings.js'
import { LangSwitch } from '../components/Nav.jsx'
import { Icon } from '../components/ui.jsx'
import { TabHeader } from './SavedScreen.jsx'

function Row({ children, className = '' }) {
  return (
    <div className={`flex min-h-[60px] items-center gap-3 px-4 py-3 ${className}`}>{children}</div>
  )
}

export default function AccountScreen({ lang, onLangChange, theme, onThemeToggle, society, workers, onSocietyClick }) {
  const t = strings[lang]
  const totalVouches = workers.reduce((sum, w) => sum + w.vouchCount, 0)
  const dark = theme === 'dark'

  return (
    <>
      <TabHeader title={t.navAccount} />
      <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-10 pt-4 md:grid-cols-2 md:px-8">
        <div className="flex flex-col gap-5">
          {/* Society */}
          <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
            <button type="button" onClick={onSocietyClick} className="press flex w-full items-center gap-3 p-4 text-left hover:bg-paper">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ambertint text-amberdeep">
                <Icon.Pin className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] text-inksoft">{t.society}</span>
                <span className="block truncate text-[16px] font-semibold text-ink">{society.name}</span>
                <span className="block truncate text-[13px] text-inksoft">{society.area}</span>
              </span>
              <Icon.ChevronRight className="h-5 w-5 shrink-0 text-inksoft" />
            </button>
          </section>

          {/* Settings */}
          <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
            <h2 className="px-4 pb-1 pt-4 text-[13px] font-semibold uppercase tracking-[1.5px] text-inksoft">
              {t.settingsTitle}
            </h2>
            <Row className="justify-between border-b border-line">
              <span className="text-[15px] text-ink">{t.languageLabel}</span>
              <LangSwitch lang={lang} onLangChange={onLangChange} />
            </Row>
            <Row className="justify-between">
              <label htmlFor="dark-switch" className="text-[15px] text-ink">
                {t.themeLabel}
              </label>
              <button
                id="dark-switch"
                type="button"
                role="switch"
                aria-checked={dark}
                onClick={onThemeToggle}
                className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${dark ? 'bg-amber' : 'bg-line'}`}
              >
                <span
                  className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                    dark ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </Row>
          </section>
        </div>

        {/* About / pitch */}
        <section className="hero rounded-2xl p-6">
          <h2 className="text-[13px] font-semibold uppercase tracking-[1.5px] hero-faint">{t.aboutTitle}</h2>
          <p className="mt-3 text-[22px] font-semibold leading-snug">{t.pitchHeadline}</p>
          <p className="mt-3 text-[14px] leading-relaxed hero-muted">{t.pitchBody}</p>
          <dl className="mt-5 grid grid-cols-4 gap-3">
            {[
              ['0%', t.pitchCommission],
              [workers.length, t.pitchKaarigar],
              [totalVouches, t.pitchVouches],
              [societies.length, t.pitchSocieties],
            ].map(([value, label]) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="text-[22px] font-semibold leading-none hero-accent">{value}</dd>
                <dd className="mt-1 text-[12px] leading-snug hero-faint">{label}</dd>
              </div>
            ))}
          </dl>
          <p className="hero-faint mt-6 text-[13px]">
            {t.pitchTeam} · {t.footerNote}
          </p>
        </section>
      </div>
    </>
  )
}
