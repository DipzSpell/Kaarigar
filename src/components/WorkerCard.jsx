import { categoryLabel, strings, whatsappMessage } from '../strings.js'
import { Avatar, Icon, Link, Pill } from './ui.jsx'

// List card: tap anywhere to open the profile; Call / WhatsApp right here.
export default function WorkerCard({
  worker,
  society,
  category,
  lang,
  topPick = false,
  favourite = false,
  showCategory = false,
  enter = false,
  enterDelay = 0,
  onFavouriteToggle,
  onWhatsAppClick,
}) {
  const t = strings[lang]
  const reports = worker.reports?.length ?? 0
  const waHref =
    'https://wa.me/91' +
    worker.phone +
    '?text=' +
    encodeURIComponent(whatsappMessage({ worker, society, category }))

  return (
    <article
      style={enter ? { animationDelay: `${enterDelay}ms` } : undefined}
      className={`relative flex flex-col rounded-2xl border bg-card p-4 shadow-card transition-shadow hover:shadow-lift ${
        topPick ? 'border-amber/70' : 'border-line'
      } ${enter ? 'enter' : ''}`}
    >
      <Link
        to={`/w/${worker.id}`}
        className="flex flex-1 gap-3.5 rounded-xl pr-9 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber"
        aria-label={`${worker.name} — ${t.viewProfile}`}
      >
        <Avatar name={worker.name} size={56} photoId={worker.photoId} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-[17px] font-semibold leading-tight text-ink">
              {worker.name}
            </h3>
            {worker.verified && (
              <Icon.Shield className="h-4 w-4 shrink-0 text-verified" title={t.verified} />
            )}
          </div>
          <p className="mt-0.5 truncate text-[13px] text-inksoft">
            {showCategory ? `${category.icon} ${categoryLabel(category, lang)}` : worker.note || '—'}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
            <span className="inline-flex items-center gap-1 font-semibold text-amberdeep">
              <Icon.ThumbsUp className="h-4 w-4" />
              {worker.vouchCount} {t.neighboursShort}
            </span>
            {worker.yearsActive > 0 && (
              <span className="text-inksoft">
                {worker.yearsActive} {t.yearsShort}
              </span>
            )}
            {worker.visitCharge > 0 && (
              <span className="text-inksoft">₹{worker.visitCharge.toLocaleString('en-IN')}</span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {topPick && <Pill tone="amber">★ {t.topPick}</Pill>}
            {worker.availableToday !== undefined && (
              <Pill tone={worker.availableToday ? 'green' : 'muted'}>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    worker.availableToday ? 'bg-verified' : 'bg-inksoft'
                  }`}
                />
                {worker.availableToday ? t.availableToday : t.busyToday}
              </Pill>
            )}
            {reports > 0 && <Pill tone="danger">⚠ {reports} {t.reportsWord}</Pill>}
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={() => onFavouriteToggle(worker.id)}
        aria-pressed={favourite}
        aria-label={favourite ? t.unsave : t.save}
        title={favourite ? t.unsave : t.save}
        className={`press absolute right-2.5 top-2.5 flex h-10 w-10 items-center justify-center rounded-full hover:bg-paper ${
          favourite ? 'text-danger' : 'text-inksoft'
        }`}
      >
        <Icon.Heart filled={favourite} className="h-5 w-5" />
      </button>

      <div className="mt-3.5 grid grid-cols-2 gap-2">
        <a
          href={'tel:+91' + worker.phone}
          data-worker-id={worker.id}
          className="press app-on-amber flex h-11 items-center justify-center gap-2 rounded-xl bg-amber text-[14px] font-semibold text-ink"
        >
          <Icon.Phone className="h-4 w-4" /> {t.call}
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onWhatsAppClick(worker)}
          data-worker-id={worker.id}
          className="press flex h-11 items-center justify-center gap-2 rounded-xl bg-whatsapp text-[14px] font-semibold text-white"
        >
          <Icon.Chat className="h-4 w-4" /> {t.whatsapp}
        </a>
      </div>
    </article>
  )
}
