// Light/dark toggle in two styles:
//   variant="button" — a filled sun (light mode) or moon (dark mode) that
//                      grows a little on hover.
//   variant="switch" — a track with a white knob carrying the sun/moon,
//                      sliding with a slight overshoot.
// The icon always shows the CURRENT mode; the label says what a click does.

function Sun({ size, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="5" fill="currentColor" />
      <path
        d="M12 1.5v2.2M12 20.3v2.2M4.6 4.6l1.5 1.5M17.9 17.9l1.5 1.5M1.5 12h2.2M20.3 12h2.2M4.6 19.4l1.5-1.5M17.9 6.1l1.5-1.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function Moon({ size, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" fill="currentColor" />
    </svg>
  )
}

export default function ThemeToggle({ theme, onToggle, labels, variant = 'button', size = 40, className = '' }) {
  const dark = theme === 'dark'
  const label = dark ? labels.toLight : labels.toDark

  if (variant === 'switch') {
    const width = Math.round(size * 1.8)
    const knob = Math.round(size * 0.8)
    const pad = (size - knob) / 2
    return (
      <button
        type="button"
        role="switch"
        aria-checked={dark}
        aria-label={labels.name}
        title={label}
        onClick={onToggle}
        className={`theme-switch relative shrink-0 rounded-full p-0 transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber ${className}`}
        style={{ width, height: size }}
        data-on={dark || undefined}
      >
        <span
          className="theme-knob absolute flex items-center justify-center rounded-full bg-white"
          style={{
            top: pad,
            left: pad,
            width: knob,
            height: knob,
            transform: `translateX(${dark ? width - knob - pad * 2 : 0}px)`,
          }}
        >
          {dark ? (
            <Moon size={Math.round(knob * 0.6)} className="text-[#4F5578]" />
          ) : (
            <Sun size={Math.round(knob * 0.62)} className="text-[#FF9100]" />
          )}
        </span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className={`theme-button flex shrink-0 items-center justify-center rounded-full border border-line bg-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber ${className}`}
      style={{ width: size, height: size }}
    >
      {/* key: remount on change so the icon plays its spin-in */}
      <span key={theme} className="theme-icon flex">
        {dark ? (
          <Moon size={Math.round(size * 0.5)} className="text-[#A8AED0]" />
        ) : (
          <Sun size={Math.round(size * 0.55)} className="text-[#FF8C00]" />
        )}
      </span>
    </button>
  )
}
