import { useId, useState } from 'react'
import { ACCEPT, deleteFile, saveFile, useFile } from '../files.js'
import { strings } from '../strings.js'
import { Icon } from './ui.jsx'

// link=false when the preview sits inside another link (no nested <a>).
export function FilePreview({ id, className = '', alt = '', link = true }) {
  const file = useFile(id)
  if (!id) return null
  if (!file) return <div className={`animate-pulse bg-paper ${className}`} />
  if (!link) {
    return file.type === 'application/pdf' ? (
      <div className={`flex items-center justify-center bg-paper text-[22px] ${className}`} aria-hidden="true">📄</div>
    ) : (
      <img src={file.url} alt={alt} className={`object-cover ${className}`} />
    )
  }
  if (file.type === 'application/pdf') {
    return (
      <a
        href={file.url}
        target="_blank"
        rel="noopener noreferrer"
        className={`flex flex-col items-center justify-center gap-1 bg-paper text-inksoft hover:text-ink ${className}`}
      >
        <span className="text-[26px]" aria-hidden="true">📄</span>
        <span className="max-w-full truncate px-2 text-[11px]">{file.name}</span>
      </a>
    )
  }
  return (
    <a href={file.url} target="_blank" rel="noopener noreferrer" className={`block overflow-hidden bg-paper ${className}`}>
      <img src={file.url} alt={alt} className="h-full w-full object-cover" />
    </a>
  )
}

// One document slot: label, required/optional tag, preview, upload/replace.
export default function FileField({ label, hint, value, onChange, lang, required = false, error, round = false, kind = 'doc' }) {
  const t = strings[lang]
  const inputId = useId()
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState(null)

  async function handle(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setLocalError(null)
    const result = await saveFile(file, { kind })
    setBusy(false)
    if (!result.ok) {
      setLocalError(t.fileError)
      return
    }
    if (value) deleteFile(value)
    onChange(result.id)
  }

  const shownError = localError || error

  return (
    <div className="rounded-2xl border border-line bg-card p-3.5">
      <div className="flex items-center gap-3.5">
        {value ? (
          <FilePreview id={value} alt={label} className={`h-16 w-16 shrink-0 ${round ? 'rounded-full' : 'rounded-xl'}`} />
        ) : (
          <span
            className={`flex h-16 w-16 shrink-0 items-center justify-center border-2 border-dashed border-line text-inksoft ${
              round ? 'rounded-full' : 'rounded-xl'
            }`}
            aria-hidden="true"
          >
            <Icon.Plus className="h-6 w-6" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-snug text-ink">{label}</p>
          <p className="mt-0.5 text-[12px] text-inksoft">
            <span className={required ? 'font-semibold text-amberdeep' : ''}>
              {required ? t.required : t.optional}
            </span>
            {hint ? ` · ${hint}` : ''}
          </p>
          <div className="mt-2 flex gap-2">
            <label
              htmlFor={inputId}
              className={`press inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold ${
                value ? 'border border-line bg-card text-ink' : 'app-on-amber bg-amber text-ink'
              } ${busy ? 'pointer-events-none opacity-60' : ''}`}
            >
              {busy ? '…' : value ? t.replace : t.upload}
            </label>
            <input id={inputId} type="file" accept={ACCEPT} onChange={handle} className="sr-only" />
            {value && !required && (
              <button
                type="button"
                onClick={() => {
                  deleteFile(value)
                  onChange(null)
                }}
                className="press h-9 rounded-lg px-3 text-[13px] text-inksoft hover:text-danger"
              >
                {t.remove}
              </button>
            )}
          </div>
        </div>
      </div>
      {shownError && (
        <p className="mt-2 text-[13px] text-danger" role="alert">
          {shownError}
        </p>
      )}
    </div>
  )
}
