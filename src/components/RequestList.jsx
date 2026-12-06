import { societies } from '../data.js'
import { strings, timeAgo } from '../strings.js'
import { updateRequest } from '../accounts.js'
import { FilePreview } from './FileField.jsx'
import { SLOT_KEY, WHEN_KEY } from './RequestModal.jsx'
import { Icon, Link, Pill } from './ui.jsx'

const TONE = { sent: 'amber', accepted: 'green', declined: 'muted', done: 'green', cancelled: 'muted' }

// mode="resident": requests I sent. mode="kaarigar": requests sent to me.
export default function RequestList({ lang, requests, mode, workers = [], onToast, onVouch }) {
  const t = strings[lang]
  if (requests.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line bg-card p-5 text-center text-[14px] text-inksoft">
        {mode === 'kaarigar' ? t.reqNoneIncoming : t.reqNone}
      </p>
    )
  }

  async function change(request, status) {
    const result = await updateRequest(request.id, status)
    onToast?.(result.ok ? t[`reqStatus_${status}`] : t[result.error] ?? result.error)
  }

  return (
    <ul className="flex flex-col gap-3" role="list">
      {requests.map((r) => {
        const worker = workers.find((w) => w.id === r.workerId)
        const society = societies.find((s) => s.id === r.societyId)
        const days = Math.floor((Date.now() - r.createdAt) / 86400000)
        return (
          <li key={r.id} className="rounded-2xl border border-line bg-card p-4 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-ink">
                  {mode === 'kaarigar' ? `${r.residentName} · ${r.flat}` : worker?.name ?? '—'}
                </p>
                <p className="text-[12px] text-inksoft">
                  {mode === 'kaarigar' && society ? `${society.name} · ` : ''}
                  {t[WHEN_KEY[r.when]]}, {t[SLOT_KEY[r.slot]]} · {timeAgo(days, lang)}
                </p>
              </div>
              <Pill tone={TONE[r.status]}>{t[`reqStatus_${r.status}`]}</Pill>
            </div>

            <div className="mt-3 flex gap-3">
              {r.photo && <FilePreview id={r.photo} alt={t.reqPhoto} className="h-16 w-16 shrink-0 rounded-xl" />}
              <p className="min-w-0 flex-1 rounded-xl bg-paper px-3.5 py-2.5 text-[14px] leading-snug text-ink">“{r.problem}”</p>
            </div>

            {mode === 'kaarigar' && r.status === 'sent' && (
              <>
                <p className="mt-2 text-[12px] text-inksoft">🔒 {t.reqPhoneAfterAccept}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => change(r, 'accepted')} className="press h-11 rounded-xl bg-verified text-[14px] font-semibold text-white">
                    {t.reqAccept}
                  </button>
                  <button type="button" onClick={() => change(r, 'declined')} className="press h-11 rounded-xl border border-line bg-card text-[14px] font-semibold text-ink">
                    {t.reqDecline}
                  </button>
                </div>
              </>
            )}

            {mode === 'kaarigar' && r.status === 'accepted' && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {r.contactPhone ? (
                  <a href={`tel:+91${r.contactPhone}`} className="press app-on-amber flex h-11 items-center justify-center gap-2 rounded-xl bg-amber text-[14px] font-semibold text-ink">
                    <Icon.Phone className="h-4 w-4" /> {t.reqCallResident}
                  </a>
                ) : (
                  <span />
                )}
                <button type="button" onClick={() => change(r, 'done')} className="press h-11 rounded-xl border border-verified text-[14px] font-semibold text-verified">
                  ✓ {t.reqDone}
                </button>
              </div>
            )}

            {mode === 'resident' && r.status === 'sent' && (
              <button type="button" onClick={() => change(r, 'cancelled')} className="press mt-3 h-10 text-[13px] font-semibold text-inksoft hover:text-danger">
                {t.reqCancel}
              </button>
            )}

            {mode === 'resident' && r.status === 'done' && worker && (
              <button type="button" onClick={() => onVouch?.(worker)} className="press app-on-amber mt-3 h-11 w-full rounded-xl bg-amber text-[14px] font-semibold text-ink">
                👍 {t.reqVouchNow}
              </button>
            )}

            {mode === 'resident' && worker && r.status !== 'done' && (
              <Link to={`/w/${worker.id}`} className="mt-2 inline-block text-[13px] font-semibold text-amberdeep">
                {t.viewProfile} →
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}
