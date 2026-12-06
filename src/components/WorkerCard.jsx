import { strings, timeAgo, whatsappMessage } from '../strings.js'

function initials(name) {
  const parts = name.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toUpperCase()
}

export default function WorkerCard({
  worker,
  society,
  category,
  flash,
  lang,
  topPick = false,
  enter = false,
  enterDelay = 0,
  onVouchClick,
  onWhatsAppClick,
}) {
  const t = strings[lang]
  const shown = worker.vouchedBy.slice(0, 3)
  const remaining = worker.vouchCount - shown.length
  const moreSuffix =
    remaining > 0 ? ` ${t.morePrefix} ${remaining} ${t.moreSuffix}` : ''

  const waHref =
    'https://wa.me/91' +
    worker.phone +
    '?text=' +
    encodeURIComponent(whatsappMessage({ worker, society, category }))

  return (
    <article
      style={enter ? { animationDelay: `${enterDelay}ms` } : undefined}
      className={`rounded-card border bg-card p-4 ${
        topPick ? 'border-amber/60' : 'border-line'
      } ${enter ? 'enter' : ''}`}
    >
      <div className="flex items-start gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ambertint text-[15px] font-semibold text-amberdeep"
          aria-hidden="true"
        >
          {initials(worker.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="min-w-0 break-words text-[19px] font-semibold leading-tight text-ink">
              {worker.name}
            </h3>
            {topPick && (
              <span className="app-on-amber rounded-full bg-amber px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink">
                ★ {t.topPick}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[13px] text-inksoft">
            {worker.yearsActive > 0 && (
              <>
                {worker.yearsActive} {t.years}
                {worker.note ? ' · ' : ''}
              </>
            )}
            {worker.note}
          </p>
        </div>
      </div>

      <div
        className={`my-3.5 w-full rounded-[12px] bg-ambertint p-3.5 ${
          flash ? 'vouch-flash-block' : ''
        }`}
      >
        <div className="flex items-baseline gap-2">
          <span
            className={`inline-block text-[34px] font-semibold leading-none text-amberdeep ${
              flash ? 'vouch-flash-numeral' : ''
            }`}
          >
            {worker.vouchCount}
          </span>
          <span className="text-[15px] text-amberdeep">{t.neighbours}</span>
        </div>
        <p className="mt-2 break-words text-[13px] text-amberdeep/80">
          {shown.length > 0 && (
            <>
              <span className={flash ? 'vouch-flash-flat' : undefined}>
                {shown[0]}
              </span>
              {shown.length > 1 ? ', ' : ''}
              {shown.slice(1).join(', ')}
              {moreSuffix}
            </>
          )}
        </p>
      </div>

      <p className="text-[13px] text-inksoft">
        {t.lastCall}: {timeAgo(worker.lastCalledDays, lang)}
      </p>

      <div className="mt-3.5 flex flex-col gap-2">
        <div className="flex gap-2">
          <a
            href={'tel:+91' + worker.phone}
            className="press app-on-amber flex h-12 flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-amber text-[15px] font-semibold text-ink active:bg-amberdeep"
          >
            <span aria-hidden="true">📞</span> {t.call}
          </a>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onWhatsAppClick(worker)}
            className="press app-on-whatsapp flex h-12 flex-1 items-center justify-center rounded-[12px] bg-whatsapp text-[15px] font-semibold text-card"
          >
            {t.whatsapp}
          </a>
        </div>
        <button
          type="button"
          onClick={() => onVouchClick(worker)}
          className="press flex h-12 w-full items-center justify-center rounded-[12px] border border-line bg-card text-[15px] font-semibold text-ink active:bg-paper"
        >
          👍 {t.vouch}
        </button>
      </div>
    </article>
  )
}
