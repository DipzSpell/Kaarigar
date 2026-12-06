import { Component } from 'react'
import { strings } from '../strings.js'

function currentLang() {
  try {
    const raw = localStorage.getItem('kaarigar-lang')
    return raw in strings ? raw : 'hinglish'
  } catch {
    return 'hinglish'
  }
}

// Catches render errors anywhere in the app so a bug shows a friendly
// "reload" screen instead of a blank white page.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error, info) {
    console.error('[Kaarigar] render error:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    const t = strings[currentLang()]
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-paper px-6">
        <div role="alert" className="max-w-[360px] rounded-card border border-line bg-card p-6 text-center">
          <p className="text-[32px]" aria-hidden="true">🔧</p>
          <h1 className="mt-2 text-[20px] font-semibold text-ink">{t.errorTitle}</h1>
          <p className="mt-2 text-[15px] text-inksoft">{t.errorBody}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="press app-on-amber mt-5 h-12 w-full rounded-[12px] bg-amber text-[15px] font-semibold text-ink"
          >
            {t.errorBtn}
          </button>
        </div>
      </div>
    )
  }
}
