import { useEffect, useState } from 'react'
import { strings } from '../strings.js'
import BottomSheet, { Field, inputClass } from './BottomSheet.jsx'

export default function VouchModal({
  worker,
  lang = 'hinglish',
  fixedFlat,
  onClose,
  onConfirm,
}) {
  const t = strings[lang]
  const [flat, setFlat] = useState('')
  const [review, setReview] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => {
    setFlat(fixedFlat ?? '')
    setReview('')
    setError(null)
  }, [worker, fixedFlat])

  if (!worker) return null

  function handleSubmit(event) {
    event.preventDefault()
    const trimmed = flat.trim()
    if (!trimmed) {
      setError(t.flatError)
      return
    }
    // onConfirm returns an error key when the vouch is rejected.
    const result = onConfirm(worker, trimmed, review.trim())
    if (result) setError(t[result])
  }

  return (
    <BottomSheet
      title={t.modalTitle}
      subtitle={worker.name}
      closeLabel={t.close}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate>
        {fixedFlat ? (
          <div className="mt-4">
            <p className="mb-1.5 text-[13px] text-inksoft">{t.flatLabel}</p>
            <div className="flex h-12 items-center justify-between rounded-[14px] bg-paper px-3.5">
              <span className="text-[16px] font-semibold text-ink">{fixedFlat}</span>
              <span className="text-[12px] text-verified">✓ {t.flatFromAccount}</span>
            </div>
            {error && (
              <p className="mt-1.5 text-[13px] text-danger" role="alert">
                {error}
              </p>
            )}
          </div>
        ) : (
          <Field id="flat" label={t.flatLabel} error={error}>
            <input
              id="flat"
              autoFocus
              autoComplete="off"
              value={flat}
              onChange={(event) => {
                setFlat(event.target.value)
                if (error) setError(null)
              }}
              placeholder={t.flatPlaceholder}
              aria-invalid={Boolean(error)}
              className={inputClass}
            />
          </Field>
        )}

        <Field id="review" label={t.reviewLabel}>
          <input
            id="review"
            autoComplete="off"
            maxLength={120}
            value={review}
            onChange={(event) => setReview(event.target.value)}
            placeholder={t.reviewPlaceholder}
            autoFocus={Boolean(fixedFlat)}
            className={inputClass}
          />
        </Field>

        <button
          type="submit"
          className="press app-on-amber mt-5 flex h-12 w-full items-center justify-center rounded-[12px] bg-amber text-[15px] font-semibold text-ink transition-colors active:bg-amberdeep"
        >
          {t.confirm}
        </button>
      </form>

      <button
        type="button"
        onClick={onClose}
        className="press mt-1 flex h-12 w-full items-center justify-center text-[15px] text-inksoft transition-colors active:text-ink"
      >
        {t.cancel}
      </button>
    </BottomSheet>
  )
}
