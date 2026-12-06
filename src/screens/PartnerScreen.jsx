import { useState } from 'react'
import { categories, societies } from '../data.js'
import { categoryLabel, strings } from '../strings.js'
import { applicationFor, loadDraft, updateApplication } from '../accounts.js'
import { navigate } from '../router.js'
import { FilePreview } from '../components/FileField.jsx'
import { Icon, Link, Pill, ScreenHeader } from '../components/ui.jsx'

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

function StatusView({ t, lang, app, listings, onSaved }) {
  const [available, setAvailable] = useState(app.live?.availableToday ?? true)
  const [charge, setCharge] = useState(String(app.live?.visitCharge ?? app.data.visitCharge))
  const category = categories.find((c) => c.id === app.data.trade)
  const reached = STATUS_ORDER.indexOf(app.status === 'needs_info' ? 'in_review' : app.status)
  const editable = app.status === 'needs_info' || app.status === 'rejected'

  function save() {
    const value = Math.max(0, Math.min(5000, Number(charge) || 0))
    updateApplication(app.id, { live: { availableToday: available, visitCharge: value } })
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

      {app.status === 'approved' && (
        <aside className="rounded-3xl border border-line bg-card p-5 shadow-card md:p-6">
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

export default function PartnerScreen({ lang, user, applications, listings, onToast }) {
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
          onSaved={onToast}
        />
      ) : (
        <Landing t={t} user={user} />
      )}
    </>
  )
}
