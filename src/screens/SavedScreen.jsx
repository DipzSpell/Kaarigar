import { categories, societies } from '../data.js'
import { strings } from '../strings.js'
import WorkerCard from '../components/WorkerCard.jsx'
import { Icon, Link } from '../components/ui.jsx'

export function TabHeader({ title }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur md:static md:border-0 md:bg-transparent md:backdrop-blur-none">
      <div className="mx-auto flex h-14 max-w-6xl items-center px-4 md:h-auto md:px-8 md:pb-2 md:pt-8">
        <h1 className="text-[20px] font-semibold text-ink md:text-[28px]">{title}</h1>
      </div>
    </header>
  )
}

export default function SavedScreen({ lang, workers, favourites, topIds, onFavouriteToggle, onWhatsAppClick }) {
  const t = strings[lang]
  const saved = favourites.map((id) => workers.find((w) => w.id === id)).filter(Boolean)

  return (
    <>
      <TabHeader title={`♥ ${t.myKaarigar}`} />
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-4 md:px-8">
        {saved.length === 0 ? (
          <div className="mx-auto mt-10 max-w-sm text-center">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-ambertint text-danger">
              <Icon.Heart className="h-9 w-9" />
            </span>
            <p className="mt-4 text-[18px] font-semibold text-ink">{t.savedEmpty}</p>
            <p className="mt-1.5 text-[14px] text-inksoft">{t.savedEmptySub}</p>
            <Link
              to="/"
              className="press app-on-amber mt-6 inline-flex h-12 items-center rounded-xl bg-amber px-6 text-[15px] font-semibold text-ink"
            >
              {t.browseServices}
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {saved.map((worker) => (
              <WorkerCard
                key={worker.id}
                worker={worker}
                society={societies.find((s) => s.id === worker.societyId)}
                category={categories.find((c) => c.id === worker.categoryId)}
                lang={lang}
                showCategory
                topPick={topIds.has(worker.id)}
                favourite
                onFavouriteToggle={onFavouriteToggle}
                onWhatsAppClick={onWhatsAppClick}
              />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
