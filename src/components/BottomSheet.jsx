import { useEffect, useId } from 'react'

// Shared bottom sheet: dim backdrop, slides up, closes on backdrop tap or
// Escape. Mobile: slides up from the bottom. Desktop: centred dialog.
export default function BottomSheet({ title, subtitle, closeLabel, onClose, children }) {
  const titleId = useId()

  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div
      className="sheet-backdrop fixed inset-0 z-50 flex items-end md:items-center md:justify-center md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="animate-vouch-slide-up max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-card p-5 md:max-w-md md:rounded-3xl md:p-6 md:shadow-lift"
        style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line md:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-[20px] font-semibold text-ink">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-[15px] text-inksoft">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="press -mr-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[20px] text-inksoft hover:bg-paper"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ id, label, error, children }) {
  return (
    <div className="mt-4">
      <label htmlFor={id} className="mb-1.5 block text-[13px] text-inksoft">
        {label}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 text-[13px] text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export const inputClass =
  'h-12 w-full rounded-card border border-line bg-card px-3.5 text-[15px] text-ink placeholder:text-inksoft/70 focus:border-amber focus:outline-none focus:ring-2 focus:ring-amber/30'
