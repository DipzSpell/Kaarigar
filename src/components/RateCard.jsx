import { strings } from '../strings.js'
import { inputClass } from './BottomSheet.jsx'

export const MAX_RATES = 8
export const blankRate = () => ({ name: '', price: '' })
const isBlank = (r) => !String(r.name).trim() && String(r.price).trim() === ''

// Rows with both fields filled in, prices as numbers.
export function cleanRates(rates = []) {
  return rates
    .filter((r) => !isBlank(r))
    .map((r) => ({ name: String(r.name).trim().slice(0, 40), price: Math.round(Number(r.price)) }))
}

export function ratesError(rates = []) {
  return rates.some((r) => {
    if (isBlank(r)) return false
    const price = Number(r.price)
    return !String(r.name).trim() || !(price >= 1 && price <= 100000)
  })
}

// Editable list of "service — ₹price" rows.
export function RateCardEditor({ lang, rates, onChange, error }) {
  const t = strings[lang]
  const rows = rates.length ? rates : [blankRate()]
  const setRow = (i, key, value) => onChange(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)))

  return (
    <fieldset className="mt-4">
      <legend className="text-[13px] text-inksoft">
        {t.rateCard} · <span className="text-inksoft/80">{t.rateCardHint}</span>
      </legend>
      <div className="mt-2 flex flex-col gap-2">
        {rows.map((r, i) => (
          <div key={i} className="flex gap-2">
            <label className="sr-only" htmlFor={`rate-${i}-name`}>{t.rateService}</label>
            <input
              id={`rate-${i}-name`}
              value={r.name}
              maxLength={40}
              onChange={(e) => setRow(i, 'name', e.target.value)}
              placeholder={t.rateService}
              aria-invalid={Boolean(error)}
              className={`${inputClass} min-w-0 flex-1`}
            />
            <label className="sr-only" htmlFor={`rate-${i}-price`}>{t.ratePrice}</label>
            <input
              id={`rate-${i}-price`}
              type="number"
              inputMode="numeric"
              min="1"
              value={r.price}
              onChange={(e) => setRow(i, 'price', e.target.value)}
              placeholder="₹"
              className={`${inputClass} w-28 shrink-0`}
            />
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => onChange(rows.filter((_, j) => j !== i))}
                aria-label={t.remove}
                className="press flex h-12 w-10 shrink-0 items-center justify-center rounded-xl text-[20px] text-inksoft hover:text-danger"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>
      {error && (
        <p className="mt-1.5 text-[13px] text-danger" role="alert">
          {error}
        </p>
      )}
      {rows.length < MAX_RATES && (
        <button
          type="button"
          onClick={() => onChange([...rows, blankRate()])}
          className="press mt-2 text-[14px] font-semibold text-amberdeep"
        >
          {t.rateAdd}
        </button>
      )}
    </fieldset>
  )
}

// Read-only rate card on a profile.
export function RateCardView({ lang, rates }) {
  const t = strings[lang]
  if (!rates?.length) return null
  return (
    <section className="rounded-2xl border border-line bg-card p-5 shadow-card">
      <h3 className="text-[16px] font-semibold text-ink">{t.rateCard}</h3>
      <ul className="mt-3 divide-y divide-line" role="list">
        {rates.map((r) => (
          <li key={r.name} className="flex items-center justify-between gap-3 py-2.5">
            <span className="text-[15px] text-ink">{r.name}</span>
            <span className="shrink-0 text-[15px] font-semibold text-ink">₹{Number(r.price).toLocaleString('en-IN')}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] text-inksoft">{t.rateNote}</p>
    </section>
  )
}
