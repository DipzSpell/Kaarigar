import { useState } from 'react'
import { categories, societies } from '../data.js'
import { categoryLabel, strings } from '../strings.js'
import { TEAM_PIN, maskPhone, teamLogin, teamLogout, updateApplication } from '../accounts.js'
import { navigate } from '../router.js'
import { backend } from '../supabase.js'
import { inputClass } from '../components/BottomSheet.jsx'
import { FilePreview } from '../components/FileField.jsx'
import { Icon, Link, Pill, ScreenHeader } from '../components/ui.jsx'
import { ResidentsPanel } from './SocietyScreen.jsx'

const TONE = {
  submitted: 'amber',
  in_review: 'amber',
  needs_info: 'danger',
  approved: 'green',
  rejected: 'muted',
  invited: 'neutral',
}
const PENDING = ['submitted', 'in_review']
const REQUIRED_CHECKS = ['phone', 'aadhaar', 'photo', 'refs']
const OPTIONAL_CHECKS = ['skill', 'police']

const fmtDate = (at) =>
  new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function PinGate({ t }) {
  const [pin, setPin] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    const result = await teamLogin(backend ? { email: email.trim(), password } : { pin })
    setBusy(false)
    if (!result.ok) setError(t[result.error])
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <form onSubmit={submit} className="rounded-3xl border border-line bg-card p-6 text-center shadow-card">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-ambertint text-amberdeep">
          <Icon.Shield className="h-7 w-7" />
        </span>
        <h2 className="mt-3 text-[20px] font-semibold text-ink">{t.teamTitle}</h2>
        {backend ? (
          <>
            <label htmlFor="team-email" className="mt-4 block text-left text-[13px] text-inksoft">
              {t.teamEmail}
            </label>
            <input
              id="team-email"
              type="email"
              autoComplete="username"
              autoFocus
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError(null)
              }}
              className={`${inputClass} mt-1.5`}
            />
            <label htmlFor="team-password" className="mt-3 block text-left text-[13px] text-inksoft">
              {t.teamPassword}
            </label>
            <input
              id="team-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setError(null)
              }}
              className={`${inputClass} mt-1.5`}
            />
          </>
        ) : (
          <>
            <label htmlFor="team-pin" className="mt-4 block text-[13px] text-inksoft">
              {t.teamPinLabel}
            </label>
            <input
              id="team-pin"
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value)
                setError(null)
              }}
              className={`${inputClass} mt-1.5 text-center text-[20px] tracking-[8px]`}
            />
          </>
        )}
        {error && <p className="mt-2 text-[13px] text-danger" role="alert">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="press app-on-amber mt-4 h-12 w-full rounded-xl bg-amber text-[15px] font-semibold text-ink disabled:opacity-60"
        >
          {busy ? '…' : t.enter}
        </button>
        <p className="mt-3 text-[12px] text-inksoft">
          {backend ? (
            t.teamLoginHint
          ) : (
            <>
              {t.teamDemoPin}: <b>{TEAM_PIN}</b>
            </>
          )}
        </p>
      </form>
    </div>
  )
}

