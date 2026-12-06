import { useId, useState } from 'react'
import { deleteFile, saveFile } from '../files.js'
import { strings } from '../strings.js'
import { FilePreview } from './FileField.jsx'

export const MAX_PHOTOS = 6

// Kaarigar dashboard: add / caption / remove photos of past work.
// Photos go to the public bucket, since they are shown on the profile.
export function WorkPhotosEditor({ lang, photos, onChange }) {
  const t = strings[lang]
  const inputId = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function add(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setError(null)
    const result = await saveFile(file, { kind: 'photo' })
    setBusy(false)
    if (!result.ok) {
      setError(t.fileError)
      return
    }
    onChange([...photos, { id: result.id, caption: '' }])
  }

  return (
    <div className="mt-5">
      <p className="text-[14px] font-semibold text-ink">{t.workPhotos}</p>
      <p className="text-[12px] text-inksoft">{t.workPhotosHint}</p>
      <ul className="mt-2.5 grid grid-cols-2 gap-2.5" role="list">
        {photos.map((p, i) => (
          <li key={p.id} className="rounded-xl border border-line p-1.5">
            <FilePreview id={p.id} alt={p.caption} className="aspect-square w-full rounded-lg" />
            <input
              value={p.caption}
              maxLength={40}
              onChange={(e) => onChange(photos.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))}
              placeholder={t.photoCaption}
              aria-label={t.photoCaption}
              className="mt-1.5 h-9 w-full rounded-lg border border-line bg-card px-2 text-[13px] text-ink focus:border-amber focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                deleteFile(p.id)
                onChange(photos.filter((_, j) => j !== i))
              }}
              className="press mt-1 h-8 w-full text-[12px] text-inksoft hover:text-danger"
            >
              {t.remove}
            </button>
          </li>
        ))}
        {photos.length < MAX_PHOTOS && (
          <li>
            <label
              htmlFor={inputId}
              className={`flex aspect-square w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line text-[13px] font-semibold text-amberdeep hover:border-amber ${
                busy ? 'pointer-events-none opacity-60' : ''
              }`}
            >
              {busy ? '…' : t.addPhoto}
            </label>
            <input id={inputId} type="file" accept="image/jpeg,image/png,image/webp" onChange={add} className="sr-only" />
          </li>
        )}
      </ul>
      {error && (
        <p className="mt-1.5 text-[13px] text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

// Profile gallery. Tapping a photo opens it full size.
export function WorkPhotosGallery({ lang, photos }) {
  const t = strings[lang]
  if (!photos?.length) return null
  return (
    <section className="rounded-2xl border border-line bg-card p-5 shadow-card">
      <h3 className="text-[16px] font-semibold text-ink">{t.workPhotos}</h3>
      <ul className="mt-3 grid grid-cols-3 gap-2" role="list">
        {photos.map((p) => (
          <li key={p.id}>
            <FilePreview id={p.id} alt={p.caption} className="aspect-square w-full rounded-xl" />
            {p.caption && <p className="mt-1 truncate text-[12px] text-inksoft">{p.caption}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}
