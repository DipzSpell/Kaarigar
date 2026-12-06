// Shared building blocks: icons, avatar, headers, tiles, worker rows.
import { back, navigate } from '../router.js'
import { useFile } from '../files.js'

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export const Icon = {
  Home: (p) => (
    <svg {...base} {...p}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
    </svg>
  ),
  Search: (p) => (
    <svg {...base} {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  ),
  Heart: ({ filled, ...p }) => (
    <svg {...base} fill={filled ? 'currentColor' : 'none'} {...p}>
      <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.6 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4z" />
    </svg>
  ),
  User: (p) => (
    <svg {...base} {...p}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  ),
  Back: (p) => (
    <svg {...base} {...p}>
      <path d="M15 18 9 12l6-6" />
    </svg>
  ),
  Chevron: (p) => (
    <svg {...base} {...p}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
  ChevronRight: (p) => (
    <svg {...base} {...p}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  ),
  Pin: (p) => (
    <svg {...base} {...p}>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  ),
  Phone: (p) => (
    <svg {...base} {...p}>
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
    </svg>
  ),
  Chat: (p) => (
    <svg {...base} {...p}>
      <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.6-5A8.5 8.5 0 1 1 21 11.5z" />
    </svg>
  ),
  Share: (p) => (
    <svg {...base} {...p}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
    </svg>
  ),
  Mic: (p) => (
    <svg {...base} {...p}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  ),
  Sun: (p) => (
    <svg {...base} {...p}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),
  Moon: (p) => (
    <svg {...base} {...p}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  ),
  Check: (p) => (
    <svg {...base} {...p}>
      <path d="m5 12 5 5 9-10" />
    </svg>
  ),
  Plus: (p) => (
    <svg {...base} {...p}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  ThumbsUp: (p) => (
    <svg {...base} {...p}>
      <path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3zM7 10l4-7a2.5 2.5 0 0 1 2.5 2.5V9h5.3a2 2 0 0 1 2 2.3l-1.3 8a2 2 0 0 1-2 1.7H7" />
    </svg>
  ),
  Flag: (p) => (
    <svg {...base} {...p}>
      <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    </svg>
  ),
  Locate: (p) => (
    <svg {...base} {...p}>
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="8" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
    </svg>
  ),
  Shield: (p) => (
    <svg {...base} {...p}>
      <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
}

export function initials(name) {
  const parts = name.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toUpperCase()
}

// Stable warm colour per name, so avatars aren't all identical.
const AVATAR_TONES = [
  'bg-[#FDE7C8] text-[#8A4F00]',
  'bg-[#DCEBFF] text-[#1D4C8F]',
  'bg-[#DDF3E4] text-[#1C6B3A]',
  'bg-[#F6DCEB] text-[#8A2D5E]',
  'bg-[#E6E1FA] text-[#4A3A9A]',
  'bg-[#FBE2D9] text-[#8F3B1F]',
]

export function Avatar({ name, size = 48, className = '', photoId = null }) {
  const photo = useFile(photoId)
  if (photo && photo.type.startsWith('image/')) {
    return (
      <img
        src={photo.url}
        alt=""
        width={size}
        height={size}
        className={`shrink-0 rounded-2xl object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    )
  }
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  const tone = AVATAR_TONES[hash % AVATAR_TONES.length]
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-2xl font-semibold ${tone} ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      aria-hidden="true"
    >
      {initials(name)}
    </div>
  )
}

// Mobile: sticky app bar with a back arrow. Desktop: plain page title row.
export function ScreenHeader({ title, subtitle, backLabel, right, fallback = '/' }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur md:static md:border-0 md:bg-transparent md:backdrop-blur-none">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-2 md:h-auto md:px-8 md:pb-2 md:pt-8">
        <button
          type="button"
          onClick={() => back(fallback)}
          aria-label={backLabel}
          className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink hover:bg-paper md:-ml-2"
        >
          <Icon.Back className="h-6 w-6" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[18px] font-semibold leading-tight text-ink md:text-[28px]">
            {title}
          </h1>
          {subtitle && (
            <p className="truncate text-[12px] text-inksoft md:text-[14px]">{subtitle}</p>
          )}
        </div>
        {right && <div className="flex shrink-0 items-center gap-1">{right}</div>}
      </div>
    </header>
  )
}

export function IconButton({ label, onClick, children, active = false, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      className={`press flex h-10 w-10 items-center justify-center rounded-full hover:bg-paper ${className}`}
    >
      {children}
    </button>
  )
}

export function SectionTitle({ children, action }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="text-[18px] font-semibold text-ink md:text-[22px]">{children}</h2>
      {action}
    </div>
  )
}

export function Pill({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'bg-paper text-ink',
    green: 'bg-verified/15 text-verified',
    muted: 'bg-line/70 text-inksoft',
    amber: 'bg-ambertint text-amberdeep',
    danger: 'bg-danger/10 text-danger',
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}

// In-app link: a real <a href="#/..."> (so middle-click / copy link work)
// that navigates through the router on a normal click.
export function Link({ to, children, className = '', ...rest }) {
  return (
    <a
      href={'#' + to}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
        event.preventDefault()
        navigate(to)
      }}
      className={className}
      {...rest}
    >
      {children}
    </a>
  )
}