function TeamHome({ t, lang, store, onToast }) {
  const [tab, setTab] = useState('apps')
  return (
    <div className="mx-auto max-w-4xl px-4 pt-4 md:px-8">
      <div className="flex gap-1 rounded-full border border-line bg-card p-1" role="tablist">
        {[
          ['apps', t.tabApplications],
          ['residents', t.tabResidents],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`press h-10 flex-1 rounded-full text-[14px] font-semibold ${
              tab === id ? 'app-on-amber bg-amber text-ink' : 'text-inksoft'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'apps' ? (
        <div className="-mx-4 md:-mx-8">
          <AppList t={t} lang={lang} applications={store.applications} />
        </div>
      ) : (
        <div className="pb-12 pt-4">
          <ResidentsPanel t={t} store={store} team onToast={onToast} />
        </div>
      )}
    </div>
  )
}

function AppList({ t, lang, applications }) {
  const [filter, setFilter] = useState('pending')
  const list = applications.filter((a) => (filter === 'pending' ? PENDING.includes(a.status) : true))
  return (
    <div className="mx-auto max-w-4xl px-4 pb-12 pt-4 md:px-8">
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-2">
          {['pending', 'all'].map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`press h-9 rounded-full border px-4 text-[13px] font-semibold ${
                filter === f ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-inksoft'
              }`}
            >
              {f === 'pending' ? t.filterPending : t.filterAll} (
              {f === 'pending' ? applications.filter((a) => PENDING.includes(a.status)).length : applications.length})
            </button>
          ))}
        </div>
        <button type="button" onClick={teamLogout} className="press text-[13px] font-semibold text-inksoft hover:text-ink">
          {t.teamLogout}
        </button>
      </div>

      {list.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-line bg-card p-8 text-center text-[15px] text-inksoft">
          {t.noApplications}
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2.5">
          {list.map((a) => {
            const c = categories.find((x) => x.id === a.data.trade)
            return (
              <li key={a.id}>
                <Link
                  to={`/team/${a.id}`}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5 shadow-card hover:shadow-lift"
                >
                  {a.docs.photo ? (
                    <FilePreview id={a.docs.photo} link={false} className="h-12 w-12 shrink-0 rounded-xl" />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-paper text-[22px]">
                      {c?.icon ?? '👤'}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-ink">{a.data.fullName}</span>
                    <span className="block truncate text-[13px] text-inksoft">
                      {c && `${c.icon} ${categoryLabel(c, lang)} · `}
                      {a.type === 'referral' ? t.referral : a.id} · {fmtDate(a.createdAt)}
                    </span>
                  </span>
                  <Pill tone={TONE[a.status]}>{t[`status_${a.status}`]}</Pill>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5 shadow-card">
      <h3 className="mb-3 text-[16px] font-semibold text-ink">{title}</h3>
      {children}
    </section>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line py-2 text-[14px] last:border-0">
      <dt className="text-inksoft">{label}</dt>
      <dd className="text-right text-ink">{value || '—'}</dd>
    </div>
  )
}

function AppDetail({ t, lang, app, onApprove, onToast }) {
  const [checks, setChecks] = useState({ phone: true, ...app.checks })
  const [note, setNote] = useState('')
  const [error, setError] = useState(null)
  const c = categories.find((x) => x.id === app.data.trade)
  const d = app.data
  const isReferral = app.type === 'referral'
  const refs = d.refs ?? []
  // Without references there is nobody to call, so that check is optional.
  const required = refs.length ? REQUIRED_CHECKS : REQUIRED_CHECKS.filter((k) => k !== 'refs')
  const ready = required.every((k) => checks[k])
  const closed = ['approved', 'rejected'].includes(app.status)

  function toggle(key) {
    const next = { ...checks, [key]: !checks[key] }
    setChecks(next)
    updateApplication(app.id, { checks: next })
    setError(null)
  }

  const [busy, setBusy] = useState(false)

  async function decide(status) {
    if ((status === 'needs_info' || status === 'rejected') && !note.trim()) {
      setError(t.decisionNoteRequired)
      return
    }
    if (status === 'approved' && !ready) {
      setError(t.approveNeedsChecks)
      return
    }
    setBusy(true)
    const result = await updateApplication(
      app.id,
      { status, note: note.trim(), checks },
      { status, by: 'team', note: note.trim() },
    )
    setBusy(false)
    if (!result.ok) {
      setError(t[result.error] ?? result.error)
      return
    }
    if (status === 'approved') await onApprove(app)
    onToast(status === 'approved' ? t.approvedToast : t[`status_${status}`])
    navigate('/team', { replace: true })
  }

  const docSlots = [
    ['photo', t.profilePhoto],
    ['aadhaarFront', t.aadhaarFront],
    ['aadhaarBack', t.aadhaarBack],
    ['skillCert', t.skillCert],
    ['licence', t.licence],
    ['police', t.policeCert],
  ]

  return (
    <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-12 pt-4 md:grid-cols-[1fr_360px] md:items-start md:px-8">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={TONE[app.status]} className="text-[13px]">{t[`status_${app.status}`]}</Pill>
          {isReferral && <Pill tone="neutral">{t.referral}</Pill>}
          <span className="text-[13px] text-inksoft">{t.submittedOn}: {fmtDate(app.createdAt)}</span>
        </div>

        {isReferral && (
          <Section title={t.referral}>
            <p className="text-[14px] text-ink">{t.referralHelp}</p>
            <dl className="mt-3">
              <Row label={t.recommendedBy} value={`${app.recommendedBy.name} · ${app.recommendedBy.flat} · ${societies.find((s) => s.id === app.recommendedBy.societyId)?.name ?? ''}`} />
              <Row label={t.phoneLabel} value={`+91 ${app.phone}`} />
              <Row label={t.trade} value={c && `${c.icon} ${categoryLabel(c, lang)}`} />
              <Row label={t.noteLabel} value={d.about} />
            </dl>
            <a href={`tel:+91${app.phone}`} className="press mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-[14px] font-semibold text-paper">
              <Icon.Phone className="h-4 w-4" /> {t.callKaarigar}
            </a>
          </Section>
        )}

        {!isReferral && (
          <>
            <Section title={t.personalDetails}>
              <dl>
                <Row label={t.fullName} value={d.fullName} />
                <Row label={t.phoneLabel} value={`+91 ${app.phone} ✓`} />
                <Row label={t.dob} value={d.dob} />
                <Row label={t.aadhaarNumber} value={`•••• •••• ${d.aadhaarLast4}`} />
                <Row label={t.panNumber} value={d.pan} />
                <Row label={t.languagesSpoken} value={d.languages.join(', ')} />
                <Row label={t.address} value={`${d.address}, ${d.pincode}`} />
                <Row label={t.emergencyName} value={d.emergencyName && `${d.emergencyName} · ${maskPhone(d.emergencyPhone)}`} />
              </dl>
            </Section>

            <Section title={t.workDetails}>
              <dl>
                <Row label={t.trade} value={c && `${c.icon} ${categoryLabel(c, lang)}`} />
                {d.extraTrades?.length > 0 && (
                  <Row
                    label={t.alsoDoes}
                    value={d.extraTrades
                      .map((id) => categories.find((x) => x.id === id))
                      .filter(Boolean)
                      .map((x) => `${x.icon} ${categoryLabel(x, lang)}`)
                      .join(', ')}
                  />
                )}
                <Row label={t.experienceYears} value={String(d.experience)} />
                <Row label={t.visitChargeLabel} value={`₹${d.visitCharge}`} />
                <Row label={t.serviceSocieties} value={d.societies.map((id) => societies.find((s) => s.id === id)?.name).join(', ')} />
                <Row label={t.workDays} value={`${d.days.map((x) => t.days[x]).join(', ')} · ${d.from}–${d.to}`} />
                <Row label={t.ownTools} value={d.ownTools ? '✓' : '✗'} />
                <Row label={t.aboutWork} value={d.about} />
              </dl>
            </Section>

            <Section title={t.documents}>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {docSlots.map(([key, label]) => (
                  <figure key={key}>
                    {app.docs[key] ? (
                      <FilePreview id={app.docs[key]} alt={label} className="aspect-[4/3] w-full rounded-xl" />
                    ) : (
                      <div className="flex aspect-[4/3] w-full items-center justify-center rounded-xl border border-dashed border-line text-[12px] text-inksoft">
                        {t.notUploaded}
                      </div>
                    )}
                    <figcaption className="mt-1 text-[12px] leading-snug text-inksoft">{label}</figcaption>
                  </figure>
                ))}
              </div>
            </Section>

            <Section title={t.refTitle}>
              {refs.length === 0 && (
                <p className="rounded-xl bg-ambertint/60 px-3.5 py-3 text-[14px] text-amberdeep">⚠ {t.refsNoneTeam}</p>
              )}
              <ul className="flex flex-col gap-2">
                {refs.map((r, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-paper p-3">
                    <span className="min-w-0 text-[14px] text-ink">
                      <b>{r.name}</b> · {r.flat}
                      <span className="block text-[12px] text-inksoft">+91 {r.phone}</span>
                    </span>
                    <a href={`tel:+91${r.phone}`} className="press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-ink px-3 text-[13px] font-semibold text-paper">
                      <Icon.Phone className="h-4 w-4" /> {t.callRef}
                    </a>
                  </li>
                ))}
              </ul>
            </Section>
          </>
        )}
      </div>

      {/* Decision panel */}
      <aside className="flex flex-col gap-4 md:sticky md:top-24">
        {!isReferral && (
          <Section title={t.checklist}>
            <ul className="flex flex-col gap-1">
              {[...REQUIRED_CHECKS, ...OPTIONAL_CHECKS].map((k) => (
                <li key={k}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-paper">
                    <input
                      type="checkbox"
                      checked={Boolean(checks[k])}
                      disabled={k === 'phone' || closed}
                      onChange={() => toggle(k)}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--verified))]"
                    />
                    <span className="text-[14px] leading-snug text-ink">
                      {t[`chk_${k}`]}
                      {required.includes(k) && (
                        <span className="block text-[11px] font-semibold text-amberdeep">{t.chkRequiredNote}</span>
                      )}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {!closed && (
          <Section title={busy ? t.saving : t.decisionNote}>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => {
                setNote(e.target.value)
                setError(null)
              }}
              aria-label={t.decisionNote}
              className={`${inputClass} h-auto py-3`}
            />
            {error && <p className="mt-2 text-[13px] text-danger" role="alert">{error}</p>}
            <div className="mt-3 flex flex-col gap-2">
              {isReferral ? (
                <button type="button" onClick={() => decide('invited')} className="press app-on-amber h-11 rounded-xl bg-amber text-[14px] font-semibold text-ink">
                  {t.inviteApply}
                </button>
              ) : (
                <>
                  {app.status === 'submitted' && (
                    <button type="button" onClick={() => decide('in_review')} className="press h-11 rounded-xl border border-line bg-card text-[14px] font-semibold text-ink">
                      {t.startReview}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => decide('approved')}
                    aria-disabled={!ready}
                    className={`press h-11 rounded-xl bg-verified text-[14px] font-semibold text-white ${ready ? '' : 'opacity-50'}`}
                  >
                    ✓ {t.approve}
                  </button>
                  <button type="button" onClick={() => decide('needs_info')} className="press h-11 rounded-xl border border-amber bg-card text-[14px] font-semibold text-amberdeep">
                    {t.askInfo}
                  </button>
                </>
              )}
              <button type="button" onClick={() => decide('rejected')} className="press h-11 rounded-xl text-[14px] font-semibold text-danger hover:bg-danger/10">
                {t.reject}
              </button>
            </div>
          </Section>
        )}

        {app.history.length > 0 && (
          <Section title={t.statusTitle}>
            <ol className="flex flex-col gap-2 text-[13px]">
              {app.history.map((h, i) => (
                <li key={i} className="text-inksoft">
                  <b className="text-ink">{t[`status_${h.status}`]}</b> · {h.by} · {fmtDate(h.at)}
                  {h.note && <span className="block text-ink">“{h.note}”</span>}
                </li>
              ))}
            </ol>
          </Section>
        )}
      </aside>
    </div>
  )
}

export default function TeamScreen({ lang, store, appId, onApprove, onToast }) {
  const t = strings[lang]
  const app = appId ? store.applications.find((a) => a.id === appId) : null

  return (
    <>
      <ScreenHeader
        title={app ? app.data.fullName : t.teamTitle}
        subtitle={app ? app.id : t.teamPanel}
        backLabel={t.back}
        fallback={app ? '/team' : '/account'}
      />
      {!store.team ? (
        <PinGate t={t} />
      ) : app ? (
        <AppDetail key={app.id} t={t} lang={lang} app={app} onApprove={onApprove} onToast={onToast} />
      ) : (
        <TeamHome t={t} lang={lang} store={store} onToast={onToast} />
      )}
    </>
  )
}
