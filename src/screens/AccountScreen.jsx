import { societies } from '../data.js'
import { strings } from '../strings.js'
import { LangSwitch } from '../components/Nav.jsx'
import { Avatar, Icon, Link, Pill } from '../components/ui.jsx'
import { maskPhone } from '../accounts.js'
import { flatStatusLabel } from './SocietyScreen.jsx'
import RequestList from '../components/RequestList.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { TabHeader } from './SavedScreen.jsx'

const TEAM = ['Dipanshu Dilip Gupta', 'Vishal Dhirendra Pandey', 'Aniket Rai']

function Row({ children, className = '' }) {
  return (
    <div className={`flex min-h-[60px] items-center gap-3 px-4 py-3 ${className}`}>{children}</div>
  )
}

export default function AccountScreen({ lang, onLangChange, theme, onThemeToggle, society, workers, user, requests = [], onVouch, onToast, onLogout, onSocietyClick }) {
  const t = strings[lang]
  const totalVouches = workers.reduce((sum, w) => sum + w.vouchCount, 0)

  return (
    <>
      <TabHeader title={t.navAccount} />
      <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-10 pt-4 md:grid-cols-2 md:px-8">
        <div className="flex flex-col gap-5">
          {/* Profile */}
          <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
            {user ? (
              <div className="flex items-center gap-3.5">
                <Avatar name={user.name} size={56} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[17px] font-semibold text-ink">{user.name}</p>
                  <p className="text-[13px] text-inksoft">
                    +91 {maskPhone(user.phone)}
                    {user.flat && ` · ${user.flat}, ${societies.find((s) => s.id === user.societyId)?.name ?? ''}`}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Pill tone={user.role === 'kaarigar' ? 'amber' : 'green'}>
                      {user.role === 'kaarigar' ? t.kaarigarBadge : t.residentBadge} · ✓ {t.phoneVerified}
                    </Pill>
                    {user.isSecretary && <Pill tone="neutral">{t.secretaryBadge}</Pill>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="press h-10 shrink-0 rounded-full border border-line px-4 text-[13px] font-semibold text-inksoft hover:text-danger"
                >
                  {t.logout}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3.5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-paper text-inksoft">
                  <Icon.User className="h-7 w-7" />
                </span>
                <p className="min-w-0 flex-1 text-[14px] text-inksoft">{t.authSub}</p>
                <Link
                  to="/login"
                  className="press app-on-amber flex h-11 shrink-0 items-center rounded-xl bg-amber px-5 text-[15px] font-semibold text-ink"
                >
                  {t.login}
                </Link>
              </div>
            )}
          </section>

          {/* Flat verification status for residents */}
          {user?.role === 'resident' && (
            <section
              className={`rounded-2xl border p-4 ${
                user.flatStatus === 'verified'
                  ? 'border-verified/40 bg-verified/10'
                  : user.flatStatus === 'rejected'
                    ? 'border-danger/40 bg-danger/10'
                    : 'border-amber/50 bg-ambertint/60'
              }`}
            >
              <p className="text-[15px] font-semibold text-ink">
                {user.flatStatus === 'verified' ? '✓' : user.flatStatus === 'rejected' ? '✗' : '⏳'}{' '}
                {flatStatusLabel(t, user.flatStatus)} · {user.flat}
              </p>
              {user.flatStatus === 'pending' && <p className="mt-1 text-[13px] text-inksoft">{t.flatPendingHelp}</p>}
            </section>
          )}

          {/* Job requests I sent */}
          {user?.role === 'resident' && requests.length > 0 && (
            <section>
              <h2 className="mb-2.5 text-[16px] font-semibold text-ink">{t.reqMine}</h2>
              <RequestList lang={lang} requests={requests} mode="resident" workers={workers} onToast={onToast} onVouch={onVouch} />
            </section>
          )}

          {/* Kaarigar + team links */}
          <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
            <Link to="/partner" className="flex items-center gap-3 border-b border-line p-4 hover:bg-paper">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ambertint text-[20px]" aria-hidden="true">🧰</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-ink">
                  {user?.role === 'kaarigar' ? t.statusTitle : t.partnerTitle}
                </span>
                <span className="block truncate text-[13px] text-inksoft">{t.benefit1}</span>
              </span>
              <Icon.ChevronRight className="h-5 w-5 shrink-0 text-inksoft" />
            </Link>
            {user?.isSecretary && (
              <Link to="/society" className="flex items-center gap-3 border-b border-line p-4 hover:bg-paper">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-verified/15 text-[20px]" aria-hidden="true">🏢</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-ink">{t.societyPanel}</span>
                  <span className="block truncate text-[13px] text-inksoft">{t.societyPanelSub}</span>
                </span>
                <Icon.ChevronRight className="h-5 w-5 shrink-0 text-inksoft" />
              </Link>
            )}
            <Link to="/team" className="flex items-center gap-3 p-4 hover:bg-paper">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-paper text-inksoft">
                <Icon.Shield className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1 text-[15px] font-semibold text-ink">{t.teamPanel}</span>
              <Icon.ChevronRight className="h-5 w-5 shrink-0 text-inksoft" />
            </Link>
          </section>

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
              <span id="dark-label" className="text-[15px] text-ink">
                {t.themeLabel}
              </span>
              <ThemeToggle
                variant="switch"
                size={34}
                theme={theme}
                onToggle={onThemeToggle}
                labels={{ toLight: t.themeLight, toDark: t.themeDark, name: t.themeLabel }}
              />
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
        </section>

        {/* The full story — the only place the hackathon is mentioned */}
        <section
          id="about"
          className="rounded-2xl border border-line bg-card p-5 shadow-card md:col-span-2 md:p-8"
          aria-labelledby="story-title"
        >
          <h2 id="story-title" className="text-[22px] font-semibold text-ink md:text-[26px]">
            {t.storyTitle}
          </h2>
          <ol className="mt-5 grid gap-5 md:grid-cols-2 md:gap-x-10 md:gap-y-7">
            {t.story.map((chapter, index) => (
              <li key={chapter.title} className="flex gap-4">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ambertint text-[22px]"
                  aria-hidden="true"
                >
                  {chapter.icon}
                </span>
                <div className="min-w-0">
                  <h3 className="text-[16px] font-semibold text-ink">
                    <span className="sr-only">{index + 1}. </span>
                    {chapter.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-inksoft md:text-[15px]">{chapter.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8 border-t border-line pt-6">
            <h3 className="text-[16px] font-semibold text-ink">
              {t.teamMembersTitle} · {t.pitchTeam}
            </h3>
            <ul className="mt-3 flex flex-wrap gap-3" role="list">
              {TEAM.map((name) => (
                <li key={name} className="flex items-center gap-2.5 rounded-full border border-line bg-paper py-1.5 pl-1.5 pr-4">
                  <Avatar name={name} size={32} />
                  <span className="text-[14px] font-semibold text-ink">{name}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </>
  )
}
