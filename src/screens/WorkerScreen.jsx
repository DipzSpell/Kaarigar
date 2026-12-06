import { categories, societies } from '../data.js'
import { categoryLabel, strings, timeAgo, whatsappMessage } from '../strings.js'
import { whatsappShareUrl } from '../share.js'
import { REPORT_REASONS } from '../components/ReportModal.jsx'
import { RateCardView } from '../components/RateCard.jsx'
import { WorkPhotosGallery } from '../components/WorkPhotos.jsx'
import { Avatar, Icon, IconButton, Link, Pill, ScreenHeader } from '../components/ui.jsx'

function Stat({ value, label, flash }) {
  return (
    <div className="rounded-2xl bg-paper p-3 text-center">
      <p className={`inline-block text-[22px] font-semibold leading-none text-ink md:text-[26px] ${flash ? 'vouch-flash-numeral' : ''}`}>
        {value}
      </p>
      <p className="mt-1.5 text-[12px] text-inksoft">{label}</p>
    </div>
  )
}

function Actions({ t, worker, waHref, onVouchClick, onWhatsAppClick, vertical = false }) {
  const call = (
    <a
      href={'tel:+91' + worker.phone}
      data-worker-id={worker.id}
      className="press app-on-amber flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-amber px-2 text-[14px] font-semibold text-ink md:text-[15px]"
    >
      <Icon.Phone className="h-5 w-5 shrink-0" /> {t.call}
    </a>
  )
  const whatsapp = (
    <a
      href={waHref}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => onWhatsAppClick(worker)}
      data-worker-id={worker.id}
      aria-label={t.whatsapp}
      className={`press flex h-12 items-center justify-center gap-2 rounded-xl bg-whatsapp text-[15px] font-semibold text-white ${
        vertical ? 'flex-1' : 'w-12 shrink-0'
      }`}
    >
      <Icon.Chat className="h-5 w-5" />
      {vertical && t.whatsapp}
    </a>
  )
  const vouch = (
    <button
      type="button"
      onClick={() => onVouchClick(worker)}
      className="press flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-line bg-card px-2 text-[14px] font-semibold text-ink hover:bg-paper md:text-[15px]"
    >
      <Icon.ThumbsUp className="h-5 w-5 shrink-0" /> {t.vouch}
    </button>
  )

  if (vertical) {
    return (
      <div className="flex flex-col gap-2.5">
        {call}
        {whatsapp}
        {vouch}
      </div>
    )
  }
  return (
    <div className="flex gap-2">
      {vouch}
      {whatsapp}
      {call}
    </div>
  )
}

