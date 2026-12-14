import { LoaderCircle, ChevronLeft, ChevronRight, Inbox, Info, CircleAlert } from 'lucide-react'
import { monthLabel } from '../../utils/format'

const tones = {
  green: 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400',
  red: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400',
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
}

export function Badge({ tone = 'slate', children }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tones[tone]}`}>{children}</span>
}

export function Spinner({ label = 'Carregando...' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
      <LoaderCircle className="h-5 w-5 animate-spin text-brand-600" /> {label}
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800 ${className}`} />
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-600/15">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="font-bold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

// Faixa de indicadores (mesmo padrão do dashboard). items: [{ label, value, icon, iconClass, valueClass }]
const STRIP_COLS = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4', 6: 'sm:grid-cols-3 xl:grid-cols-6' }
export function StatStrip({ items, loading, className = '' }) {
  return (
    <dl className={`card grid grid-cols-2 gap-px overflow-hidden bg-slate-100 dark:bg-slate-800 ${STRIP_COLS[items.length] || 'sm:grid-cols-4'} ${className}`}>
      {items.map(({ label, value, icon: Icon, iconClass = 'text-slate-400', valueClass = '' }) => (
        <div key={label} className="flex items-center gap-3 bg-white px-4 py-3.5 odd:last:col-span-2 sm:px-5 sm:py-4 sm:odd:last:col-span-1 dark:bg-slate-900">
          {Icon && <Icon className={`hidden h-5 w-5 shrink-0 sm:block ${iconClass}`} aria-hidden="true" />}
          <div className="min-w-0">
            <dt className="text-xs leading-snug text-slate-500 sm:truncate dark:text-slate-400">{label}</dt>
            <dd className={`font-bold whitespace-nowrap tabular-nums ${valueClass}`}>{loading ? '—' : value}</dd>
          </div>
        </div>
      ))}
    </dl>
  )
}

// Aviso em linha (ex.: "cadastre uma conta antes")
export function Callout({ icon: Icon = Info, children, action, className = '' }) {
  return (
    <div className={`mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200 ${className}`}>
      <span className="flex flex-1 items-center gap-3">
        <Icon className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        {children}
      </span>
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-8 text-center">
      <CircleAlert className="h-6 w-6 text-expense" aria-hidden="true" />
      <p className="text-sm text-expense">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="text-sm font-semibold text-brand-600 hover:underline">
          Tentar novamente
        </button>
      )}
    </div>
  )
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function MonthPicker({ year, month, onShift }) {
  return (
    <div className="inline-flex items-center rounded-xl border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900">
      <button onClick={() => onShift(-1)} className="rounded-l-xl p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Mês anterior">
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="min-w-40 px-2 text-center text-sm font-semibold">{monthLabel(year, month)}</span>
      <button onClick={() => onShift(1)} className="rounded-r-xl p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Próximo mês">
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

export function ProgressBar({ percent, color, tone }) {
  const value = Math.max(0, Math.min(100, percent))
  const bg = tone === 'exceeded' ? '#dc2626' : tone === 'warning' ? '#f59e0b' : color || '#2563eb'
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${value}%`, backgroundColor: bg }} />
    </div>
  )
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="inline-flex max-w-full overflow-x-auto rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition ${
            value === o.value ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function ColorPicker({ value, onChange, colors }) {
  return (
    <div className="flex flex-wrap gap-2">
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={`h-8 w-8 rounded-full transition ${value === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900' : 'hover:scale-110'}`}
          style={{ backgroundColor: c }}
          aria-label={`Cor ${c}`}
        />
      ))}
    </div>
  )
}
