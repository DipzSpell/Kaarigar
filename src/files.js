// Uploaded documents and photos. Images are shrunk to max 1400px JPEG first.
//   Supabase mode: profile photo -> public "avatars" bucket, documents ->
//     private "kyc-docs" bucket, both under the user's own folder. File ids
//     look like "sb:<bucket>/<path>".
//   Local demo: IndexedDB in this browser (localStorage is far too small).
import { useEffect, useState } from 'react'
import { DOC_BUCKET, PHOTO_BUCKET, backend, supabase } from './supabase.js'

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

// Returns { ok: true, id } or { ok: false, error } — kind 'photo' is the
// public profile photo, anything else is a private document.
export async function saveFile(file, { kind = 'doc' } = {}) {
  if (!file || !ACCEPT.split(',').includes(file.type) || file.size > MAX_BYTES) {
    return { ok: false }
  }
  if (kind === 'photo' && !file.type.startsWith('image/')) return { ok: false }
  const blob = file.type.startsWith('image/') ? (await shrinkImage(file)) ?? file : file
  const stem = Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

  if (backend) {
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return { ok: false, error: 'login' }
    const bucket = kind === 'photo' ? PHOTO_BUCKET : DOC_BUCKET
    const ext = blob.type === 'application/pdf' ? 'pdf' : 'jpg'
    const path = `${auth.user.id}/${stem}.${ext}`
    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, blob, { contentType: blob.type, upsert: false })
    if (error) {
      console.warn('[files] upload failed:', error.message)
      return { ok: false, error: error.message }
    }
    return { ok: true, id: `sb:${bucket}/${path}` }
  }

  const id = 'f-' + stem
  await tx('readwrite', (store) =>
    store.put({ blob, name: file.name, type: blob.type || file.type, at: Date.now() }, id),
  )
  return { ok: true, id }
}

function splitSb(id) {
  const rest = id.slice(3)
  const slash = rest.indexOf('/')
  return { bucket: rest.slice(0, slash), path: rest.slice(slash + 1) }
}

const typeFromPath = (path) => (path.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg')

// Supabase file -> { url, type, name }. Private documents get a signed
// link valid for one hour; profile photos use their public URL.
async function remoteFile(id) {
  if (!supabase) return null
  const { bucket, path } = splitSb(id)
  const name = path.split('/').pop()
  if (bucket === PHOTO_BUCKET) {
    const { data } = supabase.storage.from(bucket).getPublicUrl(path)
    return { url: data.publicUrl, type: typeFromPath(path), name, remote: true }
  }
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600)
  if (error) return null
  return { url: data.signedUrl, type: typeFromPath(path), name, remote: true }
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
  if (id.startsWith('sb:')) {
    if (!supabase) return
    const { bucket, path } = splitSb(id)
    await supabase.storage.from(bucket).remove([path])
    return
  }
  await tx('readwrite', (store) => store.delete(id))
}

// { url, type, name } for a stored file id, revoked on unmount.
export function useFile(id) {
  const [file, setFile] = useState(null)
  useEffect(() => {
    let url
    let cancelled = false
    setFile(null)
    if (id?.startsWith('sb:')) {
      remoteFile(id).then((rec) => {
        if (!cancelled) setFile(rec)
      })
      return () => {
        cancelled = true
      }
    }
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
