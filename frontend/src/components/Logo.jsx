export default function Logo({ light = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill={light ? '#ffffff' : '#172554'} />
        <path d="M16 44V22l10 12 10-12v22" fill="none" stroke={light ? '#172554' : '#fff'} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="47" cy="40" r="5" fill="#16A34A" />
      </svg>
      <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : ''}`}>
        My<span className="text-income">Finance</span>
      </span>
    </span>
  )
}
