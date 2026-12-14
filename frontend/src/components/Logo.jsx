// Mascote do MyFinance: o urso de terno (desenho próprio)
export default function Logo({ light = false, mark = false, className = '' }) {
  if (mark) {
    return (
      <svg viewBox="0 0 64 64" className={`h-16 w-16 shrink-0 drop-shadow-lg ${className}`} role="img" aria-label="Mascote MyFinance">
        <defs><clipPath id="mf-clip"><rect width="64" height="64" rx="16"/></clipPath><linearGradient id="mf-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1E3A8A"/><stop offset="1" stopColor="#0F172A"/></linearGradient></defs><g clipPath="url(#mf-clip)"><rect width="64" height="64" fill="url(#mf-bg)"/><path d="M6 66 L11 53 Q32 43 53 53 L58 66 Z" fill="#111827"/><path d="M25 48 L32 61 L39 48 Z" fill="#fff"/><path d="M25 48 L32 61 L22 55 Z M39 48 L32 61 L42 55 Z" fill="#1F2937"/><path d="M30.4 50 H33.6 L34.6 56 L32 60 L29.4 56 Z" fill="#2563EB"/><circle cx="18" cy="17" r="7" fill="#8B5A3C"/><circle cx="46" cy="17" r="7" fill="#8B5A3C"/><circle cx="18" cy="17" r="3.5" fill="#C68B63"/><circle cx="46" cy="17" r="3.5" fill="#C68B63"/><circle cx="32" cy="29" r="16" fill="#8B5A3C"/><ellipse cx="32" cy="35.5" rx="8" ry="6" fill="#D9A77F"/><ellipse cx="32" cy="32.6" rx="3" ry="2.2" fill="#2B1A12"/><path d="M29.5 37.5 Q32 39.5 34.5 37.5" stroke="#2B1A12" strokeWidth="1.4" fill="none" strokeLinecap="round"/><circle cx="25" cy="26" r="2.1" fill="#2B1A12"/><circle cx="39" cy="26" r="2.1" fill="#2B1A12"/><circle cx="25.7" cy="25.3" r="0.7" fill="#fff"/><circle cx="39.7" cy="25.3" r="0.7" fill="#fff"/></g>
      </svg>
    )
  }
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 64 64" className="h-10 w-10 shrink-0 drop-shadow" aria-hidden="true">
        <defs><clipPath id="mf-clip"><rect width="64" height="64" rx="16"/></clipPath><linearGradient id="mf-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1E3A8A"/><stop offset="1" stopColor="#0F172A"/></linearGradient></defs><g clipPath="url(#mf-clip)"><rect width="64" height="64" fill="url(#mf-bg)"/><path d="M6 66 L11 53 Q32 43 53 53 L58 66 Z" fill="#111827"/><path d="M25 48 L32 61 L39 48 Z" fill="#fff"/><path d="M25 48 L32 61 L22 55 Z M39 48 L32 61 L42 55 Z" fill="#1F2937"/><path d="M30.4 50 H33.6 L34.6 56 L32 60 L29.4 56 Z" fill="#2563EB"/><circle cx="18" cy="17" r="7" fill="#8B5A3C"/><circle cx="46" cy="17" r="7" fill="#8B5A3C"/><circle cx="18" cy="17" r="3.5" fill="#C68B63"/><circle cx="46" cy="17" r="3.5" fill="#C68B63"/><circle cx="32" cy="29" r="16" fill="#8B5A3C"/><ellipse cx="32" cy="35.5" rx="8" ry="6" fill="#D9A77F"/><ellipse cx="32" cy="32.6" rx="3" ry="2.2" fill="#2B1A12"/><path d="M29.5 37.5 Q32 39.5 34.5 37.5" stroke="#2B1A12" strokeWidth="1.4" fill="none" strokeLinecap="round"/><circle cx="25" cy="26" r="2.1" fill="#2B1A12"/><circle cx="39" cy="26" r="2.1" fill="#2B1A12"/><circle cx="25.7" cy="25.3" r="0.7" fill="#fff"/><circle cx="39.7" cy="25.3" r="0.7" fill="#fff"/></g>
      </svg>
      <span className={`font-display text-xl tracking-wide ${light ? 'text-white' : 'text-navy-900 dark:text-white'}`}>
        My<span className="text-sunset">Finance</span>
      </span>
    </span>
  )
}
