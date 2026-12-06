import { useEffect, useState } from 'react'
import { loadEvents } from '../events.js'
import { backend } from '../supabase.js'
import { categories, societies } from '../data.js'
import { categoryLabel, strings } from '../strings.js'
import { applicationFor, loadDraft, updateApplication } from '../accounts.js'
import { navigate } from '../router.js'
import { FilePreview } from '../components/FileField.jsx'
import { Icon, Link, Pill, ScreenHeader } from '../components/ui.jsx'
import RequestList from '../components/RequestList.jsx'
import { RateCardEditor, cleanRates, ratesError } from '../components/RateCard.jsx'
import { WorkPhotosEditor } from '../components/WorkPhotos.jsx'

const STATUS_ORDER = ['submitted', 'in_review', 'approved']
const STATUS_TONE = {
  submitted: 'amber',
  in_review: 'amber',
  needs_info: 'danger',
  approved: 'green',
  rejected: 'danger',
}

function Landing({ t, user }) {
  const draft = user && loadDraft()?.accountId === user.id
  const goApply = () =>
    navigate(user?.role === 'kaarigar' ? '/partner/apply' : '/login?role=kaarigar&next=/partner/apply')

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 md:px-8">
      <section className="hero mt-4 rounded-3xl p-6 md:mt-8 md:grid md:grid-cols-[1.2fr_1fr] md:gap-10 md:p-10">
        <div>
          <p className="hero-chip inline-flex rounded-full px-3 py-1 text-[12px] font-semibold">🧰 {t.partnerNav}</p>
          <h1 className="mt-3 text-[28px] font-semibold leading-tight md:text-[42px]">{t.partnerTitle}</h1>
          <p className="hero-muted mt-3 text-[15px] leading-relaxed md:text-[17px]">{t.partnerSub}</p>
          <ul className="mt-5 flex flex-col gap-2.5">
            {[t.benefit1, t.benefit2, t.benefit3].map((b) => (
              <li key={b} className="flex items-center gap-2.5 text-[15px]">
                <span className="app-on-amber flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber text-ink">
                  <Icon.Check className="h-4 w-4" />
                </span>
                {b}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={goApply}
            className="press hero-cta mt-6 inline-flex h-12 items-center gap-2 rounded-xl px-6 text-[15px] font-semibold shadow-card"
          >
            {draft ? t.continueApply : t.applyNow} →
          </button>
        </div>
        <div className="hero-panel mt-6 rounded-2xl p-5 md:mt-0 md:p-6">
          <p className="hero-faint text-[13px] font-semibold uppercase tracking-[1.5px]">{t.needTitle}</p>
          <ol className="mt-3 flex flex-col gap-3">
            {[t.need1, t.need2, t.need3, t.need4, t.need5, t.need6].map((n, i) => (
              <li key={n} className="flex gap-3 text-[14px] leading-snug">
                <span className="hero-chip flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold">
                  {i + 1}
                </span>
                {n}
              </li>
            ))}
          </ol>
        </div>
      </section>
      <p className="mt-4 text-center text-[12px] text-inksoft">{t.demoNotice}</p>
    </div>
  )
}

function StatsPanel({ t, appId, requests }) {
  const [events, setEvents] = useState(null)
  useEffect(() => {
    let live = true
    loadEvents(appId).then((list) => live && setEvents(list))
    return () => {
      live = false
    }
  }, [appId])

  const count = (kind) => (events ?? []).filter((e) => e.kind === kind).length
  const since = Date.now() - 30 * 86400000
  const tiles = [
    ['👀', count('view'), t.statViews],
    ['📞', count('call'), t.statCalls],
    ['💬', count('whatsapp'), t.statWhatsapp],
    ['📝', requests.filter((r) => r.createdAt >= since).length, t.statRequests],
  ]
  // Views per day for the last 7 days, oldest first.
  const days = Array.from({ length: 7 }, (_, i) => {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() - (6 - i))
    const end = start.getTime() + 86400000
    return {
      label: start.toLocaleDateString('en-IN', { weekday: 'narrow' }),
      n: (events ?? []).filter((e) => e.kind === 'view' && e.at >= start.getTime() && e.at < end).length,
    }
  })
  const max = Math.max(1, ...days.map((d) => d.n))

  return (
    <section className="rounded-3xl border border-line bg-card p-5 shadow-card md:col-start-1">
      <h2 className="text-[16px] font-semibold text-ink">📊 {t.statsTitle}</h2>
      <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map(([icon, value, label]) => (
          <div key={label} className="rounded-2xl bg-paper p-3">
            <dt className="text-[12px] text-inksoft">
              {icon} {label}
            </dt>
            <dd className="mt-1 text-[24px] font-semibold leading-none text-ink">{events ? value : '…'}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[12px] text-inksoft">{t.statsWeek}</p>
      <div className="mt-2 flex h-20 items-end gap-1.5" role="img" aria-label={`${t.statsWeek}: ${days.map((d) => d.n).join(', ')}`}>
        {days.map((d, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <div className="w-full rounded-t-md bg-amber" style={{ height: `${Math.max(4, (d.n / max) * 64)}px` }} title={String(d.n)} />
            <span className="text-[10px] text-inksoft">{d.label}</span>
          </div>
        ))}
      </div>
      {!backend && <p className="mt-3 text-[11px] text-inksoft">{t.statsLocalNote}</p>}
    </section>
  )
}

function StatusView({ t, lang, app, listings, workers, requests, onSaved }) {
  const [available, setAvailable] = useState(app.live?.availableToday ?? true)
  const [charge, setCharge] = useState(String(app.live?.visitCharge ?? app.data.visitCharge))
  const [rates, setRates] = useState(app.live?.rates ?? app.data.rates ?? [])
  const [rateErr, setRateErr] = useState(null)
  const [photos, setPhotos] = useState(app.live?.photos ?? [])
  const category = categories.find((c) => c.id === app.data.trade)
  const reached = STATUS_ORDER.indexOf(app.status === 'needs_info' ? 'in_review' : app.status)
  const editable = app.status === 'needs_info' || app.status === 'rejected'

  function save() {
    if (ratesError(rates)) {
      setRateErr(t.rateError)
      return
    }
    setRateErr(null)
    const value = Math.max(0, Math.min(5000, Number(charge) || 0))
    updateApplication(app.id, {
      live: {
        availableToday: available,
        visitCharge: value,
        rates: cleanRates(rates),
        photos: photos.map((p) => ({ id: p.id, caption: p.caption.trim().slice(0, 40) })),
      },
    })
    onSaved(t.saved)
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-12 pt-4 md:grid-cols-[1fr_380px] md:px-8">
      <section className="rounded-3xl border border-line bg-card p-5 shadow-card md:p-7">
        <div className="flex items-center gap-4">
          <FilePreview id={app.docs.photo} alt="" link={false} className="h-16 w-16 shrink-0 rounded-2xl" />
          <div className="min-w-0">
            <h2 className="truncate text-[20px] font-semibold text-ink">{app.data.fullName}</h2>
            <p className="text-[14px] text-inksoft">
              {category?.icon} {category && categoryLabel(category, lang)} · {t.appId} <b>{app.id}</b>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2">
          <Pill tone={STATUS_TONE[app.status]} className="text-[13px]">
            {t[`status_${app.status}`]}
          </Pill>
        </div>
        <p className="mt-2 text-[15px] text-ink">{t[`statusHelp_${app.status}`]}</p>

        {/* Timeline */}
        {app.status !== 'rejected' && (
          <ol className="mt-6 flex items-center">
            {STATUS_ORDER.map((s, i) => (
              <li key={s} className="flex flex-1 items-center last:flex-none">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${
                    i <= reached ? 'app-on-amber bg-amber text-ink' : 'bg-line text-inksoft'
                  }`}
                  title={t[`status_${s}`]}
                >
                  {i < reached || app.status === 'approved' ? <Icon.Check className="h-4 w-4" /> : i + 1}
                </span>
                {i < STATUS_ORDER.length - 1 && (
                  <span className={`mx-1 h-1 flex-1 rounded-full ${i < reached ? 'bg-amber' : 'bg-line'}`} />
                )}
              </li>
            ))}
          </ol>
        )}

        {app.note && (
          <div className="mt-5 rounded-2xl border border-amber/50 bg-ambertint/60 p-4">
            <p className="text-[13px] font-semibold text-amberdeep">{t.teamNote}</p>
            <p className="mt-1 text-[15px] text-ink">{app.note}</p>
          </div>
        )}

        {editable && (
          <Link
            to="/partner/apply"
            className="press app-on-amber mt-5 flex h-12 items-center justify-center rounded-xl bg-amber text-[15px] font-semibold text-ink"
          >
            {t.updateApp}
          </Link>
        )}
      </section>

      {app.status === 'approved' && <StatsPanel t={t} appId={app.id} requests={requests} />}

      {app.status === 'approved' && (
        <section className="md:col-start-1">
          <h2 className="mb-2.5 text-[18px] font-semibold text-ink">
            {t.reqIncoming}
            {requests.filter((r) => r.status === 'sent').length > 0 && (
              <span className="ml-2 rounded-full bg-danger px-2 py-0.5 text-[12px] text-white">
                {requests.filter((r) => r.status === 'sent').length}
              </span>
            )}
          </h2>
          <RequestList lang={lang} requests={requests} mode="kaarigar" workers={workers} onToast={onSaved} />
        </section>
      )}

      {app.status === 'approved' && (
        <aside className="self-start rounded-3xl border border-line bg-card p-5 shadow-card md:col-start-2 md:row-span-3 md:row-start-1 md:p-6">
          <h3 className="text-[16px] font-semibold text-ink">{t.yourListing}</h3>
          <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-paper p-3.5">
            <span className="text-[15px] text-ink">🟢 {t.availableToggle}</span>
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => setAvailable(e.target.checked)}
              className="h-6 w-6 accent-[rgb(var(--verified))]"
            />
          </label>
          <label htmlFor="live-charge" className="mt-4 block text-[13px] text-inksoft">
            {t.visitChargeLabel}
          </label>
          <input
            id="live-charge"
            type="number"
            min="0"
            max="5000"
            value={charge}
            onChange={(e) => setCharge(e.target.value)}
            className="mt-1.5 h-12 w-full rounded-xl border border-line bg-card px-3.5 text-[15px] text-ink focus:border-amber focus:outline-none"
          />
          <RateCardEditor lang={lang} rates={rates} onChange={setRates} error={rateErr} />
          <WorkPhotosEditor lang={lang} photos={photos} onChange={setPhotos} />
          <button
            type="button"
            onClick={save}
            className="press app-on-amber mt-4 h-12 w-full rounded-xl bg-amber text-[15px] font-semibold text-ink"
          >
            {t.saveChanges}
          </button>
          <div className="mt-4 flex flex-col gap-2">
            {listings.map((l) => (
              <Link key={l.id} to={`/w/${l.id}`} className="flex items-center justify-between rounded-xl border border-line p-3 text-[14px] text-ink hover:bg-paper">
                <span>
                  {t.viewListing} · {societies.find((s) => s.id === l.societyId)?.name}
                </span>
                <Icon.ChevronRight className="h-5 w-5 text-inksoft" />
              </Link>
            ))}
          </div>
        </aside>
      )}
    </div>
  )
}

export default function PartnerScreen({ lang, user, applications, listings, workers = [], requests = [], onToast }) {
  const t = strings[lang]
  const app = user?.role === 'kaarigar' ? applicationFor(user.id) : null
  // applications prop keeps this screen re-rendering when status changes.
  void applications

  return (
    <>
      <ScreenHeader title={app ? t.statusTitle : t.partnerNav} backLabel={t.back} />
      {app ? (
        <StatusView
          t={t}
          lang={lang}
          app={app}
          listings={listings.filter((l) => l.applicationId === app.id)}
          workers={workers}
          requests={requests}
          onSaved={onToast}
        />
      ) : (
        <Landing t={t} user={user} />
      )}
    </>
  )
}
