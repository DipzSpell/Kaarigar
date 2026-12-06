import { useEffect, useMemo, useState } from 'react'
import { categories, societies } from '../data.js'
import { categoryLabel, strings } from '../strings.js'
import {
  ageOn,
  applicationFor,
  cleanMobile,
  clearDraft,
  isAadhaar,
  isMobile,
  isPan,
  isPincode,
  loadDraft,
  referralsFor,
  saveDraft,
  submitApplication,
} from '../accounts.js'
import { navigate } from '../router.js'
import { Field, inputClass } from '../components/BottomSheet.jsx'
import FileField from '../components/FileField.jsx'
import { RateCardEditor, cleanRates, ratesError } from '../components/RateCard.jsx'
import { Icon, ScreenHeader } from '../components/ui.jsx'

const LANGUAGES = ['Hindi', 'Marathi', 'English', 'Gujarati', 'Urdu', 'Bhojpuri', 'Tamil', 'Telugu']
const STEPS = ['stepPersonal', 'stepWork', 'stepDocs', 'stepRefs', 'stepReview']

const EMPTY = {
  fullName: '',
  dob: '',
  languages: ['Hindi'],
  address: '',
  pincode: '',
  emergencyName: '',
  emergencyPhone: '',
  trade: '',
  experience: '',
  societies: [],
  visitCharge: '',
  days: [0, 1, 2, 3, 4, 5],
  from: '09:00',
  to: '19:00',
  ownTools: true,
  about: '',
  rates: [],
  extraTrades: [],
  aadhaarLast4: '',
  pan: '',
  refs: [
    { name: '', flat: '', phone: '' },
    { name: '', flat: '', phone: '' },
  ],
}

