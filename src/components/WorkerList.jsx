import { useEffect, useState } from 'react'
import { categories, societies } from '../data.js'
import WorkerCard from './WorkerCard.jsx'
import { categoryLabel, strings } from '../strings.js'

const SORTS = ['top', 'recent']

export default function WorkerList({
  categoryId,
  societyId,
  workers,
  flashWorkerId,
  lang,
  onBack,
  onVouchClick,
  onWhatsAppClick,
  onAddClick,
}) {
  const t = strings[lang]
  const category = categories.find((item) => item.id === categoryId)
  const society = societies.find((item) => item.id === societyId)
  const [sort, setSort] = useState('top')
  // Runs once per open of this list. WorkerList unmounts when you go back,
  // so reopening a category is a fresh mount and replays the entrance.
  const [entering, setEntering] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setEntering(false), 600)
    return () => clearTimeout(timer)
  }, [])

  const list = workers.filter(
    (worker) =>
      worker.categoryId === categoryId && worker.societyId === societyId,
  )

  // The top pick is the most-vouched worker, whatever the current sort.
  const topId =
    list.length > 1
      ? list.reduce((best, w) => (w.vouchCount > best.vouchCount ? w : best))
          .id
      : null

  const sorted = [...list].sort((a, b) =>
    sort === 'recent'
      ? a.lastCalledDays - b.lastCalledDays || b.vouchCount - a.vouchCount
      : b.vouchCount - a.vouchCount || a.lastCalledDays - b.lastCalledDays,
  )

  const addButton = (
    <button
      type="button"
      onClick={onAddClick}
      className="press mt-4 flex h-12 w-full items-center justify-center rounded-[12px] border border-dashed border-amber bg-card text-[15px] font-semibold text-amberdeep active:bg-paper"
    >
      {t.addWorker}
    </button>
  )

  return (
    <div className="mx-auto max-w-[480px] px-5 pb-10 pt-4">
      <button
        type="button"
        onClick={onBack}
        className="press -ml-2 flex h-11 items-center rounded-full px-2 text-[15px] text-inksoft active:text-ink"
      >
        ← {t.back}
      </button>

      <div className="mt-1 flex items-center gap-3">
        <span className="text-[34px] leading-none" aria-hidden="true">
          {category.icon}
        </span>
        <div className="min-w-0">
          <h1 className="text-[26px] font-semibold leading-tight text-ink">
            {categoryLabel(category, lang)}
          </h1>
          <p className="text-[13px] text-inksoft">
            {society.name} · {society.area}
          </p>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="mt-6 rounded-card border border-dashed border-line bg-card p-8 text-center">
          <p className="text-[15px] text-ink">{t.empty}</p>
          <p className="mt-2 text-[13px] text-inksoft">{t.emptySub}</p>
          {addButton}
        </div>
      ) : (
        <>
          {list.length > 1 && (
            <div
              className="mt-5 inline-flex rounded-full border border-line bg-card p-1"
              role="group"
            >
              {SORTS.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={sort === id}
                  onClick={() => setSort(id)}
                  className={`press h-9 rounded-full px-3.5 text-[13px] ${
                    sort === id
                      ? 'app-on-amber bg-amber font-semibold text-ink'
                      : 'text-inksoft'
                  }`}
                >
                  {id === 'top' ? t.sortTop : t.sortRecent}
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 flex flex-col gap-3">
            {sorted.map((worker, index) => (
              <WorkerCard
                key={worker.id}
                worker={worker}
                society={society}
                category={category}
                flash={worker.id === flashWorkerId}
                lang={lang}
                topPick={worker.id === topId}
                enter={entering}
                enterDelay={index * 50}
                onVouchClick={onVouchClick}
                onWhatsAppClick={onWhatsAppClick}
              />
            ))}
          </div>
          {addButton}
        </>
      )}
    </div>
  )
}
