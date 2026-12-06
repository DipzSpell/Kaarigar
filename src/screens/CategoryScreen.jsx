import { useEffect, useState } from 'react'
import { categories, doesTrade } from '../data.js'
import { categoryLabel, strings } from '../strings.js'
import { shareText, whatsappShareUrl } from '../share.js'
import WorkerCard from '../components/WorkerCard.jsx'
import { Icon, ScreenHeader } from '../components/ui.jsx'

const SORTS = ['top', 'recent']

export default function CategoryScreen({
  categoryId,
  society,
  workers,
  favourites,
  topIds,
  lang,
  onAddClick,
  onFavouriteToggle,
  onWhatsAppClick,
}) {
  const t = strings[lang]
  const category = categories.find((c) => c.id === categoryId) ?? categories[0]
  const [sort, setSort] = useState('top')
  const [freeOnly, setFreeOnly] = useState(false)
  const [entering, setEntering] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setEntering(false), 600)
    return () => clearTimeout(timer)
  }, [])

  const all = workers.filter((w) => doesTrade(w, category.id) && w.societyId === society.id)
  const list = all
    .filter((w) => !freeOnly || w.availableToday)
    .sort((a, b) =>
      sort === 'recent'
        ? a.lastCalledDays - b.lastCalledDays || b.vouchCount - a.vouchCount
        : b.vouchCount - a.vouchCount || a.lastCalledDays - b.lastCalledDays,
    )

  return (
    <>
      <ScreenHeader
        title={`${category.icon} ${categoryLabel(category, lang)}`}
        subtitle={`${society.name} · ${list.length} ${t.kaarigarIn}`}
        backLabel={t.back}
        right={
          list.length > 0 && (
            <a
              href={whatsappShareUrl(shareText({ workers, society, categoryId: category.id, lang }))}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.shareList}
              title={t.shareList}
              className="press flex h-10 items-center gap-1.5 rounded-full px-2.5 text-[14px] font-semibold text-ink hover:bg-paper md:border md:border-line md:bg-card md:px-4"
            >
              <Icon.Share className="h-5 w-5" />
              <span className="hidden md:inline">{t.shareList}</span>
            </a>
          )
        }
      />

      <div className="mx-auto max-w-6xl px-4 pb-10 md:px-8">
        {all.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-2" role="group">
            {SORTS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={sort === id}
                onClick={() => setSort(id)}
                className={`press h-9 rounded-full border px-4 text-[13px] font-semibold ${
                  sort === id
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-card text-inksoft hover:text-ink'
                }`}
              >
                {id === 'top' ? t.sortTop : t.sortRecent}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={freeOnly}
              onClick={() => setFreeOnly((v) => !v)}
              className={`press h-9 rounded-full border px-4 text-[13px] font-semibold ${
                freeOnly ? 'border-verified bg-verified/15 text-verified' : 'border-line bg-card text-inksoft hover:text-ink'
              }`}
            >
              🟢 {t.onlyFreeToday}
            </button>
          </div>
        )}

        {all.length > 0 && list.length === 0 && (
          <p className="mt-4 rounded-2xl border border-amber/50 bg-ambertint/60 p-4 text-[14px] text-amberdeep">{t.nowNone}</p>
        )}

        {all.length === 0 ? (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-dashed border-line bg-card p-8 text-center">
            <p className="text-[44px]" aria-hidden="true">{category.icon}</p>
            <p className="mt-2 text-[17px] font-semibold text-ink">{t.empty}</p>
            <p className="mt-1.5 text-[14px] text-inksoft">{t.emptySub}</p>
            <button
              type="button"
              onClick={onAddClick}
              className="press app-on-amber mt-5 inline-flex h-12 items-center gap-2 rounded-xl bg-amber px-5 text-[15px] font-semibold text-ink"
            >
              <Icon.Plus className="h-5 w-5" /> {t.recommendTitle}
            </button>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {list.map((worker, index) => (
              <WorkerCard
                key={worker.id}
                worker={worker}
                society={society}
                category={category}
                lang={lang}
                topPick={topIds.has(worker.id)}
                favourite={favourites.includes(worker.id)}
                enter={entering}
                enterDelay={index * 50}
                onFavouriteToggle={onFavouriteToggle}
                onWhatsAppClick={onWhatsAppClick}
              />
            ))}
            <button
              type="button"
              onClick={onAddClick}
              className="press flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber/60 bg-card p-5 text-amberdeep hover:bg-ambertint/40"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ambertint">
                <Icon.Plus className="h-6 w-6" />
              </span>
              <span className="text-[15px] font-semibold">{t.recommendTitle}</span>
              <span className="text-[13px] text-inksoft">{t.recommendSub}</span>
            </button>
          </div>
        )}
      </div>
    </>
  )
}
