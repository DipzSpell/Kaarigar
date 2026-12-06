import { useEffect, useState } from 'react'
import { strings } from '../strings.js'
import BottomSheet, { Field, inputClass } from './BottomSheet.jsx'

export const REPORT_REASONS = [
  { id: 'wrong-number', key: 'reportWrongNumber' },
  { id: 'bad', key: 'reportBad' },
  { id: 'stopped', key: 'reportStopped' },
]

export default function ReportModal({ worker, lang, fixedFlat, onClose, onConfirm }) {
  const t = strings[lang]
  const [reason, setReason] = useState(null)
  const [flat, setFlat] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    setReason(null)
    setFlat(fixedFlat ?? '')
    setErrors({})
  }, [worker, fixedFlat])

  if (!worker) return null

  function handleSubmit(event) {
    event.preventDefault()
    const trimmed = flat.trim()
    const next = {
      reason: reason ? null : t.reportPick,
      flat: trimmed ? null : t.flatError,
    }
    setErrors(next)
    if (next.reason || next.flat) return
    const result = onConfirm(worker, trimmed, reason)
    if (result) setErrors({ flat: t[result] })
  }

  return (
    <BottomSheet
      title={t.reportTitle}
      subtitle={worker.name}
      closeLabel={t.close}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="mt-4">
          <legend className="sr-only">{t.reportPick}</legend>
          <div className="flex flex-col gap-2">
            {REPORT_REASONS.map((option) => (
              <label
                key={option.id}
                className={`flex h-12 cursor-pointer items-center gap-3 rounded-card border px-3.5 text-[15px] ${
                  reason === option.id
                    ? 'border-amber bg-ambertint text-ink'
                    : 'border-line bg-card text-ink'
                }`}
              >
                <input
                  type="radio"
                  name="reason"
                  value={option.id}
                  checked={reason === option.id}
                  onChange={() => {
                    setReason(option.id)
                    setErrors((e) => ({ ...e, reason: null }))
                  }}
                  className="h-4 w-4 accent-[rgb(var(--amber))]"
                />
                {t[option.key]}
              </label>
            ))}
          </div>
          {errors.reason && (
            <p className="mt-1.5 text-[13px] text-danger" role="alert">
              {errors.reason}
            </p>
          )}
        </fieldset>

        {fixedFlat ? (
          <div className="mt-4">
            <p className="mb-1.5 text-[13px] text-inksoft">{t.flatLabel}</p>
            <div className="flex h-12 items-center justify-between rounded-[14px] bg-paper px-3.5">
              <span className="text-[16px] font-semibold text-ink">{fixedFlat}</span>
              <span className="text-[12px] text-verified">✓ {t.flatFromAccount}</span>
            </div>
            {errors.flat && (
              <p className="mt-1.5 text-[13px] text-danger" role="alert">
                {errors.flat}
              </p>
            )}
          </div>
        ) : (
          <Field id="report-flat" label={t.flatLabel} error={errors.flat}>
            <input
              id="report-flat"
              autoComplete="off"
              value={flat}
              onChange={(event) => {
                setFlat(event.target.value)
                setErrors((e) => ({ ...e, flat: null }))
              }}
              placeholder={t.flatPlaceholder}
              aria-invalid={Boolean(errors.flat)}
              className={inputClass}
            />
          </Field>
        )}

        <button
          type="submit"
          className="press mt-5 flex h-12 w-full items-center justify-center rounded-[12px] bg-ink text-[15px] font-semibold text-paper"
        >
          {t.reportSend}
        </button>
      </form>
      <button
        type="button"
        onClick={onClose}
        className="press mt-1 flex h-12 w-full items-center justify-center text-[15px] text-inksoft active:text-ink"
      >
        {t.cancel}
      </button>
    </BottomSheet>
  )
}
