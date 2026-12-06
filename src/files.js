// Uploaded documents and photos, stored in IndexedDB (localStorage is far
// too small for images). Photos are shrunk to max 1400px JPEG first.
import { useEffect, useState } from 'react'

const DB_NAME = 'kaarigar-files'
const STORE = 'files'
export const MAX_BYTES = 5 * 1024 * 1024
export const ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf'

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx(mode, fn) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const result = fn(t.objectStore(STORE))
    t.oncomplete = () => resolve(result?.result ?? result)
    t.onerror = () => reject(t.error)
  })
}

async function shrinkImage(file, maxSide = 1400) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))
}

// Returns { ok: true, id } or { ok: false } for a wrong type / too large file.
export async function saveFile(file) {
  if (!file || !ACCEPT.split(',').includes(file.type) || file.size > MAX_BYTES) {
    return { ok: false }
  }
  const blob = file.type.startsWith('image/') ? (await shrinkImage(file)) ?? file : file
  const id = 'f-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
  await tx('readwrite', (store) =>
    store.put({ blob, name: file.name, type: blob.type || file.type, at: Date.now() }, id),
  )
  return { ok: true, id }
}

export async function getFile(id) {
  if (!id) return null
  const db = await openDb()
  return new Promise((resolve) => {
    const req = db.transaction(STORE).objectStore(STORE).get(id)
    req.onsuccess = () => resolve(req.result ?? null)
    req.onerror = () => resolve(null)
  })
}

export async function deleteFile(id) {
  if (!id) return
  await tx('readwrite', (store) => store.delete(id))
}

// { url, type, name } for a stored file id, revoked on unmount.
export function useFile(id) {
  const [file, setFile] = useState(null)
  useEffect(() => {
    let url
    let cancelled = false
    setFile(null)
    getFile(id).then((rec) => {
      if (!rec || cancelled) return
      url = URL.createObjectURL(rec.blob)
      setFile({ url, type: rec.type, name: rec.name })
    })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [id])
  return file
}
