import { categories, doesTrade } from '../data.js'
import { categoryLabel, strings, timeAgo } from '../strings.js'
import { shareText, whatsappShareUrl } from '../share.js'
import WorkerCard from '../components/WorkerCard.jsx'
import { LocationButton, UserButton } from '../components/Nav.jsx'
import { Avatar, Icon, Link, SectionTitle } from '../components/ui.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'

function HowItWorks({ t, dark = false }) {
  return (
    <ol className="flex flex-col gap-3">
      {[t.how1, t.how2, t.how3].map((step, index) => (
        <li key={step} className="flex items-center gap-3">
          <span className="app-on-amber flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber text-[14px] font-semibold text-ink">
            {index + 1}
          </span>
          <span className={`text-[15px] ${dark ? 'hero-strong' : 'text-ink'}`}>{step}</span>
        </li>
      ))}
    </ol>
  )
}

const MEDALS = ['🥇', '🥈', '🥉', '4', '5']

function Leaderboard({ t, lang, workers }) {
  const ranked = [...workers]
    .sort((a, b) => (b.monthVouches ?? 0) - (a.monthVouches ?? 0) || b.vouchCount - a.vouchCount)
    .slice(0, 5)
  if (ranked.length < 3) return null
  return (
    <section className="mt-9" aria-labelledby="leaderboard">
      <SectionTitle>
        <span id="leaderboard">{t.leaderTitle}</span>
      </SectionTitle>
      <ol className="overflow-hidden rounded-2xl border border-line bg-card shadow-card md:grid md:grid-cols-5 md:divide-x md:divide-line">
        {ranked.map((w, i) => {
          const category = categories.find((c) => c.id === w.categoryId)
          return (
            <li key={w.id} className="border-b border-line last:border-0 md:border-0">
              <Link to={`/w/${w.id}`} className="flex items-center gap-3 p-3.5 hover:bg-paper md:flex-col md:text-center">
                <span className={`w-7 shrink-0 text-center font-semibold ${i < 3 ? 'text-[22px]' : 'text-[15px] text-inksoft'}`} aria-hidden="true">
                  {MEDALS[i]}
                </span>
                <Avatar name={w.name} size={40} photoId={w.photoId} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-ink">{w.name}</span>
                  <span className="block truncate text-[12px] text-inksoft">
                    {category?.icon} {category && categoryLabel(category, lang)}
                  </span>
                </span>
                <span className="shrink-0 text-right md:text-center">
                  {w.monthVouches > 0 && (
                    <span className="block text-[13px] font-semibold text-verified">
                      {t.leaderThisMonth.replace('{n}', w.monthVouches)}
                    </span>
                  )}
                  <span className="block text-[12px] text-inksoft">{t.leaderTotal.replace('{n}', w.vouchCount)}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function FollowUpCard({ t, lang, followUp, onGood, onBad, onDismiss }) {
  const { worker, at } = followUp
  const minutes = Math.round((Date.now() - at) / 60000)
  const ago =
    minutes < 60
      ? lang === 'en'
        ? `${minutes} min ago`
        : lang === 'hindi'
          ? `${minutes} मिनट पहले`
          : lang === 'marathi'
            ? `${minutes} मिनिटांपूर्वी`
            : `${minutes} minute pehle`
      : timeAgo(Math.floor(minutes / 1440), lang)
  return (
    <section
      className="mt-4 rounded-3xl border-2 border-amber bg-card p-4 shadow-lift md:mt-8 md:flex md:items-center md:gap-6 md:p-5"
      aria-labelledby="followup-title"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <Avatar name={worker.name} size={52} photoId={worker.photoId} />
        <div className="min-w-0">
          <h2 id="followup-title" className="text-[17px] font-semibold text-ink">
            {t.followTitle}
          </h2>
          <p className="text-[14px] text-inksoft">
            {t.followBody.replace('{name}', worker.name).replace('{ago}', ago)}
          </p>
        </div>
      </div>
      <div className="mt-3.5 grid grid-cols-2 gap-2 md:mt-0 md:flex md:shrink-0">
        <button
          type="button"
          onClick={() => onGood(worker)}
          className="press app-on-amber col-span-2 h-11 rounded-xl bg-amber px-4 text-[14px] font-semibold text-ink md:col-span-1"
        >
          {t.followGood}
        </button>
        <button
          type="button"
          onClick={() => onBad(worker)}
          className="press h-11 rounded-xl border border-line bg-card px-4 text-[14px] font-semibold text-ink hover:bg-paper"
        >
          {t.followBad}
        </button>
        <button
          type="button"
          onClick={() => onDismiss(worker)}
          className="press h-11 rounded-xl px-4 text-[14px] text-inksoft hover:text-ink"
        >
          {t.followLater}
        </button>
      </div>
    </section>
  )
}

export default function HomeScreen({
  lang,
  theme,
  onThemeToggle,
  society,
  workers,
  favourites,
  topIds,
  user,
  followUp,
  onFollowGood,
  onFollowBad,
  onFollowDismiss,
  onSocietyClick,
  onFavouriteToggle,
  onWhatsAppClick,
}) {
  const t = strings[lang]
  const here = workers.filter((w) => w.societyId === society.id)
  const top = [...here].sort((a, b) => b.vouchCount - a.vouchCount).slice(0, 6)
  const totalVouches = here.reduce((sum, w) => sum + w.vouchCount, 0)
  const saved = favourites.map((id) => workers.find((w) => w.id === id)).filter(Boolean)

  return (
    <>
      {/* Mobile app bar: location + theme, then a sticky search pill. */}
      <div className="bg-card md:hidden">
        <div className="flex items-center justify-between gap-2 px-4 pt-3">
          <div className="min-w-0 flex-1">
            <LocationButton society={society} onClick={onSocietyClick} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle
              theme={theme}
              onToggle={onThemeToggle}
              labels={{ toLight: t.themeLight, toDark: t.themeDark, name: t.themeLabel }}
            />
            <UserButton user={user} t={t} compact />
          </div>
        </div>
      </div>
      <div className="sticky top-0 z-30 border-b border-line bg-card px-4 pb-3 pt-2 md:hidden">
        <Link
          to="/search"
          className="flex h-12 items-center gap-3 rounded-xl border border-line bg-paper px-4 text-[14px] text-inksoft"
        >
          <Icon.Search className="h-5 w-5 shrink-0 text-ink" />
          <span className="min-w-0 flex-1 truncate">{t.searchPlaceholder}</span>
          <Icon.Mic className="h-5 w-5 shrink-0 text-amberdeep" />
        </Link>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-10 md:px-8">
        {/* "How was the work?" after a call */}
        {followUp && (
          <FollowUpCard
            t={t}
            lang={lang}
            followUp={followUp}
            onGood={onFollowGood}
            onBad={onFollowBad}
            onDismiss={onFollowDismiss}
          />
        )}

        {/* Hero */}
        <section className="hero mt-4 overflow-hidden rounded-3xl p-5 md:mt-8 md:grid md:grid-cols-[1.3fr_1fr] md:gap-10 md:p-10">
          <div>
            <p className="inline-flex items-center gap-1.5 hero-chip rounded-full px-3 py-1 text-[12px] font-semibold">
              <Icon.Shield className="h-4 w-4" /> 0% {t.pitchCommission}
            </p>
            <h1 className="mt-3 text-[26px] font-semibold leading-tight md:text-[44px]">
              {t.heroTitle}
            </h1>
            <p className="mt-2 max-w-[520px] text-[14px] leading-relaxed hero-muted md:mt-4 md:text-[17px]">
              {t.heroSub}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/search"
                className="press hero-cta inline-flex h-12 items-center gap-2 rounded-xl px-5 text-[15px] font-semibold shadow-card"
              >
                <Icon.Search className="h-5 w-5" /> {t.heroCta}
              </Link>
              <Link
                to="/now"
                className="press inline-flex h-12 items-center gap-2 rounded-xl border-2 border-danger/60 bg-card px-5 text-[15px] font-semibold text-danger shadow-card"
              >
                {t.nowBtn}
              </Link>
              <span className="hero-muted text-[13px]">
                <b className="hero-strong">{here.length}</b> {t.kaarigarIn} ·{' '}
                <b className="hero-strong">{totalVouches}</b> {t.pitchVouches.toLowerCase()}
              </span>
            </div>
          </div>
          <div className="mt-6 hidden hero-panel rounded-2xl p-6 md:mt-0 md:block">
            <p className="mb-4 text-[13px] font-semibold uppercase tracking-[2px] hero-faint">
              {t.howTitle}
            </p>
            <HowItWorks t={t} dark />
          </div>
        </section>

        {/* Services */}
        <section className="mt-8" aria-labelledby="services">
          <SectionTitle>
            <span id="services">{t.whatWork}</span>
          </SectionTitle>
          <div className="grid grid-cols-4 gap-x-2 gap-y-4 md:grid-cols-7 md:gap-4">
            {categories.map((category, index) => {
              const count = here.filter((w) => doesTrade(w, category.id)).length
              return (
                <Link
                  key={category.id}
                  to={`/c/${category.id}`}
                  style={{ animationDelay: `${index * 30}ms` }}
                  className="enter group flex flex-col items-center gap-2 rounded-2xl text-center md:border md:border-line md:bg-card md:p-4 md:shadow-card md:hover:shadow-lift"
                >
                  <span
                    className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ambertint text-[30px] transition-transform group-hover:scale-105 md:h-[72px] md:w-[72px]"
                    aria-hidden="true"
                  >
                    {category.icon}
                  </span>
                  <span className="text-[12px] font-semibold leading-tight text-ink md:text-[14px]">
                    {categoryLabel(category, lang)}
                  </span>
                  <span className={`-mt-1 text-[11px] md:text-[12px] ${count ? 'text-amberdeep' : 'text-inksoft'}`}>
                    {count ? `${count} ${t.countWord}` : t.noCount}
                  </span>
                </Link>
              )
            })}
          </div>
        </section>

        {/* My kaarigar */}
        {saved.length > 0 && (
          <section className="mt-9" aria-labelledby="my-kaarigar">
            <SectionTitle
              action={
                <Link to="/saved" className="text-[14px] font-semibold text-amberdeep">
                  {t.seeAll}
                </Link>
              }
            >
              <span id="my-kaarigar">♥ {t.myKaarigar}</span>
            </SectionTitle>
            <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
              {saved.map((worker) => {
                const category = categories.find((c) => c.id === worker.categoryId)
                return (
                  <Link
                    key={worker.id}
                    to={`/w/${worker.id}`}
                    className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-card py-2 pl-3 pr-4 shadow-card"
                  >
                    <span aria-hidden="true">{category.icon}</span>
                    <span className="text-[14px] font-semibold text-ink">{worker.name}</span>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {/* Leaderboard: most new vouches in the last 30 days */}
        <Leaderboard t={t} lang={lang} workers={here} />

        {/* Most trusted here */}
        {top.length > 0 && (
          <section className="mt-9" aria-labelledby="top-here">
            <SectionTitle>
              <span id="top-here">{t.topHere}</span>
            </SectionTitle>
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
              {top.map((worker) => (
                <div key={worker.id} className="w-[86%] max-w-[340px] shrink-0 snap-start md:w-auto md:max-w-none">
                  <WorkerCard
                    worker={worker}
                    society={society}
                    category={categories.find((c) => c.id === worker.categoryId)}
                    lang={lang}
                    showCategory
                    topPick={topIds.has(worker.id)}
                    favourite={favourites.includes(worker.id)}
                    onFavouriteToggle={onFavouriteToggle}
                    onWhatsAppClick={onWhatsAppClick}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* How it works (mobile; desktop shows it in the hero) */}
        <section className="mt-9 rounded-2xl border border-line bg-card p-5 md:hidden">
          <h2 className="mb-4 text-[16px] font-semibold text-ink">{t.howTitle}</h2>
          <HowItWorks t={t} />
        </section>

        {/* Share banner */}
        <a
          href={whatsappShareUrl(shareText({ workers, society, lang }))}
          target="_blank"
          rel="noopener noreferrer"
          className="press mt-6 flex items-center gap-4 rounded-2xl bg-whatsapp p-5 text-white md:mt-9"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/15">
            <Icon.Share className="h-6 w-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-semibold">{t.shareSociety}</span>
            <span className="block text-[13px] text-white/85">{t.shareHeader}</span>
          </span>
          <Icon.ChevronRight className="h-6 w-6 shrink-0" />
        </a>

        {/* Kaarigar recruitment banner */}
        {user?.role !== 'resident' && (
          <Link
            to="/partner"
            className="press mt-4 flex items-center gap-4 rounded-2xl border border-line bg-card p-5 shadow-card hover:shadow-lift"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ambertint text-[24px]" aria-hidden="true">
              🧰
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-semibold text-ink">{t.partnerTitle}</span>
              <span className="block text-[13px] text-inksoft">{t.benefit1}</span>
            </span>
            <Icon.ChevronRight className="h-6 w-6 shrink-0 text-inksoft" />
          </Link>
        )}

        <footer className="mt-10 border-t border-line pt-6 text-center text-[13px] text-inksoft">
          <p className="font-semibold text-ink">{t.title} · {t.pitchTeam}</p>
        </footer>
      </div>
    </>
  )
}