export default function WorkerScreen({
  worker,
  lang,
  flash,
  favourite,
  topPick,
  onFavouriteToggle,
  onVouchClick,
  onReportClick,
  onRequestClick,
  onWhatsAppClick,
}) {
  const t = strings[lang]

  if (!worker) {
    return (
      <>
        <ScreenHeader title={t.title} backLabel={t.back} />
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <p className="text-[17px] font-semibold text-ink">{t.searchEmpty}</p>
          <Link to="/" className="mt-4 inline-block font-semibold text-amberdeep">
            ← {t.navHome}
          </Link>
        </div>
      </>
    )
  }

  const category = categories.find((c) => c.id === worker.categoryId)
  const society = societies.find((s) => s.id === worker.societyId)
  const reports = worker.reports ?? []
  const reviews = worker.reviews ?? []
  const flats = worker.vouchedBy.slice(0, 12)
  const hiddenFlats = worker.vouchCount - flats.length
  const topReason = reports.length
    ? REPORT_REASONS.map((r) => ({ ...r, n: reports.filter((x) => x.reason === r.id).length }))
        .sort((a, b) => b.n - a.n)[0]
    : null

  const waHref =
    'https://wa.me/91' +
    worker.phone +
    '?text=' +
    encodeURIComponent(whatsappMessage({ worker, society, category }))
  const profileShare = whatsappShareUrl(
    `${t.shareProfileText}: *${worker.name}* (${category.icon} ${categoryLabel(category, lang)}) — ${worker.phone}\n${worker.vouchCount} ${t.neighbours} · ${society.name}\n${window.location.href}`,
  )

  return (
    <>
      <ScreenHeader
        title={worker.name}
        subtitle={`${category.icon} ${categoryLabel(category, lang)} · ${society.name}`}
        backLabel={t.back}
        fallback={`/c/${worker.categoryId}`}
        right={
          <>
            <a
              href={profileShare}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.shareProfile}
              title={t.shareProfile}
              className="press flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-paper"
            >
              <Icon.Share className="h-5 w-5" />
            </a>
            <IconButton
              label={favourite ? t.unsave : t.save}
              active={favourite}
              onClick={() => onFavouriteToggle(worker.id)}
              className={favourite ? 'text-danger' : 'text-ink'}
            >
              <Icon.Heart filled={favourite} className="h-5 w-5" />
            </IconButton>
          </>
        }
      />

      <div className="mx-auto max-w-6xl px-4 pb-32 pt-4 md:grid md:grid-cols-[1fr_340px] md:items-start md:gap-8 md:px-8 md:pb-12">
        <div className="flex flex-col gap-4">
          {/* Profile card */}
          <section className="rounded-2xl border border-line bg-card p-5 shadow-card">
            <div className="flex items-center gap-4">
              <Avatar name={worker.name} size={76} photoId={worker.photoId} />
              <div className="min-w-0">
                <h2 className="text-[22px] font-semibold leading-tight text-ink md:text-[26px]">
                  {worker.name}
                </h2>
                <p className="mt-0.5 text-[14px] text-inksoft">
                  {category.icon} {categoryLabel(category, lang)}
                </p>
                {worker.extraCategoryIds?.length > 0 && (
                  <p className="mt-0.5 text-[13px] text-inksoft">
                    {t.alsoDoes}:{' '}
                    {worker.extraCategoryIds
                      .map((id) => categories.find((c) => c.id === id))
                      .filter(Boolean)
                      .map((c) => `${c.icon} ${categoryLabel(c, lang)}`)
                      .join(', ')}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {worker.verified && (
                    <Pill tone="green">
                      <Icon.Shield className="h-3.5 w-3.5" /> {t.verified}
                    </Pill>
                  )}
                  {topPick && <Pill tone="amber">★ {t.topPick}</Pill>}
                  {worker.availableToday !== undefined && (
                    <Pill tone={worker.availableToday ? 'green' : 'muted'}>
                      {worker.availableToday ? t.availableToday : t.busyToday}
                    </Pill>
                  )}
                </div>
              </div>
            </div>
            {worker.verified && (
              <p className="mt-3 text-[12px] text-inksoft">✔ {t.verifiedHint}</p>
            )}
            {worker.note && (
              <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-[15px] text-ink">“{worker.note}”</p>
            )}

            <div className="mt-4 grid grid-cols-3 gap-2">
              <Stat value={worker.vouchCount} label={t.neighboursShort} flash={flash} />
              <Stat value={worker.yearsActive > 0 ? `${worker.yearsActive}` : '—'} label={`${t.experience} (${t.yearsShort})`} />
              <Stat value={worker.visitCharge ? `₹${worker.visitCharge.toLocaleString('en-IN')}` : '—'} label={t.visitCharge} />
            </div>

            <p className="mt-3 text-[13px] text-inksoft">
              {t.lastCall}: {timeAgo(worker.lastCalledDays, lang)}
            </p>

            {topReason && (
              <p className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-[13px] text-danger" role="note">
                ⚠ {reports.length} {reports.length === 1 ? t.reportsWord : t.reportsWordPlural}: {t[topReason.key]}
              </p>
            )}
          </section>

          {worker.applicationId && (
            <button
              type="button"
              onClick={() => onRequestClick(worker)}
              className="press flex h-12 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber bg-card text-[15px] font-semibold text-amberdeep hover:bg-ambertint/40"
            >
              {t.reqSend}
            </button>
          )}

          <RateCardView lang={lang} rates={worker.rates} />
          <WorkPhotosGallery lang={lang} photos={worker.photos} />

          {/* Called by */}
          <section className={`rounded-2xl border border-line bg-card p-5 shadow-card ${flash ? 'vouch-flash-block' : ''}`}>
            <h3 className="text-[16px] font-semibold text-ink">
              {t.calledByTitle} <span className="text-amberdeep">({worker.vouchCount})</span>
            </h3>
            <ul className="mt-3 flex flex-wrap gap-2" role="list">
              {flats.map((flat, index) => {
                const confirmed = worker.verifiedFlats?.includes(flat)
                return (
                  <li
                    key={`${flat}-${index}`}
                    className={`rounded-lg px-2.5 py-1 text-[13px] font-semibold ${
                      confirmed ? 'bg-verified/15 text-verified' : 'bg-ambertint text-amberdeep'
                    } ${flash && index === 0 ? 'vouch-flash-flat' : ''}`}
                  >
                    {confirmed && '✓ '}
                    {flat}
                  </li>
                )
              })}
              {hiddenFlats > 0 && (
                <li className="rounded-lg bg-paper px-2.5 py-1 text-[13px] text-inksoft">
                  +{hiddenFlats} {t.moreSuffix}
                </li>
              )}
            </ul>
            {worker.verifiedFlats?.length > 0 && (
              <p className="mt-3 text-[12px] text-inksoft">{t.verifiedFlatLegend}</p>
            )}
          </section>

          {/* Reviews */}
          <section className="rounded-2xl border border-line bg-card p-5 shadow-card">
            <h3 className="text-[16px] font-semibold text-ink">{t.reviewsTitle}</h3>
            {reviews.length === 0 ? (
              <p className="mt-2 text-[14px] text-inksoft">{t.noReviews}</p>
            ) : (
              <ul className="mt-3 divide-y divide-line" role="list">
                {reviews.map((review, index) => (
                  <li key={`${review.flat}-${index}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper text-[11px] font-semibold text-inksoft">
                      {review.flat.slice(0, 5)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] leading-snug text-ink">{review.text}</p>
                      <p className="mt-0.5 text-[12px] text-inksoft">
                        {review.flat} · {timeAgo(review.daysAgo, lang)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <button
            type="button"
            onClick={() => onReportClick(worker)}
            className="press mx-auto flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] text-inksoft hover:text-danger"
          >
            <Icon.Flag className="h-4 w-4" /> {t.reportTitle}
          </button>
        </div>

        {/* Desktop: sticky action card */}
        <aside className="sticky top-24 hidden rounded-2xl border border-line bg-card p-5 shadow-card md:block">
          <p className="text-[14px] text-inksoft">{t.visitCharge}</p>
          <p className="text-[28px] font-semibold text-ink">
            {worker.visitCharge ? `~₹${worker.visitCharge.toLocaleString('en-IN')}` : '—'}
          </p>
          <p className="mb-4 mt-1 flex items-center gap-1.5 text-[14px] font-semibold text-amberdeep">
            <Icon.ThumbsUp className="h-4 w-4" /> {worker.vouchCount} {t.neighbours}
          </p>
          <Actions
            t={t}
            worker={worker}
            waHref={waHref}
            onVouchClick={onVouchClick}
            onWhatsAppClick={onWhatsAppClick}
            vertical
          />
        </aside>
      </div>

      {/* Mobile: fixed bottom action bar (replaces the tab bar here) */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 px-4 pt-3 backdrop-blur md:hidden"
        style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}
      >
        <Actions
          t={t}
          worker={worker}
          waHref={waHref}
          onVouchClick={onVouchClick}
          onWhatsAppClick={onWhatsAppClick}
        />
      </div>
    </>
  )
}
