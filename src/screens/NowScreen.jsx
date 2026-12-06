import { useState } from 'react'
import { categories, doesTrade } from '../data.js'
import { categoryLabel, strings } from '../strings.js'
import WorkerCard from '../components/WorkerCard.jsx'
import { ScreenHeader } from '../components/ui.jsx'

// "Need someone now": everyone marked free today in this society, most
// vouched first, filterable by trade.
export default function NowScreen({ lang, society, workers, favourites, topIds, onFavouriteToggle, onWhatsAppClick }) {
  const t = strings[lang]
  const [trade, setTrade] = useState('all')
  const here = workers.filter((w) => w.societyId === society.id)
  const free = here.filter((w) => w.availableToday)
  const byVouch = (a, b) => b.vouchCount - a.vouchCount

  const pool = free.length ? free : here
  const list = pool.filter((w) => trade === 'all' || doesTrade(w, trade)).sort(byVouch)
  const tradesWithFree = categories.filter((c) => pool.some((w) => doesTrade(w, c.id)))

  return (
    <>
      <ScreenHeader
        title={`⚡ ${t.nowTitle}`}
        subtitle={t.nowSub.replace('{society}', society.name)}
        backLabel={t.back}
      />
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-4 md:px-8">
        {free.length === 0 && (
          <p className="mb-4 rounded-2xl border border-amber/50 bg-ambertint/60 p-4 text-[14px] text-amberdeep">{t.nowNone}</p>
        )}
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="group">
          {[{ id: 'all' }, ...tradesWithFree].map((c) => {
            const count = pool.filter((w) => c.id === 'all' || doesTrade(w, c.id)).length
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={trade === c.id}
                onClick={() => setTrade(c.id)}
                className={`press h-10 shrink-0 rounded-full border px-4 text-[14px] font-semibold ${
                  trade === c.id ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-ink'
                }`}
              >
                {c.id === 'all' ? t.allTrades : `${c.icon} ${categoryLabel(c, lang)}`} ({count})
              </button>
            )
          })}
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
          {list.map((worker) => (
            <WorkerCard
              key={worker.id}
              worker={worker}
              society={society}
              category={categories.find((c) => c.id === worker.categoryId)}
              lang={lang}
              showCategory
              topPick={topIds.has(worker.id)}
              favourite={favourites.includes(worker.id)}
              onFavouriteToggle={onFavouriteToggle}
              onWhatsAppClick={onWhatsAppClick}
            />
          ))}
        </div>
      </div>
    </>
  )
}
