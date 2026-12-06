import { useEffect, useRef, useState } from 'react'
import { categories, doesTrade } from '../data.js'
import { LANG_CODES, categoryLabel, strings } from '../strings.js'
import { aiEnabled, askKimi, matchLocal } from '../understand.js'
import { back } from '../router.js'
import WorkerCard from '../components/WorkerCard.jsx'
import { Icon, Link, Pill } from '../components/ui.jsx'

const SpeechRecognition =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : undefined

const EXAMPLES = {
  en: ['tap is leaking', 'AC not cooling', 'fan not working', 'door hinge broken', 'damp on the wall'],
  hinglish: ['nal tapak raha hai', 'AC thanda nahi kar raha', 'pankha nahi chal raha', 'darwaza toot gaya', 'deewar pe seelan'],
  marathi: ['नळ गळतोय', 'एसी थंड करत नाही', 'पंखा चालत नाही', 'दरवाजा तुटला', 'भिंतीला ओल आली'],
  hindi: ['नल टपक रहा है', 'एसी ठंडा नहीं कर रहा', 'पंखा नहीं चल रहा', 'दरवाज़ा टूट गया', 'दीवार पर सीलन'],
}

function CategoryRow({ category, count, lang, badge, reason }) {
  const t = strings[lang]
  return (
    <Link
      to={`/c/${category.id}`}
      className="press flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5 shadow-card hover:shadow-lift"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ambertint text-[24px]" aria-hidden="true">
        {category.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-semibold text-ink">{categoryLabel(category, lang)}</span>
          {badge && <Pill tone="amber">{badge}</Pill>}
        </span>
        <span className="block text-[13px] text-inksoft">
          {reason || (count ? `${count} ${t.countWord}` : t.noCount)}
        </span>
      </span>
      <Icon.ChevronRight className="h-5 w-5 shrink-0 text-inksoft" />
    </Link>
  )
}

export default function SearchScreen({
  lang,
  society,
  workers,
  favourites,
  topIds,
  onFavouriteToggle,
  onWhatsAppClick,
}) {
  const t = strings[lang]
  const [query, setQuery] = useState('')
  const [ai, setAi] = useState(null)
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    return () => recognitionRef.current?.abort()
  }, [])

  const here = workers.filter((w) => w.societyId === society.id)
  const q = query.trim().toLowerCase()
  const suggested = q.length >= 2 ? matchLocal(q).slice(0, 3) : []
  const matches = q
    ? here
        .filter((w) => w.name.toLowerCase().includes(q) || (w.note || '').toLowerCase().includes(q))
        .sort((a, b) => b.vouchCount - a.vouchCount)
    : []

  async function runAsk(text) {
    const value = text.trim()
    if (!value || ai?.status === 'busy') return
    setAi({ status: 'busy' })
    const result = await askKimi(value)
    setAi({ status: 'done', ...result })
  }

  function handleVoice() {
    if (!SpeechRecognition) return
    if (listening) {
      recognitionRef.current?.stop()
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = LANG_CODES[lang]?.speech ?? 'hi-IN'
    recognition.interimResults = false
    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript
      setQuery(spoken)
      runAsk(spoken)
    }
    recognition.onend = () => setListening(false)
    recognition.onerror = () => setListening(false)
    recognitionRef.current = recognition
    setListening(true)
    recognition.start()
  }

  const count = (id) => here.filter((w) => doesTrade(w, id)).length

  return (
    <>
      <div className="sticky top-0 z-30 border-b border-line bg-card md:top-[72px] md:border-0 md:bg-paper">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            runAsk(query)
          }}
          className="mx-auto flex max-w-3xl items-center gap-1 px-2 py-2.5 md:px-8 md:pt-8"
        >
          <button
            type="button"
            onClick={() => back('/')}
            aria-label={t.back}
            className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink hover:bg-card md:hidden"
          >
            <Icon.Back className="h-6 w-6" />
          </button>
          <div className="relative min-w-0 flex-1">
            <label htmlFor="search" className="sr-only">
              {t.searchPlaceholder}
            </label>
            <Icon.Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-inksoft" />
            <input
              ref={inputRef}
              id="search"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setAi(null)
              }}
              placeholder={t.searchPlaceholder}
              className="h-12 w-full rounded-xl border border-line bg-paper pl-11 pr-12 text-[15px] text-ink placeholder:text-inksoft/80 focus:border-amber focus:bg-card focus:outline-none md:h-14 md:bg-card md:text-[16px] md:shadow-card"
            />
            {SpeechRecognition && (
              <button
                type="button"
                onClick={handleVoice}
                aria-label={listening ? t.voiceListening : t.voiceStart}
                title={listening ? t.voiceListening : t.voiceStart}
                aria-pressed={listening}
                className={`press absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full ${
                  listening ? 'mic-live bg-danger text-white' : 'text-amberdeep hover:bg-ambertint'
                }`}
              >
                <Icon.Mic className="h-5 w-5" />
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="mx-auto max-w-3xl px-4 pb-10 pt-4 md:px-8" aria-live="polite">
        {listening && <p className="mb-3 text-[14px] text-danger">● {t.voiceListening}</p>}

        {!q ? (
          <>
            <h2 className="text-[14px] font-semibold text-inksoft">{t.tryTyping}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLES[lang].map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    setQuery(example)
                    runAsk(example)
                  }}
                  className="press rounded-full border border-line bg-card px-3.5 py-2 text-[14px] text-ink hover:border-amber"
                >
                  “{example}”
                </button>
              ))}
            </div>

            <h2 className="mt-8 text-[14px] font-semibold text-inksoft">{t.browseServices}</h2>
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              {categories.map((category) => (
                <CategoryRow key={category.id} category={category} count={count(category.id)} lang={lang} />
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-2">
            {ai?.status === 'done' &&
              (ai.category ? (
                <CategoryRow
                  category={categories.find((c) => c.id === ai.category)}
                  count={count(ai.category)}
                  lang={lang}
                  badge={ai.source === 'ai' ? t.aiBadge : aiEnabled ? t.localBadge : null}
                  reason={ai.reason}
                />
              ) : (
                <p className="rounded-2xl border border-dashed border-line bg-card p-4 text-center text-[14px] text-inksoft">
                  {t.aiNone}
                </p>
              ))}

            {ai?.status !== 'done' && suggested.length > 0 && (
              <>
                <h2 className="text-[14px] font-semibold text-inksoft">{t.suggestTitle}</h2>
                {suggested.map((id) => (
                  <CategoryRow key={id} category={categories.find((c) => c.id === id)} count={count(id)} lang={lang} />
                ))}
              </>
            )}

            {aiEnabled && ai?.status !== 'done' && (
              <button
                type="button"
                onClick={() => runAsk(query)}
                disabled={ai?.status === 'busy'}
                className="press flex h-11 items-center justify-center rounded-2xl border border-dashed border-amber bg-card text-[14px] font-semibold text-amberdeep disabled:opacity-70"
              >
                {ai?.status === 'busy' ? t.askingAI : t.askAI}
              </button>
            )}

            {matches.length > 0 && (
              <>
                <h2 className="mt-4 text-[14px] font-semibold text-inksoft">
                  {t.namesTitle} · {society.name}
                </h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {matches.map((worker) => (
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
              </>
            )}

            {matches.length === 0 && suggested.length === 0 && !ai && (
              <p className="rounded-2xl border border-dashed border-line bg-card p-6 text-center text-[14px] text-inksoft">
                {t.searchEmpty}
              </p>
            )}
          </div>
        )}
      </div>
    </>
  )
}
