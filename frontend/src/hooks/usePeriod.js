import { useSearchParams } from 'react-router-dom'

// Mês/ano selecionado, guardado na URL (?ano=2026&mes=3) para o filtro sobreviver ao recarregar
export function usePeriod() {
  const [params, setParams] = useSearchParams()
  const now = new Date()
  const year = Number(params.get('ano')) || now.getFullYear()
  const month = Number(params.get('mes')) || now.getMonth() + 1

  const setPeriod = (y, m) => {
    const next = new URLSearchParams(params)
    next.set('ano', y)
    next.set('mes', m)
    setParams(next, { replace: true })
  }
  const shift = (delta) => {
    const d = new Date(year, month - 1 + delta, 1)
    setPeriod(d.getFullYear(), d.getMonth() + 1)
  }
  return { year, month, setPeriod, shift }
}
