import { useEffect, useState } from 'react'

// Tiny hash router: #/  #/c/ac  #/w/w1  #/search  #/saved  #/account
// Hash URLs work on any static host and keep the browser back button and
// shareable links working, like a real app.

function readPath() {
  const raw = window.location.hash.replace(/^#/, '')
  return raw.startsWith('/') ? raw : '/'
}

// Each history entry we push records how deep inside the app it is, so
// back() never leaves the site when someone deep-linked straight in.
function currentDepth() {
  return Number(window.history.state?.kaarigarDepth) || 0
}

function emit() {
  window.dispatchEvent(new Event('kaarigar:route'))
}

export function navigate(path, { replace = false } = {}) {
  if (path === readPath()) return
  if (replace) {
    window.history.replaceState({ kaarigarDepth: currentDepth() }, '', '#' + path)
  } else {
    window.history.pushState({ kaarigarDepth: currentDepth() + 1 }, '', '#' + path)
  }
  emit()
}

export function back(fallback = '/') {
  if (currentDepth() > 0) window.history.back()
  else navigate(fallback, { replace: true })
}

export function matchRoute(path) {
  const parts = path.split('?')[0].split('/').filter(Boolean)
  if (parts.length === 0) return { name: 'home' }
  if (parts[0] === 'c' && parts[1]) return { name: 'category', id: parts[1] }
  if (parts[0] === 'w' && parts[1]) return { name: 'worker', id: parts[1] }
  if (parts[0] === 'partner' && parts[1] === 'apply') return { name: 'apply' }
  if (parts[0] === 'team' && parts[1]) return { name: 'teamApp', id: parts[1] }
  if (['search', 'saved', 'account', 'login', 'partner', 'team', 'society', 'now'].includes(parts[0])) {
    return { name: parts[0] }
  }
  return { name: 'home' }
}

export function useRoute() {
  const [path, setPath] = useState(readPath)

  useEffect(() => {
    const handle = () => setPath(readPath())
    // popstate: browser back/forward. hashchange: a typed or clicked #link.
    window.addEventListener('popstate', handle)
    window.addEventListener('hashchange', handle)
    window.addEventListener('kaarigar:route', handle)
    return () => {
      window.removeEventListener('popstate', handle)
      window.removeEventListener('hashchange', handle)
      window.removeEventListener('kaarigar:route', handle)
    }
  }, [])

  const query = Object.fromEntries(new URLSearchParams(path.split('?')[1] ?? ''))
  return { path, query, ...matchRoute(path) }
}
