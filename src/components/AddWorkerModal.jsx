import { useState } from 'react'
import { categoryLabel, strings } from '../strings.js'
import BottomSheet, { Field, inputClass } from './BottomSheet.jsx'

const EMPTY = { name: '', phone: '', note: '', years: '', flat: '' }

export default function AddWorkerModal({
  open,
  category,
  society,
  lang,
  fixedFlat,
  onClose,
  onSave,
}) {
  const t = strings[lang]
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})

  if (!open || !category || !society) return null

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: null }))
  }

  function close() {
    setForm(EMPTY)
    setErrors({})
    onClose()
  }

  function handleSubmit(event) {
    event.preventDefault()
    const name = form.name.trim()
    // Accept "+91 98200 12345" style input — keep the last 10 digits.
    const digits = form.phone.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
    const flat = fixedFlat ?? form.flat.trim()

    const nextErrors = {
      name: name ? null : t.nameError,
      phone: /^[6-9]\d{9}$/.test(digits) ? null : t.phoneError,
      flat: flat ? null : t.flatError,
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    onSave({
      name,
      phone: digits,
      note: form.note.trim(),
      yearsActive: Math.max(0, Math.min(60, parseInt(form.years, 10) || 0)),
      flat,
    })
    setForm(EMPTY)
    setErrors({})
  }

  return (
    <BottomSheet
      title={t.recommendTitle}
      subtitle={`${category.icon} ${categoryLabel(category, lang)} · ${society.name}`}
      closeLabel={t.close}
      onClose={close}
    >
      <p className="mt-1 text-[13px] text-inksoft">{t.recommendSub}</p>
      <form onSubmit={handleSubmit} noValidate>
        <Field id="w-name" label={t.nameLabel} error={errors.name}>
          <input
            id="w-name"
            autoFocus
            autoComplete="off"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            placeholder={t.namePlaceholder}
            aria-invalid={Boolean(errors.name)}
            className={inputClass}
          />
        </Field>

        <Field id="w-phone" label={t.phoneLabel} error={errors.phone}>
          <input
            id="w-phone"
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            value={form.phone}
            onChange={(event) => update('phone', event.target.value)}
            placeholder={t.phonePlaceholder}
            aria-invalid={Boolean(errors.phone)}
            className={inputClass}
          />
        </Field>

        <Field id="w-note" label={t.noteLabel}>
          <input
            id="w-note"
            autoComplete="off"
            maxLength={80}
            value={form.note}
            onChange={(event) => update('note', event.target.value)}
            placeholder={t.notePlaceholder}
            className={inputClass}
          />
        </Field>

        <div className="flex gap-3">
          <div className="flex-1">
            <Field id="w-years" label={t.yearsLabel}>
              <input
                id="w-years"
                type="number"
                inputMode="numeric"
                min="0"
                max="60"
                value={form.years}
                onChange={(event) => update('years', event.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
          {!fixedFlat && (
            <div className="flex-1">
              <Field id="w-flat" label={t.flatLabel} error={errors.flat}>
                <input
                  id="w-flat"
                  autoComplete="off"
                  value={form.flat}
                  onChange={(event) => update('flat', event.target.value)}
                  placeholder={t.flatPlaceholder}
                  aria-invalid={Boolean(errors.flat)}
                  className={inputClass}
                />
              </Field>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="press app-on-amber mt-5 flex h-12 w-full items-center justify-center rounded-[12px] bg-amber text-[15px] font-semibold text-ink active:bg-amberdeep"
        >
          {t.recommendTitle}
        </button>
      </form>
      <button
        type="button"
        onClick={close}
        className="press mt-1 flex h-12 w-full items-center justify-center text-[15px] text-inksoft active:text-ink"
      >
        {t.cancel}
      </button>
    </BottomSheet>
  )
}