const isBlankRef = (r) => !r.name.trim() && !r.flat.trim() && !r.phone.trim()

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press rounded-full border px-3.5 py-2 text-[14px] ${
        active ? 'border-amber bg-ambertint font-semibold text-amberdeep' : 'border-line bg-card text-ink hover:border-amber/50'
      }`}
    >
      {children}
    </button>
  )
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-[14px]">
      <dt className="text-inksoft">{label}</dt>
      <dd className="text-right font-semibold text-ink">{value || '—'}</dd>
    </div>
  )
}

export default function ApplyScreen({ lang, user, ready = true, onSubmitted }) {
  const t = strings[lang]
  const existing = user ? applicationFor(user.id) : null

  // Start from: saved draft > application being updated > resident referral.
  const initial = useMemo(() => {
    const draft = loadDraft()
    if (draft && draft.accountId === user?.id) return draft
    if (existing) return { accountId: user.id, step: 0, data: { ...EMPTY, ...existing.data }, docs: existing.docs }
    const ref = user ? referralsFor(user.phone)[0] : null
    return {
      accountId: user?.id,
      step: 0,
      data: {
        ...EMPTY,
        fullName: ref?.data.fullName || user?.name || '',
        trade: ref?.data.trade || '',
        societies: ref?.data.societies || [],
        experience: ref?.data.experience ? String(ref.data.experience) : '',
        about: ref?.data.about || '',
      },
      docs: {},
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const [step, setStep] = useState(initial.step ?? 0)
  const [data, setData] = useState(initial.data)
  const [docs, setDocs] = useState(initial.docs ?? {})
  const [aadhaar, setAadhaar] = useState('') // never stored in full
  const [consent, setConsent] = useState({ verify: false, truth: false })
  const [errors, setErrors] = useState({})
  const [done, setDone] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // Not logged in as a kaarigar → go log in first.
  // (Waits for `ready`: with Supabase the session loads a moment after start.)
  useEffect(() => {
    if (!ready) return
    if (!user) navigate('/login?role=kaarigar&next=/partner/apply', { replace: true })
    else if (user.role !== 'kaarigar') navigate('/partner', { replace: true })
  }, [user, ready])

  // Autosave draft (documents are already in IndexedDB; this saves ids).
  useEffect(() => {
    if (!user || done) return
    saveDraft({ accountId: user.id, step, data, docs })
  }, [user, step, data, docs, done])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step])

  if (!user || user.role !== 'kaarigar') return null

  const set = (key, value) => {
    setData((d) => ({ ...d, [key]: value }))
    setErrors((e) => ({ ...e, [key]: null }))
  }
  const toggle = (key, value) =>
    set(key, data[key].includes(value) ? data[key].filter((v) => v !== value) : [...data[key], value])
  const setDoc = (key, id) => {
    setDocs((d) => ({ ...d, [key]: id }))
    setErrors((e) => ({ ...e, [key]: null }))
  }
  const setRef = (index, key, value) => {
    const refs = data.refs.map((r, i) => (i === index ? { ...r, [key]: value } : r))
    set('refs', refs)
  }

  function validate(s) {
    const e = {}
    if (s === 0) {
      if (data.fullName.trim().length < 3) e.fullName = t.nameError
      if (ageOn(data.dob) < 18 || ageOn(data.dob) > 80) e.dob = t.dobError
      if (data.address.trim().length < 8) e.address = t.addressError
      if (!isPincode(data.pincode)) e.pincode = t.pincodeError
      if (data.emergencyPhone && !isMobile(cleanMobile(data.emergencyPhone))) e.emergencyPhone = t.phoneError
    }
    if (s === 1) {
      if (!data.trade) e.trade = t.tradeError
      if (data.societies.length === 0) e.societies = t.serviceSocietiesError
      const charge = Number(data.visitCharge)
      if (data.visitCharge === '' || !(charge >= 0 && charge <= 5000)) e.visitCharge = t.visitChargeError
      if (data.days.length === 0) e.days = t.workDaysError
      if (ratesError(data.rates)) e.rates = t.rateError
    }
    if (s === 2) {
      if (!docs.photo) e.photo = t.fileRequired
      if (!data.aadhaarLast4 && !isAadhaar(aadhaar)) e.aadhaar = t.aadhaarError
      if (aadhaar && !isAadhaar(aadhaar)) e.aadhaar = t.aadhaarError
      if (!docs.aadhaarFront) e.aadhaarFront = t.fileRequired
      if (!docs.aadhaarBack) e.aadhaarBack = t.fileRequired
      if (data.pan && !isPan(data.pan)) e.pan = t.panError
    }
    if (s === 3) {
      // References are optional: an empty one is skipped, a started one
      // must be complete.
      const seen = new Set()
      data.refs.forEach((r, i) => {
        if (isBlankRef(r)) return
        const phone = cleanMobile(r.phone)
        if (!r.name.trim() || !r.flat.trim() || !isMobile(phone)) e[`ref${i}`] = t.refIncomplete
        else if (phone === user.phone) e[`ref${i}`] = t.refSelfPhone
        else if (seen.has(phone)) e[`ref${i}`] = t.refSamePhone
        seen.add(phone)
      })
    }
    if (s === 4 && !(consent.verify && consent.truth)) e.consent = t.consentError
    setErrors(e)
    const ok = Object.keys(e).length === 0
    if (!ok) showFirstError()
    return ok
  }

  // Bring the first error into view and put the cursor in its field.
  function showFirstError() {
    requestAnimationFrame(() => {
      const alert = document.querySelector('[data-apply-form] [role="alert"]')
      alert?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      const field = document.querySelector('[data-apply-form] [aria-invalid="true"]')
      field?.focus({ preventScroll: true })
    })
  }

  function skipRefs() {
    set('refs', EMPTY.refs.map((r) => ({ ...r })))
    setErrors({})
    setStep(4)
  }

  function handleFormSubmit(event) {
    event.preventDefault()
    if (step === STEPS.length - 1) submit()
    else goNext()
  }

  function goNext() {
    if (!validate(step)) return
    if (step === 2 && aadhaar) {
      // Keep only the last 4 digits of the verified number.
      set('aadhaarLast4', aadhaar.replace(/\s/g, '').slice(-4))
      setAadhaar('')
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  async function submit() {
    for (let s = 0; s < STEPS.length; s += 1) {
      if (!validate(s)) {
        setStep(s)
        return
      }
    }
    const clean = {
      ...data,
      fullName: data.fullName.trim(),
      emergencyPhone: cleanMobile(data.emergencyPhone),
      experience: Number(data.experience) || 0,
      visitCharge: Number(data.visitCharge) || 0,
      pan: data.pan.toUpperCase(),
      rates: cleanRates(data.rates),
      extraTrades: (data.extraTrades ?? []).filter((x) => x !== data.trade).slice(0, 2),
      refs: data.refs
        .filter((r) => !isBlankRef(r))
        .map((r) => ({ name: r.name.trim(), phone: cleanMobile(r.phone), flat: r.flat.trim().toUpperCase() })),
    }
    setSubmitting(true)
    const result = await submitApplication(user, { data: clean, docs })
    setSubmitting(false)
    if (!result.ok) {
      setErrors({ consent: t[result.error] ?? result.error })
      return
    }
    clearDraft()
    setDone(result.app)
    onSubmitted?.()
  }

  if (done) {
    return (
      <>
        <ScreenHeader title={t.applyTitle} backLabel={t.back} fallback="/partner" />
        <div className="mx-auto max-w-md px-4 py-10 text-center">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-verified/15 text-verified">
            <Icon.Check className="h-10 w-10" />
          </span>
          <h2 className="mt-5 text-[24px] font-semibold text-ink">{t.submittedTitle}</h2>
          <p className="mt-2 text-[15px] text-inksoft">{t.submittedBody}</p>
          <p className="mt-5 inline-block rounded-xl bg-paper px-4 py-2 text-[14px] text-ink">
            {t.appId}: <b className="tracking-wider">{done.id}</b>
          </p>
          <button
            type="button"
            onClick={() => navigate('/partner', { replace: true })}
            className="press app-on-amber mt-8 flex h-12 w-full items-center justify-center rounded-xl bg-amber text-[15px] font-semibold text-ink"
          >
            {t.viewStatus}
          </button>
        </div>
      </>
    )
  }

  const category = categories.find((c) => c.id === data.trade)

  return (
    <>
      <ScreenHeader title={t.applyTitle} subtitle={t.draftSaved} backLabel={t.back} fallback="/partner" />

      <div className="mx-auto max-w-2xl px-4 pt-4 md:px-8">
        {/* Progress */}
        <ol className="grid grid-cols-5 gap-1.5" aria-label={`${t.stepOf} ${step + 1}/${STEPS.length}`}>
          {STEPS.map((key, i) => (
            <li key={key}>
              <span className={`block h-1.5 rounded-full ${i <= step ? 'bg-amber' : 'bg-line'}`} />
              <span className={`mt-1.5 block truncate text-[11px] md:text-[12px] ${i === step ? 'font-semibold text-ink' : 'text-inksoft'}`}>
                {t[key]}
              </span>
            </li>
          ))}
        </ol>

        <form
          id="apply-form"
          data-apply-form
          onSubmit={handleFormSubmit}
          noValidate
          className="mt-5 rounded-3xl border border-line bg-card p-5 shadow-card md:p-7"
        >
          <h2 className="text-[20px] font-semibold text-ink">
            {t.stepOf} {step + 1}: {t[STEPS[step]]}
          </h2>
          {Object.values(errors).some(Boolean) && (
            <p className="mt-3 rounded-xl bg-danger/10 px-3.5 py-2.5 text-[13px] font-semibold text-danger">
              ⚠ {t.fixErrors}
            </p>
          )}

          {step === 0 && (
            <>
              <Field id="ap-name" label={t.fullName} error={errors.fullName}>
                <input id="ap-name" autoComplete="name" value={data.fullName} onChange={(e) => set('fullName', e.target.value)} className={inputClass} />
              </Field>
              <Field id="ap-dob" label={t.dob} error={errors.dob}>
                <input id="ap-dob" type="date" value={data.dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => set('dob', e.target.value)} className={inputClass} />
              </Field>
              <fieldset className="mt-4">
                <legend className="mb-2 text-[13px] text-inksoft">{t.languagesSpoken}</legend>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map((l) => (
                    <Chip key={l} active={data.languages.includes(l)} onClick={() => toggle('languages', l)}>
                      {l}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <Field id="ap-address" label={t.address} error={errors.address}>
                <textarea
                  id="ap-address"
                  rows={2}
                  autoComplete="street-address"
                  value={data.address}
                  onChange={(e) => set('address', e.target.value)}
                  className={`${inputClass} h-auto py-3`}
                />
              </Field>
              <Field id="ap-pin" label={t.pincode} error={errors.pincode}>
                <input id="ap-pin" inputMode="numeric" maxLength={6} autoComplete="postal-code" value={data.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, ''))} className={inputClass} />
              </Field>
              <div className="grid gap-x-3 md:grid-cols-2">
                <Field id="ap-em-name" label={`${t.emergencyName} (${t.optional})`}>
                  <input id="ap-em-name" value={data.emergencyName} onChange={(e) => set('emergencyName', e.target.value)} className={inputClass} />
                </Field>
                <Field id="ap-em-phone" label={t.emergencyPhone} error={errors.emergencyPhone}>
                  <input id="ap-em-phone" type="tel" inputMode="numeric" value={data.emergencyPhone} onChange={(e) => set('emergencyPhone', e.target.value)} className={inputClass} />
                </Field>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <fieldset className="mt-4">
                <legend className="mb-2 text-[13px] text-inksoft">{t.trade}</legend>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => set('trade', c.id)}
                      aria-pressed={data.trade === c.id}
                      className={`press flex flex-col items-center gap-1 rounded-2xl border-2 p-3 text-center ${
                        data.trade === c.id ? 'border-amber bg-ambertint/60' : 'border-line bg-card'
                      }`}
                    >
                      <span className="text-[26px]" aria-hidden="true">{c.icon}</span>
                      <span className="text-[13px] font-semibold text-ink">{categoryLabel(c, lang)}</span>
                    </button>
                  ))}
                </div>
                {errors.trade && <p className="mt-1.5 text-[13px] text-danger" role="alert">{errors.trade}</p>}
              </fieldset>

              {data.trade && (
                <fieldset className="mt-4">
                  <legend className="mb-2 text-[13px] text-inksoft">{t.extraTrades}</legend>
                  <div className="flex flex-wrap gap-2">
                    {categories
                      .filter((c) => c.id !== data.trade)
                      .map((c) => {
                        const extras = (data.extraTrades ?? []).filter((x) => x !== data.trade)
                        const on = extras.includes(c.id)
                        return (
                          <Chip
                            key={c.id}
                            active={on}
                            onClick={() =>
                              set('extraTrades', on ? extras.filter((x) => x !== c.id) : [...extras, c.id].slice(-2))
                            }
                          >
                            {c.icon} {categoryLabel(c, lang)}
                          </Chip>
                        )
                      })}
                  </div>
                </fieldset>
              )}

              <div className="grid gap-x-3 md:grid-cols-2">
                <Field id="ap-exp" label={t.experienceYears}>
                  <input id="ap-exp" type="number" inputMode="numeric" min="0" max="60" value={data.experience} onChange={(e) => set('experience', e.target.value)} className={inputClass} />
                </Field>
                <Field id="ap-charge" label={t.visitChargeLabel} error={errors.visitCharge}>
                  <input id="ap-charge" type="number" inputMode="numeric" min="0" max="5000" value={data.visitCharge} onChange={(e) => set('visitCharge', e.target.value)} className={inputClass} />
                </Field>
              </div>

              <fieldset className="mt-4">
                <legend className="mb-2 text-[13px] text-inksoft">{t.serviceSocieties}</legend>
                <div className="flex flex-col gap-2">
                  {societies.map((s) => (
                    <label key={s.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${data.societies.includes(s.id) ? 'border-amber bg-ambertint/50' : 'border-line'}`}>
                      <input type="checkbox" checked={data.societies.includes(s.id)} onChange={() => toggle('societies', s.id)} className="h-5 w-5 accent-[rgb(var(--amber))]" />
                      <span className="text-[14px] text-ink">
                        <b>{s.name}</b> · {s.area}
                      </span>
                    </label>
                  ))}
                </div>
                {errors.societies && <p className="mt-1.5 text-[13px] text-danger" role="alert">{errors.societies}</p>}
              </fieldset>

              <fieldset className="mt-4">
                <legend className="mb-2 text-[13px] text-inksoft">{t.workDays}</legend>
                <div className="flex flex-wrap gap-2">
                  {t.days.map((d, i) => (
                    <Chip key={d} active={data.days.includes(i)} onClick={() => toggle('days', i)}>
                      {d}
                    </Chip>
                  ))}
                </div>
                {errors.days && <p className="mt-1.5 text-[13px] text-danger" role="alert">{errors.days}</p>}
              </fieldset>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <Field id="ap-from" label={`${t.workHours} — ${t.from}`}>
                  <input id="ap-from" type="time" value={data.from} onChange={(e) => set('from', e.target.value)} className={inputClass} />
                </Field>
                <Field id="ap-to" label={t.to}>
                  <input id="ap-to" type="time" value={data.to} onChange={(e) => set('to', e.target.value)} className={inputClass} />
                </Field>
              </div>

              <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-line p-3">
                <input type="checkbox" checked={data.ownTools} onChange={(e) => set('ownTools', e.target.checked)} className="h-5 w-5 accent-[rgb(var(--amber))]" />
                <span className="text-[14px] text-ink">🧰 {t.ownTools}</span>
              </label>

              <RateCardEditor lang={lang} rates={data.rates ?? []} onChange={(rates) => set('rates', rates)} error={errors.rates} />

              <Field id="ap-about" label={t.aboutWork}>
                <textarea id="ap-about" rows={3} maxLength={200} value={data.about} onChange={(e) => set('about', e.target.value)} placeholder={t.aboutWorkPlaceholder} className={`${inputClass} h-auto py-3`} />
              </Field>
            </>
          )}

          {step === 2 && (
            <div className="mt-4 flex flex-col gap-3">
              <FileField lang={lang} kind="photo" round required label={t.profilePhoto} hint={t.profilePhotoHint} value={docs.photo} onChange={(id) => setDoc('photo', id)} error={errors.photo} />

              <div className="rounded-2xl border border-line p-3.5">
                <label htmlFor="ap-aadhaar" className="text-[14px] font-semibold text-ink">
                  {t.aadhaarNumber} <span className="text-[12px] text-amberdeep">· {t.required}</span>
                </label>
                {data.aadhaarLast4 && !aadhaar ? (
                  <div className="mt-2 flex items-center justify-between rounded-xl bg-paper px-3.5 py-3">
                    <span className="font-semibold tracking-[2px] text-ink">•••• •••• {data.aadhaarLast4}</span>
                    <span className="flex items-center gap-3">
                      <span className="flex items-center gap-1 text-[13px] text-verified">
                        <Icon.Check className="h-4 w-4" /> OK
                      </span>
                      <button type="button" onClick={() => set('aadhaarLast4', '')} className="press text-[13px] font-semibold text-amberdeep">
                        {t.edit}
                      </button>
                    </span>
                  </div>
                ) : (
                  <input
                    id="ap-aadhaar"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={14}
                    value={aadhaar}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 12)
                      setErrors((er) => ({ ...er, aadhaar: null }))
                      // Valid number: keep only the last 4 digits, right away,
                      // so leaving this step can't lose it.
                      if (isAadhaar(digits)) {
                        set('aadhaarLast4', digits.slice(-4))
                        setAadhaar('')
                        return
                      }
                      setAadhaar(digits.replace(/(\d{4})(?=\d)/g, '$1 '))
                    }}
                    placeholder="XXXX XXXX XXXX"
                    aria-invalid={Boolean(errors.aadhaar)}
                    className={`${inputClass} mt-2 tracking-[2px]`}
                  />
                )}
                <p className="mt-1.5 text-[12px] text-inksoft">🔒 {t.aadhaarPrivacy}</p>
                {errors.aadhaar && <p className="mt-1 text-[13px] text-danger" role="alert">{errors.aadhaar}</p>}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <FileField lang={lang} required label={t.aadhaarFront} value={docs.aadhaarFront} onChange={(id) => setDoc('aadhaarFront', id)} error={errors.aadhaarFront} />
                <FileField lang={lang} required label={t.aadhaarBack} value={docs.aadhaarBack} onChange={(id) => setDoc('aadhaarBack', id)} error={errors.aadhaarBack} />
              </div>

              <Field id="ap-pan" label={t.panNumber} error={errors.pan}>
                <input id="ap-pan" maxLength={10} autoComplete="off" value={data.pan} onChange={(e) => set('pan', e.target.value.toUpperCase())} placeholder="ABCDE1234F" className={`${inputClass} uppercase tracking-[2px]`} />
              </Field>

              <FileField lang={lang} label={t.skillCert} value={docs.skillCert} onChange={(id) => setDoc('skillCert', id)} />
              {data.trade === 'electrical' && (
                <FileField lang={lang} label={t.licence} value={docs.licence} onChange={(id) => setDoc('licence', id)} />
              )}
              <FileField lang={lang} label={t.policeCert} value={docs.police} onChange={(id) => setDoc('police', id)} />
            </div>
          )}

          {step === 3 && (
            <>
              <p className="mt-2 text-[14px] text-inksoft">{t.refHint}</p>
              <p className="mt-2 rounded-xl bg-ambertint/60 px-3.5 py-2.5 text-[13px] text-amberdeep">💡 {t.refOptionalHint}</p>
              {data.refs.map((ref, i) => (
                <fieldset key={i} className="mt-4 rounded-2xl border border-line p-4">
                  <legend className="px-1 text-[14px] font-semibold text-ink">
                    {t.refN} {i + 1} <span className="font-normal text-inksoft">({t.optional})</span>
                  </legend>
                  <div className="grid gap-x-3 md:grid-cols-3">
                    <Field id={`ref-${i}-name`} label={t.refName}>
                      <input id={`ref-${i}-name`} value={ref.name} onChange={(e) => setRef(i, 'name', e.target.value)} aria-invalid={Boolean(errors[`ref${i}`])} className={inputClass} />
                    </Field>
                    <Field id={`ref-${i}-flat`} label={t.refFlat}>
                      <input id={`ref-${i}-flat`} value={ref.flat} onChange={(e) => setRef(i, 'flat', e.target.value)} placeholder="B-402" className={inputClass} />
                    </Field>
                    <Field id={`ref-${i}-phone`} label={t.refPhone}>
                      <input id={`ref-${i}-phone`} type="tel" inputMode="numeric" value={ref.phone} onChange={(e) => setRef(i, 'phone', e.target.value)} className={inputClass} />
                    </Field>
                  </div>
                  {errors[`ref${i}`] && <p className="mt-2 text-[13px] text-danger" role="alert">{errors[`ref${i}`]}</p>}
                </fieldset>
              ))}
              <button
                type="button"
                onClick={skipRefs}
                className="press mt-4 h-11 w-full rounded-xl border border-dashed border-line text-[14px] font-semibold text-inksoft hover:border-amber hover:text-ink"
              >
                {t.skipRefs} →
              </button>
            </>
          )}

          {step === 4 && (
            <>
              <dl className="mt-3 divide-y divide-line">
                <SummaryRow label={t.fullName} value={data.fullName} />
                <SummaryRow label={t.dob} value={data.dob} />
                <SummaryRow label={t.trade} value={category ? `${category.icon} ${categoryLabel(category, lang)}` : ''} />
                <SummaryRow label={t.experienceYears} value={data.experience} />
                <SummaryRow label={t.visitChargeLabel} value={data.visitCharge !== '' ? `₹${data.visitCharge}` : ''} />
                <SummaryRow label={t.serviceSocieties} value={data.societies.map((id) => societies.find((s) => s.id === id)?.name).join(', ')} />
                <SummaryRow label={t.workDays} value={`${data.days.map((d) => t.days[d]).join(', ')} · ${data.from}–${data.to}`} />
                <SummaryRow label={t.aadhaarNumber} value={data.aadhaarLast4 ? `•••• ${data.aadhaarLast4}` : ''} />
                <SummaryRow label={t.documents} value={`${Object.values(docs).filter(Boolean).length} ✓`} />
                <SummaryRow
                  label={t.refTitle}
                  value={
                    data.refs.filter((r) => !isBlankRef(r)).map((r) => `${r.name} (${r.flat})`).join(', ') ||
                    t.refsNone
                  }
                />
              </dl>
              <button type="button" onClick={() => setStep(0)} className="press mt-2 text-[14px] font-semibold text-amberdeep">
                ✎ {t.edit}
              </button>

              <div className="mt-5 flex flex-col gap-3">
                {[
                  ['verify', t.consentVerify],
                  ['truth', t.consentTrue],
                ].map(([key, text]) => (
                  <label key={key} className="flex cursor-pointer items-start gap-3 rounded-xl bg-paper p-3.5">
                    <input
                      type="checkbox"
                      checked={consent[key]}
                      onChange={(e) => {
                        setConsent((c) => ({ ...c, [key]: e.target.checked }))
                        setErrors((er) => ({ ...er, consent: null }))
                      }}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--amber))]"
                    />
                    <span className="text-[14px] leading-snug text-ink">{text}</span>
                  </label>
                ))}
                {errors.consent && <p className="text-[13px] text-danger" role="alert">{errors.consent}</p>}
              </div>
            </>
          )}
        </form>

        {/* Step navigation: sticks to the bottom of the screen on every size,
            so Next / Previous are always in reach on long steps. */}
        <div
          className="sticky bottom-0 z-30 -mx-4 mt-4 border-t border-line bg-card/95 px-4 pt-3 backdrop-blur md:mx-0 md:mb-6 md:rounded-2xl md:border md:shadow-lift"
          style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}
        >
        <div className="flex gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => {
                setErrors({})
                setStep((s) => s - 1)
              }}
              className="press h-12 rounded-xl border border-line bg-card px-5 text-[15px] font-semibold text-ink"
            >
              {t.previous}
            </button>
          )}
          <button
            type="submit"
            form="apply-form"
            disabled={submitting}
            className="press app-on-amber flex h-12 flex-1 items-center justify-center rounded-xl bg-amber text-[15px] font-semibold text-ink disabled:opacity-60"
          >
            {submitting ? t.saving : step === STEPS.length - 1 ? t.submitApp : t.next}
          </button>
        </div>
        </div>
      </div>
    </>
  )
}
