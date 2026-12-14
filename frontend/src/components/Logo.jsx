export default function Logo({ light = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill={light ? '#ffffff' : '#1B0B38'} />
        <path d="M16 44V22l10 12 10-12v22" fill="none" stroke={light ? '#1B0B38' : '#fff'} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="47" cy="40" r="5" fill="#FF7A1A" />
      </svg>
      <span className={`font-display text-xl tracking-wide ${light ? 'text-white' : ''}`}>
        My<span className="text-sunset">Finance</span>
      </span>
    </span>
  )
}
