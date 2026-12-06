import { useState } from 'react'
import { societies } from '../data.js'
import { strings } from '../strings.js'
import { cleanMobile, createAccount, isMobile, sendOtp as requestOtp, verifyOtp } from '../accounts.js'
import { OTP_LENGTH, backend } from '../supabase.js'
import { navigate } from '../router.js'
import { Field, inputClass } from '../components/BottomSheet.jsx'
import { Icon, ScreenHeader } from '../components/ui.jsx'

const primaryBtn =
  'press app-on-amber flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber text-[15px] font-semibold text-ink disabled:opacity-60'

function RoleCard({ active, title, sub, emoji, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press flex w-full items-center gap-4 rounded-2xl border-2 p-4 text-left ${
        active ? 'border-amber bg-ambertint/60' : 'border-line bg-card hover:border-amber/50'
      }`}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-paper text-[26px]" aria-hidden="true">
        {emoji}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold text-ink">{title}</span>
        <span className="block text-[13px] text-inksoft">{sub}</span>
      </span>
      {active && <Icon.Check className="h-6 w-6 shrink-0 text-amberdeep" />}
    </button>
  )
}

export default function LoginScreen({ lang, query, defaultSocietyId, onDone }) {
  const t = strings[lang]
  const [role, setRole] = useState(query.role === 'kaarigar' ? 'kaarigar' : 'resident')
  const [step, setStep] = useState('phone') // phone | otp | details
  const [phone, setPhone] = useState('')
  const [demoCode, setDemoCode] = useState(null)
  const [otp, setOtp] = useState('')
  const [name, setName] = useState('')
  const [societyId, setSocietyId] = useState(defaultSocietyId)
  const [flat, setFlat] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const next = query.next || (role === 'kaarigar' ? '/partner' : '/')

  function finish(account, isNew) {
    onDone(isNew ? t.accountCreated : `${t.welcomeBack}, ${account.name.split(' ')[0]}`)
    navigate(account.role === 'kaarigar' && !query.next ? '/partner' : next, { replace: true })
  }

  async function sendOtp(event) {
    event?.preventDefault()
    const clean = cleanMobile(phone)
    if (!isMobile(clean)) {
      setError(t.phoneError)
      return
    }
    setBusy(true)
    const result = await requestOtp(clean)
    setBusy(false)
    if (!result.ok) {
      setError(t[result.error] ?? result.error)
      return
    }
    setPhone(clean)
    setDemoCode(result.demoCode ?? null)
    setOtp('')
    setError(null)
    setStep('otp')
  }

  async function verify(event) {
    event.preventDefault()
    setBusy(true)
    const result = await verifyOtp(phone, otp)
    setBusy(false)
    if (!result.ok) {
      setError(t[result.error] ?? result.error)
      return
    }
    setError(null)
    if (result.account) {
      finish(result.account, false)
      return
    }
    setStep('details')
  }

  async function create(event) {
    event.preventDefault()
    if (!name.trim()) {
      setError(t.nameError)
      return
    }
    if (role === 'resident' && !flat.trim()) {
      setError(t.flatError)
      return
    }
    setBusy(true)
    const result = await createAccount({
      role,
      phone,
      name,
      societyId: role === 'resident' ? societyId : null,
      flat: role === 'resident' ? flat : null,
    })
    setBusy(false)
    if (!result.ok) {
      setError(t[result.error] ?? result.error)
      return
    }
    finish(result.account, true)
  }

  return (
    <>
      <ScreenHeader title={t.authTitle} backLabel={t.back} />
      <div className="mx-auto max-w-md px-4 pb-12 pt-4 md:pt-6">
        <div className="rounded-3xl border border-line bg-card p-5 shadow-card md:p-7">
          {step === 'phone' && (
            <form onSubmit={sendOtp} noValidate>
              <div className="flex flex-col gap-3">
                <RoleCard
                  active={role === 'resident'}
                  title={t.iAmResident}
                  sub={t.iAmResidentSub}
                  emoji="🏠"
                  onClick={() => setRole('resident')}
                />
                <RoleCard
                  active={role === 'kaarigar'}
                  title={t.iAmKaarigar}
                  sub={t.iAmKaarigarSub}
                  emoji="🧰"
                  onClick={() => setRole('kaarigar')}
                />
              </div>
              <p className="mt-5 text-[14px] text-inksoft">{t.authSub}</p>
              <Field id="login-phone" label={t.phoneLabel} error={error}>
                <div className="flex">
                  <span className="flex h-12 items-center rounded-l-[14px] border border-r-0 border-line bg-paper px-3 text-[15px] text-inksoft">
                    +91
                  </span>
                  <input
                    id="login-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    autoFocus
                    maxLength={14}
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value)
                      setError(null)
                    }}
                    placeholder="98200 12345"
                    aria-invalid={Boolean(error)}
                    className={`${inputClass} rounded-l-none`}
                  />
                </div>
              </Field>
              <button type="submit" disabled={busy} className={`${primaryBtn} mt-5`}>
                {busy ? '…' : t.sendOtp}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={verify} noValidate>
              <p className="text-[14px] text-inksoft">
                {t.otpSentTo} <b className="text-ink">+91 {phone}</b>
              </p>
              {demoCode && (
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-amber bg-ambertint/60 px-4 py-3" role="status">
                  <span className="text-[20px]" aria-hidden="true">💬</span>
                  <span className="text-[14px] text-ink">
                    {t.demoOtp} <b className="tracking-[3px] text-amberdeep">{demoCode}</b>
                  </span>
                </div>
              )}
              <Field id="login-otp" label={t.otpLabel} error={error}>
                <input
                  id="login-otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  maxLength={OTP_LENGTH}
                  value={otp}
                  onChange={(event) => {
                    setOtp(event.target.value.replace(/\D/g, ''))
                    setError(null)
                  }}
                  aria-invalid={Boolean(error)}
                  className={`${inputClass} text-center text-[22px] tracking-[12px]`}
                />
              </Field>
              <button type="submit" disabled={busy || otp.length !== OTP_LENGTH} className={`${primaryBtn} mt-5`}>
                {t.verifyOtp}
              </button>
              <div className="mt-3 flex justify-between text-[14px]">
                <button type="button" onClick={() => setStep('phone')} className="press font-semibold text-inksoft hover:text-ink">
                  {t.changeNumber}
                </button>
                <button type="button" onClick={() => sendOtp()} className="press font-semibold text-amberdeep">
                  {t.resendOtp}
                </button>
              </div>
            </form>
          )}

          {step === 'details' && (
            <form onSubmit={create} noValidate>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-verified/15 px-3 py-1 text-[13px] font-semibold text-verified">
                <Icon.Check className="h-4 w-4" /> {t.phoneVerified} · +91 {phone}
              </p>
              <Field id="login-name" label={t.yourName}>
                <input
                  id="login-name"
                  autoComplete="name"
                  autoFocus
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    setError(null)
                  }}
                  className={inputClass}
                />
              </Field>
              {role === 'resident' && (
                <>
                  <Field id="login-society" label={t.society}>
                    <select
                      id="login-society"
                      value={societyId}
                      onChange={(event) => setSocietyId(event.target.value)}
                      className={inputClass}
                    >
                      {societies.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} — {s.area}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field id="login-flat" label={t.flatLabel}>
                    <input
                      id="login-flat"
                      value={flat}
                      onChange={(event) => {
                        setFlat(event.target.value)
                        setError(null)
                      }}
                      placeholder={t.flatPlaceholder}
                      className={inputClass}
                    />
                  </Field>
                </>
              )}
              {error && (
                <p className="mt-2 text-[13px] text-danger" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" disabled={busy} className={`${primaryBtn} mt-5`}>
                {t.createAccount}
              </button>
            </form>
          )}
        </div>
        {!backend && <p className="mt-4 text-center text-[12px] text-inksoft">{t.demoNotice}</p>}
      </div>
    </>
  )
}
