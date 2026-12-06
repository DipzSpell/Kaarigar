import { useEffect, useState } from 'react'
import { strings } from '../strings.js'
import BottomSheet, { Field, inputClass } from './BottomSheet.jsx'
import FileField from './FileField.jsx'

const WHEN = ['today', 'tomorrow', 'week']
const SLOTS = ['morning', 'afternoon', 'evening']
export const WHEN_KEY = { today: 'reqToday', tomorrow: 'reqTomorrow', week: 'reqThisWeek' }
export const SLOT_KEY = { morning: 'reqMorning', afternoon: 'reqAfternoon', evening: 'reqEvening' }

function Choice({ options, labels, value, onChange, t }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={value === o}
          onClick={() => onChange(o)}
          className={`press h-10 rounded-full border px-4 text-[14px] ${
            value === o ? 'border-amber bg-ambertint font-semibold text-amberdeep' : 'border-line bg-card text-ink'
          }`}
        >
          {t[labels[o]]}
        </button>
      ))}
    </div>
  )
}

// Resident -> kaarigar job request: problem, when, time of day, photo.
export default function RequestModal({ worker, lang, onClose, onSend }) {
  const t = strings[lang]
  const [problem, setProblem] = useState('')
  const [when, setWhen] = useState('today')
  const [slot, setSlot] = useState('morning')
  const [photo, setPhoto] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setProblem('')
    setWhen('today')
    setSlot('morning')
    setPhoto(null)
    setError(null)
  }, [worker])

  if (!worker) return null

  async function submit(event) {
    event.preventDefault()
    if (problem.trim().length < 5) {
      setError(t.reqProblemError)
      return
    }
    setBusy(true)
    const result = await onSend(worker, { problem: problem.trim().slice(0, 300), when, slot, photo })
    setBusy(false)
    if (result && !result.ok) setError(t[result.error] ?? result.error)
  }

  return (
    <BottomSheet title={t.reqTitle} subtitle={worker.name} closeLabel={t.close} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Field id="req-problem" label={t.reqProblem} error={error}>
          <textarea
            id="req-problem"
            rows={3}
            maxLength={300}
            autoFocus
            value={problem}
            onChange={(e) => {
              setProblem(e.target.value)
              setError(null)
            }}
            placeholder={t.reqProblemPlaceholder}
            aria-invalid={Boolean(error)}
            className={`${inputClass} h-auto py-3`}
          />
        </Field>
        <p className="mb-2 mt-4 text-[13px] text-inksoft">{t.reqWhen}</p>
        <Choice options={WHEN} labels={WHEN_KEY} value={when} onChange={setWhen} t={t} />
        <p className="mb-2 mt-4 text-[13px] text-inksoft">{t.reqSlot}</p>
        <Choice options={SLOTS} labels={SLOT_KEY} value={slot} onChange={setSlot} t={t} />
        <div className="mt-4">
          <FileField lang={lang} kind="photo" label={t.reqPhoto} value={photo} onChange={setPhoto} />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="press app-on-amber mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-amber text-[15px] font-semibold text-ink disabled:opacity-60"
        >
          {busy ? t.saving : t.reqSubmit}
        </button>
      </form>
    </BottomSheet>
  )
}
