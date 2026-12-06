import { useEffect, useState } from 'react'
import { societies } from '../data.js'
import { strings } from '../strings.js'
import { loadResidents, maskPhone, residentsList, setFlatStatus, setSecretary } from '../accounts.js'
import { Avatar, Link, Pill, ScreenHeader } from '../components/ui.jsx'

const STATUS_TONE = { pending: 'amber', verified: 'green', rejected: 'danger' }
const STATUS_ICON = { pending: '⏳', verified: '✓', rejected: '✗' }

export function flatStatusLabel(t, status) {
  return status === 'verified' ? t.flatVerified : status === 'rejected' ? t.flatRejected : t.flatPending
}

// Residents with confirm / reject buttons. Secretaries see their own
// society; the team sees every society and can appoint secretaries.
export function ResidentsPanel({ t, store, me, societyId = null, team = false, onToast }) {
  const [filter, setFilter] = useState('pending')

  useEffect(() => {
    loadResidents()
  }, [])

  const all = residentsList(store).filter((r) => !societyId || r.societyId === societyId)
  const list = filter === 'pending' ? all.filter((r) => r.flatStatus === 'pending') : all

  async function decide(resident, status) {
    const result = await setFlatStatus(resident.id, status)
    onToast(result.ok ? `${resident.flat} · ${flatStatusLabel(t, status)}` : t[result.error] ?? result.error)
  }

  async function toggleSecretary(resident) {
    const result = await setSecretary(resident.id, !resident.isSecretary)
    if (!result.ok) onToast(t[result.error] ?? result.error)
  }

  return (
    <div>
      <div className="flex gap-2" role="group">
        {['pending', 'all'].map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`press h-9 rounded-full border px-4 text-[13px] font-semibold ${
              filter === f ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-inksoft'
            }`}
          >
            {f === 'pending' ? t.filterPendingFlats : t.filterAll} (
            {f === 'pending' ? all.filter((r) => r.flatStatus === 'pending').length : all.length})
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-line bg-card p-8 text-center text-[15px] text-inksoft">
          {t.noResidents}
        </p>
      ) : (
        <ul className="mt-4 grid gap-2.5 md:grid-cols-2" role="list">
          {list.map((r) => {
            const society = societies.find((s) => s.id === r.societyId)
            const isMe = r.id === me?.id
            return (
              <li key={r.id} className="rounded-2xl border border-line bg-card p-4 shadow-card">
                <div className="flex items-center gap-3">
                  <Avatar name={r.name} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5 text-[15px] font-semibold text-ink">
                      <span className="truncate">{r.name}</span>
                      {r.isSecretary && <Pill tone="neutral">{t.secretaryBadge}</Pill>}
                    </p>
                    <p className="text-[13px] text-inksoft">
                      <b className="text-ink">{r.flat}</b> · {society?.name} · +91 {maskPhone(r.phone)}
                    </p>
                  </div>
                  <span title={flatStatusLabel(t, r.flatStatus)}>
                    <Pill tone={STATUS_TONE[r.flatStatus]}>{STATUS_ICON[r.flatStatus]}</Pill>
                    <span className="sr-only">{flatStatusLabel(t, r.flatStatus)}</span>
                  </span>
                </div>
                {!isMe && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.flatStatus !== 'verified' && (
                      <button
                        type="button"
                        onClick={() => decide(r, 'verified')}
                        className="press h-10 flex-1 rounded-xl bg-verified px-3 text-[14px] font-semibold text-white"
                      >
                        {t.verifyFlat}
                      </button>
                    )}
                    {r.flatStatus !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => decide(r, 'rejected')}
                        className="press h-10 flex-1 rounded-xl border border-line bg-card px-3 text-[14px] font-semibold text-danger"
                      >
                        {t.rejectFlat}
                      </button>
                    )}
                    {r.flatStatus !== 'pending' && (
                      <button
                        type="button"
                        onClick={() => decide(r, 'pending')}
                        className="press h-10 rounded-xl px-3 text-[13px] text-inksoft hover:text-ink"
                      >
                        {t.undo}
                      </button>
                    )}
                    {team && (
                      <button
                        type="button"
                        onClick={() => toggleSecretary(r)}
                        className="press h-10 rounded-xl border border-dashed border-line px-3 text-[13px] font-semibold text-inksoft hover:text-ink"
                      >
                        {r.isSecretary ? t.removeSecretary : t.makeSecretary}
                      </button>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default function SocietyScreen({ lang, user, store, onToast }) {
  const t = strings[lang]
  const allowed = user?.isSecretary
  const society = societies.find((s) => s.id === user?.societyId)

  return (
    <>
      <ScreenHeader
        title={t.societyPanel}
        subtitle={society ? `${society.name} · ${t.societyPanelSub}` : t.societyPanelSub}
        backLabel={t.back}
        fallback="/account"
      />
      <div className="mx-auto max-w-4xl px-4 pb-12 pt-4 md:px-8">
        {allowed ? (
          <ResidentsPanel t={t} store={store} me={user} societyId={user.societyId} onToast={onToast} />
        ) : (
          <div className="mx-auto mt-10 max-w-sm rounded-2xl border border-dashed border-line bg-card p-8 text-center">
            <p className="text-[15px] text-ink">{t.notSecretary}</p>
            <Link to="/account" className="mt-4 inline-block font-semibold text-amberdeep">
              ← {t.navAccount}
            </Link>
          </div>
        )}
      </div>
    </>
  )
}
