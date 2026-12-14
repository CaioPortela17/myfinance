import { forwardRef, useId } from 'react'

// Input, select e textarea com label e mensagem de erro
export const Field = forwardRef(function Field({ label, error, hint, as = 'input', className = '', children, ...props }, ref) {
  const id = useId()
  const Tag = as
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
        </label>
      )}
      <Tag ref={ref} id={id} className={`field ${error ? 'field-error' : ''}`} aria-invalid={Boolean(error)} {...props}>
        {children}
      </Tag>
      {error ? (
        <p className="mt-1 text-xs font-medium text-expense">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  )
})

// Campo de dinheiro com máscara: o usuário digita só números e vê "R$ 1.234,56".
// value/onChange trabalham com CENTAVOS inteiros.
export function MoneyField({ label, value, onChange, error, allowNegative = false, className = '', ...props }) {
  const id = useId()
  const negative = value < 0
  const display = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(Math.abs(value || 0) / 100)

  const handleChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 13)
    const cents = Number(digits || 0)
    onChange(negative ? -cents : cents)
  }

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
        </label>
      )}
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-medium text-slate-400">
          {negative ? '-R$' : 'R$'}
        </span>
        <input
          id={id}
          inputMode="numeric"
          className={`field ${negative ? 'pl-12' : 'pl-10'} font-semibold ${error ? 'field-error' : ''}`}
          value={display}
          onChange={handleChange}
          {...props}
        />
        {allowNegative && (
          <button
            type="button"
            onClick={() => onChange(-value)}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {negative ? 'Positivo' : 'Negativo'}
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-xs font-medium text-expense">{error}</p>}
    </div>
  )
}

export const toApiMoney = (cents) => (cents / 100).toFixed(2)
export const toCents = (reais) => Math.round(Number(reais || 0) * 100)
